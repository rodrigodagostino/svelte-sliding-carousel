import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		loop: true,
		wheel: true,
		slidesPerView: 3,
		gap: 12,
		autoplay: { mode: 'continuous', speed: 40, direction: 'forward' },
	},
});
