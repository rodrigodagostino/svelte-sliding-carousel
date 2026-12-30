import type { CarouselAPI } from './index.js';

export interface CarouselModuleContext {
	readonly api: CarouselAPI;
}

export interface CarouselModule {
	/** Identifies a feature. Only one instance of each kind can run on a root. */
	readonly kind: string;
	/** Called on installation. Return a cleanup function for removal or destruction. */
	setup(context: CarouselModuleContext): void | (() => void);
}
