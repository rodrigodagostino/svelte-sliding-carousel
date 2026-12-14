import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		slidesPerView: 'auto',
		gap: 20,
	},
});
