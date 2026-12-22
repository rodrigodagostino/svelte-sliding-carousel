import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		slidesPerView: 3,
		align: 'center',
		gap: 20,
		transition: { duration: 800, easing: 'cubic-bezier(0.2, 1, 0.1, 1)' },
		draggable: {
			updateCurrentSlideIndex: 'drag',
		},
	},
});
