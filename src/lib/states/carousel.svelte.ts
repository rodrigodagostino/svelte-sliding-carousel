import { SvelteMap } from 'svelte/reactivity';
import { getContext, setContext } from 'svelte';
import { getScrollOffset, getScrollPosition } from '../utils/scroll.js';
import type { ChangeEvent, CarouselAPI, CarouselRootProps as RootProps } from '#lib/types/index.js';

class CarouselRootState {
	private readonly carousel: CarouselState;
	constructor(carousel: CarouselState) {
		this.carousel = carousel;
	}

	element: HTMLDivElement | null = $state(null);
	props: RootProps = $state({});
	isRTL: boolean = $state(false);
	orientation = $derived(this.props.orientation ?? 'horizontal');
	isVertical = $derived(this.orientation === 'vertical');
	isInView = $state(false);
	isDocumentInView: boolean = $state(true);
	isHovered: boolean = $state(false);
	isFocused: boolean = $state(false);
	isReady = $derived.by(
		() =>
			!!this.element &&
			!!this.carousel.track.element &&
			this.carousel.track.sizeInView > 0 &&
			this.carousel.slides.count > 0 &&
			this.carousel.slides.measuredElements === this.carousel.slides.elements &&
			this.carousel.slides.offsets.length === this.carousel.slides.count
	);
}

class CarouselTrackState {
	private readonly carousel: CarouselState;
	constructor(carousel: CarouselState) {
		this.carousel = carousel;
	}

	element: HTMLDivElement | null = $state(null);
	innerElement: HTMLUListElement | null = $state(null);
	gap = $state(0);
	size: number = $state(0);
	sizeInView: number = $state(0);
	align = $derived.by(() => this.carousel.root.props.align ?? 'start');
	minScroll = $derived.by(() => this.carousel.pages.offsets[0] ?? 0);
	maxScroll = $derived.by(() => this.carousel.pages.offsets.at(-1) ?? 0);
	positionOptions = $derived.by(() => ({
		directionStep: this.directionStep,
		isStacked: this.carousel.motion.isStacked,
		isVertical: this.carousel.root.isVertical,
	}));
	alignmentRatio: number = $derived(this.align === 'center' ? 0.5 : this.align === 'end' ? 1 : 0);
	contentEnd: number = $derived.by(() => {
		const last = this.carousel.slides.offsets.length - 1;
		if (last < 0) return 0;
		const end = this.carousel.slides.offsets[last] + (this.carousel.slides.sizes[last] ?? 0);
		return Math.max(end - this.sizeInView, this.carousel.slides.offsets[0]);
	});
	measuredPosition: number = $state(0);
	// Page offsets increase from the top or inline start.
	directionStep: number = $derived.by(() =>
		this.carousel.root.isRTL && !this.carousel.root.isVertical ? -1 : 1
	);
	// Start of the committed slide sequence, in whole cycles from the origin.
	cycleOffset: number = $derived.by(() =>
		this.carousel.slides.count
			? Math.floor(this.carousel.slides.currentAbsoluteIndex / this.carousel.slides.count) *
				this.size
			: 0
	);
	targetOffset: number = $derived.by(
		() => this.cycleOffset + (this.carousel.pages.offsets[this.carousel.slides.committedIndex] ?? 0)
	);
	displayPosition = $derived.by(() =>
		this.carousel.motion.isDragging
			? this.measuredPosition
			: this.targetOffset + this.carousel.autoplay.scrollOffset
	);
	renderedPosition = $derived.by(() =>
		this.carousel.motion.isTransitioning ? this.measuredPosition : this.displayPosition
	);
	windowStart: number = $derived.by(() => {
		const offsets = this.carousel.slides.offsets;
		const trackSize = this.size;
		const count = this.carousel.slides.count;
		if (!count || !trackSize || !offsets.length) return 0;
		const base = offsets[0];
		if (!this.carousel.navigation.isLoopEnabled) return this.cycleOffset + base;
		const scrolling = this.carousel.autoplay.usesScrollPosition;
		const position = scrolling ? this.displayPosition : this.measuredPosition;
		if (!scrolling && this.targetOffset < position) return position + this.sizeInView - trackSize;
		const windowOffset = Math.floor((position - base) / trackSize) * trackSize;
		let start = base;
		for (const offset of offsets) if (offset <= position - windowOffset + 0.01) start = offset;
		return windowOffset + start;
	});
	position = $derived.by(() => {
		const position = this.renderedPosition - this.cycleOffset;
		if (!this.carousel.navigation.isLoopEnabled) return position;
		const start = this.minScroll;
		const distance = (position - start) % this.size;
		return start + (distance < 0 ? distance + this.size : distance);
	});
	progress = $derived.by(() => {
		const offsets = this.carousel.pages.offsets;
		if (offsets.length < 2) return 0;
		const distance = this.position - offsets[0];
		if (this.carousel.navigation.isLoopEnabled) return distance / this.size;
		const range = offsets.at(-1)! - offsets[0];
		return range > 0 ? Math.max(0, Math.min(1, distance / range)) : 0;
	});
}

class CarouselSlidesState {
	indices = new SvelteMap<HTMLLIElement, number>();
	elements = $derived(
		Object.freeze([...this.indices].sort((a, b) => a[1] - b[1]).map(([slide]) => slide))
	);
	count = $derived(this.elements.length);
	sizes: number[] = $state([]);
	offsets: number[] = $state([]);
	indexesInView: readonly number[] = $state.raw(Object.freeze([]));
	elementsInView = $derived(
		Object.freeze(this.indexesInView.map((index) => this.elements[index]).filter(Boolean))
	);
	measuredElements: readonly HTMLLIElement[] | null = $state.raw(null);
	currentAbsoluteIndex: number = $state(0);
	committedIndex: number = $derived(this.wrapIndex(this.currentAbsoluteIndex));
	dragIndex: number | null = $state(null);
	// A drag preview can cross loop boundaries without changing the committed target.
	private selectedIndex = $derived(
		this.dragIndex === null ? this.committedIndex : this.wrapIndex(this.dragIndex)
	);
	readonly current = new CarouselSlideState(
		this,
		() => this.selectedIndex,
		() => this.get(this.selectedIndex)
	);
	readonly previous = new CarouselSlideState(
		this,
		() => this.previousIndex,
		() => this.previousElement
	);
	previousIndex = $state<number | null>(null);
	previousElement = $state<HTMLLIElement | null>(null);
	private wrapIndex(index: number) {
		const count = this.count;
		return count ? ((index % count) + count) % count : 0;
	}
	countInView = $derived(this.indexesInView.length);
	get(index: number) {
		return Number.isSafeInteger(index) && index >= 0 ? (this.elements[index] ?? null) : null;
	}
	getIndexById(id: string) {
		return this.elements.findIndex((slide) => slide.id === id);
	}
	getById(id: string) {
		return this.get(this.getIndexById(id));
	}
}

class CarouselPagesState {
	private readonly carousel: CarouselState;
	constructor(carousel: CarouselState) {
		this.carousel = carousel;
	}

	offsets: number[] = $derived.by(() => {
		const { slides, track, navigation } = this.carousel;
		return slides.offsets
			.slice(0, navigation.isLoopEnabled ? undefined : navigation.lastIndex + 1)
			.map((offset, index) => {
				if (track.alignmentRatio)
					return offset - (track.sizeInView - slides.sizes[index]) * track.alignmentRatio;
				return navigation.isLoopEnabled ? offset : Math.min(offset, track.contentEnd);
			});
	});
	count = $derived.by(() =>
		this.carousel.slides.count ? this.carousel.navigation.lastNavigableIndex + 1 : 0
	);
	current = $derived.by(() => Math.min(this.carousel.slides.current.index + 1, this.count));
	progress = $derived(this.count ? this.current / this.count : 0);
	previous = $derived.by(() => {
		const index = this.carousel.slides.previous.index;
		return index === null ? null : index + 1;
	});
	isFirst = $derived(this.current === 1);
	isLast = $derived(this.count > 0 && this.current === this.count);
}

class CarouselMotionState {
	private readonly carousel: CarouselState;
	constructor(carousel: CarouselState) {
		this.carousel = carousel;
	}

	state: CarouselAPI['motion']['state'] = $state('idle');
	direction: CarouselAPI['motion']['direction'] = $state('forward');
	transition = $derived.by(() => this.carousel.root.props.transition?.type ?? 'slide');
	transitionOverride: RootProps['transition'] = $state.raw(undefined);
	isStacked = $derived(this.transition === 'fade' || this.transition === 'cards');
	isDraggable: boolean = $derived.by(
		() => !!this.carousel.root.props.draggable && this.carousel.pages.offsets.length > 1
	);
	isDragging: boolean = $derived(this.state === 'drag-starting' || this.state === 'dragging');
	pointerId: number | undefined;
	isTransitioning = $derived(this.state === 'snapping');
	isScrolling = $derived(this.state === 'scrolling');
}

class CarouselNavigationState {
	private readonly carousel: CarouselState;
	constructor(carousel: CarouselState) {
		this.carousel = carousel;
	}

	prevArrow: 'up' | 'left' | 'right' = $derived.by(() =>
		this.carousel.root.isVertical ? 'up' : this.carousel.root.isRTL ? 'right' : 'left'
	);
	nextArrow: 'down' | 'left' | 'right' = $derived.by(() =>
		this.carousel.root.isVertical ? 'down' : this.carousel.root.isRTL ? 'left' : 'right'
	);
	lastIndex: number = $derived.by(() => {
		const finalSlideIndex = Math.max(this.carousel.slides.count - 1, 0);
		if (this.carousel.track.alignmentRatio) return finalSlideIndex;
		// Layout offsets and sizes round independently at fractional pixels.
		const index = this.carousel.slides.offsets.findIndex(
			(offset) => offset >= this.carousel.track.contentEnd - 1
		);
		return index === -1 ? finalSlideIndex : index;
	});
	isLoopEnabled: boolean = $derived.by(() => {
		const offsets = this.carousel.slides.offsets;
		const trackSize = this.carousel.track.size;
		if (this.carousel.root.props.loop !== true || !trackSize || !offsets.length) return false;
		if (this.carousel.motion.isStacked) return this.carousel.slides.count > 1;
		const maxSlot = Math.max(
			...offsets.map((offset, i) => (offsets[i + 1] ?? offsets[0] + trackSize) - offset)
		);
		return trackSize - this.carousel.track.sizeInView >= 2 * maxSlot - 1;
	});
	isRewindEnabled: boolean = $derived.by(
		() => this.carousel.root.props.loop === 'rewind' && this.lastIndex >= 1
	);
	lastNavigableIndex = $derived.by(() =>
		this.isLoopEnabled ? this.carousel.slides.count - 1 : this.lastIndex
	);
	canGoToPrev: boolean = $derived.by(
		() => this.isLoopEnabled || this.isRewindEnabled || this.carousel.slides.current.index > 0
	);
	canGoToNext: boolean = $derived.by(
		() =>
			this.isLoopEnabled ||
			this.isRewindEnabled ||
			this.carousel.slides.current.index < this.lastIndex
	);
	private updateDirection(index: number) {
		// Compare before wrapping so a step across a loop boundary keeps its direction.
		const previous = this.carousel.slides.dragIndex ?? this.carousel.slides.committedIndex;
		if (index !== previous)
			this.carousel.motion.direction = index > previous ? 'forward' : 'backward';
	}
	previewDrag(index: number) {
		this.updateDirection(index);
		this.carousel.slides.dragIndex = index;
	}
	goTo(index: number) {
		this.updateDirection(index);
		const from = this.carousel.track.displayPosition;
		if (this.carousel.autoplay.usesScrollPosition) this.carousel.track.measuredPosition = from;
		this.carousel.autoplay.scrollFraction = 0;
		this.carousel.slides.dragIndex = null;
		this.carousel.slides.currentAbsoluteIndex += index - this.carousel.slides.committedIndex;
		if (Math.abs(this.carousel.track.targetOffset - from) >= 0.5)
			this.carousel.motion.state = 'snapping';
		else if (this.carousel.motion.isDragging) this.carousel.motion.state = 'idle';
	}
	goToPrev() {
		if (!this.canGoToPrev) return;
		if (this.isLoopEnabled || this.carousel.slides.current.index > 0)
			this.goTo(this.carousel.slides.current.index - 1);
		else this.goTo(this.lastIndex);
	}
	goToNext() {
		if (!this.canGoToNext) return;
		if (this.isLoopEnabled || this.carousel.slides.current.index < this.lastIndex)
			this.goTo(this.carousel.slides.current.index + 1);
		else this.goTo(0);
	}
	loop: CarouselAPI['navigation']['loop'] = $derived(
		this.isRewindEnabled ? 'rewind' : this.isLoopEnabled
	);
	canGoToFirst = $derived.by(() => this.carousel.slides.current.index !== 0);
	canGoToLast = $derived.by(
		() =>
			this.carousel.slides.count > 0 &&
			this.carousel.slides.current.index !== this.lastNavigableIndex
	);
	getTarget(index: number) {
		const length = this.carousel.slides.count;
		return this.isLoopEnabled
			? ((index % length) + length) % length
			: Math.max(0, Math.min(index, this.lastNavigableIndex));
	}
	canGoTo(index: number) {
		return (
			Number.isSafeInteger(index) && this.getTarget(index) !== this.carousel.slides.current.index
		);
	}
	goToFirst() {
		if (this.canGoToFirst) this.goTo(0);
	}
	goToLast() {
		if (this.canGoToLast) this.goTo(this.lastNavigableIndex);
	}
}

class CarouselAutoplayState {
	private readonly carousel: CarouselState;
	constructor(carousel: CarouselState) {
		this.carousel = carousel;
	}

	deviceType: ChangeEvent['deviceType'] = 'programmatic';
	isEnabled = $derived.by(() => !!this.carousel.root.props.autoplay);
	continuous = $derived.by(() => {
		const { autoplay } = this.carousel.root.props;
		return typeof autoplay === 'object' && autoplay.mode === 'continuous' ? autoplay : null;
	});
	canPlay = $derived.by(() => {
		if (!this.continuous) return this.carousel.navigation.canGoToNext;
		if (this.carousel.navigation.isLoopEnabled) return true;
		const position =
			this.carousel.pages.offsets[this.carousel.slides.committedIndex] + this.scrollOffset;
		return this.continuous.direction === 'backward'
			? position > this.carousel.track.minScroll
			: position < this.carousel.track.maxScroll;
	});
	timer = $state.raw<{ position: number; start: number; delay: number } | null>(null);
	isStopped: boolean = $state(false);
	ignoreHover = $state(false);
	ignoreFocus = $state(false);
	mode = $derived.by(() =>
		this.isEnabled ? (this.continuous ? ('continuous' as const) : ('interval' as const)) : null
	);
	delay = $derived.by(() => {
		const { autoplay } = this.carousel.root.props;
		if (!autoplay || (typeof autoplay === 'object' && autoplay.mode === 'continuous')) return null;
		return autoplay === true ? 4000 : (autoplay.delay ?? 4000);
	});
	isPausedUntilResume: boolean = $state(false);
	isPaused: boolean = $derived.by(() => {
		if (this.carousel.motion.isDragging || this.isPausedUntilResume) return true;
		const { autoplay } = this.carousel.root.props;
		if (typeof autoplay !== 'object') return false;
		return !!(
			(autoplay.pauseOnHover && this.carousel.root.isHovered && !this.ignoreHover) ||
			(autoplay.pauseOnFocus && this.carousel.root.isFocused && !this.ignoreFocus) ||
			(autoplay.pauseOnVisibilityChange && !this.carousel.root.isDocumentInView)
		);
	});
	state: CarouselAPI['autoplay']['state'] = $derived.by(() => {
		if (!this.isEnabled || this.isStopped || this.carousel.pages.offsets.length < 2)
			return 'stopped';
		// Previewing the last slide during a drag only pauses autoplay.
		if (!this.carousel.motion.isDragging && !this.canPlay) return 'stopped';
		return this.isPaused ? 'paused' : 'playing';
	});
	isPlaying: boolean = $derived(this.state === 'playing');
	usesScrollPosition = $derived.by(
		() =>
			!!this.continuous && !this.carousel.motion.isDragging && !this.carousel.motion.isTransitioning
	);
	private scrollTrack = $derived.by(() => ({
		committedIndex: this.carousel.slides.committedIndex,
		pageOffsets: this.carousel.pages.offsets,
		isLoopEnabled: this.carousel.navigation.isLoopEnabled,
		trackSize: this.carousel.track.size,
	}));
	// Keep the signed fraction between pages so a resize preserves the paused position.
	scrollFraction = $state(0);
	scrollOffset = $derived(
		this.continuous && this.scrollFraction
			? getScrollOffset(this.scrollTrack, this.scrollFraction)
			: 0
	);
	advanceScroll(delta: number) {
		const { index, fraction } = getScrollPosition(this.scrollTrack, this.scrollOffset + delta);
		if (index !== this.carousel.slides.committedIndex)
			this.carousel.motion.direction = delta > 0 ? 'forward' : 'backward';
		this.carousel.slides.currentAbsoluteIndex = index;
		this.scrollFraction = fraction;
	}
}

class CarouselSlideState<T extends number | null> {
	private readonly slides: CarouselSlidesState;
	private readonly getIndex: () => T;
	private readonly getElement: () => HTMLLIElement | null;

	constructor(
		slides: CarouselSlidesState,
		getIndex: () => T,
		getElement: () => HTMLLIElement | null
	) {
		this.slides = slides;
		this.getIndex = getIndex;
		this.getElement = getElement;
	}
	index = $derived.by(() => this.getIndex());
	element = $derived.by(() => this.getElement());
	get id() {
		return this.element?.id ?? null;
	}
	// Previous indexes are historical. Follow the element through keyed reorders.
	private liveIndex = $derived.by(() =>
		this.element ? this.slides.elements.indexOf(this.element) : -1
	);
	size = $derived.by(() => this.slides.sizes[this.liveIndex] ?? 0);
	offset = $derived.by(() => this.slides.offsets[this.liveIndex] ?? 0);
	isInView = $derived.by(() => this.slides.indexesInView.includes(this.liveIndex));
}

export class CarouselState {
	readonly root = new CarouselRootState(this);
	readonly track = new CarouselTrackState(this);
	readonly slides = new CarouselSlidesState();
	readonly pages = new CarouselPagesState(this);
	readonly motion = new CarouselMotionState(this);
	readonly navigation = new CarouselNavigationState(this);
	readonly autoplay = new CarouselAutoplayState(this);
}

const KEY = Symbol('Carousel.State');

export function setCarouselState() {
	return setContext(KEY, new CarouselState());
}

export function getCarouselState() {
	return getContext<CarouselState>(KEY);
}
