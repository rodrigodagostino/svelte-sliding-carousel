import { getContext, setContext } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import type { CarouselPaginationDotContext } from '$lib/types/props.js';

export interface CarouselPaginationState {
	getPage(button: HTMLButtonElement | null): CarouselPaginationDotContext | undefined;
	readonly tabStopId: string | undefined;
	setFocusedId(id: string | null): void;
	getEdgeDepth(index: number): number | undefined;
	dotDuration(): number;
	handleClick(event: MouseEvent, index: number): void;
	handleKeyDown(event: KeyboardEvent): void;
}

const KEY = Symbol('Carousel.PaginationState');

export function createPaginationPages() {
	// Incoming and outgoing dots can occupy the same position during a transition.
	const pages = new SvelteMap<HTMLLIElement, () => CarouselPaginationDotContext>();

	function registerPage(item: HTMLLIElement, getPage: () => CarouselPaginationDotContext) {
		pages.set(item, getPage);
		return { destroy: () => pages.delete(item) };
	}

	function getPage(button: HTMLButtonElement | null) {
		const item = button?.closest('li');
		return item ? pages.get(item)?.() : undefined;
	}

	return { registerPage, getPage };
}

export function setCarouselPaginationState(state: CarouselPaginationState) {
	setContext(KEY, state);
}

export function getCarouselPaginationState() {
	const state = getContext<CarouselPaginationState | undefined>(KEY);
	if (!state)
		throw new Error('Carousel.PaginationDot must be rendered inside Carousel.Pagination.');
	return state;
}
