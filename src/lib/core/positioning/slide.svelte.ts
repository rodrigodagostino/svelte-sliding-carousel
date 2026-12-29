import type { CarouselState } from '#lib/states/carousel.svelte.js';
import { getCardStyles, getCoverflowTransform, getStackPosition } from '#lib/utils/index.js';

export function createSlidePosition(carousel: CarouselState, getIndex: () => number) {
	const { root, track, slides, motion, navigation } = carousel;
	const index = $derived(getIndex());
	const loopOffset = $derived.by(() => {
		if (motion.isStacked) return 0;

		const slideOffsets = slides.offsets;
		const trackSize = track.size;
		if (!trackSize) return 0;

		const offset = slideOffsets[index] ?? 0;
		// Perspective can pull an offscreen slide back into view. Recycle the
		// farthest slide instead of one that has just crossed the track edge.
		if (motion.transition === 'coverflow' && navigation.isLoopEnabled) {
			const center = track.renderedPosition + track.sizeInView / 2;
			return Math.round((center - offset - slides.sizes[index] / 2) / trackSize) * trackSize;
		}

		return Math.ceil((track.windowStart - offset) / trackSize - 1e-6) * trackSize;
	});

	const stackOffset = $derived.by(() => {
		// Fade interpolates the endpoints in CSS. Cards follow the live position
		// so they can exchange stacking order halfway through a move.
		const type = motion.transition;
		const sizeInView = track.sizeInView;
		const isLoopEnabled = navigation.isLoopEnabled;
		const offset = type === 'cards' ? track.renderedPosition : track.displayPosition;
		const page = sizeInView ? offset / sizeInView : 0;
		return getStackPosition(index, page, slides.count, isLoopEnabled);
	});

	const cardStyles = $derived(
		motion.transition === 'cards'
			? getCardStyles(stackOffset, track.directionStep, root.isVertical)
			: undefined
	);

	const styleTranslate = $derived.by(() => {
		if (!loopOffset) return;
		return root.isVertical ? `0 ${loopOffset}px` : `${loopOffset * track.directionStep}px`;
	});
	const styleTransform = $derived.by(() => {
		if (motion.transition !== 'coverflow') return cardStyles?.transform;
		// Measure before transforms and include the same loop shift applied to the slide.
		const size = slides.sizes[index];
		if (!size) return;
		const center = slides.offsets[index] + loopOffset + size / 2;
		const distance = center - track.renderedPosition - track.sizeInView / 2;
		return getCoverflowTransform((track.directionStep * distance) / size, root.isVertical);
	});
	const styleOpacity = $derived(
		motion.transition === 'fade' ? Math.max(0, 1 - Math.abs(stackOffset)) : cardStyles?.opacity
	);
	const styleZIndex = $derived(cardStyles?.zIndex);

	return {
		get translate() {
			return styleTranslate;
		},
		get transform() {
			return styleTransform;
		},
		get opacity() {
			return styleOpacity;
		},
		get zIndex() {
			return styleZIndex;
		},
	};
}
