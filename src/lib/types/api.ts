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
	/** The carousel root element, or null after teardown. */
	readonly element: HTMLDivElement | null;
	/** Whether the track has a positive size and measurements for the current slides. */
	readonly isReady: boolean;
	/** Whether the track's resolved reading direction is right-to-left. */
	readonly isRTL: boolean;
	/** The carousel axis. */
	readonly orientation: 'horizontal' | 'vertical';
	/** Whether the root intersects the browser viewport. Updates asynchronously. */
	readonly isInView: boolean;
	/** Whether the browser reports the document as visible. */
	readonly isDocumentInView: boolean;
	/** Whether the pointer is over the root. */
	readonly isHovered: boolean;
	/** Whether the root or a descendant has focus. */
	readonly isFocused: boolean;
}

interface CarouselTrackAPI {
	/** The outer track viewport, or null when unmounted. */
	readonly element: HTMLDivElement | null;
	/** Size of one full sequence along the carousel axis in CSS pixels, including the trailing gap. */
	readonly size: number;
	/** Visible width or height of the track in CSS pixels. */
	readonly sizeInView: number;
	/** Rendered position in CSS pixels along the logical axis. Includes overdrag and wraps at the first alignment point in a loop. */
	readonly position: number;
	/** Track position between the first and last page (0–1). Wraps once per loop. Zero without travel. */
	readonly progress: number;
	/** First reachable page offset in CSS pixels. */
	readonly minScroll: number;
	/** Last reachable page offset in CSS pixels. */
	readonly maxScroll: number;
	/** Measured gap in CSS pixels. Zero for stacked slides. */
	readonly gap: number;
	/** Resolved slide alignment. */
	readonly align: 'start' | 'center' | 'end';
}

interface CarouselSlidesAPI {
	/** All registered slide elements in index order. */
	readonly elements: readonly HTMLLIElement[];
	/** Frozen array of slides in view, in slide order. */
	readonly elementsInView: readonly HTMLLIElement[];
	/** Number of registered slides, including those outside the viewport. */
	readonly count: number;
	/** Number of slides in view. */
	readonly countInView: number;
	/** Slide widths or heights in CSS pixels, in slide index order. */
	readonly sizes: readonly number[];
	/** Offset from the top or inline start in CSS pixels. Stacked slides are spaced one logical viewport apart. */
	readonly offsets: readonly number[];
	/** Indices of slides at least 1% visible, or just the current index for fade and cards. Updates asynchronously. */
	readonly indexesInView: readonly number[];
	/** The current slide, including drag previews when enabled. */
	readonly current: CarouselSlideAPI<number>;
	/** The slide before the latest index change. */
	readonly previous: CarouselSlideAPI<number | null>;
	/** Return the registered element at a zero-based index, or null. Never wraps or clamps. */
	get(index: number): HTMLLIElement | null;
	/** Return the registered element with this HTML ID, or null. */
	getById(id: string): HTMLLIElement | null;
}

interface CarouselSlideAPI<T extends number | null> {
	/** Zero-based index at selection time. Null before the first change for the previous slide. */
	readonly index: T;
	/** Selected slide element, or null when unavailable. */
	readonly element: HTMLLIElement | null;
	/** HTML ID of the selected slide, or null when unavailable. */
	readonly id: string | null;
	/** Live size in CSS pixels, or zero without a measurement. */
	readonly size: number;
	/** Live offset in CSS pixels, or zero without a measurement. */
	readonly offset: number;
	/** Whether this element is currently in view. */
	readonly isInView: boolean;
}

interface CarouselPagesAPI {
	/** One-based page number, or zero until the carousel is ready. */
	readonly current: number;
	/** Previous one-based page number, or null before the first change. */
	readonly previous: number | null;
	/** Number of reachable positions. This can be less than `slides.count` when multiple slides fit. */
	readonly count: number;
	/** Track offsets in CSS pixels for each reachable page, in page order. */
	readonly offsets: readonly number[];
	/** `pages.current` divided by `pages.count`, or zero until ready. */
	readonly progress: number;
	/** Whether the first page is selected. */
	readonly isFirst: boolean;
	/** Whether the last page is selected. */
	readonly isLast: boolean;
}

interface CarouselMotionAPI {
	/** Current phase of dragging, snapping or continuous scrolling. */
	readonly state: 'idle' | 'drag-starting' | 'dragging' | 'snapping' | 'scrolling';
	/** Direction of the most recent index change, including drag previews. Initially forward. */
	readonly direction: 'forward' | 'backward';
	/** The selected transition type. */
	readonly transition: 'slide' | 'fade' | 'coverflow' | 'cards';
	/** Whether the measured layout and configuration allow dragging. */
	readonly isDraggable: boolean;
	/** Whether a drag gesture is in progress, including the press before the drag threshold. */
	readonly isDragging: boolean;
	/** Whether a snap is in progress, including instant moves until they settle. */
	readonly isTransitioning: boolean;
	/** Whether continuous autoplay is moving the track. */
	readonly isScrolling: boolean;
}

interface CarouselNavigationAPI {
	/** Effective loop behavior for the measured layout. */
	readonly loop: boolean | 'rewind';
	/** Check whether goTo would accept this index without moving. */
	canGoTo(index: number): boolean;
	/** Whether a move to the first page is currently available. */
	readonly canGoToFirst: boolean;
	/** Whether a move to the previous page is currently available. */
	readonly canGoToPrev: boolean;
	/** Whether a move to the next page is currently available. */
	readonly canGoToNext: boolean;
	/** Whether a move to the last page is currently available. */
	readonly canGoToLast: boolean;
	/** Move to a zero-based slide index. Indices wrap in continuous loop mode and clamp otherwise. */
	goTo(index: number, options?: NavigationOptions): boolean;
	/** Move to a registered slide by HTML ID using the same options and clamping as goTo. Unknown IDs return false. */
	goToId(id: string, options?: NavigationOptions): boolean;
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
	/** Configured playback mode, or null when disabled. */
	readonly mode: 'interval' | 'continuous' | null;
	/** Whether autoplay is configured, even when paused or stopped. */
	readonly isEnabled: boolean;
	/** Whether a pause action, keyboard focus or reduced motion requires an explicit resume. */
	readonly isPausedUntilResume: boolean;
	/** Interval delay in milliseconds, or null outside interval mode. */
	readonly delay: number | null;
	/** Elapsed fraction of the delay before the next page (0–1). Zero in continuous mode or while paused or stopped. */
	readonly delayProgress: number;
	/** Pause until explicitly resumed. Pass the click event to preserve the input source. */
	pause(event?: MouseEvent): void;
	/** Resume playback, restarting from the opposite end if needed. Pass the click event to preserve the input source. */
	resume(event?: MouseEvent): void;
	/** Resume stopped or explicitly paused playback. Otherwise pause until resumed, including during temporary pauses. */
	toggle(event?: MouseEvent): void;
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
