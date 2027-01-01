import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Carousel } from '#lib/index.js';
import { wheel } from '#lib/modules/index.js';
import { slide } from '#lib/transitions/index.js';
import Fixture from '#lib/fixtures/Carousel.svelte';

async function setup(options: Carousel.RootProps = {}) {
	const screen = await render(Fixture, {
		options: { transition: slide({ duration: 0 }), ...options },
	});
	const api = screen.component.getAPI()!;
	await vi.waitFor(() => expect(api.root.isReady).toBe(true));
	const track = screen.container.querySelector('.ssc-track')!;
	return { screen, api, track };
}

function dispatchWheel(target: Element, init: WheelEventInit) {
	const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
	target.dispatchEvent(event);
	return event.defaultPrevented;
}

it('enables wheel navigation independently of dragging and cleans up the listener', async () => {
	const { api, track, screen } = await setup();
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(false);
	await screen.rerender({ options: { modules: [wheel()], draggable: false } });
	expect(dispatchWheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(1);
	expect(dispatchWheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(2);
	expect(dispatchWheel(track, { deltaX: 60 })).toBe(true);
	expect(api.pages.current).toBe(2);
	await screen.rerender({ options: { modules: [] } });
	expect(dispatchWheel(track, { deltaX: -80 })).toBe(false);
	await screen.rerender({ options: { modules: [wheel()] } });
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(3);
	await screen.unmount();
	expect(dispatchWheel(track, { deltaX: -80 })).toBe(false);
});

it('attributes changes, snaps and announcements to the wheel without firing drag events', async () => {
	const onchange = vi.fn();
	const onsnap = vi.fn();
	const ondragstart = vi.fn();
	const changed = vi.fn(() => 'Next photo');
	const { track } = await setup({
		modules: [wheel()],
		onchange,
		onsnap,
		ondragstart,
		announcements: { changed },
	});
	expect(dispatchWheel(track, { deltaY: 100, shiftKey: true })).toBe(true);
	const event = expect.objectContaining({ deviceType: 'wheel', currentSlideIndex: 1 });
	expect(onchange).toHaveBeenCalledExactlyOnceWith(event);
	await vi.waitFor(() => expect(onsnap).toHaveBeenCalledExactlyOnceWith(event));
	expect(changed).toHaveBeenCalledExactlyOnceWith(event);
	expect(ondragstart).not.toHaveBeenCalled();
});

it('discards partial movement when reversing at a blocked edge', async () => {
	const { api, track } = await setup({ modules: [wheel()] });
	expect(dispatchWheel(track, { deltaX: 30 })).toBe(true);
	expect(dispatchWheel(track, { deltaX: -20 })).toBe(false);
	expect(dispatchWheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(1);
	expect(dispatchWheel(track, { deltaX: 20 })).toBe(true);
	expect(api.pages.current).toBe(2);
});

it('respects reachable edges and never captures a single page', async () => {
	const { track, screen, api } = await setup({ modules: [wheel()], slidesPerView: 4 });
	expect(dispatchWheel(track, { deltaX: -80 })).toBe(false);
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(2);
	api.navigation.goToLast({ animate: false });
	expect(api.pages.current).toBe(5);
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(false);
	const options = { modules: [wheel({ releaseOnEdges: false })], slidesPerView: 4 };
	await screen.rerender({ options });
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(5);
	screen.component.replace(['a']);
	await vi.waitFor(() => expect(api.pages.count).toBe(1));
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(false);
});

it.each([true, 'rewind'] as const)(
	'wraps with loop=%s and mirrors only horizontal input in RTL',
	async (loop) => {
		const { track, api } = await setup({ modules: [wheel({ axis: 'both' })], loop, dir: 'rtl' });
		expect(dispatchWheel(track, { deltaX: 50 })).toBe(true);
		expect(api.pages.current).toBe(5);
		expect(dispatchWheel(track, { deltaY: 50 })).toBe(true);
		expect(api.pages.current).toBe(1);
	}
);

it('preserves zoom, canceled events, controls, nested carousels and scrollable content', async () => {
	const { track, api } = await setup({ modules: [wheel({ axis: 'both' })] });
	expect(dispatchWheel(track, { deltaX: 80, ctrlKey: true })).toBe(false);
	expect(dispatchWheel(track, { deltaY: 80, metaKey: true })).toBe(false);
	const slide = api.slides.current.element!;
	slide.addEventListener('wheel', (e) => e.preventDefault(), { once: true });
	dispatchWheel(slide, { deltaX: 80 });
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
		expect(dispatchWheel(target, { deltaY: 80 })).toBe(false);
	}
	expect(api.pages.current).toBe(1);
});

it('defaults to vertical input on a vertical track and respects an explicit axis in RTL', async () => {
	const options = { orientation: 'vertical', dir: 'rtl' } as const;
	const { api, track, screen } = await setup({ ...options, modules: [wheel()] });
	(track as HTMLElement).style.height = '200px';
	await vi.waitFor(() => expect(api.track.sizeInView).toBe(200));
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(false);
	expect(dispatchWheel(track, { deltaY: 80 })).toBe(true);
	expect(api.pages.current).toBe(2);
	await screen.rerender({ options: { ...options, modules: [wheel({ axis: 'x' })] } });
	expect(dispatchWheel(track, { deltaY: 80 })).toBe(false);
	expect(dispatchWheel(track, { deltaX: 80 })).toBe(true);
	expect(api.pages.current).toBe(1);
});
