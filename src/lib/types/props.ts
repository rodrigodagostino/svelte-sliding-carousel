import type { Snippet } from 'svelte';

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
	/** Enables infinite looping. Default: `false`. */
	loop?: boolean | 'rewind';
	/** Enables or configures dragging with a mouse, touch, or pen. Default: `true`. */
	draggable?: boolean | DragOptions;
	/** Advances slides automatically. `true` uses the default delay (ms). */
	autoplay?:
		| boolean
		| {
				/** Time between slides (ms). Default: `4000`. */
				delay?: number;
				/** Pauses while the pointer is over the carousel. Default: `true`. */
				pauseOnHover?: boolean;
				/** Pauses while focus is inside the carousel. Default: `true`. */
				pauseOnFocus?: boolean;
				/** Pauses while the page is hidden. Default: `true`. */
				pauseOnVisibilityChange?: boolean;
				/** Stops autoplay when it reaches the last slide. Default: `false`. */
				stopOnLastSlide?: boolean;
		  };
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
	/** Content to be rendered inside the carousel. */
	children?: Snippet;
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
	/** Content to be rendered inside the slide. */
	children?: Snippet;
}

export interface CarouselButtonProps {
	/** Reference to the button element. `[$bindable]` */
	ref?: HTMLButtonElement | null;
	/** Content to be rendered inside the button. */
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
