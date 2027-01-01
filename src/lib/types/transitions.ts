import type { transitionDefinition } from '#lib/core/transitions.js';

export interface TransitionOptions {
	/** Time in milliseconds. Zero skips animation. Default: 520. */
	duration?: number;
	/** CSS timing function. Default: cubic-bezier(0.32, 0.72, 0, 1). */
	easing?: string;
}

export interface FocusOptions extends TransitionOptions {
	/** Scale of the neighboring slides from 0 to 1. Default: 0.85. */
	scale?: number;
}

export interface CardsOptions extends TransitionOptions {
	/** Rotation in degrees per card at rest. Default: 2. */
	rotate?: number;
	/** First neighbor’s resting offset as a percentage of the slide size. Default: 6. */
	offset?: number;
	/** Each front card’s midpoint offset as a percentage of the slide size. Default: 28. */
	spread?: number;
	/** Each front card’s rotation in degrees at the midpoint. Default: 6. */
	spreadRotate?: number;
	/** Scale of the front card. Default: 0.84. */
	scale?: number;
	/** Scale reduction per card behind the front card. Default: 0.055. */
	scaleStep?: number;
	/** Distance in pages where cards become transparent. Default: 3. */
	limit?: number;
}

export interface CoverflowOptions extends TransitionOptions {
	/** Maximum rotation in degrees. Default: 45. */
	rotate?: number;
	/** Depth per slide in pixels. Default: 140. */
	depth?: number;
	/** Inward shift per slide as a percentage of its size. Default: 18. */
	stretch?: number;
	/** Perspective distance in pixels. Default: 1200. */
	perspective?: number;
}

export type TransitionType =
	'slide' | 'fade' | 'coverflow' | 'focus' | 'cards' | (string & Record<never, never>);

export interface TransitionLoopContext {
	readonly index: number;
	readonly slideCount: number;
	/** Slide size along the logical axis in CSS pixels. */
	readonly slideSize: number;
	/** Largest measured slide along the logical axis, in pixels. */
	readonly maxSlideSize: number;
	/** Fractional index and interpolated slide bounds at the live snap position, including loop cycles. */
	readonly renderedPage: Readonly<{ index: number; offset: number; size: number }>;
	/** Slide start before loop translation. */
	readonly slideOffset: number;
	/** Size of one complete sequence, including the trailing gap. */
	readonly trackSize: number;
	readonly trackSizeInView: number;
	/** Measured gap between slides in CSS pixels. */
	readonly trackGap: number;
	/** Resolved alignment within the viewport. */
	readonly trackAlign: 'start' | 'center' | 'end';
	/** Live track offset in pixels, including complete loop cycles. */
	readonly trackPosition: number;
	/** Track offset sent to CSS. During a snap this is the destination. */
	readonly trackDisplayPosition: number;
	readonly isVertical: boolean;
	readonly isRTL: boolean;
	/** -1 for horizontal RTL, 1 otherwise. */
	readonly directionStep: number;
	readonly isLoopEnabled: boolean;
}

export interface TransitionContext extends TransitionLoopContext {
	/** Live distance from alignment in units of this slide's size plus gap. Positive values follow the alignment point. */
	readonly position: number;
	/** Like position, using the destination during snaps for CSS interpolation. */
	readonly displayPosition: number;
	/** Logical translation applied by the carousel in CSS pixels. Zero for stacks. */
	readonly loopOffset: number;
}

export interface TransitionSlideStyles {
	transform?: string;
	transformOrigin?: string;
	opacity?: number;
	zIndex?: number;
	filter?: string;
	clipPath?: string;
	borderRadius?: string;
	boxShadow?: string;
	backfaceVisibility?: 'visible' | 'hidden';
	/** Slide-scoped CSS custom properties. Include units in string values when needed. */
	[property: `--${string}`]: string | number | undefined;
}

export interface TransitionDefinition {
	/** Overlay slides in one grid cell with one interactive slide at a time. */
	isStacked?: boolean;
	/** Default number of slides in view for a moving track. */
	slidesPerView?: number;
	/** Default alignment for a moving track. */
	align?: 'start' | 'center' | 'end';
	/** CSS perspective on the viewport. */
	perspective?: string;
	/** Override slide recycling in a moving loop. Return a multiple of trackSize in pixels. */
	getLoopOffset?(context: TransitionLoopContext): number;
	/** Return the slide's visual styles. The carousel owns translation and timing. */
	getSlideStyles?(context: TransitionContext): TransitionSlideStyles | undefined;
}

export interface CarouselTransition {
	readonly type: TransitionType;
	readonly duration: number;
	readonly easing: string;
	readonly [transitionDefinition]: TransitionDefinition;
}
