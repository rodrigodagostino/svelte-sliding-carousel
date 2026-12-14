import type { CarouselRootProps } from '$lib/types/index.js';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			carouselProps?: CarouselRootProps;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
