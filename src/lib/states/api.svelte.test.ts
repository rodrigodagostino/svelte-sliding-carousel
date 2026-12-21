import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { Carousel } from '$lib/index.js';
import Fixture from '$lib/fixtures/Carousel.svelte';

const cleanup: (() => void)[] = [];
afterEach(() => {
	for (const remove of cleanup.splice(0)) remove();
});

function render(options: Carousel.RootProps = {}) {
	const target = document.createElement('div');
	target.style.width = '300px';
	document.body.append(target);
	const fixture = mount(Fixture, {
		target,
		props: { options: { transition: { duration: 0 }, ...options } },
	});
	flushSync();
	cleanup.push(() => {
		void unmount(fixture);
		target.remove();
	});
	const api = fixture.getAPI()!;
	const ready = () =>
		vi.waitFor(() => {
			if (!api.isReady) throw Error('Waiting for measurement');
		});
	return { api, fixture, target, ready };
}

it('rejects early calls, validates indices and clamps to reachable positions', async () => {
	const { api, ready } = render({ slidesPerView: 3 });
	expect(api.goTo(1)).toBe(false);
	await ready();
	expect(api.slidesCount).toBe(5);
	expect(api.pageCount).toBe(3);
	expect(api.paginationProgress).toBeCloseTo(1 / 3);
	expect(api.previousSlideIndex).toBeNull();
	for (const index of [-1, 0, 1.5, NaN, Infinity, 2 ** 53, '1' as unknown as number]) {
		expect(api.goTo(index)).toBe(false);
	}
	expect(api.goTo(100)).toBe(true);
	expect(api.activeSlideIndex).toBe(2);
	expect(api.previousSlideIndex).toBe(0);
	expect(api.paginationProgress).toBe(1);
	expect(api.goTo(4)).toBe(false);
	expect(api.goToNext()).toBe(false);
	expect(api.goToFirst()).toBe(true);
	expect(api.goToLast()).toBe(true);
	expect(api.goTo(-5)).toBe(true);
	expect(api.activeSlideIndex).toBe(0);
});

it('keeps the previous slide element in sync with change events across keyed reorders', async () => {
	const onchange = vi.fn();
	const { api, ready, fixture } = render({ onchange });
	await ready();
	const [first, second] = api.slides;
	expect(api.previousSlide).toBeNull();
	api.goToNext();
	expect(api.previousSlide).toBe(first);
	expect(onchange.mock.lastCall?.[0].previousSlide).toBe(api.previousSlide);

	flushSync(() => fixture.replace(['c', 'b', 'a', 'd', 'e']));
	await ready();
	expect(api.previousSlide).toBe(first);
	api.goToNext();
	expect(api.previousSlide).toBe(second);
	flushSync(() => fixture.replace([]));
	expect(api.previousSlide).toBeNull();
});

it('wraps direct indices only in an effective continuous loop', async () => {
	const loop = render({ loop: true });
	const fallback = render({ loop: true, slidesPerView: 4 });
	const rewind = render({ loop: 'rewind' });
	await Promise.all([loop.ready(), fallback.ready(), rewind.ready()]);
	expect(loop.api.isLoopEnabled).toBe(true);
	expect(loop.api.goTo(-1)).toBe(true);
	expect(loop.api.activeSlideIndex).toBe(4);
	expect(loop.api.goTo(5)).toBe(true);
	expect(loop.api.activeSlideIndex).toBe(0);
	expect(loop.api.goToPrev()).toBe(true);
	expect(loop.api.navigationDirection).toBe('backward');
	expect(fallback.api.isLoopEnabled).toBe(false);
	expect(fallback.api.goTo(-1)).toBe(false);
	expect(rewind.api.isRewindEnabled).toBe(true);
	expect(rewind.api.goTo(-1)).toBe(false);
	expect(rewind.api.goToPrev()).toBe(true);
	expect(rewind.api.activeSlideIndex).toBe(4);
});

it('exposes frozen, ordered measurements and async visibility through replacement and resize', async () => {
	const { api, ready, fixture, target } = render({ slidesPerView: 'auto', dir: 'rtl' });
	await ready();
	expect(api.isRTL).toBe(true);
	expect(api.viewportWidth).toBe(300);
	expect(api.cycleWidth).toBe(600);
	expect(api.slideSizes).toEqual([120, 120, 120, 120, 120]);
	expect(api.slideOffsets).toEqual([0, 120, 240, 360, 480]);
	expect(api.pageOffsets).toEqual([0, 120, 240, 300]);
	await expect.poll(() => api.visibleSlideIndices).toEqual([0, 1, 2]);
	for (const list of [
		api.slides,
		api.slideSizes,
		api.slideOffsets,
		api.pageOffsets,
		api.visibleSlideIndices,
	]) {
		expect(Object.isFrozen(list)).toBe(true);
	}
	const original = api.slides;
	flushSync(() => fixture.replace(['e', 'b', 'f', 'a', 'c']));
	expect(api.isReady).toBe(false);
	expect(api.slideSizes).toEqual([]);
	await ready();
	expect(api.slides.map((s) => s.id)).toEqual(['e', 'b', 'f', 'a', 'c']);
	expect(api.activeSlide).toBe(original[4]);
	target.style.display = 'none';
	await expect.poll(() => api.isReady).toBe(false);
	target.style.width = '240px';
	target.style.display = '';
	await ready();
	await expect.poll(() => api.visibleSlideIndices).toEqual([0, 1]);
	expect(api.viewportWidth).toBe(240);
	flushSync(() => fixture.replace([]));
	expect(api.pageCount).toBe(0);
	expect(api.activeSlide).toBeNull();
	expect(api.goToNext()).toBe(false);
});

it('disconnects retained methods and cancels pending snaps on teardown', async () => {
	const onsnap = vi.fn();
	const { api, ready, fixture } = render({ onsnap });
	const other = render();
	await Promise.all([ready(), other.ready()]);
	const { goToNext } = api;
	expect(goToNext()).toBe(true);
	flushSync(() => fixture.hide());
	expect(fixture.getAPI()).toBeNull();
	expect(api.isReady).toBe(false);
	expect(api.slides).toEqual([]);
	expect(api.previousSlide).toBeNull();
	expect(goToNext()).toBe(false);
	expect(other.api.activeSlideIndex).toBe(0);
	await new Promise(requestAnimationFrame);
	expect(onsnap).not.toHaveBeenCalled();
});

it('settles only the final reentrant move, even with animation disabled', async () => {
	const events: string[] = [];
	const { api, ready, target } = render({
		onchange: ({ activeSlideIndex, deviceType }) => {
			events.push(`change ${deviceType} ${activeSlideIndex}`);
			if (activeSlideIndex === 1) api.goTo(3, { animate: false, duration: 900 });
		},
		onsnap: ({ activeSlideIndex, deviceType }) =>
			events.push(`snap ${deviceType} ${activeSlideIndex}`),
		announcements: {
			changed: ({ deviceType, activeSlideIndex }) => `${deviceType} ${activeSlideIndex}`,
		},
	});
	await ready();
	expect(api.goToNext({ duration: 600, announce: false })).toBe(true);
	expect(api.goTo(3, { announce: false })).toBe(false);
	await expect.poll(() => api.motionState).toBe('idle');
	expect(events).toEqual(['change programmatic 1', 'change programmatic 3', 'snap programmatic 3']);
	expect(target.querySelector('[role=status]')?.textContent).toBe('programmatic 3');
});

it('uses overrides once and preserves defaults for invalid overrides', async () => {
	const { api, ready, target } = render({ transition: { duration: 400, easing: 'linear' } });
	await ready();
	const root = target.querySelector<HTMLElement>('.ssc-root')!;
	const value = (key: string) => root.style.getPropertyValue('--ssc-transition-' + key);
	flushSync(() => api.goTo(1, { duration: 800, easing: 'ease-in' }));
	expect(value('duration')).toBe('800ms');
	expect(value('easing')).toBe('ease-in');
	flushSync(() => api.goTo(2, { animate: false, duration: 700, announce: false }));
	expect(value('duration')).toBe('0ms');
	await expect.poll(() => api.motionState).toBe('idle');
	expect(target.querySelector('[role=status]')?.textContent).toBe('');
	flushSync(() => api.goTo(3, { duration: -1, easing: 'bad' }));
	expect(value('duration')).toBe('400ms');
	expect(value('easing')).toBe('linear');
});

it('controls enabled playback and leaves a disabled carousel at the last position', async () => {
	const playing = render({ autoplay: { delay: 60000 } });
	const disabled = render();
	await Promise.all([playing.ready(), disabled.ready()]);
	const { api } = playing;
	expect(api.isAutoplayEnabled).toBe(true);
	expect(disabled.api.isAutoplayEnabled).toBe(false);
	disabled.api.pauseAutoplay();
	expect(disabled.api.isAutoplayPersistentlyPaused).toBe(false);
	api.pauseAutoplay();
	expect(api.isAutoplayPersistentlyPaused).toBe(true);
	expect(api.autoplayState).toBe('paused');
	api.resumeAutoplay();
	expect(api.isAutoplayPersistentlyPaused).toBe(false);
	expect(api.autoplayState).toBe('playing');
	api.goToLast();
	expect(api.autoplayState).toBe('stopped');
	expect(api.isAutoplayEnabled).toBe(true);
	expect(api.isAutoplayPersistentlyPaused).toBe(false);
	api.resumeAutoplay();
	expect(api.activeSlideIndex).toBe(0);
	disabled.api.goToLast();
	disabled.api.resumeAutoplay();
	expect(disabled.api.activeSlideIndex).toBe(4);
});

it('keeps temporary autoplay pauses separate from the user’s pause choice', async () => {
	const { api, ready, target, fixture } = render({ autoplay: { delay: 60000 } });
	await ready();
	const root = target.querySelector('.ssc-root')!;
	root.dispatchEvent(new PointerEvent('pointerenter'));
	expect(api.autoplayState).toBe('paused');
	expect(api.isAutoplayPersistentlyPaused).toBe(false);
	api.pauseAutoplay();
	root.dispatchEvent(new PointerEvent('pointerleave'));
	expect(api.isAutoplayPersistentlyPaused).toBe(true);
	expect(api.autoplayState).toBe('paused');
	flushSync(() => fixture.hide());
	expect(api.isAutoplayEnabled).toBe(false);
	expect(api.isAutoplayPersistentlyPaused).toBe(false);
});

it('preserves pointer, keyboard and programmatic sources for playback actions', async () => {
	const sources: string[] = [];
	const { api, ready, target } = render({
		autoplay: { delay: 60000, pauseOnHover: false },
		onautoplaypause: ({ deviceType }) => sources.push(deviceType),
		onautoplayresume: ({ deviceType }) => sources.push(deviceType),
	});
	await ready();
	const button = document.createElement('button');
	button.textContent = 'Playback';
	target.append(button);
	button.onclick = api.pauseAutoplay;
	await userEvent.click(button);
	button.onclick = api.resumeAutoplay;
	await userEvent.keyboard('{Enter}');
	flushSync(api.pauseAutoplay);
	flushSync(api.resumeAutoplay);
	expect(sources).toEqual(['pointer', 'keyboard', 'programmatic', 'programmatic']);
});
