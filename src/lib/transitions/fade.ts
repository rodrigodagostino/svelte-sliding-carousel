import { createTransition } from '#lib/core/transitions.js';
import type { TransitionOptions } from '#lib/types/index.js';
import { getStackPosition } from '#lib/utils/index.js';
import './stack.css';
import './fade.css';

export function fade(options: TransitionOptions = {}) {
	return createTransition('fade', options, {
		isStacked: true,
		getSlideStyles(carousel, index) {
			// CSS interpolates only the endpoints, even for a multi-page jump.
			const position = getStackPosition(carousel, index, carousel.track.displayPosition);
			return { opacity: Math.max(0, 1 - Math.abs(position)) };
		},
	});
}
