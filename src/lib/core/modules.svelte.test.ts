import { flushSync } from 'svelte';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Carousel } from '#lib/index.js';
import { wheel } from '#lib/modules/index.js';
import Fixture from '#lib/fixtures/Carousel.svelte';

async function setup(...modules: Carousel.Module[]) {
	const screen = await render(Fixture, { options: { modules } });
	const api = screen.component.getAPI()!;
	await vi.waitFor(() => expect(api.root.isReady).toBe(true));
	return {
		api,
		install: (...modules: Carousel.Module[]) => screen.rerender({ options: { modules } }),
		unmount: () => screen.unmount(),
	};
}

it('owns custom effects and cleanup for each installation, including same-kind replacements', async () => {
	const updates: number[] = [];
	const cleanup = vi.fn();
	const observe = vi.fn((context: Carousel.ModuleContext) => {
		$effect(() => {
			updates.push(context.api.slides.current.index);
		});
		return () => cleanup(context.api.root.element);
	});
	const counter = { kind: 'counter', setup: observe };
	const { api, install, unmount } = await setup(counter);
	expect(observe).toHaveBeenCalledExactlyOnceWith({ api });
	expect(updates).toEqual([0]);
	const gestures = wheel();
	await install(gestures, counter);
	await install(counter, gestures);
	flushSync(() => api.navigation.goToNext({ animate: false }));
	expect(updates).toEqual([0, 1]);
	expect(cleanup).not.toHaveBeenCalled();
	await install({ ...counter });
	expect(cleanup).toHaveBeenCalledTimes(1);
	expect(observe).toHaveBeenCalledTimes(2);
	await install();
	flushSync(() => api.navigation.goToNext({ animate: false }));
	expect(updates).toEqual([0, 1, 1]);
	await install(counter);
	const root = api.root.element;
	await unmount();
	expect(cleanup).toHaveBeenCalledTimes(3);
	expect(cleanup).toHaveBeenLastCalledWith(root);
});
