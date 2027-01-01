import { createTransition, type TransitionOptions } from '#lib/transitions/index.js';

export function flip(options: TransitionOptions & { perspective?: number } = {}) {
	const { perspective = 1200 } = options;
	return createTransition('flip', options, {
		isStacked: true,
		getSlideStyles({ position, directionStep, isVertical, slideSize }) {
			// Switch faces halfway through the turn, when both photos are edge-on.
			if (Math.abs(position) > 0.5) return { opacity: 0 };
			const angle = position * 180 * directionStep;
			const rotation = isVertical ? `rotateX(${angle}deg)` : `rotateY(${-angle}deg)`;
			// Keep the nearest edge in the viewport plane as the opposite edge recedes.
			const depth = (Math.abs(Math.sin(position * Math.PI)) * slideSize) / 2;
			return {
				transform: `perspective(${perspective}px) translateZ(${-depth}px) ${rotation}`,
			};
		},
	});
}
