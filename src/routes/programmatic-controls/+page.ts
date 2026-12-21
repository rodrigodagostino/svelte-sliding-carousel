import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: { slidesPerView: 2, gap: 12 },
});
