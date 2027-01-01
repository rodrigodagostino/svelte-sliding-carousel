import { createTransition } from '#lib/core/transitions.js';
import type { TransitionOptions } from '#lib/types/index.js';
import './fade.css';

export function fade(options: TransitionOptions = {}) {
	const hiddenSlideStyles = { opacity: 0 };
	return createTransition('fade', options, {
		isStacked: true,
		getSlideStyles({ displayPosition }) {
			// CSS interpolates only the endpoints, even for a multi-page jump.
			const opacity = 1 - Math.abs(displayPosition);
			return opacity > 0 ? { opacity } : hiddenSlideStyles;
		},
	});
}
