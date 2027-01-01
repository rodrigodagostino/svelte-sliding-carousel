import type { CarouselState } from '#lib/states/carousel.svelte.js';

// In a loop, place each slide on the nearer side of the current page.
export function getStackPosition(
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
