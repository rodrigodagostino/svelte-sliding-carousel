import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Carousel } from '#lib/index.js';
import Fixture from '#lib/fixtures/Carousel.svelte';

async function setup(options: Carousel.RootProps = {}) {
	const screen = await render(Fixture, { options: { transition: { duration: 0 }, ...options } });
	const api = screen.component.getAPI()!;
	await vi.waitFor(() => expect(api.root.isReady).toBe(true));
	const track = screen.container.querySelector('.ssc-track')!;
	return { screen, api, track };
}

function wheel(target: Element, init: WheelEventInit) {
	const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
	target.dispatchEvent(event);
	return event.defaultPrevented;
}

it('enables wheel navigation independently of dragging and cleans up the listener', async () => {
	const { api, track, screen } = await setup();
	expect(wheel(track, { deltaX: 80 })).toBe(false);
	await screen.rerender({ options: { wheel: true, draggable: false } });
	expect(wheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(1);
	expect(wheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(2);
	expect(wheel(track, { deltaX: 60 })).toBe(true);
	expect(api.pages.current).toBe(2);
	await screen.rerender({ options: { wheel: false } });
	expect(wheel(track, { deltaX: -80 })).toBe(false);
	await screen.rerender({ options: { wheel: true } });
	expect(wheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(3);
	await screen.unmount();
	expect(wheel(track, { deltaX: -80 })).toBe(false);
});

it('attributes changes, snaps and announcements to the wheel without firing drag events', async () => {
	const onchange = vi.fn();
	const onsnap = vi.fn();
	const ondragstart = vi.fn();
	const changed = vi.fn(() => 'Next photo');
	const { track } = await setup({
		wheel: true,
		onchange,
		onsnap,
		ondragstart,
		announcements: { changed },
	});
	expect(wheel(track, { deltaY: 100, shiftKey: true })).toBe(true);
	const event = expect.objectContaining({ deviceType: 'wheel', currentSlideIndex: 1 });
	expect(onchange).toHaveBeenCalledExactlyOnceWith(event);
	await vi.waitFor(() => expect(onsnap).toHaveBeenCalledExactlyOnceWith(event));
	expect(changed).toHaveBeenCalledExactlyOnceWith(event);
	expect(ondragstart).not.toHaveBeenCalled();
});

it('discards partial movement when reversing at a blocked edge', async () => {
	const { api, track } = await setup({ wheel: true });
	expect(wheel(track, { deltaX: 30 })).toBe(true);
	expect(wheel(track, { deltaX: -20 })).toBe(false);
	expect(wheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(1);
	expect(wheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(2);
});

it('respects reachable edges and never captures a single page', async () => {
	const { track, screen, api } = await setup({ wheel: true, slidesPerView: 4 });
	expect(wheel(track, { deltaX: -80 })).toBe(false);
	expect(wheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(2);
	expect(wheel(track, { deltaX: 80 })).toBe(false);
	const options = { wheel: { releaseOnEdges: false }, slidesPerView: 4 };
	await screen.rerender({ options });
	expect(wheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(2);
	await screen.rerender({ options: { ...options, slidesPerView: 5 } });
	await vi.waitFor(() => expect(api.pages.count).toBe(1));
	expect(wheel(track, { deltaX: 80 })).toBe(false);
});

it.each([true, 'rewind'] as const)(
	'wraps with loop=%s and mirrors only horizontal input in RTL',
	async (loop) => {
		const { track, api } = await setup({ wheel: { axis: 'both' }, loop, dir: 'rtl' });
		expect(wheel(track, { deltaX: 50 })).toBe(true);
		expect(api.pages.current).toBe(5);
		expect(wheel(track, { deltaY: 50 })).toBe(true);
		expect(api.pages.current).toBe(1);
	}
);

it('preserves zoom, canceled events, controls, nested carousels and scrollable content', async () => {
	const { track, api } = await setup({ wheel: { axis: 'both' } });
	expect(wheel(track, { deltaX: 80, ctrlKey: true })).toBe(false);
	expect(wheel(track, { deltaY: 80, metaKey: true })).toBe(false);
	const slide = api.slides.current.element!;
	slide.addEventListener('wheel', (e) => e.preventDefault(), { once: true });
	wheel(slide, { deltaX: 80 });
	const input = document.createElement('input');
	const nested = document.createElement('div');
	nested.className = 'ssc-root';
	const scrollable = document.createElement('div');
	scrollable.style.cssText = 'height: 10px; overflow-y: auto';
	const content = document.createElement('div');
	content.style.height = '100px';
	scrollable.append(content);
	slide.append(input, nested, scrollable);
	for (const target of [input, nested, content]) {
		expect(wheel(target, { deltaY: 80 })).toBe(false);
	}
	expect(api.pages.current).toBe(1);
});

it('defaults to vertical input on a vertical track and respects an explicit axis in RTL', async () => {
	const options = { orientation: 'vertical', dir: 'rtl' } as const;
	const { api, track, screen } = await setup({ ...options, wheel: true });
	(track as HTMLElement).style.height = '200px';
	await vi.waitFor(() => expect(api.track.sizeInView).toBe(200));
	expect(wheel(track, { deltaX: 80 })).toBe(false);
	expect(wheel(track, { deltaY: 80 })).toBe(true);
	expect(api.pages.current).toBe(2);
	await screen.rerender({ options: { ...options, wheel: { axis: 'x' } } });
	expect(wheel(track, { deltaY: 80 })).toBe(false);
	expect(wheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(1);
});
