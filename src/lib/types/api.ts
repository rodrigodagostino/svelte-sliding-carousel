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

interface CarouselRootAPI {
	/** Whether the track has a positive size and measurements for the current slides. */
	readonly isReady: boolean;
	/** Whether the track's resolved reading direction is right-to-left. */
	readonly isRTL: boolean;
}

interface CarouselTrackAPI {
	/** Size of one full sequence along the carousel axis in CSS pixels, including the trailing gap. */
	readonly size: number;
	/** Visible width or height of the track in CSS pixels. */
	readonly sizeInView: number;
	/** Track position between the first and last page (0–1). Wraps once per loop. Zero without travel. */
	readonly progress: number;
}

interface CarouselSlidesAPI {
	/** All registered slide elements in index order. */
	readonly elements: readonly HTMLLIElement[];
	/** Number of registered slides, including those outside the viewport. */
	readonly count: number;
	/** Slide widths or heights in CSS pixels, in slide index order. */
	readonly sizes: readonly number[];
	/** Offset from the top or inline start in CSS pixels. Stacked slides are spaced one logical viewport apart. */
	readonly offsets: readonly number[];
	/** Indices of slides at least 1% visible, or just the current index for fade and cards. Updates asynchronously. */
	readonly indexesInView: readonly number[];
	/** The current slide. */
	readonly current: {
		/** Zero-based index of the current slide, including drag previews when enabled. */
		readonly index: number;
		/** The current slide element, or null when there are no slides. */
		readonly element: HTMLLIElement | null;
	};
	/** The previous slide. */
	readonly previous: {
		/** The previous slide index, or null before the first change. */
		readonly index: number | null;
		/** Slide element before the latest index change, or null before the first change. */
		readonly element: HTMLLIElement | null;
	};
}

interface CarouselPagesAPI {
	/** One-based page number, or zero until the carousel is ready. */
	readonly current: number;
	/** Number of reachable positions. This can be less than `slides.count` when multiple slides fit. */
	readonly count: number;
	/** Track offsets in CSS pixels for each reachable page, in page order. */
	readonly offsets: readonly number[];
	/** `pages.current` divided by `pages.count`, or zero until ready. */
	readonly progress: number;
}

interface CarouselMotionAPI {
	/** Current phase of dragging, snapping or continuous scrolling. */
	readonly state: 'idle' | 'drag-starting' | 'dragging' | 'snapping' | 'scrolling';
	/** Direction of the most recent index change, including drag previews. Initially forward. */
	readonly direction: 'forward' | 'backward';
	/** Whether a drag gesture is in progress, including the press before the drag threshold. */
	readonly isDragging: boolean;
}

interface CarouselNavigationAPI {
	/** Effective loop behavior for the measured layout. */
	readonly loop: boolean | 'rewind';
	/** Whether a move to the previous page is currently available. */
	readonly canGoToPrev: boolean;
	/** Whether a move to the next page is currently available. */
	readonly canGoToNext: boolean;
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
}

interface CarouselAutoplayAPI {
	/** Effective playback state, including temporary pauses from hover, dragging or a hidden page. */
	readonly state: 'stopped' | 'playing' | 'paused';
	/** Whether autoplay is configured, even when paused or stopped. */
	readonly isEnabled: boolean;
	/** Whether a pause action, keyboard focus or reduced motion requires an explicit resume. */
	readonly isPausedUntilResume: boolean;
	/** Elapsed fraction of the delay before the next page (0–1). Zero in continuous mode or while paused or stopped. */
	readonly delayProgress: number;
	/** Pause until explicitly resumed. Pass the click event to preserve the input source. */
	pause(event?: MouseEvent): void;
	/** Resume playback, restarting from the opposite end if needed. Pass the click event to preserve the input source. */
	resume(event?: MouseEvent): void;
}

/**
 * Reactive state and controls exposed by `bind:api` on `Carousel.Root`.
 * Navigation methods return true when a move is accepted. Use `onsnap` to detect completion.
 */
export interface CarouselAPI {
	/** The carousel as a whole. */
	readonly root: CarouselRootAPI;
	/** Geometry and physical position. */
	readonly track: CarouselTrackAPI;
	/** Registered slides and their selection. */
	readonly slides: CarouselSlidesAPI;
	/** Reachable positions and pagination. */
	readonly pages: CarouselPagesAPI;
	/** Movement and interaction state. */
	readonly motion: CarouselMotionAPI;
	/** Movement capabilities and commands. */
	readonly navigation: CarouselNavigationAPI;
	/** Automatic playback and its controls. */
	readonly autoplay: CarouselAutoplayAPI;
}
