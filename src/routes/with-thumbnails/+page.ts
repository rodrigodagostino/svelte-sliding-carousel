import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselModules: ['autoplay'],
	carouselProps: {
		loop: 'rewind',
	},
});
