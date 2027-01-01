import type { transitionDefinition, TransitionDefinition } from '#lib/core/transitions.js';

export interface TransitionOptions {
	/** Time in milliseconds. Zero skips animation. Default: 520. */
	duration?: number;
	/** CSS timing function. Default: cubic-bezier(0.32, 0.72, 0, 1). */
	easing?: string;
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

export interface CarouselTransition {
	readonly type: 'slide' | 'fade' | 'coverflow' | 'cards';
	readonly duration: number;
	readonly easing: string;
	readonly [transitionDefinition]: TransitionDefinition;
}
