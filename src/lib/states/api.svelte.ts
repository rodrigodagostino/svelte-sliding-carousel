import { untrack } from 'svelte';
import { fromStore, readable } from 'svelte/store';
import type { CarouselAPI, NavigationOptions } from '../types/index.js';
import type { setCarouselRootState } from './carousel.svelte.js';

type Root = ReturnType<typeof setCarouselRootState>;

interface Controller {
	state: Root;
	startSnap: (options: NavigationOptions) => void;
	readonly isAutoplayEnabled: boolean;
	pause: CarouselAPI['pauseAutoplay'];
	resume: CarouselAPI['resumeAutoplay'];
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
	const slideWidths = $derived(Object.freeze(current?.state.slideWidths.slice() ?? []));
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

	const api: CarouselAPI = Object.freeze({
		/* Configuration and slide registration */
		get slides() {
			return current?.state.slides ?? empty;
		},
		get slideCount() {
			return current?.state.slideCount ?? 0;
		},
		get isRTL() {
			return current?.state.isRTL ?? false;
		},

		/* Interaction */
		get motionState() {
			return current?.state.motionState ?? 'idle';
		},
		get direction() {
			return current?.state.direction ?? 'forward';
		},
		get isDragging() {
			return current?.state.isDragging ?? false;
		},

		/* Track, page and slide geometry */
		get trackWidth() {
			return measured()?.trackWidth ?? 0;
		},
		get visibleTrackWidth() {
			return measured()?.visibleTrackWidth ?? 0;
		},
		get pageOffsets() {
			return measured() ? pageOffsets : empty;
		},
		get slideWidths() {
			return measured() ? slideWidths : empty;
		},
		get slideOffsets() {
			return measured() ? slideOffsets : empty;
		},
		get visibleSlideIndexes() {
			return measured()?.visibleSlideIndexes ?? empty;
		},
		get isReady() {
			return !!measured();
		},

		/* Navigation */
		get currentSlide() {
			return current?.state.currentSlide ?? null;
		},
		get currentSlideIndex() {
			return current?.state.currentSlideIndex ?? 0;
		},
		get previousSlide() {
			return current?.state.previousSlide ?? null;
		},
		get previousSlideIndex() {
			return current?.state.previousSlideIndex ?? null;
		},
		goTo,
		goToFirst: (options?: NavigationOptions) => goTo(0, options),
		get canGoToPrev() {
			return enabled() && !!current?.state.canGoToPrev;
		},
		goToPrev: (options?: NavigationOptions) => navigate((root) => root.goToPrev(), options),
		get canGoToNext() {
			return enabled() && !!current?.state.canGoToNext;
		},
		goToNext: (options?: NavigationOptions) => navigate((root) => root.goToNext(), options),
		goToLast: (options?: NavigationOptions) =>
			navigate((root) => {
				if (root.currentSlideIndex !== root.lastNavigableIndex) root.goTo(root.lastNavigableIndex);
			}, options),
		get isLoopEnabled() {
			return measured()?.isLoopEnabled ?? false;
		},
		get isRewindEnabled() {
			return measured()?.isRewindEnabled ?? false;
		},

		/* Pagination */
		get pageCount() {
			return measured()?.pageCount ?? 0;
		},
		get currentPage() {
			return measured()?.currentPage ?? 0;
		},
		get pageProgress() {
			return measured()?.pageProgress ?? 0;
		},
		get progress() {
			return measured()?.progress ?? 0;
		},

		/* Autoplay */
		get autoplayState() {
			return current?.state.autoplayState ?? 'stopped';
		},
		get autoplayDelayProgress() {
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
		pauseAutoplay: (event?: MouseEvent) => playback('pause', event),
		resumeAutoplay: (event?: MouseEvent) => playback('resume', event),
		get isAutoplayEnabled() {
			return current?.isAutoplayEnabled ?? false;
		},
		get isAutoplayPausedUntilResume() {
			return current?.state.isAutoplayPausedUntilResume ?? false;
		},
	});

	return {
		api,
		destroy() {
			current = null;
		},
	};
}
