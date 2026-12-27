import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		loop: true,
		slidesPerView: 3,
		gap: 12,
		align: 'center',
		transition: { type: 'coverflow', duration: 720 },
		draggable: {
			updateCurrentSlideIndex: 'drag',
		},
	},
});
