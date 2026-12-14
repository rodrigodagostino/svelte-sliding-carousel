import { createContext } from 'svelte';
import type { CarouselRootProps } from '$lib/types/index.js';

export const [getLayoutState, setLayoutState] = createContext<{
	readonly props: CarouselRootProps;
}>();
