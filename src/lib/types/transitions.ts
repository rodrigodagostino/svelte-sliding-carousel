import type { transitionDefinition, TransitionDefinition } from '#lib/core/transitions.js';

export interface TransitionOptions {
	/** Time in milliseconds. Zero skips animation. Default: 520. */
	duration?: number;
	/** CSS timing function. Default: cubic-bezier(0.32, 0.72, 0, 1). */
	easing?: string;
}

export interface CarouselTransition {
	readonly type: 'slide' | 'fade' | 'coverflow' | 'cards';
	readonly duration: number;
	readonly easing: string;
	readonly [transitionDefinition]: TransitionDefinition;
}
