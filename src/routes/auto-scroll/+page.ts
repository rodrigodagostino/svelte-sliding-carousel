import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselModules: ['autoScroll', 'wheel'],
	carouselProps: {
		loop: true,
		slidesPerView: 3,
		gap: 12,
	},
});
