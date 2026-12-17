import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		dir: 'rtl',
		slidesPerView: 3,
		gap: 12,
	},
});
