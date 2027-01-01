import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		loop: true,
		slidesPerView: 3,
		align: 'center',
		transition: { type: 'zoom', duration: 720 },
		draggable: {
			updateCurrentSlideIndex: 'drag',
		},
	},
});
