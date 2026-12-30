import { flushSync } from 'svelte';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Carousel } from '#lib/index.js';
import { autoplay, autoScroll, wheel } from '#lib/modules/index.js';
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

it('keeps independent root measurements live without playback', async () => {
	const { api } = await setup();
	const root = api.root.element!;
	const button = document.createElement('button');
	root.append(button);
	root.dispatchEvent(new PointerEvent('pointerenter'));
	button.focus();
	expect(api.root.isHovered).toBe(true);
	expect(api.root.isFocused).toBe(true);
	expect(api.root.isDocumentInView).toBe(document.visibilityState === 'visible');
	button.blur();
	root.dispatchEvent(new PointerEvent('pointerleave'));
	expect(api.root.isHovered).toBe(false);
	expect(api.root.isFocused).toBe(false);
});

it('keeps elapsed time across wheel updates and partial wheel movement across delay changes', async () => {
	let threshold = $state(40);
	let delay = $state(60000);
	const gestures = wheel(() => ({ threshold }));
	const playback = autoplay(() => ({ delay }));
	const { api, install } = await setup(playback);
	const root = api.root.element;
	await vi.waitFor(() => expect(playback.delayProgress).toBeGreaterThan(0.001));
	const before = playback.delayProgress;
	await install(playback, gestures);
	flushSync(() => {
		threshold = 60;
	});
	expect(playback.delayProgress).toBeGreaterThanOrEqual(before);
	const move = () => api.track.element!.dispatchEvent(new WheelEvent('wheel', { deltaX: 40 }));
	move();
	expect(api.pages.current).toBe(1);
	flushSync(() => {
		delay = 30000;
	});
	expect(playback.delay).toBe(30000);
	move();
	expect(api.pages.current).toBe(2);
	expect(api.root.element).toBe(root);
});

it('switches playback modes, disconnects retained controls and reads current callbacks', async () => {
	const events: string[] = [];
	let label = $state('first');
	const interval = autoplay(() => ({
		onstart: () => events.push('start'),
		onpause: () => events.push(label),
		onresume: () => events.push('resume'),
		onstop: () => events.push('stop'),
	}));
	const scroll = autoScroll({ speed: 120 });
	const { api, install, unmount } = await setup(interval);
	const { pause, resume } = interval;
	label = 'updated';
	flushSync(pause);
	flushSync(resume);
	await install(scroll);
	expect(events).toEqual(['start', 'updated', 'resume', 'stop']);
	expect(interval.isEnabled).toBe(false);
	expect(interval.delayProgress).toBe(0);
	pause();
	expect(interval.isPausedUntilResume).toBe(false);
	await vi.waitFor(() => expect(api.track.position).toBeGreaterThan(0));
	flushSync(scroll.toggle);
	expect(scroll.state).toBe('paused');
	expect(api.motion.isScrolling).toBe(false);
	await install(interval);
	expect(scroll.isEnabled).toBe(false);
	expect(api.track.position).toBe(0);
	expect(interval.state).toBe('playing');
	expect(events.at(-1)).toBe('start');
	await unmount();
	expect(interval.state).toBe('stopped');
});

it('uses only the first playback module and warns about conflicts in development', async () => {
	const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
	try {
		const interval = autoplay();
		const scroll = autoScroll();
		const { install } = await setup(interval, scroll);
		expect(interval.isEnabled).toBe(true);
		expect(scroll.isEnabled).toBe(false);
		expect(warning).toHaveBeenCalledWith(expect.stringContaining('autoScroll'));
		await install(scroll, interval);
		expect(interval.isEnabled).toBe(false);
		expect(scroll.isEnabled).toBe(true);
	} finally {
		warning.mockRestore();
	}
});
