import { mount, unmount } from 'svelte';
import { expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import Pagination from '$lib/fixtures/Pagination.svelte';
import { Carousel } from '$lib/index.js';
import PaginationContext from '$lib/fixtures/PaginationContext.svelte';
import { createPaginationPages, type CarouselPaginationState } from './pagination.svelte.js';

function createState(tabStopId: string): CarouselPaginationState {
	return {
		getPage: vi.fn(),
		tabStopId,
		setFocusedId: vi.fn(),
		getEdgeDepth: vi.fn(),
		dotDuration: vi.fn(),
		handleClick: vi.fn(),
		handleKeyDown: vi.fn(),
	};
}

function mountContext(state?: CarouselPaginationState, context?: Map<unknown, unknown>) {
	const fixture = mount(PaginationContext, {
		target: document.createElement('div'),
		props: { state },
		context,
	});
	onTestFinished(() => unmount(fixture));
	return fixture;
}

it('tracks a page by its list item until the item is destroyed', () => {
	const { registerPage, getPage } = createPaginationPages();
	const item = document.createElement('li');
	const button = document.createElement('button');
	item.append(button);
	const page = { id: 'first', index: 0, isCurrent: true, pageCount: 3, slideCount: 3 };

	expect(getPage(null)).toBeUndefined();
	expect(getPage(button)).toBeUndefined();
	const registration = registerPage(item, () => page);
	expect(getPage(button)).toBe(page);
	registration.destroy();
	expect(getPage(button)).toBeUndefined();
});

it('provides the registered pagination state to descendants', () => {
	const state = createState('first');
	const parent = mountContext(state);
	expect(mountContext(undefined, parent.context).pagination).toBe(state);
});

it('isolates pagination instances sharing the same parent context', () => {
	const first = createState('first');
	const second = createState('second');
	const context = new Map();
	const left = mountContext(first, context);
	const right = mountContext(second, context);

	expect(mountContext(undefined, left.context).pagination).toBe(first);
	expect(mountContext(undefined, right.context).pagination).toBe(second);
});

it('rejects a dot rendered outside Carousel.Pagination', () => {
	expect(() =>
		mount(Carousel.PaginationDot, {
			target: document.createElement('div'),
		})
	).toThrow('Carousel.PaginationDot must be rendered inside Carousel.Pagination.');
});

it('updates the navigation target when a keyed dot moves to a different page', async () => {
	const screen = await render(Pagination, { slides: ['Salta', 'Mendoza', 'Córdoba', 'Rosario'] });
	const mendoza = screen.getByRole('button', { name: 'Ver Mendoza' });
	const button = mendoza.element();
	await expect.element(mendoza).toHaveTextContent('2');

	await screen.rerender({ slides: ['Salta', 'Córdoba', 'Mendoza', 'Rosario'] });
	await expect.element(mendoza).toHaveTextContent('3');
	expect(mendoza.element()).toBe(button);
	await mendoza.click();
	await expect.element(mendoza).toHaveAttribute('aria-current', 'true');
	await expect.element(mendoza).toHaveAttribute('data-active', 'true');
});

it('keeps custom dots aligned with absolute page indices when the visible range moves', async () => {
	const screen = await render(Pagination);
	const toolbar = screen.getByRole('toolbar', { name: 'Destinos' });
	const first = toolbar.getByRole('button', { name: 'Ver Salta' });
	await expect.element(first).toHaveAttribute('aria-description', 'Página 1 de 5, 6 destinos');
	first.element().focus();
	await userEvent.keyboard('{End}');

	const last = toolbar.getByRole('button', { name: 'Ver Bariloche' });
	await expect.element(last).toHaveFocus();
	await expect.element(last).toHaveAttribute('aria-description', 'Página 5 de 5, 6 destinos');
	await expect.element(last).toHaveAttribute('aria-controls', 'slide-Bariloche');
	await expect.element(last).toHaveAttribute('aria-current', 'true');
	await expect.element(last).toHaveAttribute('data-active', 'true');
	await expect.element(last).toHaveAttribute('aria-disabled', 'true');
	await expect.element(last).toHaveClass('ssc-pagination-dot', 'destination');
	await expect.element(last).toHaveTextContent('5');
	expect(getComputedStyle(last.element(), '::before').content).toBe('none');
	expect(toolbar.element().querySelectorAll('button')).toHaveLength(3);
	expect(toolbar.element().querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
});

it('runs the custom click handler before navigation and respects preventDefault', async () => {
	const onclick = vi.fn((event: MouseEvent) => event.preventDefault());
	const screen = await render(Pagination, { onclick });
	const second = screen.getByRole('button', { name: 'Ver Mendoza' });
	await second.click();
	expect(onclick).toHaveBeenCalledOnce();
	await expect.element(second).toHaveAttribute('aria-disabled', 'false');
	await screen.rerender({ onclick: undefined });
	await second.click();
	await expect.element(second).toHaveAttribute('aria-current', 'true');
	await expect.element(second).toHaveAttribute('data-active', 'true');
});
