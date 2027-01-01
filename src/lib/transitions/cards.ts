import { createTransition } from '#lib/core/transitions.js';
import type { CardsOptions } from '#lib/types/index.js';
import { getStackPosition } from '#lib/utils/index.js';
import './stack.css';

export function cards(options: CardsOptions = {}) {
	const {
		rotate = 2,
		offset = 6,
		spread = 28,
		spreadRotate = 6,
		scale = 0.84,
		scaleStep = 0.055,
	} = options;
	const limit = Math.max(1, Math.floor(options.limit ?? 3));
	const hiddenCardStyles = { transform: 'scale(0)', opacity: 0, zIndex: 0 };
	return createTransition('cards', options, {
		isStacked: true,
		getSlideStyles(carousel, index) {
			const { root, track } = carousel;
			// Follow the live position to swap stacking order halfway through a move.
			const position = getStackPosition(carousel, index, track.renderedPosition);
			const depth = Math.abs(position);
			if (depth >= limit) return hiddenCardStyles;
			const side = Math.sign(position) * track.directionStep;
			// Only the two front cards reach the spread settings as they trade places.
			const weight = depth < 1 ? Math.sin(Math.PI * depth) ** 2 : 0;
			const restOffset = offset * (depth <= 1 ? depth : 1 + ((depth - 1) * 2) / 3);
			const shift = (restOffset + (spread - restOffset) * weight) * side;
			const rotation = (rotate * depth + (spreadRotate - rotate / 2) * weight) * side;
			const size = Math.max(0, scale - depth * scaleStep);
			return {
				transform: `translate${root.isVertical ? 'Y' : 'X'}(${shift}%) rotate(${rotation}deg) scale(${size})`,
				opacity: Math.min(1, limit - depth),
				zIndex: Math.round((limit - depth) * 100),
			};
		},
	});
}
