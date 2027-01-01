import { createTransition, type TransitionOptions } from '#lib/transitions/index.js';

export function zoom(options: TransitionOptions & { scale?: number } = {}) {
	const { scale = 0.8 } = options;
	return createTransition('zoom', options, {
		isStacked: true,
		getSlideStyles({ position }) {
			const distance = Math.min(Math.abs(position), 1);
			return {
				transform: `scale(${1 - distance * (1 - scale)})`,
				opacity: 1 - distance,
			};
		},
	});
}
