import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		loop: true,
		autoplay: {
			delay: 4000,
			pauseOnHover: true,
			pauseOnFocus: true,
			pauseOnVisibilityChange: true,
			stopOnLastSlide: false,
		},
	},
});
