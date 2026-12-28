import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { Carousel } from '#lib/index.js';
import Fixture from '#lib/fixtures/Carousel.svelte';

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
			if (!api.root.isReady) throw Error('Waiting for measurement');
		});
	return { api, fixture, target, ready };
}

it('rejects early calls, validates indices and clamps to reachable positions', async () => {
	const { api, ready } = render({ slidesPerView: 3 });
	expect(api.pages.current).toBe(0);
	expect(api.navigation.goTo(1)).toBe(false);
	await ready();
	expect(api.slides.count).toBe(5);
	expect(api.pages.count).toBe(3);
	expect(api.pages.current).toBe(1);
	expect(api.pages.progress).toBeCloseTo(1 / 3);
	expect(api.track.progress).toBe(0);
	expect(api.slides.previous.index).toBeNull();
	for (const index of [-1, 0, 1.5, NaN, Infinity, 2 ** 53, '1' as unknown as number]) {
		expect(api.navigation.goTo(index)).toBe(false);
	}
	expect(api.navigation.goTo(100)).toBe(true);
	expect(api.slides.current.index).toBe(2);
	expect(api.pages.current).toBe(3);
	expect(api.slides.previous.index).toBe(0);
	expect(api.pages.progress).toBe(1);
	expect(api.navigation.goTo(4)).toBe(false);
	expect(api.navigation.goToNext()).toBe(false);
	expect(api.navigation.goToFirst()).toBe(true);
	expect(api.navigation.goToLast()).toBe(true);
	expect(api.navigation.goTo(-5)).toBe(true);
	expect(api.slides.current.index).toBe(0);
});

it('follows the rendered position while the page already reports the destination', async () => {
	const { api, ready, target } = render({ dir: 'rtl', slidesPerView: 'auto' });
	await ready();
	// The last page is clamped to 300px, so equal page steps cover different distances.
	const track = target.querySelector('.ssc-track__inner')!;
	api.navigation.goToLast({ duration: 10000, easing: 'linear' });
	flushSync();
	const [transition] = track.getAnimations();
	transition.pause();
	transition.currentTime = 2500;
	expect(api.pages.progress).toBe(1);
	await expect.poll(() => api.track.progress).toBeCloseTo(0.25);
	transition.finish();
	await expect.poll(() => api.track.progress).toBe(1);
	api.navigation.goTo(2, { animate: false });
	await expect.poll(() => api.track.progress).toBeCloseTo(240 / 300);
	expect(api.pages.progress).toBe(3 / 4);
});

it('keeps current and previous slides in sync with change events across keyed reorders', async () => {
	const onchange = vi.fn();
	const { api, ready, fixture } = render({ onchange });
	await ready();
	const [first, second] = api.slides.elements;
	expect(api.slides.current.element).toBe(first);
	expect(api.slides.previous.element).toBeNull();
	api.navigation.goToNext();
	expect(api.slides.current.element).toBe(second);
	const change = onchange.mock.lastCall?.[0];
	expect(change.currentSlide).toBe(api.slides.current.element);
	expect(change.currentSlideId).toBe(second.id);
	expect(change.currentSlideIndex).toBe(api.slides.current.index);
	expect(api.slides.previous.element).toBe(first);
	expect(change.previousSlide).toBe(api.slides.previous.element);

	flushSync(() => fixture.replace(['c', 'b', 'a', 'd', 'e']));
	await ready();
	expect(api.slides.previous.element).toBe(first);
	api.navigation.goToNext();
	expect(api.slides.previous.element).toBe(second);
	flushSync(() => fixture.replace([]));
	expect(api.slides.previous.element).toBeNull();
});

it('wraps direct indices only in an effective continuous loop', async () => {
	const loop = render({ loop: true });
	const fallback = render({ loop: true, slidesPerView: 4 });
	const rewind = render({ loop: 'rewind' });
	await Promise.all([loop.ready(), fallback.ready(), rewind.ready()]);
	expect(loop.api.navigation.loop).toBe(true);
	expect(loop.api.navigation.goTo(-1)).toBe(true);
	expect(loop.api.slides.current.index).toBe(4);
	expect(loop.api.navigation.goTo(5)).toBe(true);
	expect(loop.api.slides.current.index).toBe(0);
	expect(loop.api.navigation.goToPrev()).toBe(true);
	expect(loop.api.motion.direction).toBe('backward');
	expect(fallback.api.navigation.loop).toBe(false);
	expect(fallback.api.navigation.goTo(-1)).toBe(false);
	expect(rewind.api.navigation.loop).toBe('rewind');
	expect(rewind.api.navigation.goTo(-1)).toBe(false);
	expect(rewind.api.navigation.goToPrev()).toBe(true);
	expect(rewind.api.slides.current.index).toBe(4);
});

it('includes the trailing gap in the full track size', async () => {
	const { api, ready } = render({ slidesPerView: 'auto', gap: 20 });
	await ready();
	expect(api.track.sizeInView).toBe(300);
	expect(api.slides.sizes).toEqual([120, 120, 120, 120, 120]);
	expect(api.track.size).toBe(700);
});

it('exposes frozen, ordered measurements and async visibility through replacement and resize', async () => {
	const { api, ready, fixture, target } = render({ slidesPerView: 'auto', dir: 'rtl' });
	await ready();
	expect(api.root.isRTL).toBe(true);
	expect(api.track.sizeInView).toBe(300);
	expect(api.track.size).toBe(600);
	expect(api.slides.sizes).toEqual([120, 120, 120, 120, 120]);
	expect(api.slides.offsets).toEqual([0, 120, 240, 360, 480]);
	expect(api.pages.offsets).toEqual([0, 120, 240, 300]);
	await expect.poll(() => api.slides.indexesInView).toEqual([0, 1, 2]);
	for (const list of [
		api.slides.elements,
		api.slides.sizes,
		api.slides.offsets,
		api.pages.offsets,
		api.slides.indexesInView,
	]) {
		expect(Object.isFrozen(list)).toBe(true);
	}
	const original = api.slides.elements;
	flushSync(() => fixture.replace(['e', 'b', 'f', 'a', 'c']));
	expect(api.root.isReady).toBe(false);
	expect(api.slides.sizes).toEqual([]);
	await ready();
	expect(api.slides.elements.map((s) => s.id)).toEqual(['e', 'b', 'f', 'a', 'c']);
	expect(api.slides.current.element).toBe(original[4]);
	target.style.display = 'none';
	await expect.poll(() => api.root.isReady).toBe(false);
	target.style.width = '240px';
	target.style.display = '';
	await ready();
	await expect.poll(() => api.slides.indexesInView).toEqual([0, 1]);
	expect(api.track.sizeInView).toBe(240);
	flushSync(() => fixture.replace([]));
	expect(api.pages.count).toBe(0);
	expect(api.pages.current).toBe(0);
	expect(api.slides.current.element).toBeNull();
	expect(api.navigation.goToNext()).toBe(false);
});

it('disconnects retained methods and cancels pending snaps on teardown', async () => {
	const onsnap = vi.fn();
	const { api, ready, fixture } = render({ onsnap });
	const other = render();
	await Promise.all([ready(), other.ready()]);
	const { slides, navigation } = api;
	const { current, previous } = slides;
	for (const group of [api, ...Object.values(api), current, previous]) {
		expect(Object.isFrozen(group)).toBe(true);
	}
	const { goToNext } = navigation;
	expect(goToNext()).toBe(true);
	expect(current.index).toBe(1);
	expect(previous.index).toBe(0);
	flushSync(() => fixture.hide());
	expect(fixture.getAPI()).toBeNull();
	expect(api.root.isReady).toBe(false);
	expect(api.slides.elements).toEqual([]);
	expect(api.pages.current).toBe(0);
	expect(api.slides.current.element).toBeNull();
	expect(api.slides.previous.element).toBeNull();
	expect(current.element).toBeNull();
	expect(previous.index).toBeNull();
	expect(goToNext()).toBe(false);
	expect(other.api.slides.current.index).toBe(0);
	await new Promise(requestAnimationFrame);
	expect(onsnap).not.toHaveBeenCalled();
});

it('settles only the final reentrant move, even with animation disabled', async () => {
	const events: string[] = [];
	const { api, ready, target } = render({
		onchange: ({ currentSlideIndex, deviceType }) => {
			events.push(`change ${deviceType} ${currentSlideIndex}`);
			if (currentSlideIndex === 1) api.navigation.goTo(3, { animate: false, duration: 900 });
		},
		onsnap: ({ currentSlideIndex, deviceType }) =>
			events.push(`snap ${deviceType} ${currentSlideIndex}`),
		announcements: {
			changed: ({ deviceType, currentSlideIndex }) => `${deviceType} ${currentSlideIndex}`,
		},
	});
	await ready();
	expect(api.navigation.goToNext({ duration: 600, announce: false })).toBe(true);
	expect(api.navigation.goTo(3, { announce: false })).toBe(false);
	await expect.poll(() => api.motion.state).toBe('idle');
	expect(events).toEqual(['change programmatic 1', 'change programmatic 3', 'snap programmatic 3']);
	expect(target.querySelector('[role=status]')?.textContent).toBe('programmatic 3');
});

it('uses overrides once and preserves defaults for invalid overrides', async () => {
	const { api, ready, target } = render({ transition: { duration: 400, easing: 'linear' } });
	await ready();
	const root = target.querySelector<HTMLElement>('.ssc-root')!;
	const value = (key: string) => root.style.getPropertyValue('--ssc-transition-' + key);
	flushSync(() => api.navigation.goTo(1, { duration: 800, easing: 'ease-in' }));
	expect(value('duration')).toBe('800ms');
	expect(value('easing')).toBe('ease-in');
	flushSync(() => api.navigation.goTo(2, { animate: false, duration: 700, announce: false }));
	expect(value('duration')).toBe('0ms');
	await expect.poll(() => api.motion.state).toBe('idle');
	expect(target.querySelector('[role=status]')?.textContent).toBe('');
	flushSync(() => api.navigation.goTo(3, { duration: -1, easing: 'bad' }));
	expect(value('duration')).toBe('400ms');
	expect(value('easing')).toBe('linear');
});

it('resets autoplay delay progress on navigation, pause, stop and teardown', async () => {
	const { api, ready, fixture } = render({ autoplay: { delay: 60000 } });
	expect(api.autoplay.delayProgress).toBe(0);
	await ready();
	await expect.poll(() => api.autoplay.delayProgress).toBeGreaterThan(0);
	api.navigation.goToNext();
	expect(api.autoplay.delayProgress).toBe(0);
	await expect.poll(() => api.autoplay.delayProgress).toBeGreaterThan(0);
	api.autoplay.pause();
	expect(api.autoplay.delayProgress).toBe(0);
	flushSync();
	api.autoplay.resume();
	await expect.poll(() => api.autoplay.delayProgress).toBeGreaterThan(0);
	api.navigation.goToLast();
	expect(api.autoplay.delayProgress).toBe(0);
	flushSync(() => fixture.hide());
	expect(api.autoplay.delayProgress).toBe(0);
});

it('controls enabled playback and leaves a disabled carousel at the last position', async () => {
	const playing = render({ autoplay: { delay: 60000 } });
	const disabled = render();
	await Promise.all([playing.ready(), disabled.ready()]);
	const { api } = playing;
	expect(api.autoplay.isEnabled).toBe(true);
	expect(disabled.api.autoplay.isEnabled).toBe(false);
	disabled.api.autoplay.pause();
	expect(disabled.api.autoplay.isPausedUntilResume).toBe(false);
	api.autoplay.pause();
	expect(api.autoplay.isPausedUntilResume).toBe(true);
	expect(api.autoplay.state).toBe('paused');
	api.autoplay.resume();
	expect(api.autoplay.isPausedUntilResume).toBe(false);
	expect(api.autoplay.state).toBe('playing');
	api.navigation.goToLast();
	expect(api.autoplay.state).toBe('stopped');
	expect(api.autoplay.isEnabled).toBe(true);
	expect(api.autoplay.isPausedUntilResume).toBe(false);
	api.autoplay.resume();
	expect(api.slides.current.index).toBe(0);
	disabled.api.navigation.goToLast();
	disabled.api.autoplay.resume();
	expect(disabled.api.slides.current.index).toBe(4);
});

it('keeps temporary autoplay pauses separate from the user’s pause choice', async () => {
	const { api, ready, target, fixture } = render({ autoplay: { delay: 60000 } });
	await ready();
	const root = target.querySelector('.ssc-root')!;
	root.dispatchEvent(new PointerEvent('pointerenter'));
	expect(api.autoplay.state).toBe('paused');
	expect(api.autoplay.isPausedUntilResume).toBe(false);
	api.autoplay.pause();
	root.dispatchEvent(new PointerEvent('pointerleave'));
	expect(api.autoplay.isPausedUntilResume).toBe(true);
	expect(api.autoplay.state).toBe('paused');
	flushSync(() => fixture.hide());
	expect(api.autoplay.isEnabled).toBe(false);
	expect(api.autoplay.isPausedUntilResume).toBe(false);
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
	button.onclick = api.autoplay.pause;
	await userEvent.click(button);
	button.onclick = api.autoplay.resume;
	await userEvent.keyboard('{Enter}');
	flushSync(api.autoplay.pause);
	flushSync(api.autoplay.resume);
	expect(sources).toEqual(['pointer', 'keyboard', 'programmatic', 'programmatic']);
});

it('scrolls backward from the last finite page and resumes after a manual snap', async () => {
	const changes: string[] = [];
	const { api, ready, fixture } = render({
		dir: 'rtl',
		autoplay: { mode: 'continuous', direction: 'backward', speed: 2400, pauseOnHover: false },
		onchange: ({ deviceType, currentSlideIndex }) => changes.push(deviceType + currentSlideIndex),
	});
	await ready();
	await expect.poll(() => api.autoplay.state).toBe('stopped');
	expect(api.slides.current.index).toBe(0);
	expect(api.autoplay.delayProgress).toBe(0);
	expect(changes).toEqual(['autoplay4', 'autoplay3', 'autoplay2', 'autoplay1', 'autoplay0']);
	api.autoplay.resume();
	expect(api.slides.current.index).toBe(4);
	await expect.poll(() => api.motion.state).toBe('scrolling');
	expect(api.navigation.goToPrev()).toBe(true);
	expect(api.motion.state).toBe('snapping');
	await expect.poll(() => api.motion.state).toBe('scrolling');
	flushSync(() => fixture.hide());
	expect(api.autoplay.state).toBe('stopped');
});

it.each(['fade', 'cards'] as const)(
	'navigates the full %s stack and keeps only the active slide interactive',
	async (type) => {
		const onsnap = vi.fn();
		const { api, ready, target } = render({
			transition: { type, duration: 0 },
			slidesPerView: 3,
			gap: 20,
			loop: true,
			onsnap,
		});
		await ready();
		expect(api.pages.offsets).toEqual([0, 300, 600, 900, 1200]);
		expect(api.slides.indexesInView).toEqual([0]);
		const button = document.createElement('button');
		api.slides.elements[0].append(button);
		button.focus();
		expect(api.navigation.goToPrev()).toBe(true);
		await expect.poll(() => onsnap.mock.calls.length).toBe(1);
		expect(api.motion.state).toBe('idle');
		expect(api.slides.indexesInView).toEqual([4]);
		expect(document.activeElement).toBe(target.querySelector('.ssc-root'));
		expect(api.slides.elements.map((slide) => slide.inert)).toEqual([
			true,
			true,
			true,
			true,
			false,
		]);
		expect(getComputedStyle(api.slides.elements[4]).opacity).toBe('1');
		expect(api.navigation.goToNext()).toBe(true);
		await expect.poll(() => api.motion.state).toBe('idle');
		expect(api.slides.indexesInView).toEqual([0]);
	}
);

it.each(['slide', 'fade', 'coverflow', 'cards'] as const)(
	'keeps %s transition state on the track and slide data specific to each slide',
	async (type) => {
		const { api, ready, target } = render({ transition: { type, duration: 1000 } });
		await ready();
		api.navigation.goToNext();
		flushSync();
		const track = target.querySelector<HTMLElement>('.ssc-track')!;
		expect({ ...track.dataset }).toEqual({
			transition: type,
			orientation: 'horizontal',
			motionState: 'snapping',
			draggable: 'true',
		});
		for (const slide of api.slides.elements) {
			expect(Object.keys(slide.dataset).sort()).toEqual([
				'isCurrent',
				'isInView',
				'slideId',
				'slideIndex',
			]);
		}
	}
);

it('keeps fade styles local to the snapping carousel', async () => {
	const outer = render({ transition: { type: 'fade' } });
	const inner = render();
	await Promise.all([outer.ready(), inner.ready()]);
	outer.api.slides.elements[0].append(inner.target);
	outer.api.navigation.goToNext({ duration: 1000 });
	flushSync();

	const slide = getComputedStyle(outer.api.slides.elements[0]);
	const nestedSlide = getComputedStyle(inner.api.slides.elements[0]);
	expect(slide.mixBlendMode).toBe('plus-lighter');
	expect(slide.transitionDuration).toBe('1s');
	expect(nestedSlide.mixBlendMode).toBe('normal');
	expect(nestedSlide.transitionDuration).toBe('0s');
});

it('crossfades only the endpoints of a jump and settles the latest request once', async () => {
	const onsnap = vi.fn();
	const { api, ready, target } = render({ transition: { type: 'fade' }, onsnap });
	await ready();
	api.navigation.goToLast({ duration: 10000, easing: 'linear' });
	flushSync();
	const track = target.querySelector('.ssc-track__inner')!;
	const animations = track.getAnimations({ subtree: true });
	expect(animations).toHaveLength(3);
	for (const animation of animations) {
		animation.pause();
		animation.currentTime = 2500;
	}
	await expect.poll(() => api.track.progress).toBeCloseTo(0.25);
	expect(api.slides.elements.map((slide) => getComputedStyle(slide).opacity)).toEqual([
		'0.75',
		'0',
		'0',
		'0',
		'0.25',
	]);
	api.navigation.goTo(2, { animate: false });
	await expect.poll(() => api.motion.state).toBe('idle');
	expect(onsnap).toHaveBeenCalledTimes(1);
	expect(api.slides.indexesInView).toEqual([2]);
	expect(api.track.progress).toBe(0.5);
});

it('measures variable heights from the top in RTL and updates after resizing', async () => {
	const { api, target, ready } = render({
		orientation: 'vertical',
		dir: 'rtl',
		slidesPerView: 'auto',
		gap: 10,
	});
	const track = target.querySelector<HTMLElement>('.ssc-track')!;
	track.style.height = '240px';
	const heights = [80, 110, 90, 150, 70];
	api.slides.elements.forEach((slide, index) => (slide.style.height = heights[index] + 'px'));
	await ready();
	expect(api.track.sizeInView).toBe(240);
	expect(api.track.size).toBe(550);
	expect(api.slides.sizes).toEqual(heights);
	expect(Object.isFrozen(api.slides.sizes)).toBe(true);
	expect(api.slides.offsets).toEqual([0, 90, 210, 310, 470]);
	expect(api.pages.offsets).toEqual([0, 90, 210, 300]);
	api.navigation.goToLast();
	await expect.poll(() => api.track.progress).toBe(1);
	track.style.height = '330px';
	await expect.poll(() => api.track.sizeInView).toBe(330);
	expect(api.pages.offsets).toEqual([0, 90, 210]);
	expect(api.slides.current.index).toBe(2);
});

it('keeps nested tracks independent across orientations and slide sizing modes', async () => {
	const outer = render({ orientation: 'vertical', slidesPerView: 2, gap: 10 });
	const inner = render({ slidesPerView: 'auto' });
	outer.target.querySelector<HTMLElement>('.ssc-track')!.style.height = '250px';
	outer.api.slides.elements[0].append(inner.target);
	await Promise.all([outer.ready(), inner.ready()]);
	expect(outer.api.slides.sizes).toEqual([120, 120, 120, 120, 120]);
	expect(outer.api.pages.offsets).toEqual([0, 130, 260, 390]);
	expect(inner.api.slides.sizes).toEqual([120, 120, 120, 120, 120]);
	expect(inner.api.pages.offsets).toEqual([0, 120, 240, 300]);
});

it('tracks vertical snap progress and reveals focused controls below the viewport', async () => {
	const { api, target, ready } = render({ orientation: 'vertical', slidesPerView: 'auto' });
	const track = target.querySelector<HTMLElement>('.ssc-track')!;
	track.style.height = '150px';
	for (const slide of api.slides.elements) slide.style.height = '100px';
	const button = document.createElement('button');
	button.style.display = 'block';
	button.style.marginTop = '70px';
	api.slides.elements[1].append(button);
	await ready();
	await expect.poll(() => api.slides.indexesInView).toEqual([0, 1]);
	button.focus();
	await expect.poll(() => api.slides.current.index).toBe(1);
	await expect.poll(() => api.motion.state).toBe('idle');
	api.navigation.goToLast({ duration: 10000, easing: 'linear' });
	flushSync();
	const [transition] = track.querySelector('.ssc-track__inner')!.getAnimations();
	transition.pause();
	transition.currentTime = 5000;
	await expect.poll(() => api.track.progress).toBeCloseTo(225 / 350);
	transition.finish();
	await expect.poll(() => api.track.progress).toBe(1);
});
