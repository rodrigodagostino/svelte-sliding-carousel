import { untrack } from 'svelte';
import { getModuleInternals } from '#lib/core/modules.svelte.js';
import type { MotionLifecycle } from '#lib/core/motion/lifecycle.svelte.js';
import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type {
	CarouselModuleContext,
	ModuleOptions,
	PlaybackModule,
	PlaybackOptions,
} from '#lib/types/index.js';
import { getClickDeviceType } from '#lib/utils/index.js';

export class PlaybackState<T extends PlaybackOptions = PlaybackOptions> {
	constructor(
		readonly carousel: CarouselState,
		readonly getOptions: () => T
	) {}

	isStopped = $state(false);
	isPausedUntilResume = $state(false);
	ignoreHover = $state(false);
	ignoreFocus = $state(false);

	get startIndex() {
		return 0;
	}

	get canPlay() {
		return this.carousel.navigation.canGoToNext;
	}

	state: PlaybackModule['state'] = $derived.by(() => {
		const { root, motion, pages } = this.carousel;
		if (this.isStopped || pages.offsets.length < 2) return 'stopped';
		// Previewing the last slide during a drag only pauses playback.
		if (motion.isDragging) return 'paused';
		if (!this.canPlay) return 'stopped';
		const options = this.getOptions();
		if (
			this.isPausedUntilResume ||
			(options.pauseOnHover !== false && root.isHovered && !this.ignoreHover) ||
			(options.pauseOnFocus !== false && root.isFocused && !this.ignoreFocus) ||
			(options.pauseOnVisibilityChange !== false && !root.isDocumentInView)
		)
			return 'paused';

		return 'playing';
	});
}

export abstract class Playback<T extends PlaybackOptions> implements PlaybackModule {
	abstract readonly kind: string;
	protected current = $state.raw<PlaybackState | null>(null);
	private lifecycle: MotionLifecycle | null = null;

	constructor(private readonly source: ModuleOptions<T>) {}

	protected get options() {
		return typeof this.source === 'function' ? this.source() : this.source;
	}

	get state() {
		return this.current?.state ?? 'stopped';
	}

	get isEnabled() {
		return !!this.current;
	}

	get isPausedUntilResume() {
		return this.current?.isPausedUntilResume ?? false;
	}

	protected abstract start(carousel: CarouselState, lifecycle: MotionLifecycle): PlaybackState;

	setup(context: CarouselModuleContext) {
		if (this.current) throw new Error('Create a separate playback instance for each carousel.');
		const { carousel, lifecycle } = getModuleInternals(context);
		const root = context.api.root.element!;
		const playback = this.start(carousel, lifecycle);
		this.current = playback;
		this.lifecycle = lifecycle;
		carousel.motion.deviceType = 'programmatic';

		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
		function handleMotionChange() {
			if (!reducedMotion.matches) return;
			carousel.motion.deviceType = 'programmatic';
			playback.isPausedUntilResume = true;
		}

		function handlePointerEnter() {
			playback.ignoreHover = false;
		}

		function handleFocusIn(event: FocusEvent) {
			playback.ignoreFocus = false;
			// Pointer focus precedes a click and must not reverse the control’s action.
			if (
				event.target instanceof Element &&
				event.target.matches(':focus-visible') &&
				playback.getOptions().pauseOnFocus !== false
			)
				playback.isPausedUntilResume = true;
		}

		handleMotionChange();
		reducedMotion.addEventListener('change', handleMotionChange);
		root.addEventListener('pointerenter', handlePointerEnter);
		root.addEventListener('focusin', handleFocusIn);

		let previous: PlaybackModule['state'] = 'stopped';
		const emit = (next: PlaybackModule['state']) => {
			if (next === previous || (previous === 'stopped' && next === 'paused')) return;
			const wasPaused = previous === 'paused';
			previous = next;
			const event = lifecycle.events.getEvent(carousel.motion.deviceType);
			if (!event) return;
			if (next === 'stopped') this.options.onstop?.(event);
			else if (next === 'paused') this.options.onpause?.(event);
			else if (wasPaused) this.options.onresume?.(event);
			else this.options.onstart?.(event);
		};

		$effect(() => {
			const next = playback.state;
			untrack(() => emit(next));
		});

		return () => {
			reducedMotion.removeEventListener('change', handleMotionChange);
			root.removeEventListener('pointerenter', handlePointerEnter);
			root.removeEventListener('focusin', handleFocusIn);
			this.current = null;
			this.lifecycle = null;
			carousel.motion.deviceType = 'programmatic';
			emit('stopped');
		};
	}

	private control(action: 'pause' | 'resume' | 'toggle', event?: MouseEvent) {
		untrack(() => {
			const playback = this.current;
			if (!playback || !this.lifecycle) return;
			const { root, pages, motion, navigation } = playback.carousel;
			if (!root.isReady || pages.count < 2) return;
			const resume =
				action === 'resume' ||
				(action === 'toggle' && (playback.isPausedUntilResume || playback.state === 'stopped'));
			if (resume && motion.isDragging) return;
			motion.deviceType = event ? getClickDeviceType(event) : 'programmatic';
			playback.isPausedUntilResume = !resume;
			if (!resume) return;

			playback.isStopped = false;
			// Explicit resume takes precedence until the next hover or focus.
			playback.ignoreHover = root.isHovered;
			playback.ignoreFocus = root.isFocused;
			if (!playback.canPlay) {
				navigation.goTo(playback.startIndex);
				this.lifecycle.startSnap(motion.deviceType);
			}
		});
	}

	pause = (event?: MouseEvent) => this.control('pause', event);
	resume = (event?: MouseEvent) => this.control('resume', event);
	toggle = (event?: MouseEvent) => this.control('toggle', event);
}
