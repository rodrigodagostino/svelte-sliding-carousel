import { untrack } from 'svelte';
import { fromStore, readable } from 'svelte/store';
import type { CarouselAPI, NavigationOptions } from '../types/index.js';
import type { setCarouselRootState } from './carousel.svelte.js';

type Root = ReturnType<typeof setCarouselRootState>;

interface Controller {
	state: Root;
	startSnap: (options: NavigationOptions) => void;
	readonly isAutoplayEnabled: boolean;
	pause: CarouselAPI['autoplay']['pause'];
	resume: CarouselAPI['autoplay']['resume'];
}

const empty = Object.freeze([]);

// Share one animation frame loop, and only run it while progress has reactive readers.
const clock = fromStore(
	readable(0, (set) => {
		function tick() {
			set(performance.now());
			frame = requestAnimationFrame(tick);
		}
		let frame: number;
		tick();
		return () => cancelAnimationFrame(frame);
	})
);

export function createCarouselAPI(controller: Controller) {
	let current = $state.raw<Controller | null>(controller);
	// Check the live controller before reading derived values that belong to a destroyed root.
	const measured = () => (current?.state.isReady ? current.state : null);
	const enabled = () => measured()?.isDragging === false;
	const slideSizes = $derived(Object.freeze(current?.state.slideSizes.slice() ?? []));
	const slideOffsets = $derived(Object.freeze(current?.state.slideOffsets.slice() ?? []));
	const pageOffsets = $derived(Object.freeze(current?.state.pageOffsets.slice() ?? []));

	// Commands invoked inside a consumer's effect must not subscribe it to every slide change.
	function navigate(move: (root: Root) => void, options: NavigationOptions = {}) {
		return untrack(() => {
			if (!current || !enabled()) return false;
			const { state, startSnap } = current;
			const before = state.currentSlideIndex;
			move(state);
			if (before === state.currentSlideIndex) return false;
			startSnap(options);
			return true;
		});
	}

	function goTo(index: number, options?: NavigationOptions) {
		if (!Number.isSafeInteger(index)) return false;
		return navigate((root) => {
			const length = root.slideCount;
			const target = root.isLoopEnabled
				? ((index % length) + length) % length
				: Math.max(0, Math.min(index, root.lastNavigableIndex));
			if (target !== root.currentSlideIndex) root.goTo(target);
		}, options);
	}

	function playback(action: 'pause' | 'resume', event?: MouseEvent) {
		untrack(() => {
			if (!current?.isAutoplayEnabled || (measured()?.pageCount ?? 0) < 2) return;
			if (action === 'resume' && current.state.isDragging) return;
			current[action](event);
		});
	}

	const root = Object.freeze({
		get isReady() {
			return !!measured();
		},
		get isRTL() {
			return current?.state.isRTL ?? false;
		},
	});

	const track = Object.freeze({
		get size() {
			return measured()?.trackSize ?? 0;
		},
		get sizeInView() {
			return measured()?.visibleTrackSize ?? 0;
		},
		get progress() {
			return measured()?.progress ?? 0;
		},
	});

	const slides = Object.freeze({
		get elements() {
			return current?.state.slides ?? empty;
		},
		get count() {
			return current?.state.slideCount ?? 0;
		},
		get sizes() {
			return measured() ? slideSizes : empty;
		},
		get offsets() {
			return measured() ? slideOffsets : empty;
		},
		get indexesInView() {
			return measured()?.visibleSlideIndexes ?? empty;
		},
		current: Object.freeze({
			get index() {
				return current?.state.currentSlideIndex ?? 0;
			},
			get element() {
				return current?.state.currentSlide ?? null;
			},
		}),
		previous: Object.freeze({
			get index() {
				return current?.state.previousSlideIndex ?? null;
			},
			get element() {
				return current?.state.previousSlide ?? null;
			},
		}),
	});

	const pages = Object.freeze({
		get current() {
			return measured()?.currentPage ?? 0;
		},
		get count() {
			return measured()?.pageCount ?? 0;
		},
		get offsets() {
			return measured() ? pageOffsets : empty;
		},
		get progress() {
			return measured()?.pageProgress ?? 0;
		},
	});

	const motion = Object.freeze({
		get state() {
			return current?.state.motionState ?? 'idle';
		},
		get direction() {
			return current?.state.direction ?? 'forward';
		},
		get isDragging() {
			return current?.state.isDragging ?? false;
		},
	});

	const navigation = Object.freeze({
		get loop() {
			const state = measured();
			return state?.isRewindEnabled ? ('rewind' as const) : (state?.isLoopEnabled ?? false);
		},
		get canGoToPrev() {
			return enabled() && !!current?.state.canGoToPrev;
		},
		get canGoToNext() {
			return enabled() && !!current?.state.canGoToNext;
		},
		goTo,
		goToFirst: (options?: NavigationOptions) => goTo(0, options),
		goToPrev: (options?: NavigationOptions) => navigate((root) => root.goToPrev(), options),
		goToNext: (options?: NavigationOptions) => navigate((root) => root.goToNext(), options),
		goToLast: (options?: NavigationOptions) =>
			navigate((root) => {
				if (root.currentSlideIndex !== root.lastNavigableIndex) root.goTo(root.lastNavigableIndex);
			}, options),
	});

	const autoplay = Object.freeze({
		get state() {
			return current?.state.autoplayState ?? 'stopped';
		},
		get isEnabled() {
			return current?.isAutoplayEnabled ?? false;
		},
		get isPausedUntilResume() {
			return current?.state.isAutoplayPausedUntilResume ?? false;
		},
		get delayProgress() {
			const state = current?.state;
			const timer = state?.autoplayTimer;
			if (
				!state?.isPlaying ||
				!timer ||
				timer.position !== state.currentAbsoluteIndex ||
				!(timer.delay > 0)
			)
				return 0;
			return Math.max(0, Math.min(1, (clock.current - timer.start) / timer.delay));
		},
		pause: (event?: MouseEvent) => playback('pause', event),
		resume: (event?: MouseEvent) => playback('resume', event),
	});

	const api: CarouselAPI = Object.freeze({
		root,
		track,
		slides,
		pages,
		motion,
		navigation,
		autoplay,
	});

	return {
		api,
		destroy() {
			current = null;
		},
	};
}
