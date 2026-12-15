import { createContext } from 'svelte';
import type { CarouselRootProps } from '$lib/types/index.js';

export const [getLayoutState, setLayoutState] = createContext<{
	readonly props: CarouselRootProps;
	setProp<K extends keyof CarouselRootProps>(key: K, value: CarouselRootProps[K]): void;
}>();
