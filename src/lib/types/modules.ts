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

export type ModuleOptions<T> = T | (() => T);

export interface WheelOptions {
	/** Dominant wheel axis to accept. Defaults to the carousel axis. */
	axis?: 'x' | 'y' | 'both';
	/** Accumulated movement in normalized pixels needed to navigate. Default: `40`. */
	threshold?: number;
	/** Allows native scrolling past either end of the track. Default: `true`. */
	releaseOnEdges?: boolean;
	/** Reverses the navigation direction. Default: `false`. */
	invert?: boolean;
}
