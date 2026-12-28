import { SvelteMap } from 'svelte/reactivity';
import { getContext, setContext } from 'svelte';
import { getScrollOffset, getScrollPosition } from '../utils/scroll.js';
import type { CarouselAPI, CarouselRootProps as RootProps } from '#lib/types/index.js';

class CarouselRootState {
	/* Configuration and slide registration */
	ref: HTMLDivElement | null = $state(null);
	props: RootProps = $state({});
	track: HTMLDivElement | null = $state(null);
	trackInner: HTMLUListElement | null = $state(null);
	slideIndices = new SvelteMap<HTMLLIElement, number>();
	slides = $derived(
		Object.freeze([...this.slideIndices].sort((a, b) => a[1] - b[1]).map(([slide]) => slide))
	);
	slideCount = $derived(this.slides.length);
	isRTL: boolean = $state(false);

	/* Interaction */
	motionState: CarouselAPI['motion']['state'] = $state('idle');
	direction: CarouselAPI['motion']['direction'] = $state('forward');
	transitionOverride: RootProps['transition'] = $state.raw(undefined);
	pointerId: number | undefined;
	isInView = $state(false);
	isHovered: boolean = $state(false);
	isFocused: boolean = $state(false);
	isDocumentInView: boolean = $state(true);
	isDragging: boolean = $derived(
		this.motionState === 'drag-starting' || this.motionState === 'dragging'
	);

	/* Track and slide geometry */
	isVertical = $derived(this.props.orientation === 'vertical');
	transitionType = $derived(this.props.transition?.type ?? 'slide');
	isStacked = $derived(this.transitionType === 'fade' || this.transitionType === 'cards');
	trackGap = $state(0);
	trackSize: number = $state(0);
	visibleTrackSize: number = $state(0);
	slideSizes: number[] = $state([]);
	slideOffsets: number[] = $state([]);
	visibleSlideIndexes: readonly number[] = $state.raw(Object.freeze([]));
	slideElementsInView = $derived(
		Object.freeze(this.visibleSlideIndexes.map((index) => this.slides[index]).filter(Boolean))
	);
	measuredSlides: readonly HTMLLIElement[] | null = $state.raw(null);
	isReady = $derived.by(
		() =>
			!!this.ref &&
			!!this.track &&
			this.visibleTrackSize > 0 &&
			this.slideCount > 0 &&
			this.measuredSlides === this.slides &&
			this.slideOffsets.length === this.slideCount
	);
	alignmentRatio: number = $derived(
		this.props.align === 'center' ? 0.5 : this.props.align === 'end' ? 1 : 0
	);
	maxScroll: number = $derived.by(() => {
		const last = this.slideOffsets.length - 1;
		if (last < 0) return 0;
		const end = this.slideOffsets[last] + (this.slideSizes[last] ?? 0);
		return Math.max(end - this.visibleTrackSize, this.slideOffsets[0]);
	});

	/* Current and previous slides */
	currentAbsoluteIndex: number = $state(0);
	committedIndex: number = $derived(this.wrapIndex(this.currentAbsoluteIndex));
	// A drag preview can cross loop boundaries without changing the snap target or track offset.
	private dragIndex: number | null = $state(null);
	currentSlideIndex: number = $derived(
		this.dragIndex === null ? this.committedIndex : this.wrapIndex(this.dragIndex)
	);
	currentSlide: HTMLLIElement | null = $derived.by(
		() => this.slides[this.currentSlideIndex] ?? null
	);
	previousSlideIndex: number | null = $state(null);
	previousSlide: HTMLLIElement | null = $state(null);
	private wrapIndex(index: number) {
		const count = this.slideCount;
		return count ? ((index % count) + count) % count : 0;
	}

	/* Navigation controls */
	prevArrow: 'up' | 'left' | 'right' = $derived(
		this.isVertical ? 'up' : this.isRTL ? 'right' : 'left'
	);
	nextArrow: 'down' | 'left' | 'right' = $derived(
		this.isVertical ? 'down' : this.isRTL ? 'left' : 'right'
	);

	/* Navigation limits */
	lastIndex: number = $derived.by(() => {
		const finalSlideIndex = Math.max(this.slideCount - 1, 0);
		if (this.alignmentRatio) return finalSlideIndex;
		// Layout offsets and sizes round independently at fractional pixels.
		const index = this.slideOffsets.findIndex((offset) => offset >= this.maxScroll - 1);
		return index === -1 ? finalSlideIndex : index;
	});
	isLoopEnabled: boolean = $derived.by(() => {
		const { slideOffsets: offsets, trackSize } = this;
		if (this.props.loop !== true || !trackSize || !offsets.length) return false;
		if (this.isStacked) return this.slideCount > 1;
		const maxSlot = Math.max(
			...offsets.map((offset, i) => (offsets[i + 1] ?? offsets[0] + trackSize) - offset)
		);
		return trackSize - this.visibleTrackSize >= 2 * maxSlot - 1;
	});
	isRewindEnabled: boolean = $derived(this.props.loop === 'rewind' && this.lastIndex >= 1);
	lastNavigableIndex = $derived(this.isLoopEnabled ? this.slideCount - 1 : this.lastIndex);
	pageOffsets: number[] = $derived.by(() =>
		this.slideOffsets
			.slice(0, this.isLoopEnabled ? undefined : this.lastIndex + 1)
			.map((offset, index) => {
				if (this.alignmentRatio)
					return offset - (this.visibleTrackSize - this.slideSizes[index]) * this.alignmentRatio;
				return this.isLoopEnabled ? offset : Math.min(offset, this.maxScroll);
			})
	);
	isDraggable: boolean = $derived(!!this.props.draggable && this.pageOffsets.length > 1);
	canGoToPrev: boolean = $derived(
		this.isLoopEnabled || this.isRewindEnabled || this.currentSlideIndex > 0
	);
	canGoToNext: boolean = $derived(
		this.isLoopEnabled || this.isRewindEnabled || this.currentSlideIndex < this.lastIndex
	);

	/* Track positioning */
	trackPosition: number = $state(0);
	// Page offsets increase from the top or inline start.
	directionStep: number = $derived(this.isRTL && !this.isVertical ? -1 : 1);
	// Start of the committed slide sequence, in whole cycles from the origin.
	trackOffset: number = $derived(
		this.slideCount ? Math.floor(this.currentAbsoluteIndex / this.slideCount) * this.trackSize : 0
	);
	targetOffset: number = $derived(this.trackOffset + (this.pageOffsets[this.committedIndex] ?? 0));
	displayPosition = $derived.by(() =>
		this.isDragging ? this.trackPosition : this.targetOffset + this.scrollOffset
	);
	renderedPosition = $derived(
		this.motionState === 'snapping' ? this.trackPosition : this.displayPosition
	);
	windowStart: number = $derived.by(() => {
		const { slideOffsets: offsets, trackSize } = this;
		const count = this.slideCount;
		if (!count || !trackSize || !offsets.length) return 0;
		const base = offsets[0];
		if (!this.isLoopEnabled) return this.trackOffset + base;
		const scrolling = this.usesScrollPosition;
		const position = scrolling ? this.displayPosition : this.trackPosition;
		if (!scrolling && this.targetOffset < position)
			return position + this.visibleTrackSize - trackSize;
		const windowOffset = Math.floor((position - base) / trackSize) * trackSize;
		let start = base;
		for (const offset of offsets) if (offset <= position - windowOffset + 0.01) start = offset;
		return windowOffset + start;
	});

	/* Slide navigation */
	private updateDirection(index: number) {
		// Compare before wrapping so a step across a loop boundary keeps its direction.
		const previous = this.dragIndex ?? this.committedIndex;
		if (index !== previous) this.direction = index > previous ? 'forward' : 'backward';
	}
	previewDrag(index: number) {
		this.updateDirection(index);
		this.dragIndex = index;
	}
	goTo(index: number) {
		this.updateDirection(index);
		const from = this.displayPosition;
		if (this.usesScrollPosition) this.trackPosition = from;
		this.scrollFraction = 0;
		this.dragIndex = null;
		this.currentAbsoluteIndex += index - this.committedIndex;
		if (Math.abs(this.targetOffset - from) >= 0.5) this.motionState = 'snapping';
		else if (this.isDragging) this.motionState = 'idle';
	}
	goToPrev() {
		if (!this.canGoToPrev) return;
		if (this.isLoopEnabled || this.currentSlideIndex > 0) this.goTo(this.currentSlideIndex - 1);
		else this.goTo(this.lastIndex);
	}
	goToNext() {
		if (!this.canGoToNext) return;
		if (this.isLoopEnabled || this.currentSlideIndex < this.lastIndex)
			this.goTo(this.currentSlideIndex + 1);
		else this.goTo(0);
	}

	/* Pagination */
	pageCount = $derived.by(() => (this.slideCount ? this.lastNavigableIndex + 1 : 0));
	currentPage = $derived(Math.min(this.currentSlideIndex + 1, this.pageCount));
	pageProgress = $derived(this.pageCount ? this.currentPage / this.pageCount : 0);
	position = $derived.by(() => {
		const position = this.renderedPosition - this.trackOffset;
		if (!this.isLoopEnabled) return position;
		const start = this.pageOffsets[0];
		const distance = (position - start) % this.trackSize;
		return start + (distance < 0 ? distance + this.trackSize : distance);
	});
	progress = $derived.by(() => {
		const offsets = this.pageOffsets;
		if (offsets.length < 2) return 0;
		const distance = this.position - offsets[0];
		if (this.isLoopEnabled) return distance / this.trackSize;
		const range = offsets.at(-1)! - offsets[0];
		return range > 0 ? Math.max(0, Math.min(1, distance / range)) : 0;
	});

	/* Autoplay */
	continuousAutoplay = $derived.by(() => {
		const { autoplay } = this.props;
		return typeof autoplay === 'object' && autoplay.mode === 'continuous' ? autoplay : null;
	});
	canAutoplay = $derived.by(() => {
		if (!this.continuousAutoplay) return this.canGoToNext;
		if (this.isLoopEnabled) return true;
		const position = this.pageOffsets[this.committedIndex] + this.scrollOffset;
		return this.continuousAutoplay.direction === 'backward'
			? position > this.pageOffsets[0]
			: position < this.pageOffsets.at(-1)!;
	});
	autoplayTimer = $state.raw<{ position: number; start: number; delay: number } | null>(null);
	isStopped: boolean = $state(false);
	ignoreHover = $state(false);
	ignoreFocus = $state(false);
	autoplayMode = $derived(
		this.props.autoplay
			? this.continuousAutoplay
				? ('continuous' as const)
				: ('interval' as const)
			: null
	);
	autoplayDelay = $derived.by(() => {
		const { autoplay } = this.props;
		if (!autoplay || (typeof autoplay === 'object' && autoplay.mode === 'continuous')) return null;
		return autoplay === true ? 4000 : (autoplay.delay ?? 4000);
	});
	isAutoplayPausedUntilResume: boolean = $state(false);
	isPaused: boolean = $derived.by(() => {
		if (this.isDragging || this.isAutoplayPausedUntilResume) return true;
		const { autoplay } = this.props;
		if (typeof autoplay !== 'object') return false;
		return !!(
			(autoplay.pauseOnHover && this.isHovered && !this.ignoreHover) ||
			(autoplay.pauseOnFocus && this.isFocused && !this.ignoreFocus) ||
			(autoplay.pauseOnVisibilityChange && !this.isDocumentInView)
		);
	});
	autoplayState: CarouselAPI['autoplay']['state'] = $derived.by(() => {
		if (!this.props.autoplay || this.isStopped || this.pageOffsets.length < 2) return 'stopped';
		// Previewing the last slide during a drag only pauses autoplay.
		if (!this.isDragging && !this.canAutoplay) return 'stopped';
		return this.isPaused ? 'paused' : 'playing';
	});
	isPlaying: boolean = $derived(this.autoplayState === 'playing');

	/* Continuous scrolling */
	usesScrollPosition = $derived(
		!!this.continuousAutoplay && !this.isDragging && this.motionState !== 'snapping'
	);
	// Keep the signed fraction between pages so a resize preserves the paused position.
	scrollFraction = $state(0);
	private scrollOffset = $derived(
		this.continuousAutoplay && this.scrollFraction ? getScrollOffset(this, this.scrollFraction) : 0
	);

	advanceScroll(delta: number) {
		const { index, fraction } = getScrollPosition(this, this.scrollOffset + delta);
		if (index !== this.committedIndex) this.direction = delta > 0 ? 'forward' : 'backward';
		this.currentAbsoluteIndex = index;
		this.scrollFraction = fraction;
	}
}

const KEY = Symbol('Carousel.RootState');

export function setCarouselRootState() {
	return setContext(KEY, new CarouselRootState());
}

export function getCarouselRootState() {
	return getContext<ReturnType<typeof setCarouselRootState>>(KEY);
}
