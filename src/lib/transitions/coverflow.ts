import { createTransition } from '#lib/core/transitions.js';
import type { CoverflowOptions } from '#lib/types/index.js';
import './coverflow.css';

export function coverflow(options: CoverflowOptions = {}) {
	const { rotate = 45, depth = 140, stretch = 18, perspective = 1200 } = options;
	return createTransition('coverflow', options, {
		slidesPerView: 3,
		align: 'center',
		perspective: `${perspective}px`,
		getLoopOffset({ track, slides }, index) {
			// Perspective can pull an offscreen slide back into view. Recycle the farthest one.
			const center = track.renderedPosition + track.sizeInView / 2;
			const offset = slides.offsets[index] ?? 0;
			return Math.round((center - offset - slides.sizes[index] / 2) / track.size) * track.size;
		},
		getSlideStyles({ root, track, slides }, index, loopOffset) {
			const size = slides.sizes[index];
			if (!size) return;
			const center = slides.offsets[index] + loopOffset + size / 2;
			const distance = center - track.renderedPosition - track.sizeInView / 2;
			const position = (track.directionStep * distance) / size;
			const angle = Math.max(-1, Math.min(1, position)) * -rotate;
			const offset = -position * stretch;
			const z = -Math.abs(position) * depth;
			const transform = root.isVertical
				? `translate3d(0, ${offset}%, ${z}px) rotateX(${-angle}deg)`
				: `translate3d(${offset}%, 0, ${z}px) rotateY(${angle}deg)`;
			return { transform };
		},
	});
}
