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
			if (!api.isReady) throw Error('Waiting for measurement');
		});
	return { api, fixture, target, ready };
}

it('rejects early calls, validates indices and clamps to reachable positions', async () => {
	const { api, ready } = render({ slidesPerView: 3 });
	expect(api.currentPage).toBe(0);
	expect(api.goTo(1)).toBe(false);
	await ready();
	expect(api.slideCount).toBe(5);
	expect(api.pageCount).toBe(3);
	expect(api.currentPage).toBe(1);
	expect(api.pageProgress).toBeCloseTo(1 / 3);
	expect(api.progress).toBe(0);
	expect(api.previousSlideIndex).toBeNull();
	for (const index of [-1, 0, 1.5, NaN, Infinity, 2 ** 53, '1' as unknown as number]) {
		expect(api.goTo(index)).toBe(false);
	}
	expect(api.goTo(100)).toBe(true);
	expect(api.currentSlideIndex).toBe(2);
	expect(api.currentPage).toBe(3);
	expect(api.previousSlideIndex).toBe(0);
	expect(api.pageProgress).toBe(1);
	expect(api.goTo(4)).toBe(false);
	expect(api.goToNext()).toBe(false);
	expect(api.goToFirst()).toBe(true);
	expect(api.goToLast()).toBe(true);
	expect(api.goTo(-5)).toBe(true);
	expect(api.currentSlideIndex).toBe(0);
});

it('follows the rendered position while the page already reports the destination', async () => {
	const { api, ready, target } = render({ dir: 'rtl', slidesPerView: 'auto' });
	await ready();
	// The last page is clamped to 300px, so equal page steps cover different distances.
	const track = target.querySelector('.ssc-track__inner')!;
	api.goToLast({ duration: 10000, easing: 'linear' });
	flushSync();
	const [transition] = track.getAnimations();
	transition.pause();
	transition.currentTime = 2500;
	expect(api.pageProgress).toBe(1);
	await expect.poll(() => api.progress).toBeCloseTo(0.25);
	transition.finish();
	await expect.poll(() => api.progress).toBe(1);
	api.goTo(2, { animate: false });
	await expect.poll(() => api.progress).toBeCloseTo(240 / 300);
	expect(api.pageProgress).toBe(3 / 4);
});

it('keeps current and previous slides in sync with change events across keyed reorders', async () => {
	const onchange = vi.fn();
	const { api, ready, fixture } = render({ onchange });
	await ready();
	const [first, second] = api.slides;
	expect(api.currentSlide).toBe(first);
	expect(api.previousSlide).toBeNull();
	api.goToNext();
	expect(api.currentSlide).toBe(second);
	const change = onchange.mock.lastCall?.[0];
	expect(change.currentSlide).toBe(api.currentSlide);
	expect(change.currentSlideId).toBe(second.id);
	expect(change.currentSlideIndex).toBe(api.currentSlideIndex);
	expect(api.previousSlide).toBe(first);
	expect(change.previousSlide).toBe(api.previousSlide);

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
	expect(loop.api.currentSlideIndex).toBe(4);
	expect(loop.api.goTo(5)).toBe(true);
	expect(loop.api.currentSlideIndex).toBe(0);
	expect(loop.api.goToPrev()).toBe(true);
	expect(loop.api.direction).toBe('backward');
	expect(fallback.api.isLoopEnabled).toBe(false);
	expect(fallback.api.goTo(-1)).toBe(false);
	expect(rewind.api.isRewindEnabled).toBe(true);
	expect(rewind.api.goTo(-1)).toBe(false);
	expect(rewind.api.goToPrev()).toBe(true);
	expect(rewind.api.currentSlideIndex).toBe(4);
});

it('includes the trailing gap in the full track size', async () => {
	const { api, ready } = render({ slidesPerView: 'auto', gap: 20 });
	await ready();
	expect(api.visibleTrackSize).toBe(300);
	expect(api.slideSizes).toEqual([120, 120, 120, 120, 120]);
	expect(api.trackSize).toBe(700);
});

it('exposes frozen, ordered measurements and async visibility through replacement and resize', async () => {
	const { api, ready, fixture, target } = render({ slidesPerView: 'auto', dir: 'rtl' });
	await ready();
	expect(api.isRTL).toBe(true);
	expect(api.visibleTrackSize).toBe(300);
	expect(api.trackSize).toBe(600);
	expect(api.slideSizes).toEqual([120, 120, 120, 120, 120]);
	expect(api.slideOffsets).toEqual([0, 120, 240, 360, 480]);
	expect(api.pageOffsets).toEqual([0, 120, 240, 300]);
	await expect.poll(() => api.visibleSlideIndexes).toEqual([0, 1, 2]);
	for (const list of [
		api.slides,
		api.slideSizes,
		api.slideOffsets,
		api.pageOffsets,
		api.visibleSlideIndexes,
	]) {
		expect(Object.isFrozen(list)).toBe(true);
	}
	const original = api.slides;
	flushSync(() => fixture.replace(['e', 'b', 'f', 'a', 'c']));
	expect(api.isReady).toBe(false);
	expect(api.slideSizes).toEqual([]);
	await ready();
	expect(api.slides.map((s) => s.id)).toEqual(['e', 'b', 'f', 'a', 'c']);
	expect(api.currentSlide).toBe(original[4]);
	target.style.display = 'none';
	await expect.poll(() => api.isReady).toBe(false);
	target.style.width = '240px';
	target.style.display = '';
	await ready();
	await expect.poll(() => api.visibleSlideIndexes).toEqual([0, 1]);
	expect(api.visibleTrackSize).toBe(240);
	flushSync(() => fixture.replace([]));
	expect(api.pageCount).toBe(0);
	expect(api.currentPage).toBe(0);
	expect(api.currentSlide).toBeNull();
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
	expect(api.currentPage).toBe(0);
	expect(api.currentSlide).toBeNull();
	expect(api.previousSlide).toBeNull();
	expect(goToNext()).toBe(false);
	expect(other.api.currentSlideIndex).toBe(0);
	await new Promise(requestAnimationFrame);
	expect(onsnap).not.toHaveBeenCalled();
});

it('settles only the final reentrant move, even with animation disabled', async () => {
	const events: string[] = [];
	const { api, ready, target } = render({
		onchange: ({ currentSlideIndex, deviceType }) => {
			events.push(`change ${deviceType} ${currentSlideIndex}`);
			if (currentSlideIndex === 1) api.goTo(3, { animate: false, duration: 900 });
		},
		onsnap: ({ currentSlideIndex, deviceType }) =>
			events.push(`snap ${deviceType} ${currentSlideIndex}`),
		announcements: {
			changed: ({ deviceType, currentSlideIndex }) => `${deviceType} ${currentSlideIndex}`,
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

it('resets autoplay delay progress on navigation, pause, stop and teardown', async () => {
	const { api, ready, fixture } = render({ autoplay: { delay: 60000 } });
	expect(api.autoplayDelayProgress).toBe(0);
	await ready();
	await expect.poll(() => api.autoplayDelayProgress).toBeGreaterThan(0);
	api.goToNext();
	expect(api.autoplayDelayProgress).toBe(0);
	await expect.poll(() => api.autoplayDelayProgress).toBeGreaterThan(0);
	api.pauseAutoplay();
	expect(api.autoplayDelayProgress).toBe(0);
	flushSync();
	api.resumeAutoplay();
	await expect.poll(() => api.autoplayDelayProgress).toBeGreaterThan(0);
	api.goToLast();
	expect(api.autoplayDelayProgress).toBe(0);
	flushSync(() => fixture.hide());
	expect(api.autoplayDelayProgress).toBe(0);
});

it('controls enabled playback and leaves a disabled carousel at the last position', async () => {
	const playing = render({ autoplay: { delay: 60000 } });
	const disabled = render();
	await Promise.all([playing.ready(), disabled.ready()]);
	const { api } = playing;
	expect(api.isAutoplayEnabled).toBe(true);
	expect(disabled.api.isAutoplayEnabled).toBe(false);
	disabled.api.pauseAutoplay();
	expect(disabled.api.isAutoplayPausedUntilResume).toBe(false);
	api.pauseAutoplay();
	expect(api.isAutoplayPausedUntilResume).toBe(true);
	expect(api.autoplayState).toBe('paused');
	api.resumeAutoplay();
	expect(api.isAutoplayPausedUntilResume).toBe(false);
	expect(api.autoplayState).toBe('playing');
	api.goToLast();
	expect(api.autoplayState).toBe('stopped');
	expect(api.isAutoplayEnabled).toBe(true);
	expect(api.isAutoplayPausedUntilResume).toBe(false);
	api.resumeAutoplay();
	expect(api.currentSlideIndex).toBe(0);
	disabled.api.goToLast();
	disabled.api.resumeAutoplay();
	expect(disabled.api.currentSlideIndex).toBe(4);
});

it('keeps temporary autoplay pauses separate from the user’s pause choice', async () => {
	const { api, ready, target, fixture } = render({ autoplay: { delay: 60000 } });
	await ready();
	const root = target.querySelector('.ssc-root')!;
	root.dispatchEvent(new PointerEvent('pointerenter'));
	expect(api.autoplayState).toBe('paused');
	expect(api.isAutoplayPausedUntilResume).toBe(false);
	api.pauseAutoplay();
	root.dispatchEvent(new PointerEvent('pointerleave'));
	expect(api.isAutoplayPausedUntilResume).toBe(true);
	expect(api.autoplayState).toBe('paused');
	flushSync(() => fixture.hide());
	expect(api.isAutoplayEnabled).toBe(false);
	expect(api.isAutoplayPausedUntilResume).toBe(false);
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

it('scrolls backward from the last finite page and resumes after a manual snap', async () => {
	const changes: string[] = [];
	const { api, ready, fixture } = render({
		dir: 'rtl',
		autoplay: { mode: 'continuous', direction: 'backward', speed: 2400, pauseOnHover: false },
		onchange: ({ deviceType, currentSlideIndex }) => changes.push(deviceType + currentSlideIndex),
	});
	await ready();
	await expect.poll(() => api.autoplayState).toBe('stopped');
	expect(api.currentSlideIndex).toBe(0);
	expect(api.autoplayDelayProgress).toBe(0);
	expect(changes).toEqual(['autoplay4', 'autoplay3', 'autoplay2', 'autoplay1', 'autoplay0']);
	api.resumeAutoplay();
	expect(api.currentSlideIndex).toBe(4);
	await expect.poll(() => api.motionState).toBe('scrolling');
	expect(api.goToPrev()).toBe(true);
	expect(api.motionState).toBe('snapping');
	await expect.poll(() => api.motionState).toBe('scrolling');
	flushSync(() => fixture.hide());
	expect(api.autoplayState).toBe('stopped');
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
		expect(api.pageOffsets).toEqual([0, 300, 600, 900, 1200]);
		expect(api.visibleSlideIndexes).toEqual([0]);
		const button = document.createElement('button');
		api.slides[0].append(button);
		button.focus();
		expect(api.goToPrev()).toBe(true);
		await expect.poll(() => onsnap.mock.calls.length).toBe(1);
		expect(api.motionState).toBe('idle');
		expect(api.visibleSlideIndexes).toEqual([4]);
		expect(document.activeElement).toBe(target.querySelector('.ssc-root'));
		expect(api.slides.map((slide) => slide.inert)).toEqual([true, true, true, true, false]);
		expect(getComputedStyle(api.slides[4]).opacity).toBe('1');
		expect(api.goToNext()).toBe(true);
		await expect.poll(() => api.motionState).toBe('idle');
		expect(api.visibleSlideIndexes).toEqual([0]);
	}
);

it.each(['slide', 'fade', 'coverflow', 'cards'] as const)(
	'keeps %s transition state on the track and slide data specific to each slide',
	async (type) => {
		const { api, ready, target } = render({ transition: { type, duration: 1000 } });
		await ready();
		api.goToNext();
		flushSync();
		const track = target.querySelector<HTMLElement>('.ssc-track')!;
		expect({ ...track.dataset }).toEqual({
			transition: type,
			orientation: 'horizontal',
			motionState: 'snapping',
			draggable: 'true',
		});
		for (const slide of api.slides) {
			expect(Object.keys(slide.dataset).sort()).toEqual([
				'isCurrent',
				'isVisible',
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
	outer.api.slides[0].append(inner.target);
	outer.api.goToNext({ duration: 1000 });
	flushSync();

	const slide = getComputedStyle(outer.api.slides[0]);
	const nestedSlide = getComputedStyle(inner.api.slides[0]);
	expect(slide.mixBlendMode).toBe('plus-lighter');
	expect(slide.transitionDuration).toBe('1s');
	expect(nestedSlide.mixBlendMode).toBe('normal');
	expect(nestedSlide.transitionDuration).toBe('0s');
});

it('crossfades only the endpoints of a jump and settles the latest request once', async () => {
	const onsnap = vi.fn();
	const { api, ready, target } = render({ transition: { type: 'fade' }, onsnap });
	await ready();
	api.goToLast({ duration: 10000, easing: 'linear' });
	flushSync();
	const track = target.querySelector('.ssc-track__inner')!;
	const animations = track.getAnimations({ subtree: true });
	expect(animations).toHaveLength(3);
	for (const animation of animations) {
		animation.pause();
		animation.currentTime = 2500;
	}
	await expect.poll(() => api.progress).toBeCloseTo(0.25);
	expect(api.slides.map((slide) => getComputedStyle(slide).opacity)).toEqual([
		'0.75',
		'0',
		'0',
		'0',
		'0.25',
	]);
	api.goTo(2, { animate: false });
	await expect.poll(() => api.motionState).toBe('idle');
	expect(onsnap).toHaveBeenCalledTimes(1);
	expect(api.visibleSlideIndexes).toEqual([2]);
	expect(api.progress).toBe(0.5);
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
	api.slides.forEach((slide, index) => (slide.style.height = heights[index] + 'px'));
	await ready();
	expect(api.visibleTrackSize).toBe(240);
	expect(api.trackSize).toBe(550);
	expect(api.slideSizes).toEqual(heights);
	expect(Object.isFrozen(api.slideSizes)).toBe(true);
	expect(api.slideOffsets).toEqual([0, 90, 210, 310, 470]);
	expect(api.pageOffsets).toEqual([0, 90, 210, 300]);
	api.goToLast();
	await expect.poll(() => api.progress).toBe(1);
	track.style.height = '330px';
	await expect.poll(() => api.visibleTrackSize).toBe(330);
	expect(api.pageOffsets).toEqual([0, 90, 210]);
	expect(api.currentSlideIndex).toBe(2);
});

it('keeps nested tracks independent across orientations and slide sizing modes', async () => {
	const outer = render({ orientation: 'vertical', slidesPerView: 2, gap: 10 });
	const inner = render({ slidesPerView: 'auto' });
	outer.target.querySelector<HTMLElement>('.ssc-track')!.style.height = '250px';
	outer.api.slides[0].append(inner.target);
	await Promise.all([outer.ready(), inner.ready()]);
	expect(outer.api.slideSizes).toEqual([120, 120, 120, 120, 120]);
	expect(outer.api.pageOffsets).toEqual([0, 130, 260, 390]);
	expect(inner.api.slideSizes).toEqual([120, 120, 120, 120, 120]);
	expect(inner.api.pageOffsets).toEqual([0, 120, 240, 300]);
});

it('tracks vertical snap progress and reveals focused controls below the viewport', async () => {
	const { api, target, ready } = render({ orientation: 'vertical', slidesPerView: 'auto' });
	const track = target.querySelector<HTMLElement>('.ssc-track')!;
	track.style.height = '150px';
	for (const slide of api.slides) slide.style.height = '100px';
	const button = document.createElement('button');
	button.style.display = 'block';
	button.style.marginTop = '70px';
	api.slides[1].append(button);
	await ready();
	await expect.poll(() => api.visibleSlideIndexes).toEqual([0, 1]);
	button.focus();
	await expect.poll(() => api.currentSlideIndex).toBe(1);
	await expect.poll(() => api.motionState).toBe('idle');
	api.goToLast({ duration: 10000, easing: 'linear' });
	flushSync();
	const [transition] = track.querySelector('.ssc-track__inner')!.getAnimations();
	transition.pause();
	transition.currentTime = 5000;
	await expect.poll(() => api.progress).toBeCloseTo(225 / 350);
	transition.finish();
	await expect.poll(() => api.progress).toBe(1);
});
