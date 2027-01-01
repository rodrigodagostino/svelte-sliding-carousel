import type { CarouselState } from '#lib/states/carousel.svelte.js';

export function createSlidePosition(carousel: CarouselState, getIndex: () => number) {
	const { root, track, slides, motion, navigation } = carousel;
	const index = $derived(getIndex());
	const loopOffset = $derived.by(() => {
		if (motion.isStacked) return 0;

		const trackSize = track.size;
		if (!trackSize) return 0;

		const getLoopOffset = motion.definition?.getLoopOffset;
		if (getLoopOffset && navigation.isLoopEnabled) return getLoopOffset(carousel, index);

		const offset = slides.offsets[index] ?? 0;
		return Math.ceil((track.windowStart - offset) / trackSize - 1e-6) * trackSize;
	});

	const slideStyles = $derived(motion.definition?.getSlideStyles?.(carousel, index, loopOffset));
	const styleTranslate = $derived.by(() => {
		if (!loopOffset) return;
		return root.isVertical ? `0 ${loopOffset}px` : `${loopOffset * track.directionStep}px`;
	});
	const styleTransform = $derived(slideStyles?.transform);
	const styleOpacity = $derived(slideStyles?.opacity);
	const styleZIndex = $derived(slideStyles?.zIndex);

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
