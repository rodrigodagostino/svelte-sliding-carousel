import { createTransition } from '#lib/core/transitions.js';
import type { TransitionOptions } from '#lib/types/index.js';
import { getStackPosition } from '#lib/utils/index.js';
import './stack.css';

export function cards(options: TransitionOptions = {}) {
	return createTransition('cards', options, {
		isStacked: true,
		getSlideStyles(carousel, index) {
			const { root, track } = carousel;
			// Follow the live position to swap stacking order halfway through a move.
			const position = getStackPosition(carousel, index, track.renderedPosition);
			const depth = Math.min(3, Math.abs(position));
			const side = Math.sign(position) * track.directionStep;
			// Separate the two front cards as they trade places in the stack.
			const spread = depth < 1 ? Math.sin(Math.PI * depth) ** 2 : 0;
			const rest = depth <= 1 ? depth * 6 : 6 + (depth - 1) * 4;
			const shift = (rest + (28 - rest) * spread) * side;
			const rotation = (depth * 2 + spread * 5) * side;
			const size = 0.88 - depth * 0.055;
			return {
				transform: `translate${root.isVertical ? 'Y' : 'X'}(${shift}%) rotate(${rotation}deg) scale(${size})`,
				opacity: Math.min(1, 3 - depth),
				zIndex: Math.round((3 - depth) * 100),
			};
		},
	});
}
