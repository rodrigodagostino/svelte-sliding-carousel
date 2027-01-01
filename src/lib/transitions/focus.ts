import { createTransition } from '#lib/core/transitions.js';
import type { FocusOptions, TransitionLoopContext } from '#lib/types/index.js';

export function focus(options: FocusOptions = {}) {
	const { scale = 0.85 } = options;
	const reduction = 1 - Math.max(0, Math.min(1, scale));

	function getFocusLayout(context: TransitionLoopContext) {
		const { renderedPage, slideCount, trackGap, trackSize, trackSizeInView, maxSlideSize } =
			context;
		// Work in slide pixels only. The gaps keep their original size throughout the move.
		const contentSize = trackSize - slideCount * trackGap;
		const start = renderedPage.offset - renderedPage.index * trackGap;
		const end = start + renderedPage.size;
		// Short loops need room to recycle even the largest slide outside the viewport.
		const available = contentSize - maxSlideSize;
		const shrink =
			context.isLoopEnabled && available > 0
				? Math.min(reduction, Math.max(0, (trackSize - trackSizeInView - maxSlideSize) / available))
				: reduction;
		return { contentSize, start, end, shrink };
	}

	return createTransition('focus', options, {
		slidesPerView: 3,
		getLoopOffset(context) {
			const { index, slideOffset, slideSize, trackGap, trackPosition, trackSize, trackSizeInView } =
				context;
			const { contentSize, start, end, shrink } = getFocusLayout(context);
			// Choose the copy nearest the viewport center after scaling the neighboring slides.
			const center = slideOffset + slideSize / 2;
			const shift = (center - index * trackGap - (start + end) / 2) * shrink;
			const cycle = trackSize - contentSize * shrink;
			return cycle
				? Math.round((trackPosition + trackSizeInView / 2 - center + shift) / cycle) * trackSize
				: 0;
		},
		getSlideStyles(context) {
			const {
				index,
				slideOffset,
				slideSize,
				trackSize,
				trackGap,
				loopOffset,
				directionStep,
				isVertical,
			} = context;
			if (!slideSize || !trackSize) return;
			const { contentSize, start, end, shrink } = getFocusLayout(context);
			const left = slideOffset - index * trackGap + (loopOffset / trackSize) * contentSize;
			// Scale only the part of each slide outside the moving full-size interval.
			const before = Math.min(0, left - start) + Math.max(0, left - end);
			const right = left + slideSize;
			const after = Math.min(0, right - start) + Math.max(0, right - end);
			const size = 1 - ((after - before) * shrink) / slideSize;
			const shift = (-(before + after) * shrink) / 2;

			return {
				transform: `translate${isVertical ? 'Y' : 'X'}(${shift * directionStep}px) scale(${size})`,
			};
		},
	});
}
