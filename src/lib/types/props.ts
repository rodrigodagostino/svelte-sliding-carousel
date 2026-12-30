import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import type {
	CarouselAPI,
	CarouselAnnouncements,
	MountedEvent,
	DragStartEvent,
	DragEvent,
	ReleaseEvent,
	ChangeEvent,
	SnapEvent,
	AutoplayStartEvent,
	AutoplayPauseEvent,
	AutoplayResumeEvent,
	AutoplayStopEvent,
	CarouselModule,
	DestroyedEvent,
} from './index.js';

export interface DragOptions {
	/** Movement along the carousel axis (in pixels) needed to start dragging. Default: `4`. */
	startThreshold?: number;
	/** Fraction of the distance to the next snap point in either direction, before velocity adjustment (0–1). Default: `0.5`. */
	snapThreshold?: number;
	/** Updates the current slide and pagination during dragging or on release. Default: `'release'`. */
	updateCurrentSlideIndex?: 'drag' | 'release';
	/** Maximum stretch beyond either edge (in pixels). Smaller values increase resistance. Set to `0` for a hard stop. Default: `120`. */
	maxOverdrag?: number;
	/** Multiplier for release velocity. Set to `0` for distance-only snapping. Default: `1`. */
	velocitySensitivity?: number;
}

export interface WheelOptions {
	/** Dominant wheel axis to accept. Defaults to the carousel axis. */
	axis?: 'x' | 'y' | 'both';
	/** Accumulated movement in normalized pixels needed to navigate. Default: `40`. */
	threshold?: number;
	/** Allows native scrolling past either end of the track. Default: `true`. */
	releaseOnEdges?: boolean;
	/** Reverses the navigation direction. Default: `false`. */
	invert?: boolean;
}

export interface AccessibleTextProps {
	/** Accessible name when no label is referenced. */
	'aria-label'?: string;
	/** Space-separated IDs of elements that name the component. Takes precedence over `aria-label`. */
	'aria-labelledby'?: string;
	/** Supplementary plain-text description. */
	'aria-description'?: string;
	/** Space-separated IDs of elements that describe the component. Takes precedence over `aria-description`. */
	'aria-describedby'?: string;
}

export type AutoplayOptions = {
	/** Pauses while the pointer is over the carousel. Default: `true`. */
	pauseOnHover?: boolean;
	/** Pauses on keyboard focus until autoplay is explicitly resumed. Default: `true`. */
	pauseOnFocus?: boolean;
	/** Pauses while the page is hidden. Default: `true`. */
	pauseOnVisibilityChange?: boolean;
} & (
	| {
			mode?: 'interval';
			/** Time between slides (in milliseconds). Default: `4000`. */
			delay?: number;
			/** Stops autoplay when it reaches the last slide. Default: `false`. */
			stopOnLastSlide?: boolean;
	  }
	| {
			mode: 'continuous';
			/** Positive speed in pixels per second. Default: `40`. */
			speed?: number;
			/** Direction along the carousel axis. Default: `'forward'`. */
			direction?: 'forward' | 'backward';
	  }
);

export interface CarouselRootProps extends AccessibleTextProps {
	/** Reference to the carousel element. `[$bindable]` */
	ref?: HTMLDivElement | null;
	/** Reactive controls and measurements. Bind with `bind:api`. */
	api?: CarouselAPI | null;
	/** If `true`, enables continuous looping when there are enough slides. If `rewind`, moves the track back to the opposite end when navigating past either end. Default: `false`. */
	loop?: boolean | 'rewind';
	/** Number of slides visible at once (positive integer). `'auto'` lets each slide define its own size. Default: `1`. */
	slidesPerView?: number | 'auto';
	/** Separation between slides (numbers as pixels, strings as any CSS length). Default: `undefined`. */
	gap?: number;
	/** Where the current slide snaps within the viewport. Default: `'start'`. */
	align?: 'start' | 'center' | 'end';
	/** Slide layout and movement axis. Vertical tracks need a CSS height. Default: `'horizontal'`. */
	orientation?: 'horizontal' | 'vertical';
	/** Reading direction. Default: inherited from the parent element. */
	dir?: 'ltr' | 'rtl' | 'auto';
	/** Controls the slide animation played when the track moves to another slide. Omitted fields fall back to their defaults. */
	transition?: {
		/** Visual effect. Fade and cards stack one page at a time. Coverflow centers the slides by default. Default: 'slide'. */
		type?: 'slide' | 'fade' | 'coverflow' | 'cards';
		/** Time the carousel takes to move to the target position (in milliseconds). Assign it a value of `0` to disable the animation and jump instantly. Default: `520`. */
		duration?: number;
		/** Rate at which the transition progresses over the duration. Accepts any value valid for the CSS `transition-timing-function` property. Default: `cubic-bezier(0.32, 0.72, 0, 1)`. */
		easing?:
			| 'ease'
			| 'ease-in'
			| 'ease-out'
			| 'ease-in-out'
			| 'linear'
			| 'step-start'
			| 'step-end'
			| string;
	};
	/** Enables dragging with a mouse, touch or pen. Omitted options fall back to their defaults. Default: `true`. */
	draggable?: boolean | DragOptions;
	/** Advances slides automatically. Omitted options fall back to their defaults. Starts paused when the user prefers reduced motion. Default: `false`. */
	autoplay?: boolean | AutoplayOptions;
	/** Enables wheel and trackpad navigation. Omitted options fall back to their defaults. Default: `false`. */
	wheel?: boolean | WheelOptions;
	/** Optional features installed for this root. Keep instances stable when editing options. */
	modules?: readonly CarouselModule[];
	/** Screen reader announcements for manual and explicit API navigation. Default: built-in slide announcement. */
	announcements?: CarouselAnnouncements;
	/** Use `'region'` to make the carousel a landmark. Default: `'group'`. */
	role?: 'group' | 'region';
	/** IDs of elements containing extended or structured information. */
	'aria-details'?: string;
	/** Localized role description. Default: `'carousel'`. */
	'aria-roledescription'?: string;
	/** Content to be rendered inside the carousel. */
	children?: Snippet;
	/** Callback fired when the carousel is mounted. Default: `undefined`. */
	onmounted?: (event: MountedEvent) => void;
	/** Callback fired when a pointer presses the draggable track, before the drag threshold. Default: `undefined`. */
	ondragstart?: (event: DragStartEvent) => void;
	/** Callback fired when the pointer moves the track after reaching the drag threshold (fires once per animation frame). Default: `undefined`. */
	ondrag?: (event: DragEvent) => void;
	/** Callback fired when the pointer releases the track or the interaction is canceled. Default: `undefined`. */
	onrelease?: (event: ReleaseEvent) => void;
	/** Callback fired whenever the current slide index changes, including drag previews and reversals. Default: `undefined`. */
	onchange?: (event: ChangeEvent) => void;
	/** Callback fired when the track settles, including a snap back to the same slide. Default: `undefined`. */
	onsnap?: (event: SnapEvent) => void;
	/** Callback fired when autoplay starts advancing slides. Default: `undefined`. */
	onautoplaystart?: (event: AutoplayStartEvent) => void;
	/** Callback fired when autoplay pauses. Default: `undefined`. */
	onautoplaypause?: (event: AutoplayPauseEvent) => void;
	/** Callback fired when autoplay resumes after a pause. Default: `undefined`. */
	onautoplayresume?: (event: AutoplayResumeEvent) => void;
	/** Callback fired when autoplay is disabled or can no longer advance. Default: `undefined`. */
	onautoplaystop?: (event: AutoplayStopEvent) => void;
	/** Callback fired when the carousel is destroyed. Default: `undefined`. */
	ondestroyed?: (event: DestroyedEvent) => void;
}

export interface CarouselTrackProps {
	/** Reference to the track element. `[$bindable]` Default: `null`. */
	ref?: HTMLDivElement | null;
	/** Content to be rendered inside the track. Default: no content. */
	children?: Snippet;
}

export interface CarouselSlideProps extends AccessibleTextProps {
	/** Reference to the slide element. `[$bindable]` Default: `null`. */
	ref?: HTMLLIElement | null;
	/** Unique identifier for each slide. */
	id: string;
	/** Zero-based position of the slide in the carousel. */
	index: number;
	/** IDs of elements containing extended or structured information. */
	'aria-details'?: string;
	/** Localized role description. Default: `'slide'`. */
	'aria-roledescription'?: string;
	/** Content to be rendered inside the slide. Default: no content. */
	children?: Snippet;
}

export interface CarouselButtonProps extends Omit<HTMLButtonAttributes, 'type' | 'aria-disabled'> {
	/** Reference to the button element. `[$bindable]` Default: `null`. */
	ref?: HTMLButtonElement | null;
	/** Supplementary plain-text description. */
	'aria-description'?: string | null;
	/** Content to be rendered inside the navigation button. Default: the corresponding chevron icon. For custom icon-only content, supply `aria-label` or `aria-labelledby`. */
	children?: Snippet;
}

export interface CarouselPaginationProps extends AccessibleTextProps {
	/** Reference to the pagination list. `[$bindable]` Default: `null`. */
	ref?: HTMLUListElement | null;
	/** Maximum number of visible dots (positive integer). The current page stays visible. Default: all pages. */
	maxDots?: number;
	/** Render one `Carousel.PaginationDot` per visible page. */
	dot?: Snippet<[CarouselPaginationDotContext]>;
}

export interface CarouselPaginationDotContext {
	/** HTML ID of the slide at this page. */
	id: string;
	/** Zero-based page index, independent of the visible dot range. */
	index: number;
	/** Whether this page is current. */
	isCurrent: boolean;
	/** Total number of navigable pages. */
	pageCount: number;
	/** Total number of slides. */
	slideCount: number;
}

export interface CarouselPaginationDotProps extends Omit<
	CarouselButtonProps,
	'aria-current' | 'disabled' | 'tabindex' | 'children'
> {
	/** Custom content in place of the default dot. */
	children?: Snippet;
}

export interface CarouselIconProps {
	/** Name of the icon to display. */
	name:
		| 'chevron-left'
		| 'chevron-right'
		| 'chevron-up'
		| 'chevron-down'
		| 'chevrons-left'
		| 'chevrons-right'
		| 'chevrons-up'
		| 'chevrons-down';
}
