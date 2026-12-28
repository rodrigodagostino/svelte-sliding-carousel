import { untrack } from 'svelte';
import { fromStore, readable } from 'svelte/store';
import type { CarouselAPI, NavigationOptions } from '../types/index.js';
import type { setCarouselState } from './carousel.svelte.js';

type State = ReturnType<typeof setCarouselState>;

interface Controller {
	state: State;
	startSnap: (options: NavigationOptions) => void;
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
	const measured = () => (current?.state.root.isReady ? current.state : null);
	const enabled = () => measured()?.motion.isDragging === false;
	const slideSizes = $derived(Object.freeze(current?.state.slides.sizes.slice() ?? []));
	const slideOffsets = $derived(Object.freeze(current?.state.slides.offsets.slice() ?? []));
	const pageOffsets = $derived(Object.freeze(current?.state.pages.offsets.slice() ?? []));

	// Commands invoked inside a consumer's effect must not subscribe it to every slide change.
	function navigate(move: (state: State) => void, options: NavigationOptions = {}) {
		return untrack(() => {
			if (!current || !enabled()) return false;
			const { state, startSnap } = current;
			const before = state.slides.current.index;
			move(state);
			if (before === state.slides.current.index) return false;
			startSnap(options);
			return true;
		});
	}

	function goTo(index: number, options?: NavigationOptions) {
		if (!Number.isSafeInteger(index)) return false;
		return navigate(({ navigation, slides }) => {
			const target = navigation.getTarget(index);
			if (target !== slides.current.index) navigation.goTo(target);
		}, options);
	}

	function goToId(id: string, options?: NavigationOptions) {
		return untrack(() => {
			const index = current?.state.slides.getIndexById(id) ?? -1;
			return index >= 0 && goTo(index, options);
		});
	}

	function playback(action: 'pause' | 'resume' | 'toggle', event?: MouseEvent) {
		untrack(() => {
			if (!current?.state.autoplay.isEnabled || (measured()?.pages.count ?? 0) < 2) return;
			if (action === 'toggle') {
				action =
					current.state.autoplay.isPausedUntilResume || current.state.autoplay.state === 'stopped'
						? 'resume'
						: 'pause';
			}
			if (action === 'resume' && current.state.motion.isDragging) return;
			current[action](event);
		});
	}

	const root = Object.freeze({
		get element() {
			return current?.state.root.element ?? null;
		},
		get isReady() {
			return !!measured();
		},
		get isRTL() {
			return current?.state.root.isRTL ?? false;
		},
		get orientation() {
			return current?.state.root.orientation ?? 'horizontal';
		},
		get isInView() {
			return current?.state.root.isInView ?? false;
		},
		get isDocumentInView() {
			return current?.state.root.isDocumentInView ?? false;
		},
		get isHovered() {
			return current?.state.root.isHovered ?? false;
		},
		get isFocused() {
			return current?.state.root.isFocused ?? false;
		},
	});

	const track = Object.freeze({
		get element() {
			return current?.state.track.element ?? null;
		},
		get size() {
			return measured()?.track.size ?? 0;
		},
		get sizeInView() {
			return measured()?.track.sizeInView ?? 0;
		},
		get position() {
			return measured()?.track.position ?? 0;
		},
		get progress() {
			return measured()?.track.progress ?? 0;
		},
		get minScroll() {
			return measured()?.track.minScroll ?? 0;
		},
		get maxScroll() {
			return measured()?.track.maxScroll ?? 0;
		},
		get gap() {
			return measured()?.track.gap ?? 0;
		},
		get align() {
			return current?.state.track.align ?? 'start';
		},
	});

	function createSlide<T extends number | null>(key: 'current' | 'previous', fallback: T) {
		return Object.freeze({
			get element() {
				return current?.state.slides[key].element ?? null;
			},
			get index(): number | T {
				return current?.state.slides[key].index ?? fallback;
			},
			get id() {
				return current?.state.slides[key].id ?? null;
			},
			get size() {
				return measured()?.slides[key].size ?? 0;
			},
			get offset() {
				return measured()?.slides[key].offset ?? 0;
			},
			get isInView() {
				return measured()?.slides[key].isInView ?? false;
			},
		});
	}

	const slides = Object.freeze({
		get elements() {
			return current?.state.slides.elements ?? empty;
		},
		get elementsInView() {
			return measured()?.slides.elementsInView ?? empty;
		},
		get count() {
			return current?.state.slides.count ?? 0;
		},
		get countInView() {
			return measured()?.slides.countInView ?? 0;
		},
		get sizes() {
			return measured() ? slideSizes : empty;
		},
		get offsets() {
			return measured() ? slideOffsets : empty;
		},
		get indexesInView() {
			return measured()?.slides.indexesInView ?? empty;
		},
		current: createSlide('current', 0),
		previous: createSlide('previous', null),
		get(index: number) {
			return current?.state.slides.get(index) ?? null;
		},
		getById(id: string) {
			return current?.state.slides.getById(id) ?? null;
		},
	});

	const pages = Object.freeze({
		get current() {
			return measured()?.pages.current ?? 0;
		},
		get previous() {
			return current?.state.pages.previous ?? null;
		},
		get count() {
			return measured()?.pages.count ?? 0;
		},
		get offsets() {
			return measured() ? pageOffsets : empty;
		},
		get progress() {
			return measured()?.pages.progress ?? 0;
		},
		get isFirst() {
			return measured()?.pages.isFirst ?? false;
		},
		get isLast() {
			return measured()?.pages.isLast ?? false;
		},
	});

	const motion = Object.freeze({
		get state() {
			return current?.state.motion.state ?? 'idle';
		},
		get direction() {
			return current?.state.motion.direction ?? 'forward';
		},
		get transition() {
			return current?.state.motion.transition ?? 'slide';
		},
		get isDraggable() {
			return measured()?.motion.isDraggable ?? false;
		},
		get isDragging() {
			return current?.state.motion.isDragging ?? false;
		},
		get isTransitioning() {
			return current?.state.motion.isTransitioning ?? false;
		},
		get isScrolling() {
			return current?.state.motion.isScrolling ?? false;
		},
	});

	const navigation = Object.freeze({
		get loop() {
			return measured()?.navigation.loop ?? false;
		},
		canGoTo: (index: number) => enabled() && !!current?.state.navigation.canGoTo(index),
		get canGoToFirst() {
			return enabled() && !!current?.state.navigation.canGoToFirst;
		},
		get canGoToPrev() {
			return enabled() && !!current?.state.navigation.canGoToPrev;
		},
		get canGoToNext() {
			return enabled() && !!current?.state.navigation.canGoToNext;
		},
		get canGoToLast() {
			return enabled() && !!current?.state.navigation.canGoToLast;
		},
		goTo,
		goToId,
		goToFirst: (options?: NavigationOptions) =>
			navigate(({ navigation }) => navigation.goToFirst(), options),
		goToPrev: (options?: NavigationOptions) =>
			navigate(({ navigation }) => navigation.goToPrev(), options),
		goToNext: (options?: NavigationOptions) =>
			navigate(({ navigation }) => navigation.goToNext(), options),
		goToLast: (options?: NavigationOptions) =>
			navigate(({ navigation }) => navigation.goToLast(), options),
	});

	const autoplay = Object.freeze({
		get state() {
			return current?.state.autoplay.state ?? 'stopped';
		},
		get mode() {
			return current?.state.autoplay.mode ?? null;
		},
		get isEnabled() {
			return current?.state.autoplay.isEnabled ?? false;
		},
		get isPausedUntilResume() {
			return current?.state.autoplay.isPausedUntilResume ?? false;
		},
		get delay() {
			return current?.state.autoplay.delay ?? null;
		},
		get delayProgress() {
			const state = current?.state;
			const timer = state?.autoplay.timer;
			if (
				!state?.autoplay.isPlaying ||
				!timer ||
				timer.position !== state.slides.currentAbsoluteIndex ||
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
