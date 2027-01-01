import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { getContext, setContext } from 'svelte';
import { getScrollPosition } from '#lib/utils/index.js';
import { transitionDefinition } from '#lib/core/transitions.js';
import type {
	TransitionOptions,
	ChangeEvent,
	CarouselAPI,
	CarouselRootProps as RootProps,
} from '#lib/types/index.js';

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
	// Sample one CSS animation for both the track and per-slide transforms.
	transitionProperty = $derived.by(() =>
		this.carousel.motion.isStacked || this.carousel.motion.definition?.getSlideStyles
			? '--ssc-track-position'
			: 'transform'
	);
	positionOptions = $derived.by(() => ({
		directionStep: this.directionStep,
		transitionProperty: this.transitionProperty,
		isVertical: this.carousel.root.isVertical,
	}));
	alignmentRatio: number = $derived(this.align === 'center' ? 0.5 : this.align === 'end' ? 1 : 0);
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
			: this.targetOffset + (this.carousel.motion.scroll?.scrollOffset ?? 0)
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
		const scrolling = this.carousel.motion.usesScrollPosition;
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
	maxSize = $derived(Math.max(0, ...this.sizes));
	offsets: number[] = $state([]);
	readonly indexesInView = new SvelteSet<number>();
	orderedIndexesInView = $derived(Object.freeze([...this.indexesInView].sort((a, b) => a - b)));
	elementsInView = $derived(
		Object.freeze(this.orderedIndexesInView.map((index) => this.elements[index]).filter(Boolean))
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
	countInView = $derived(this.indexesInView.size);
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
		const { slides, track } = this.carousel;
		if (!track.alignmentRatio) return slides.offsets;
		return slides.offsets.map(
			(offset, index) => offset - (track.sizeInView - slides.sizes[index]) * track.alignmentRatio
		);
	});
	// Interpolate the actual slide bounds between snap points.
	rendered = $derived.by(() => {
		const { track, slides, navigation } = this.carousel;
		const pageOffsets = this.offsets;
		if (!pageOffsets.length || !track.size) return Object.freeze({ index: 0, offset: 0, size: 0 });
		const isLoopEnabled = navigation.isLoopEnabled;
		const { index, fraction } = getScrollPosition(
			{ committedIndex: 0, pageOffsets, isLoopEnabled, trackSize: track.size },
			track.position - pageOffsets[0]
		);
		const cycle = Math.round((track.renderedPosition - track.position) / track.size);
		const next = (index + 1) % pageOffsets.length;
		const start = slides.offsets[index];
		const end = slides.offsets[next] + (next === 0 ? track.size : 0);
		const size = slides.sizes[index];
		return Object.freeze({
			index: cycle * slides.count + index + fraction,
			offset: cycle * track.size + start + (end - start) * fraction,
			size: size + (slides.sizes[next] - size) * fraction,
		});
	});
	count = $derived.by(() => this.carousel.slides.count);
	current = $derived.by(() => (this.count ? this.carousel.slides.current.index + 1 : 0));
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
	definition = $derived.by(() => this.carousel.root.props.transition?.[transitionDefinition]);
	transitionOverride: TransitionOptions | undefined = $state.raw(undefined);
	isStacked = $derived(this.definition?.isStacked ?? false);
	isDraggable: boolean = $derived.by(
		() => !!this.carousel.root.props.draggable && this.carousel.pages.offsets.length > 1
	);
	isDragging: boolean = $derived(this.state === 'drag-starting' || this.state === 'dragging');
	pointerId: number | undefined;
	isTransitioning = $derived(this.state === 'snapping');
	deviceType: ChangeEvent['deviceType'] = 'programmatic';
	// A paused scroll still owns the fractional position until navigation takes over.
	scroll = $state.raw<{ readonly scrollOffset: number; scrollFraction: number } | null>(null);
	usesScrollPosition = $derived(!!this.scroll && !this.isDragging && !this.isTransitioning);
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
	lastIndex = $derived.by(() => Math.max(0, this.carousel.slides.count - 1));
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
		if (this.carousel.motion.usesScrollPosition) this.carousel.track.measuredPosition = from;
		if (this.carousel.motion.scroll) this.carousel.motion.scroll.scrollFraction = 0;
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
		() => this.carousel.slides.count > 0 && this.carousel.slides.current.index !== this.lastIndex
	);
	getTarget(index: number) {
		const length = this.carousel.slides.count;
		return this.isLoopEnabled
			? ((index % length) + length) % length
			: Math.max(0, Math.min(index, this.lastIndex));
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
		if (this.canGoToLast) this.goTo(this.lastIndex);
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
	isInView = $derived.by(() => this.slides.indexesInView.has(this.liveIndex));
}

export class CarouselState {
	readonly root = new CarouselRootState(this);
	readonly track = new CarouselTrackState(this);
	readonly slides = new CarouselSlidesState();
	readonly pages = new CarouselPagesState(this);
	readonly motion = new CarouselMotionState(this);
	readonly navigation = new CarouselNavigationState(this);
}

const KEY = Symbol('Carousel.State');

export function setCarouselState() {
	return setContext(KEY, new CarouselState());
}

export function getCarouselState() {
	return getContext<CarouselState>(KEY);
}
