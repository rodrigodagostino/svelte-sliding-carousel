import { createTransition } from '#lib/core/transitions.js';
import type { TransitionOptions } from '#lib/types/index.js';
import { getStackPosition } from '#lib/utils/index.js';
import './stack.css';
import './fade.css';

export function fade(options: TransitionOptions = {}) {
	const hiddenSlideStyles = { opacity: 0 };
	return createTransition('fade', options, {
		isStacked: true,
		getSlideStyles(carousel, index) {
			// CSS interpolates only the endpoints, even for a multi-page jump.
			const position = getStackPosition(carousel, index, carousel.track.displayPosition);
			const opacity = 1 - Math.abs(position);
			return opacity > 0 ? { opacity } : hiddenSlideStyles;
		},
	});
}
