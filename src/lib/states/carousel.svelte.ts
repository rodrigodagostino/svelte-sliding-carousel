import { SvelteMap } from 'svelte/reactivity';
import { getContext, setContext } from 'svelte';
import type { CarouselAPI, CarouselRootProps as RootProps } from '$lib/types/index.js';

class CarouselRootState {
	ref: HTMLDivElement | null = $state(null);
	props: RootProps = $state({});
	motionState: CarouselAPI['motionState'] = $state('idle');
	track: HTMLDivElement | null = $state(null);
	trackInner: HTMLUListElement | null = $state(null);
	transitionOverride: RootProps['transition'] = $state.raw(undefined);
	trackPosition: number = $state(0);
	slideIndices = new SvelteMap<HTMLLIElement, number>();
	visibleSlideIndices: readonly number[] = $state.raw(Object.freeze([]));
	slides = $derived(
		Object.freeze([...this.slideIndices].sort((a, b) => a[1] - b[1]).map(([slide]) => slide))
	);
	measuredSlides: readonly HTMLLIElement[] | null = $state.raw(null);
	slideWidths: number[] = $state([]);
	slideOffsets: number[] = $state([]);
	pointerId: number | undefined;
	viewportWidth: number = $state(0);
	totalWidth: number = $state(0);
	alignmentRatio: number = $derived(
		this.props.align === 'center' ? 0.5 : this.props.align === 'end' ? 1 : 0
	);
	maxScroll: number = $derived.by(() => {
		const last = this.slideOffsets.length - 1;
		if (last < 0) return 0;
		const end = this.slideOffsets[last] + (this.slideWidths[last] ?? 0);
		return Math.max(end - this.viewportWidth, this.slideOffsets[0]);
	});

	previousSlide: HTMLLIElement | null = $state(null);
	previousIndex: number | null = $state(null);
	activeAbsoluteIndex: number = $state(0);
	navigationDirection: 'forward' | 'backward' = $state('forward');
	// A drag preview can cross loop boundaries without changing the snap target or cycle.
	private dragIndex: number | null = $state(null);
	committedIndex: number = $derived(this.wrapIndex(this.activeAbsoluteIndex));
	activeIndex: number = $derived(
		this.dragIndex === null ? this.committedIndex : this.wrapIndex(this.dragIndex)
	);
	isRTL: boolean = $state(false);
	// Snap offsets increase from the inline start in both directions.
	directionStep: number = $derived(this.isRTL ? -1 : 1);

	private wrapIndex(index: number) {
		const count = this.slides.length;
		return count ? ((index % count) + count) % count : 0;
	}

	lastIndex: number = $derived.by(() => {
		const finalSlideIndex = Math.max(this.slides.length - 1, 0);
		if (this.alignmentRatio) return finalSlideIndex;
		// offsetLeft and offsetWidth round independently, especially at half-pixel widths.
		const index = this.slideOffsets.findIndex((offset) => offset >= this.maxScroll - 1);
		return index === -1 ? finalSlideIndex : index;
	});

	isReady = $derived(
		!!this.ref &&
			!!this.track &&
			this.viewportWidth > 0 &&
			this.slides.length > 0 &&
			this.measuredSlides === this.slides &&
			this.slideOffsets.length === this.slides.length
	);
	isDragging: boolean = $derived(
		this.motionState === 'drag-starting' || this.motionState === 'dragging'
	);
	isLooping: boolean = $derived.by(() => {
		const { slideOffsets: offsets, totalWidth } = this;
		if (this.props.loop !== true || !totalWidth || !offsets.length) return false;
		const maxSlot = Math.max(
			...offsets.map((offset, i) => (offsets[i + 1] ?? offsets[0] + totalWidth) - offset)
		);
		return totalWidth - this.viewportWidth >= 2 * maxSlot - 1;
	});
	isRewinding: boolean = $derived(this.props.loop === 'rewind' && this.lastIndex >= 1);

	lastNavigableIndex = $derived(this.isLooping ? this.slides.length - 1 : this.lastIndex);

	cycleOffset: number = $derived(
		this.slides.length
			? Math.floor(this.activeAbsoluteIndex / this.slides.length) * this.totalWidth
			: 0
	);
	snapOffsets: number[] = $derived(
		this.slideOffsets
			.slice(0, this.isLooping ? undefined : this.lastIndex + 1)
			.map((offset, index) => {
				if (this.alignmentRatio)
					return offset - (this.viewportWidth - this.slideWidths[index]) * this.alignmentRatio;
				return this.isLooping ? offset : Math.min(offset, this.maxScroll);
			})
	);
	targetOffset: number = $derived(this.cycleOffset + (this.snapOffsets[this.committedIndex] ?? 0));
	isDraggable: boolean = $derived(!!this.props.draggable && this.snapOffsets.length > 1);

	windowStart: number = $derived.by(() => {
		const { slideOffsets: offsets, totalWidth } = this;
		const count = this.slides.length;
		if (!count || !totalWidth || !offsets.length) return 0;
		const base = offsets[0];
		if (!this.isLooping) return this.cycleOffset + base;
		const position = this.trackPosition;
		if (this.targetOffset < position) return position + this.viewportWidth - totalWidth;
		const cycle = Math.floor((position - base) / totalWidth) * totalWidth;
		let start = base;
		for (const offset of offsets) if (offset <= position - cycle + 0.01) start = offset;
		return cycle + start;
	});

	private updateDirection(index: number) {
		// Compare before wrapping so a step across a loop boundary keeps its direction.
		const previous = this.dragIndex ?? this.committedIndex;
		if (index !== previous) this.navigationDirection = index > previous ? 'forward' : 'backward';
	}

	previewDrag(index: number) {
		this.updateDirection(index);
		this.dragIndex = index;
	}

	goTo(index: number) {
		this.updateDirection(index);
		const from = this.isDragging ? this.trackPosition : this.targetOffset;
		this.dragIndex = null;
		this.activeAbsoluteIndex += index - this.committedIndex;
		if (Math.abs(this.targetOffset - from) >= 0.5) this.motionState = 'snapping';
		else if (this.isDragging) this.motionState = 'idle';
	}

	canGoToPrev: boolean = $derived(this.isLooping || this.isRewinding || this.activeIndex > 0);
	goToPrev() {
		if (!this.canGoToPrev) return;
		if (this.isLooping || this.activeIndex > 0) this.goTo(this.activeIndex - 1);
		else this.goTo(this.lastIndex);
	}

	canGoToNext: boolean = $derived(
		this.isLooping || this.isRewinding || this.activeIndex < this.lastIndex
	);
	goToNext() {
		if (!this.canGoToNext) return;
		if (this.isLooping || this.activeIndex < this.lastIndex) this.goTo(this.activeIndex + 1);
		else this.goTo(0);
	}

	isHovered: boolean = $state(false);
	isFocused: boolean = $state(false);
	isVisible: boolean = $state(true);
	isPausedByUser: boolean = $state(false);
	isPaused: boolean = $derived.by(() => {
		if (this.isDragging || this.isPausedByUser) return true;
		const { autoplay } = this.props;
		if (typeof autoplay !== 'object') return false;
		return !!(
			(autoplay.pauseOnHover && this.isHovered) ||
			(autoplay.pauseOnFocus && this.isFocused) ||
			(autoplay.pauseOnVisibilityChange && !this.isVisible)
		);
	});
	isStopped: boolean = $state(false);
	autoplayState: CarouselAPI['autoplayState'] = $derived.by(() => {
		if (!this.props.autoplay || this.isStopped || this.snapOffsets.length < 2) return 'stopped';
		// Previewing the last slide during a drag only pauses autoplay.
		if (!this.isDragging && !this.canGoToNext) return 'stopped';
		return this.isPaused ? 'paused' : 'playing';
	});
	isPlaying: boolean = $derived(this.autoplayState === 'playing');
}

const KEY = Symbol('Carousel.RootState');

export function setCarouselRootState() {
	return setContext(KEY, new CarouselRootState());
}

export function getCarouselRootState() {
	return getContext<ReturnType<typeof setCarouselRootState>>(KEY);
}
