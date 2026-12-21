import { untrack } from 'svelte';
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

export function createCarouselAPI(controller: Controller) {
	let current = $state.raw<Controller | null>(controller);
	// Check the live controller before reading derived values that belong to a destroyed root.
	const measured = () => (current?.state.isReady ? current.state : null);
	const enabled = () => measured()?.isDragging === false;
	const pageCount = () => measured()?.snapOffsets.length ?? 0;
	const slideSizes = $derived(Object.freeze(current?.state.slideWidths.slice() ?? []));
	const slideOffsets = $derived(Object.freeze(current?.state.slideOffsets.slice() ?? []));
	const pageOffsets = $derived(Object.freeze(current?.state.snapOffsets.slice() ?? []));

	// Commands invoked inside a consumer's effect must not subscribe it to every slide change.
	function navigate(move: (root: Root) => void, options: NavigationOptions = {}) {
		return untrack(() => {
			if (!current || !enabled()) return false;
			const { state, startSnap } = current;
			const before = state.activeIndex;
			move(state);
			if (before === state.activeIndex) return false;
			startSnap(options);
			return true;
		});
	}

	function goTo(index: number, options?: NavigationOptions) {
		if (!Number.isSafeInteger(index)) return false;
		return navigate((root) => {
			const length = root.slides.length;
			const target = root.isLooping
				? ((index % length) + length) % length
				: Math.max(0, Math.min(index, root.lastNavigableIndex));
			if (target !== root.activeIndex) root.goTo(target);
		}, options);
	}

	function playback(action: 'pause' | 'resume', event?: MouseEvent) {
		untrack(() => {
			if (!current?.isAutoplayEnabled || pageCount() < 2) return;
			if (action === 'resume' && current.state.isDragging) return;
			current[action](event);
		});
	}

	const api: CarouselAPI = Object.freeze({
		// Lifecycle
		get isReady() {
			return !!measured();
		},

		// Slides
		get slides() {
			return current?.state.slides ?? empty;
		},
		get slidesCount() {
			return current?.state.slides.length ?? 0;
		},
		get activeSlide() {
			return current?.state.slides[current.state.activeIndex] ?? null;
		},
		get activeSlideIndex() {
			return current?.state.activeIndex ?? 0;
		},
		get previousSlide() {
			return current?.state.previousSlide ?? null;
		},
		get previousSlideIndex() {
			return current?.state.previousIndex ?? null;
		},
		get visibleSlideIndices() {
			return measured()?.visibleSlideIndices ?? empty;
		},

		// Pagination
		get pageCount() {
			return pageCount();
		},
		get paginationProgress() {
			const total = pageCount();
			return total && current ? Math.min(current.state.activeIndex + 1, total) / total : 0;
		},

		// Measurements
		get slideSizes() {
			return measured() ? slideSizes : empty;
		},
		get slideOffsets() {
			return measured() ? slideOffsets : empty;
		},
		get pageOffsets() {
			return measured() ? pageOffsets : empty;
		},
		get viewportWidth() {
			return measured()?.viewportWidth ?? 0;
		},
		get cycleWidth() {
			return measured()?.totalWidth ?? 0;
		},

		// Navigation
		get navigationDirection() {
			return current?.state.navigationDirection ?? 'forward';
		},
		get motionState() {
			return current?.state.motionState ?? 'idle';
		},
		get isDragging() {
			return current?.state.isDragging ?? false;
		},
		get isLoopEnabled() {
			return measured()?.isLooping ?? false;
		},
		get isRewindEnabled() {
			return measured()?.isRewinding ?? false;
		},
		get isRTL() {
			return current?.state.isRTL ?? false;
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
				if (root.activeIndex !== root.lastNavigableIndex) root.goTo(root.lastNavigableIndex);
			}, options),

		// Autoplay
		get autoplayState() {
			return current?.state.autoplayState ?? 'stopped';
		},
		get isAutoplayEnabled() {
			return current?.isAutoplayEnabled ?? false;
		},
		get isAutoplayPersistentlyPaused() {
			return current?.state.isPausedByUser ?? false;
		},

		pauseAutoplay: (event?: MouseEvent) => playback('pause', event),
		resumeAutoplay: (event?: MouseEvent) => playback('resume', event),
	});

	return {
		api,
		destroy() {
			current = null;
		},
	};
}
