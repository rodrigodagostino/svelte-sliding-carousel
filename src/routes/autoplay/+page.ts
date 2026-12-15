import { defaultAutoplay } from '../fixtures.js';
import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		loop: true,
		autoplay: defaultAutoplay,
	},
});
