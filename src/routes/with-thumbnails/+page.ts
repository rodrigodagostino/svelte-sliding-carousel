import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		loop: 'rewind',
		autoplay: true,
	},
});
