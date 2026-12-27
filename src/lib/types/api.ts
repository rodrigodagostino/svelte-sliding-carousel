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
	/* Configuration and slide registration */
	/** All registered slide elements in index order. */
	readonly slides: readonly HTMLLIElement[];
	/** Number of registered slides, including those outside the viewport. */
	readonly slideCount: number;
	/** Whether the track's resolved reading direction is right-to-left. */
	readonly isRTL: boolean;

	/* Interaction */
	/** Current phase of dragging, snapping or continuous scrolling. */
	readonly motionState: 'idle' | 'drag-starting' | 'dragging' | 'snapping' | 'scrolling';
	/** Direction of the most recent index change, including drag previews. Initially forward. */
	readonly direction: 'forward' | 'backward';
	/** Whether a drag gesture is in progress, including the press before the drag threshold. */
	readonly isDragging: boolean;

	/* Track and slide geometry */
	/** Size of one full sequence along the carousel axis in CSS pixels, including the trailing gap. */
	readonly trackSize: number;
	/** Visible width or height of the track in CSS pixels. */
	readonly visibleTrackSize: number;
	/** Slide widths or heights in CSS pixels, in slide index order. */
	readonly slideSizes: readonly number[];
	/** Offset from the top or inline start in CSS pixels. Stacked slides are spaced one logical viewport apart. */
	readonly slideOffsets: readonly number[];
	/** Indices of slides at least 1% visible, or just the current index for fade and cards. Updates asynchronously. */
	readonly visibleSlideIndexes: readonly number[];
	/** Whether the track has a positive size and measurements for the current slides. */
	readonly isReady: boolean;

	/* Current and previous slides */
	/** Zero-based index of the current slide, including drag previews when enabled. */
	readonly currentSlideIndex: number;
	/** The current slide element, or null when there are no slides. */
	readonly currentSlide: HTMLLIElement | null;
	/** The previous slide index, or null before the first change. */
	readonly previousSlideIndex: number | null;
	/** Slide element before the latest index change, or null before the first change. */
	readonly previousSlide: HTMLLIElement | null;

	/* Navigation limits */
	/** Whether continuous looping is configured and the measured slides allow it. */
	readonly isLoopEnabled: boolean;
	/** Whether rewind is configured and there are at least two reachable pages. */
	readonly isRewindEnabled: boolean;
	/** Track offsets in CSS pixels for each reachable page, in page order. */
	readonly pageOffsets: readonly number[];
	/** Whether a move to the previous page is currently available. */
	readonly canGoToPrev: boolean;
	/** Whether a move to the next page is currently available. */
	readonly canGoToNext: boolean;

	/* Slide navigation */
	/** Move to a zero-based slide index. Indices wrap in continuous loop mode and clamp otherwise. */
	goTo(index: number, options?: NavigationOptions): boolean;
	/** Move to the first slide. */
	goToFirst(options?: NavigationOptions): boolean;
	/** Move back one page, crossing the boundary when looping or rewinding is enabled. */
	goToPrev(options?: NavigationOptions): boolean;
	/** Move forward one page, crossing the boundary when looping or rewinding is enabled. */
	goToNext(options?: NavigationOptions): boolean;
	/** Move to the last reachable page, which may start before the final slide. */
	goToLast(options?: NavigationOptions): boolean;

	/* Pagination */
	/** Number of reachable positions. This can be less than `slideCount` when multiple slides fit. */
	readonly pageCount: number;
	/** One-based page number, or zero until the carousel is ready. */
	readonly currentPage: number;
	/** `currentPage` divided by `pageCount`, or zero until ready. */
	readonly pageProgress: number;
	/** Track position between the first and last page (0–1). Wraps once per loop. Zero without travel. */
	readonly progress: number;

	/* Autoplay */
	/** Whether autoplay is configured, even when paused or stopped. */
	readonly isAutoplayEnabled: boolean;
	/** Whether a pause action, keyboard focus or reduced motion requires an explicit resume. */
	readonly isAutoplayPausedUntilResume: boolean;
	/** Effective playback state, including temporary pauses from hover, dragging or a hidden page. */
	readonly autoplayState: 'stopped' | 'playing' | 'paused';
	/** Elapsed fraction of the delay before the next page (0–1). Zero in continuous mode or while paused or stopped. */
	readonly autoplayDelayProgress: number;
	/** Pause until explicitly resumed. Pass the click event to preserve the input source. */
	pauseAutoplay(event?: MouseEvent): void;
	/** Resume playback, restarting from the opposite end if needed. Pass the click event to preserve the input source. */
	resumeAutoplay(event?: MouseEvent): void;
}
