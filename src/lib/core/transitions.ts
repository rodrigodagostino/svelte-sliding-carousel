import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { CarouselTransition, TransitionOptions } from '#lib/types/index.js';

// Keep rendering details out of the public factory options.
export const transitionDefinition = Symbol('Carousel.Transition');

interface SlideStyles {
	transform?: string;
	opacity?: number;
	zIndex?: number;
}

export interface TransitionDefinition {
	isStacked?: boolean;
	slidesPerView?: number;
	align?: 'start' | 'center' | 'end';
	perspective?: string;
	getLoopOffset?(carousel: CarouselState, index: number): number;
	getSlideStyles?(
		carousel: CarouselState,
		index: number,
		loopOffset: number
	): SlideStyles | undefined;
}

export function createTransition(
	type: CarouselTransition['type'],
	{ duration = 520, easing = 'cubic-bezier(0.32, 0.72, 0, 1)' }: TransitionOptions,
	definition: TransitionDefinition
): CarouselTransition {
	return { type, duration, easing, [transitionDefinition]: definition };
}
