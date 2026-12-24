import { resolveWheelOptions } from '$lib/utils/index.js';
import type { PageLoad } from './$types.js';

export const load: PageLoad = () => ({
	carouselProps: {
		wheel: resolveWheelOptions(),
	},
});
