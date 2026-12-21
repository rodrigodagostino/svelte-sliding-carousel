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
	DestroyedEvent,
} from './index.js';

export interface DragOptions {
	/** Horizontal movement (in pixels) needed to start dragging. Default: `4`. */
	startThreshold?: number;
	/** Fraction of the distance to the next snap point in either direction, before velocity adjustment (0–1). Default: `0.5`. */
	snapThreshold?: number;
	/** Updates the active slide and pagination during dragging or on release. Default: `'release'`. */
	updateActiveIndex?: 'drag' | 'release';
	/** Maximum stretch beyond either edge (in pixels). Smaller values increase resistance. Set to `0` for a hard stop. Default: `120`. */
	maxOverdrag?: number;
	/** Multiplier for release velocity. Set to `0` for distance-only snapping. Default: `1`. */
	velocitySensitivity?: number;
}

export interface CarouselRootProps {
	/** Reference to the carousel element. `[$bindable]` */
	ref?: HTMLDivElement | null;
	/** Reactive controls and measurements. Bind with `bind:api`. */
	api?: CarouselAPI | null;
	/** Reading direction. Default: inherited from the parent element. */
	dir?: 'ltr' | 'rtl' | 'auto';
	/** If `true`, enables continuous looping when there are enough slides. If `rewind`, moves the track back to the opposite end when navigating past either end. Default: `false`. */
	loop?: boolean | 'rewind';
	/** Enables dragging with a mouse, touch or pen. Omitted options fall back to their defaults. Default: `true`. */
	draggable?: boolean | DragOptions;
	/** Advances slides automatically. Omitted options fall back to their defaults. Starts paused when the user prefers reduced motion. Default: `false`. */
	autoplay?:
		| boolean
		| {
				/** Time between slides (in milliseconds). Default: `4000`. */
				delay?: number;
				/** Pauses while the pointer is over the carousel. Default: `true`. */
				pauseOnHover?: boolean;
				/** Pauses on keyboard focus until autoplay is explicitly resumed. Default: `true`. */
				pauseOnFocus?: boolean;
				/** Pauses while the page is hidden. Default: `true`. */
				pauseOnVisibilityChange?: boolean;
				/** Stops autoplay when it reaches the last slide. Default: `false`. */
				stopOnLastSlide?: boolean;
		  };
	/** Control to be rendered before the slides to pause and resume autoplay. Temporary pauses such as hover do not change `isPaused`. Default: no control. */
	autoplayControl?: Snippet<
		[isPaused: boolean, pause: (e?: MouseEvent) => void, resume: (e?: MouseEvent) => void]
	>;
	/** Number of slides visible at once (positive integer). `'auto'` lets each slide define its own width. Default: `1`. */
	slidesPerView?: number | 'auto';
	/** Where the active slide snaps within the viewport. Default: `'start'`. */
	align?: 'start' | 'center' | 'end';
	/** Separation between slides (numbers as pixels, strings as any CSS length). Default: `undefined`. */
	gap?: number;
	/** Controls the slide animation played when the track moves to another slide. Omitted fields fall back to their defaults. */
	transition?: {
		/** Time the track takes to slide to the target position (in milliseconds). Assign it a value of `0` to disable the animation and jump instantly. Default: `520`. */
		duration?: number;
		/** Rate at which the track’s translation progresses over the duration. Accepts any value valid for the CSS `transition-timing-function` property. Default: `cubic-bezier(0.32, 0.72, 0, 1)`. */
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
	/** Screen reader announcements for manual and explicit API navigation. Default: built-in slide announcement. */
	announcements?: CarouselAnnouncements;
	/** Use `'region'` to make the carousel a landmark. Default: `'group'`. */
	role?: 'group' | 'region';
	/** Names the carousel by its content, e.g. `'Featured products'`. Default: `'Slides'`. */
	'aria-label'?: string;
	/** ID of the visible heading that names the carousel. Takes precedence over `aria-label`. */
	'aria-labelledby'?: string;
	/** Localized role description. Default: `'carousel'`. */
	'aria-roledescription'?: string;
	/** Content to be rendered inside the carousel. */
	children?: Snippet;
	/** Callback fired when the carousel is mounted. Default: `undefined`. */
	onmounted?: (event: MountedEvent) => void;
	/** Callback fired when a pointer presses the draggable track, before the drag threshold. Default: `undefined`. */
	ondragstart?: (event: DragStartEvent) => void;
	/** Callback fired when the pointer moves the track after reaching the horizontal drag threshold (fires once per animation frame). Default: `undefined`. */
	ondrag?: (event: DragEvent) => void;
	/** Callback fired when the pointer releases the track or the interaction is canceled. Default: `undefined`. */
	onrelease?: (event: ReleaseEvent) => void;
	/** Callback fired whenever the active index changes, including drag previews and reversals. Default: `undefined`. */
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

export interface CarouselSlideProps {
	/** Reference to the slide element. `[$bindable]` Default: `null`. */
	ref?: HTMLLIElement | null;
	/** Unique identifier for each slide. */
	id: string;
	/** Zero-based position of the slide in the carousel. */
	index: number;
	/** Names the slide. Default: its position, e.g. `'3 of 12'`. */
	'aria-label'?: string;
	/** ID of the visible heading that names the slide. Takes precedence over `aria-label`. */
	'aria-labelledby'?: string;
	/** Localized role description. Default: `'slide'`. */
	'aria-roledescription'?: string;
	/** Content to be rendered inside the slide. Default: no content. */
	children?: Snippet;
}

export interface CarouselButtonProps extends Omit<HTMLButtonAttributes, 'type' | 'aria-disabled'> {
	/** Reference to the button element. `[$bindable]` Default: `null`. */
	ref?: HTMLButtonElement | null;
	/** Content to be rendered inside the navigation button. Default: the corresponding chevron icon. For custom icon-only content, supply `aria-label` or `aria-labelledby`. */
	children?: Snippet;
}

export type CarouselPaginationProps = {
	/** Reference to the pagination element. `[$bindable]` Default: `null`. */
	ref?: HTMLUListElement | HTMLDivElement | null;
} & (
	| {
			/** Displays a dot for each navigable position. Default: `'dots'`. */
			mode?: 'dots';
			/** Maximum number of visible dots (positive integer). The active page stays visible. Default: all pages. */
			maxDots?: number;
			thumbnail?: never;
			separator?: never;
	  }
	| {
			/** Displays a clickable thumbnail for each slide. */
			mode: 'thumbnails';
			maxDots?: never;
			/** Content to be rendered inside each thumbnail button. Receives the zero-based slide index and whether the slide is active. Default: the slide number. */
			thumbnail?: Snippet<[index: number, isActive: boolean]>;
			separator?: never;
	  }
	| {
			/** Displays a page progress bar. */
			mode: 'progress';
			maxDots?: never;
			thumbnail?: never;
			separator?: never;
	  }
	| {
			/** Displays a slide counter. */
			mode: 'counter';
			maxDots?: never;
			thumbnail?: never;
			/** Text between the current slide number and the total. Default: `/` with a space on either side. */
			separator?: string;
	  }
);

export interface CarouselIconProps {
	/** Name of the icon to display. */
	name: 'chevron-left' | 'chevron-right' | 'chevrons-left' | 'chevrons-right';
}
