import { createTransition } from '#lib/core/transitions.js';
import type { CoverflowOptions } from '#lib/types/index.js';
import './coverflow.css';

export function coverflow(options: CoverflowOptions = {}) {
	const { rotate = 45, depth = 140, stretch = 18, perspective = 1200 } = options;
	const offscreenSlideStyles = { transform: 'scale(0)' };
	return createTransition('coverflow', options, {
		slidesPerView: 3,
		align: 'center',
		perspective: `${perspective}px`,
		getLoopOffset({ trackPosition, trackSizeInView, trackSize, slideOffset, slideSize }) {
			// Perspective can pull an offscreen slide back into view. Recycle the farthest one.
			const center = trackPosition + trackSizeInView / 2;
			return Math.round((center - slideOffset - slideSize / 2) / trackSize) * trackSize;
		},
		getSlideStyles({
			slideSize: size,
			slideOffset,
			loopOffset,
			trackPosition,
			trackSizeInView,
			directionStep,
			isVertical,
		}) {
			if (!size) return;
			const center = slideOffset + loopOffset + size / 2;
			const distance = center - trackPosition - trackSizeInView / 2;
			const position = (directionStep * distance) / size;
			const offset = -position * stretch;
			const z = -Math.abs(position) * depth;
			if (perspective > 0 && depth >= 0) {
				// Project the viewport back to the farthest possible rotated edge.
				// Allow for rounded measurements and keep one extra slide on either side.
				const radius = size / 2 + 1;
				const extent = (trackSizeInView / 2 + 1) * (1 + (radius - z) / perspective);
				const shift = (Math.abs(offset) / 100) * (size + 1);
				if (Math.abs(distance) > extent + shift + radius + size) return offscreenSlideStyles;
			}
			const angle = Math.max(-1, Math.min(1, position)) * -rotate;
			const transform = isVertical
				? `translate3d(0, ${offset}%, ${z}px) rotateX(${-angle}deg)`
				: `translate3d(${offset}%, 0, ${z}px) rotateY(${angle}deg)`;
			return { transform };
		},
	});
}
