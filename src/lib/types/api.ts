/** Overrides for a single programmatic move. Omitted values use the carousel defaults. */
export interface NavigationOptions {
	/** Set to false to jump immediately, even when a duration is set. */
	animate?: boolean;
	/** Transition duration in milliseconds. Zero skips the animation. */
	duration?: number;
	/** CSS transition timing function for this move. */
	easing?: string;
	/** Announce the new slide to screen readers when the move settles. Defaults to true. */
	announce?: boolean;
}

/**
 * Reactive state and controls exposed by `bind:api` on `Carousel.Root`.
 * Navigation methods return true when a move is accepted. Use `onsnap` to detect completion.
 */
export interface CarouselAPI {
	// Lifecycle
	/** Whether the track has a positive width and measurements for the current slides. */
	readonly isReady: boolean;

	// Slides
	/** All registered slide elements in index order. */
	readonly slides: readonly HTMLLIElement[];
	/** Number of registered slides, including those outside the viewport. */
	readonly slidesCount: number;
	/** The active slide element, or null when there is no active slide. */
	readonly activeSlide: HTMLLIElement | null;
	/** Zero-based active slide index, including drag previews when enabled. */
	readonly activeSlideIndex: number;
	/** Slide element active before the latest index change, or null before the first change. */
	readonly previousSlide: HTMLLIElement | null;
	/** The last active slide index, or null before the first change. */
	readonly previousSlideIndex: number | null;
	/** Indices of slides at least 1% visible in the track. Updates asynchronously. */
	readonly visibleSlideIndices: readonly number[];

	// Pagination
	/** Number of reachable positions. This can be less than `slidesCount` when multiple slides fit. */
	readonly pageCount: number;
	/** One-based page number divided by `pageCount`, or zero until ready. */
	readonly paginationProgress: number;

	// Measurements
	/** Width of each slide in CSS pixels, in slide index order. */
	readonly slideSizes: readonly number[];
	/** Inline-start offset of each slide in CSS pixels, in slide index order. */
	readonly slideOffsets: readonly number[];
	/** Track offsets in CSS pixels for each reachable page, in page order. */
	readonly pageOffsets: readonly number[];
	/** Width of the visible track in CSS pixels. */
	readonly viewportWidth: number;
	/** Width of one full sequence of slides in CSS pixels, including the trailing gap. */
	readonly cycleWidth: number;

	// Navigation
	/** Direction of the most recent index change, including drag previews. Initially forward. */
	readonly navigationDirection: 'forward' | 'backward';
	/** Current phase of the pointer gesture or transition to a page. */
	readonly motionState: 'idle' | 'drag-starting' | 'dragging' | 'snapping';
	/** Whether a drag gesture is in progress, including the press before the drag threshold. */
	readonly isDragging: boolean;
	/** Whether continuous looping is configured and the measured slides allow it. */
	readonly isLoopEnabled: boolean;
	/** Whether rewind is configured and there are at least two reachable pages. */
	readonly isRewindEnabled: boolean;
	/** Whether the track's resolved reading direction is right-to-left. */
	readonly isRTL: boolean;

	/** Move to a zero-based slide index. Indices wrap in continuous loop mode and clamp otherwise. */
	goTo(index: number, options?: NavigationOptions): boolean;
	/** Move to the first slide. */
	goToFirst(options?: NavigationOptions): boolean;
	/** Whether a move to the previous page is currently available. */
	readonly canGoToPrev: boolean;
	/** Move back one page, crossing the boundary when looping or rewinding is enabled. */
	goToPrev(options?: NavigationOptions): boolean;
	/** Whether a move to the next page is currently available. */
	readonly canGoToNext: boolean;
	/** Move forward one page, crossing the boundary when looping or rewinding is enabled. */
	goToNext(options?: NavigationOptions): boolean;
	/** Move to the last reachable page, which may start before the final slide. */
	goToLast(options?: NavigationOptions): boolean;

	// Autoplay
	/** Effective playback state, including temporary pauses from hover, dragging or a hidden page. */
	readonly autoplayState: 'stopped' | 'playing' | 'paused';
	/** Whether autoplay is configured, even when paused or stopped. */
	readonly isAutoplayEnabled: boolean;
	/** Whether a pause action, keyboard focus or reduced motion requires an explicit resume. */
	readonly isAutoplayPersistentlyPaused: boolean;

	/** Pause until explicitly resumed. Pass the click event to preserve the input source. */
	pauseAutoplay(event?: MouseEvent): void;
	/** Resume playback, restarting at the first slide if needed. Pass the click event to preserve the input source. */
	resumeAutoplay(event?: MouseEvent): void;
}
