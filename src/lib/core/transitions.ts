import type {
	CarouselTransition,
	TransitionDefinition,
	TransitionOptions,
	TransitionType,
} from '#lib/types/index.js';

// Keep rendering details out of the public factory options.
export const transitionDefinition = Symbol('Carousel.Transition');

export function createTransition(
	type: TransitionType,
	{ duration = 520, easing = 'cubic-bezier(0.32, 0.72, 0, 1)' }: TransitionOptions,
	definition: TransitionDefinition
): CarouselTransition {
	return { type, duration, easing, [transitionDefinition]: definition };
}
