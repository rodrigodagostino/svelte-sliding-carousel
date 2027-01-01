import { createTransition, type TransitionOptions } from '#lib/transitions/index.js';

export function wave(options: TransitionOptions & { offset?: number; rotate?: number } = {}) {
	const { offset = 18, rotate = 8 } = options;
	return createTransition('wave', options, {
		slidesPerView: 3,
		align: 'center',
		getSlideStyles({ position, directionStep, isVertical, slideSize }) {
			// One full wave spans three slides. The aligned photo sits at the crest.
			const phase = (position * 2 * Math.PI) / 3;
			const shift = -Math.cos(phase) * slideSize * (offset / 100);
			const tilt = Math.sin(phase) * rotate * directionStep;
			return {
				transform: `translate${isVertical ? 'X' : 'Y'}(${shift}px) rotate(${isVertical ? -tilt : tilt}deg)`,
			};
		},
	});
}
