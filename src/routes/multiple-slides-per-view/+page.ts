import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		slidesPerView: 3,
		gap: 20,
	},
});
