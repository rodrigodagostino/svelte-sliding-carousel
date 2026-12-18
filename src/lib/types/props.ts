import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import type {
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
	/** Update the active slide and pagination during dragging or on release. Default: `'release'`. */
	updateActiveIndex?: 'drag' | 'release';
	/** Maximum stretch beyond either edge (in pixels). Smaller values increase resistance. Set to `0` for a hard stop. Default: `120`. */
	maxOverdrag?: number;
	/** Multiplier for release velocity. Set to `0` for distance-only snapping. Default: `1`. */
	velocitySensitivity?: number;
}

export interface CarouselRootProps {
	/** Reference to the carousel element. `[$bindable]` */
	ref?: HTMLDivElement | null;
	/** Reading direction. Default: inherited from the parent element. */
	dir?: 'ltr' | 'rtl' | 'auto';
	/** Enables infinite looping. Default: `false`. */
	loop?: boolean | 'rewind';
	/** Enables or configures dragging with a mouse, touch, or pen. Default: `true`. */
	draggable?: boolean | DragOptions;
	/** Advances slides automatically. `true` uses the default delay (ms). Starts paused when reduced motion is requested. Provide `autoplayControl` so users can resume. Default: `false`. */
	autoplay?:
		| boolean
		| {
				/** Time between slides (ms). Default: `4000`. */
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
	/** Renders a pause/resume control before the slides. Temporary pauses such as hover do not change `isPaused`. */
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
	/** Use `'region'` to make the carousel a landmark. Default: `'group'`. */
	role?: 'group' | 'region';
	/** Names the carousel by its content, e.g. `'Featured products'`. Default: `'Slides'`. */
	'aria-label'?: string;
	/** ID of the visible heading that names the carousel. Takes precedence over `aria-label`. */
	'aria-labelledby'?: string;
	/** Localized role description. Default: `'carousel'`. */
	'aria-roledescription'?: string;
	/** Screen reader announcements for user navigation. Defaults to the built-in slide announcement. */
	announcements?: CarouselAnnouncements;
	/** Content to be rendered inside the carousel. */
	children?: Snippet;
	/** Callback fired when the carousel is mounted. Default: `undefined`. */
	onmounted?: (event: MountedEvent) => void;
	/** Callback fired when a pointer presses the draggable track, before the drag threshold. Default: `undefined`. */
	ondragstart?: (event: DragStartEvent) => void;
	/** Callback fired as the pointer moves the track after reaching the horizontal drag threshold. Default: `undefined`. */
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
	/** Callback fired when autoplay is disabled or reaches the end. Default: `undefined`. */
	onautoplaystop?: (event: AutoplayStopEvent) => void;
	/** Callback fired when the carousel is destroyed. Default: `undefined`. */
	ondestroyed?: (event: DestroyedEvent) => void;
}

export interface CarouselTrackProps {
	/** Reference to the track element. `[$bindable]` */
	ref?: HTMLDivElement | null;
	/** Content to be rendered inside the track. */
	children?: Snippet;
}

export interface CarouselSlideProps {
	/** Reference to the slide element. `[$bindable]` */
	ref?: HTMLLIElement | null;
	/** Unique identifier for each slide. */
	id: string;
	/** Position of the slide in the carousel. */
	index: number;
	/** Names the slide. Default: its position, e.g. `'3 of 12'`. */
	'aria-label'?: string;
	/** ID of the visible heading that names the slide. Takes precedence over `aria-label`. */
	'aria-labelledby'?: string;
	/** Localized role description. Default: `'slide'`. */
	'aria-roledescription'?: string;
	/** Content to be rendered inside the slide. */
	children?: Snippet;
}

export interface CarouselButtonProps extends Omit<HTMLButtonAttributes, 'type' | 'aria-disabled'> {
	/** Reference to the button element. `[$bindable]` */
	ref?: HTMLButtonElement | null;
	/** Replaces the default icon. For icon-only content, supply `aria-label` or `aria-labelledby`. */
	children?: Snippet;
}

export type CarouselPaginationProps = {
	/** Reference to the pagination element. `[$bindable]` */
	ref?: HTMLUListElement | HTMLDivElement | null;
} & (
	| {
			/** Display pagination dots (default). */
			mode?: 'dots';
			/** Maximum number of visible dots (positive integer). The active page stays visible. Default: all pages. */
			maxDots?: number;
			thumbnail?: never;
			separator?: never;
	  }
	| {
			/** Display clickable thumbnails. */
			mode: 'thumbnails';
			maxDots?: never;
			/** Content of each thumbnail button. Receives the zero-based slide index and whether the slide is active. Defaults to the slide number. */
			thumbnail?: Snippet<[index: number, isActive: boolean]>;
			separator?: never;
	  }
	| {
			/** Display a page progress bar. */
			mode: 'progress';
			maxDots?: never;
			thumbnail?: never;
			separator?: never;
	  }
	| {
			/** Display a slide counter. */
			mode: 'counter';
			maxDots?: never;
			thumbnail?: never;
			/** Text between the current slide number and the total. Defaults to '/' with spaces on either side. */
			separator?: string;
	  }
);

export interface CarouselIconProps {
	/** Name of the icon to display. */
	name: 'chevron-left' | 'chevron-right' | 'chevrons-left' | 'chevrons-right';
}
