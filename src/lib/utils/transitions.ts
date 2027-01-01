import type { CarouselState } from '#lib/states/carousel.svelte.js';

// In a loop, place each slide on the nearer side of the current page.
function getStackPosition(
	{ track, slides, navigation }: CarouselState,
	index: number,
	offset: number
) {
	const page = track.sizeInView ? offset / track.sizeInView : 0;
	const count = slides.count;
	if (!navigation.isLoopEnabled || !count) return index - Math.max(0, Math.min(count - 1, page));
	const distance = index - page;
	return distance - Math.round(distance / count) * count;
}

export function getSlidePosition(
	carousel: CarouselState,
	index: number,
	loopOffset: number,
	trackPosition: number
) {
	if (carousel.motion.isStacked) return getStackPosition(carousel, index, trackPosition);
	const { slides, track } = carousel;
	const size = slides.sizes[index];
	const offset = slides.offsets[index];
	if (!size || offset === undefined) return index;

	const alignment = (track.sizeInView - size) * track.alignmentRatio;
	return (offset + loopOffset - alignment - trackPosition) / (size + track.gap);
}
