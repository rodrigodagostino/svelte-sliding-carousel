import type { ModuleName } from './routes/states.svelte.js';
import type { CarouselRootProps } from '#lib/types/index.js';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			carouselProps?: CarouselRootProps;
			carouselModules?: ModuleName[];
		}
		// interface PageState {}
		// interface Platform {}
	}
}

declare module 'svelte/elements' {
	export interface HTMLAttributes {
		onsnapstart?: (
			event: CustomEvent<{ deviceType: 'pointer' | 'keyboard' | 'programmatic' }>
		) => void;
	}
}

export {};
