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

	function getTarget(state: Root, index: number) {
		const length = state.slideCount;
		return state.isLoopEnabled
			? ((index % length) + length) % length
			: Math.max(0, Math.min(index, state.lastNavigableIndex));
	}

	function canGoTo(index: number) {
		const state = measured();
		return (
			!!state &&
			!state.isDragging &&
			Number.isSafeInteger(index) &&
			getTarget(state, index) !== state.currentSlideIndex
		);
	}

	function goTo(index: number, options?: NavigationOptions) {
		if (!Number.isSafeInteger(index)) return false;
		return navigate((state) => {
			const target = getTarget(state, index);
			if (target !== state.currentSlideIndex) state.goTo(target);
		}, options);
	}

	function getIndexById(id: string) {
		return current?.state.slides.findIndex((slide) => slide.id === id) ?? -1;
	}

	function goToId(id: string, options?: NavigationOptions) {
		return untrack(() => {
			const index = getIndexById(id);
			return index >= 0 && goTo(index, options);
		});
	}

	function playback(action: 'pause' | 'resume' | 'toggle', event?: MouseEvent) {
		untrack(() => {
			if (!current?.isAutoplayEnabled || (measured()?.pageCount ?? 0) < 2) return;
			if (action === 'toggle') {
				action =
					current.state.isAutoplayPausedUntilResume || current.state.autoplayState === 'stopped'
						? 'resume'
						: 'pause';
			}
			if (action === 'resume' && current.state.isDragging) return;
			current[action](event);
		});
	}

	const root = Object.freeze({
		get element() {
			return current?.state.ref ?? null;
		},
		get isReady() {
			return !!measured();
		},
		get isRTL() {
			return current?.state.isRTL ?? false;
		},
		get orientation() {
			return current?.state.props.orientation ?? 'horizontal';
		},
		get isInView() {
			return current?.state.isInView ?? false;
		},
		get isDocumentInView() {
			return current?.state.isDocumentInView ?? false;
		},
		get isHovered() {
			return current?.state.isHovered ?? false;
		},
		get isFocused() {
			return current?.state.isFocused ?? false;
		},
	});

	const track = Object.freeze({
		get element() {
			return current?.state.track ?? null;
		},
		get size() {
			return measured()?.trackSize ?? 0;
		},
		get sizeInView() {
			return measured()?.visibleTrackSize ?? 0;
		},
		get position() {
			return measured()?.position ?? 0;
		},
		get progress() {
			return measured()?.progress ?? 0;
		},
		get minScroll() {
			return measured()?.pageOffsets[0] ?? 0;
		},
		get maxScroll() {
			return measured()?.pageOffsets.at(-1) ?? 0;
		},
		get gap() {
			return measured()?.trackGap ?? 0;
		},
		get align() {
			return current?.state.props.align ?? 'start';
		},
	});

	function createSlide<T extends number | null>(
		element: () => HTMLLIElement | null,
		index: () => T
	) {
		// Previous indexes are historical. Read measurements by identity after keyed reorders.
		const liveIndex = $derived.by(() => {
			const slide = element();
			return slide ? (measured()?.slides.indexOf(slide) ?? -1) : -1;
		});
		return Object.freeze({
			get element() {
				return element();
			},
			get index() {
				return index();
			},
			get id() {
				return element()?.id ?? null;
			},
			get size() {
				return measured()?.slideSizes[liveIndex] ?? 0;
			},
			get offset() {
				return measured()?.slideOffsets[liveIndex] ?? 0;
			},
			get isInView() {
				return measured()?.visibleSlideIndexes.includes(liveIndex) ?? false;
			},
		});
	}

	const slides = Object.freeze({
		get elements() {
			return current?.state.slides ?? empty;
		},
		get elementsInView() {
			return measured()?.slideElementsInView ?? empty;
		},
		get count() {
			return current?.state.slideCount ?? 0;
		},
		get countInView() {
			return measured()?.visibleSlideIndexes.length ?? 0;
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
		current: createSlide(
			() => current?.state.currentSlide ?? null,
			() => current?.state.currentSlideIndex ?? 0
		),
		previous: createSlide(
			() => current?.state.previousSlide ?? null,
			() => current?.state.previousSlideIndex ?? null
		),
		get(index: number) {
			return Number.isSafeInteger(index) && index >= 0
				? (current?.state.slides[index] ?? null)
				: null;
		},
		getById(id: string) {
			return current?.state.slides[getIndexById(id)] ?? null;
		},
	});

	const pages = Object.freeze({
		get current() {
			return measured()?.currentPage ?? 0;
		},
		get previous() {
			return current?.state.previousSlideIndex == null
				? null
				: current.state.previousSlideIndex + 1;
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
		get isFirst() {
			return measured()?.currentPage === 1;
		},
		get isLast() {
			return !!measured() && current?.state.currentPage === current?.state.pageCount;
		},
	});

	const motion = Object.freeze({
		get state() {
			return current?.state.motionState ?? 'idle';
		},
		get direction() {
			return current?.state.direction ?? 'forward';
		},
		get transition() {
			return current?.state.transitionType ?? 'slide';
		},
		get isDraggable() {
			return measured()?.isDraggable ?? false;
		},
		get isDragging() {
			return current?.state.isDragging ?? false;
		},
		get isTransitioning() {
			return current?.state.motionState === 'snapping';
		},
		get isScrolling() {
			return current?.state.motionState === 'scrolling';
		},
	});

	const navigation = Object.freeze({
		get loop() {
			const state = measured();
			return state?.isRewindEnabled ? ('rewind' as const) : (state?.isLoopEnabled ?? false);
		},
		canGoTo,
		get canGoToFirst() {
			return canGoTo(0);
		},
		get canGoToPrev() {
			return enabled() && !!current?.state.canGoToPrev;
		},
		get canGoToNext() {
			return enabled() && !!current?.state.canGoToNext;
		},
		get canGoToLast() {
			return enabled() && current?.state.currentSlideIndex !== current?.state.lastNavigableIndex;
		},
		goTo,
		goToId,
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
		get mode() {
			return current?.state.autoplayMode ?? null;
		},
		get isEnabled() {
			return current?.isAutoplayEnabled ?? false;
		},
		get isPausedUntilResume() {
			return current?.state.isAutoplayPausedUntilResume ?? false;
		},
		get delay() {
			return current?.state.autoplayDelay ?? null;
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
		toggle: (event?: MouseEvent) => playback('toggle', event),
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
