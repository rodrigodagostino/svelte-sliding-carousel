import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { Carousel } from '#lib/index.js';
import { autoplay, autoScroll } from '#lib/modules/index.js';
import * as transitions from '#lib/transitions/index.js';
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
		props: { options: { transition: transitions.slide({ duration: 0 }), ...options } },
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
	expect(api.pages.count).toBe(5);
	expect(api.pages.current).toBe(1);
	expect(api.pages.progress).toBeCloseTo(1 / 5);
	expect(api.track.progress).toBe(0);
	expect(api.slides.previous.index).toBeNull();
	for (const index of [-1, 0, 1.5, NaN, Infinity, 2 ** 53, '1' as unknown as number]) {
		expect(api.navigation.goTo(index)).toBe(false);
	}
	expect(api.navigation.goTo(100)).toBe(true);
	expect(api.slides.current.index).toBe(4);
	expect(api.pages.current).toBe(5);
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
	await expect.poll(() => api.track.progress).toBeCloseTo(240 / 480);
	expect(api.pages.progress).toBe(3 / 5);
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
	expect(api.pages.offsets).toEqual([0, 120, 240, 360, 480]);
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

it('keeps visible indexes in slide order when wrapping in either direction', async () => {
	const { api, ready } = render({ loop: true, slidesPerView: 3 });
	await ready();
	await expect.poll(() => api.slides.indexesInView).toEqual([0, 1, 2]);
	api.navigation.goToPrev();
	await expect.poll(() => api.slides.indexesInView).toEqual([0, 1, 4]);
	expect(api.slides.elements[2].inert).toBe(true);
	expect(api.slides.elements[4].inert).toBe(false);
	api.navigation.goToNext();
	await expect.poll(() => api.slides.indexesInView).toEqual([0, 1, 2]);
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
	const { api, ready, target } = render({
		transition: transitions.slide({ duration: 400, easing: 'linear' }),
	});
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
	const playback = autoplay({ delay: 60000 });
	const { api, ready, fixture } = render({ modules: [playback] });
	expect(playback.delayProgress).toBe(0);
	await ready();
	await expect.poll(() => playback.delayProgress).toBeGreaterThan(0);
	api.navigation.goToNext();
	expect(playback.delayProgress).toBe(0);
	await expect.poll(() => playback.delayProgress).toBeGreaterThan(0);
	playback.pause();
	expect(playback.delayProgress).toBe(0);
	flushSync();
	playback.resume();
	await expect.poll(() => playback.delayProgress).toBeGreaterThan(0);
	api.navigation.goToLast();
	expect(playback.delayProgress).toBe(0);
	flushSync(() => fixture.hide());
	expect(playback.delayProgress).toBe(0);
});

it('controls enabled playback and leaves a disabled carousel at the last position', async () => {
	const playback = autoplay({ delay: 60000 });
	const playing = render({ modules: [playback] });
	const detached = autoplay();
	const disabled = render();
	await Promise.all([playing.ready(), disabled.ready()]);
	const { api } = playing;
	expect(playback.isEnabled).toBe(true);
	expect(detached.isEnabled).toBe(false);
	expect(disabled.api).not.toHaveProperty('autoplay');
	detached.pause();
	expect(detached.isPausedUntilResume).toBe(false);
	playback.pause();
	expect(playback.isPausedUntilResume).toBe(true);
	expect(playback.state).toBe('paused');
	playback.resume();
	expect(playback.isPausedUntilResume).toBe(false);
	expect(playback.state).toBe('playing');
	api.navigation.goToLast();
	expect(playback.state).toBe('stopped');
	expect(playback.isEnabled).toBe(true);
	expect(playback.isPausedUntilResume).toBe(false);
	playback.resume();
	expect(api.slides.current.index).toBe(0);
	disabled.api.navigation.goToLast();
	detached.resume();
	expect(disabled.api.slides.current.index).toBe(4);
});

it('keeps temporary autoplay pauses separate from the user’s pause choice', async () => {
	const playback = autoplay({ delay: 60000 });
	const { ready, target, fixture } = render({ modules: [playback] });
	await ready();
	const root = target.querySelector('.ssc-root')!;
	root.dispatchEvent(new PointerEvent('pointerenter'));
	expect(playback.state).toBe('paused');
	expect(playback.isPausedUntilResume).toBe(false);
	playback.pause();
	root.dispatchEvent(new PointerEvent('pointerleave'));
	expect(playback.isPausedUntilResume).toBe(true);
	expect(playback.state).toBe('paused');
	flushSync(() => fixture.hide());
	expect(playback.isEnabled).toBe(false);
	expect(playback.isPausedUntilResume).toBe(false);
});

it('preserves pointer, keyboard and programmatic sources for playback actions', async () => {
	const sources: string[] = [];
	const playback = autoplay({
		delay: 60000,
		pauseOnHover: false,
		onpause: ({ deviceType }) => sources.push(deviceType),
		onresume: ({ deviceType }) => sources.push(deviceType),
	});
	const { ready, target } = render({ modules: [playback] });
	await ready();
	const button = document.createElement('button');
	button.textContent = 'Playback';
	target.append(button);
	button.onclick = playback.pause;
	await userEvent.click(button);
	button.onclick = playback.resume;
	await userEvent.keyboard('{Enter}');
	flushSync(playback.pause);
	flushSync(playback.resume);
	expect(sources).toEqual(['pointer', 'keyboard', 'programmatic', 'programmatic']);
});

it('scrolls backward from the last finite page and resumes after a manual snap', async () => {
	const changes: string[] = [];
	const playback = autoScroll({ direction: 'backward', speed: 2400, pauseOnHover: false });
	const { api, ready, fixture } = render({
		dir: 'rtl',
		modules: [playback],
		onchange: ({ deviceType, currentSlideIndex }) => changes.push(deviceType + currentSlideIndex),
	});
	await ready();
	await expect.poll(() => playback.state).toBe('stopped');
	expect(api.slides.current.index).toBe(0);
	expect(playback).not.toHaveProperty('delayProgress');
	expect(changes).toEqual(['autoplay4', 'autoplay3', 'autoplay2', 'autoplay1', 'autoplay0']);
	playback.resume();
	expect(api.slides.current.index).toBe(4);
	await expect.poll(() => api.motion.state).toBe('scrolling');
	expect(api.motion.isScrolling).toBe(true);
	expect(playback.mode).toBe('continuous');
	expect(playback.speed).toBe(2400);
	expect(playback.direction).toBe('backward');
	expect(api.navigation.goToPrev()).toBe(true);
	expect(api.motion.state).toBe('snapping');
	await expect.poll(() => api.motion.state).toBe('scrolling');
	flushSync(() => fixture.hide());
	expect(playback.state).toBe('stopped');
});

it('uses the same timing and layout for implicit and explicit sliding', async () => {
	const implicit = render({ transition: undefined });
	const explicit = render({ transition: transitions.slide() });
	await Promise.all([implicit.ready(), explicit.ready()]);
	for (const { api } of [implicit, explicit]) {
		expect(api.motion.transition).toBe('slide');
		expect(api.track.align).toBe('start');
		expect(api.slides.current.size).toBe(300);
		const style = api.root.element!.style;
		expect(style.getPropertyValue('--ssc-transition-duration')).toBe('520ms');
		expect(style.getPropertyValue('--ssc-transition-easing')).toBe(
			'cubic-bezier(0.32, 0.72, 0, 1)'
		);
	}
});

it('passes live and CSS endpoint positions to a custom stack across the loop seam', async () => {
	const transition = transitions.createTransition(
		'zoom',
		{ duration: 10000, easing: 'linear' },
		{
			isStacked: true,
			getSlideStyles(context) {
				const { position, displayPosition } = context;
				return {
					transform: `scale(${Math.max(0, 1 - Math.abs(position))})`,
					zIndex: displayPosition === 0 ? 1 : 0,
				};
			},
		}
	);
	const { api, ready, target } = render({ transition, loop: true });
	await ready();
	expect(api.motion.transition).toBe('zoom');
	expect(target.querySelector('.ssc-root')).toHaveAttribute('data-transition', 'zoom');
	expect(api.track.element).toHaveAttribute('data-transition', 'zoom');
	const slides = api.slides.elements;
	flushSync(() => api.navigation.goToPrev());
	const [animation] = api.track.element!.getAnimations({ subtree: true });
	animation.pause();
	animation.currentTime = 2500;
	const scale = (index: number) => new DOMMatrix(getComputedStyle(slides[index]).transform).m11;
	await expect.poll(() => scale(0)).toBeCloseTo(0.75);
	expect(scale(4)).toBeCloseTo(0.25);
	expect(slides[4].style.zIndex).toBe('1');
	expect(slides[0].style.zIndex).toBe('0');
	api.navigation.goTo(2, { animate: false });
	await expect.poll(() => api.motion.state).toBe('idle');
	expect(scale(2)).toBe(1);
	expect(api.slides.indexesInView).toEqual([2]);
});

it.each(['horizontal', 'vertical'] as const)(
	'normalizes custom %s slide positions with variable sizes, gaps and RTL',
	async (orientation) => {
		const transition = transitions.createTransition(
			'tilt',
			{ duration: 0 },
			{
				align: 'end',
				getSlideStyles({ position, directionStep }) {
					return { transform: `rotate(${position * directionStep * 10}deg)` };
				},
			}
		);
		const { api, ready, target } = render({
			transition,
			orientation,
			dir: 'rtl',
			slidesPerView: 'auto',
			gap: 10,
		});
		const isVertical = orientation === 'vertical';
		if (isVertical) target.querySelector<HTMLElement>('.ssc-track')!.style.height = '300px';
		const [first, second] = api.slides.elements;
		const size = isVertical ? 'height' : 'width';
		first.style[size] = '100px';
		second.style[size] = '140px';
		await ready();
		expect(first.style.transform).toBe('rotate(0deg)');
		expect(second.style.transform).toBe(isVertical ? 'rotate(10deg)' : 'rotate(-10deg)');
		api.navigation.goToNext();
		await expect.poll(() => second.style.transform).toBe('rotate(0deg)');
		const angle = parseFloat(first.style.transform.slice('rotate('.length));
		expect(angle).toBeCloseTo(((isVertical ? -10 : 10) * 150) / 110);
	}
);

it('resolves custom loop offsets before computing slide styles', async () => {
	const getLoopOffset = vi.fn((context: transitions.TransitionLoopContext) => {
		const { index, slideCount, trackSize } = context;
		return index === slideCount - 1 ? -trackSize : 0;
	});
	const transition = transitions.createTransition(
		'mirror',
		{},
		{
			getLoopOffset,
			getSlideStyles({ position, loopOffset }) {
				return { transform: `translateX(${position}px)`, zIndex: loopOffset ? 1 : 0 };
			},
		}
	);
	const { api, ready } = render({ transition, loop: true });
	await ready();
	const context = getLoopOffset.mock.lastCall![0];
	expect(Object.isFrozen(context)).toBe(true);
	expect(context).not.toHaveProperty('loopOffset');
	const last = api.slides.elements[4];
	expect(last.style.translate).toBe('-1500px');
	expect(last.style.transform).toBe('translateX(-1px)');
	expect(last.style.zIndex).toBe('1');
});

it.each([
	{ slidesPerView: 3, widths: [90, 90, 90, 90, 90], gap: 15 },
	{ slidesPerView: 'auto', widths: [100, 160, 80, 120, 150], gap: 10 },
] as const)(
	'keeps focus gaps through a snap and aligns the final slide at the start with slidesPerView=$slidesPerView',
	async ({ slidesPerView, widths, gap }) => {
		const { api, ready } = render({
			transition: transitions.focus(),
			slidesPerView,
			gap,
		});
		if (slidesPerView === 'auto') {
			api.slides.elements.forEach((slide, index) => (slide.style.width = `${widths[index]}px`));
		}
		await ready();
		expect(api.track.align).toBe('start');
		const boxes = () => api.slides.elements.map((slide) => slide.getBoundingClientRect());
		function expectGaps() {
			const slides = boxes();
			for (let i = 1; i < slides.length; i++) {
				expect(slides[i].left - slides[i - 1].right).toBeCloseTo(gap, 1);
			}
		}
		expect(boxes()[0].width).toBeCloseTo(widths[0], 1);
		expect(boxes()[1].width).toBeCloseTo(widths[1] * 0.85, 1);
		expectGaps();

		flushSync(() => api.navigation.goToNext({ duration: 10000, easing: 'linear' }));
		const [animation] = api.track.element!.getAnimations({ subtree: true });
		animation.pause();
		animation.currentTime = 5000;
		await expect.poll(() => boxes()[0].width).toBeCloseTo(widths[0] * 0.925, 1);
		expect(boxes()[1].width).toBeCloseTo(widths[1] * 0.925, 1);
		expect(boxes()[2].width).toBeCloseTo(widths[2] * 0.85, 1);
		expectGaps();

		api.navigation.goToLast({ animate: false });
		await expect.poll(() => api.motion.state).toBe('idle');
		expect(boxes()[4].width).toBeCloseTo(widths[4], 1);
		expect(boxes()[4].left).toBeCloseTo(api.track.element!.getBoundingClientRect().left, 0);
		expectGaps();
	}
);

it.each(['start', 'center', 'end'] as const)(
	'keeps focus neighbors evenly spaced through an RTL loop with %s alignment',
	async (align) => {
		const { api, ready } = render({
			transition: transitions.focus({ scale: 0.75, duration: 0 }),
			slidesPerView: 'auto',
			align,
			dir: 'rtl',
			gap: 15,
			loop: true,
		});
		const widths = [100, 160, 80, 120, 150];
		api.slides.elements.forEach((slide, index) => (slide.style.width = `${widths[index]}px`));
		await ready();
		const track = api.track.element!.getBoundingClientRect();
		for (const index of [0, 4]) {
			if (index === 4) {
				api.navigation.goToPrev();
				await expect.poll(() => api.motion.state).toBe('idle');
			}
			const active = api.slides.elements[index].getBoundingClientRect();
			expect(active.width).toBeCloseTo(widths[index], 1);
			const space = track.width - widths[index];
			expect(active.right).toBeCloseTo(
				track.right - (align === 'start' ? 0 : align === 'center' ? space / 2 : space),
				0
			);
			const visible = api.slides.elements
				.map((slide) => slide.getBoundingClientRect())
				.filter((slide) => slide.right > track.left && slide.left < track.right)
				.sort((a, b) => a.left - b.left);
			expect(visible[0].left).toBeLessThanOrEqual(track.left + 15);
			expect(visible.at(-1)!.right).toBeGreaterThanOrEqual(track.right - 15);
			for (let i = 1; i < visible.length; i++) {
				expect(visible[i].left - visible[i - 1].right).toBeCloseTo(15, 0);
			}
		}
	}
);

it('applies coverflow defaults and custom geometry to the measured neighbors', async () => {
	const { api, ready } = render({
		transition: transitions.coverflow({ rotate: 30, depth: 80, stretch: 10, perspective: 900 }),
	});
	await ready();
	expect(api.track.align).toBe('center');
	expect(api.slides.current.size).toBe(100);
	expect(getComputedStyle(api.track.element!).perspective).toBe('900px');
	const neighbor = new DOMMatrix(getComputedStyle(api.slides.elements[1]).transform);
	expect(neighbor.m13).toBeCloseTo(0.5);
	expect(neighbor.m41).toBeCloseTo(-10);
	expect(neighbor.m43).toBeCloseTo(-80);
});

it('restores distant coverflow slides during a snap and across the RTL loop seam', async () => {
	const { api, fixture, ready } = render({
		transition: transitions.coverflow(),
		slidesPerView: 'auto',
		dir: 'rtl',
		loop: true,
	});
	flushSync(() => fixture.replace(Array.from({ length: 32 }, (_, index) => `item-${index}`)));
	const slides = api.slides.elements;
	slides.forEach((slide, index) => (slide.style.width = index % 2 ? '80px' : '120px'));
	await ready();
	expect(slides[8].style.transform).toBe('scale(0)');
	expect(slides[31].getBoundingClientRect().width).toBeGreaterThan(0);

	flushSync(() => api.navigation.goTo(16, { duration: 10000, easing: 'linear' }));
	const [animation] = api.track.element!.getAnimations({ subtree: true });
	animation.pause();
	animation.currentTime = 5000;
	await expect.poll(() => slides[8].getBoundingClientRect().width).toBeCloseTo(120);
	expect(slides[0].style.transform).toBe('scale(0)');
	animation.finish();
	await expect.poll(() => slides[16].getBoundingClientRect().width).toBeCloseTo(120);
	api.navigation.goToFirst({ animate: false });
	await expect.poll(() => slides[0].getBoundingClientRect().width).toBeCloseTo(120);
	api.navigation.goToPrev({ animate: false });
	await expect.poll(() => slides[31].getBoundingClientRect().width).toBeCloseTo(80);
});

it('keeps distant slides that perspective draws into a vertical viewport', async () => {
	const { api, fixture, ready, target } = render({
		transition: transitions.coverflow({ perspective: 200, depth: 200, rotate: 0 }),
		orientation: 'vertical',
	});
	target.querySelector<HTMLElement>('.ssc-track')!.style.height = '300px';
	flushSync(() => fixture.replace(Array.from({ length: 15 }, (_, index) => `item-${index}`)));
	await ready();
	const slide = api.slides.elements[10];
	await expect.poll(() => api.slides.indexesInView).toContain(10);
	expect(slide.getBoundingClientRect().height).toBeCloseTo(100 / 11);
	expect(slide.inert).toBe(false);
});

it('sets the scale, rotation, offset and visible depth of the card stack', async () => {
	const { api, ready } = render({
		transition: transitions.cards({ scale: 0.95, scaleStep: 0.1, rotate: 0, offset: 12, limit: 2 }),
	});
	await ready();
	const [front, next, hidden] = api.slides.elements;
	expect(new DOMMatrix(getComputedStyle(front).transform).m11).toBeCloseTo(0.95);
	const neighbor = new DOMMatrix(getComputedStyle(next).transform);
	expect(neighbor.m11).toBeCloseTo(0.85);
	expect(neighbor.m12).toBe(0);
	expect(neighbor.m41).toBeCloseTo(36);
	expect(getComputedStyle(hidden).opacity).toBe('0');
	expect(hidden.style.transform).toBe('scale(0)');
	flushSync(() => api.navigation.goTo(2, { animate: false }));
	await expect.poll(() => hidden.getBoundingClientRect().width).toBeCloseTo(285);
	expect(front.style.transform).toBe('scale(0)');
	expect(hidden.inert).toBe(false);
});

it('spreads both front cards independently of their resting offset and rotation', async () => {
	const { api, ready } = render({
		transition: transitions.cards({ offset: 20, rotate: 10, spread: 24, spreadRotate: 3 }),
	});
	await ready();
	flushSync(() => api.navigation.goToNext({ duration: 10000, easing: 'linear' }));
	const [animation] = api.track.element!.getAnimations({ subtree: true });
	animation.pause();
	animation.currentTime = 5000;
	const transform = (index: number) =>
		new DOMMatrix(getComputedStyle(api.slides.elements[index]).transform);
	await expect.poll(() => transform(0).m41).toBeCloseTo(-72);
	expect(transform(1).m41).toBeCloseTo(72);
	for (const [index, angle] of [
		[0, -3],
		[1, 3],
	]) {
		const { m11, m12 } = transform(index);
		expect((Math.atan2(m12, m11) * 180) / Math.PI).toBeCloseTo(angle);
	}
});

it.each(['fade', 'cards'] as const)(
	'navigates the full %s stack and keeps only the active slide interactive',
	async (type) => {
		const onsnap = vi.fn();
		const { api, ready, target } = render({
			transition: transitions[type]({ duration: 0 }),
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

it.each(['slide', 'fade', 'coverflow', 'focus', 'cards'] as const)(
	'keeps %s transition state on the track and slide data specific to each slide',
	async (type) => {
		const { api, ready, target } = render({ transition: transitions[type]({ duration: 1000 }) });
		await ready();
		api.navigation.goToNext();
		flushSync();
		const track = target.querySelector<HTMLElement>('.ssc-track')!;
		expect(track.dataset).toMatchObject({
			transition: type,
			orientation: 'horizontal',
			motionState: 'snapping',
			draggable: 'true',
		});
		for (const [index, slide] of api.slides.elements.entries()) {
			expect(slide.dataset).toMatchObject({
				isCurrent: String(index === 1),
				isInView: String(api.slides.indexesInView.includes(index)),
				slideId: slide.id,
				slideIndex: String(index),
			});
			expect(slide).not.toHaveAttribute('data-transition');
			expect(slide).not.toHaveAttribute('data-motion-state');
		}
	}
);

it('keeps fade styles local to the snapping carousel', async () => {
	const outer = render({ transition: transitions.fade() });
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
	const { api, ready, target } = render({ transition: transitions.fade(), onsnap });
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
	expect(api.pages.offsets).toEqual([0, 90, 210, 310, 470]);
	api.navigation.goToLast();
	await expect.poll(() => api.track.progress).toBe(1);
	track.style.height = '330px';
	await expect.poll(() => api.track.sizeInView).toBe(330);
	expect(api.pages.offsets).toEqual([0, 90, 210, 310, 470]);
	expect(api.slides.current.index).toBe(4);
});

it('keeps nested tracks independent across orientations and slide sizing modes', async () => {
	const outer = render({ orientation: 'vertical', slidesPerView: 2, gap: 10 });
	const inner = render({ slidesPerView: 'auto' });
	outer.target.querySelector<HTMLElement>('.ssc-track')!.style.height = '250px';
	outer.api.slides.elements[0].append(inner.target);
	await Promise.all([outer.ready(), inner.ready()]);
	expect(outer.api.slides.sizes).toEqual([120, 120, 120, 120, 120]);
	expect(outer.api.pages.offsets).toEqual([0, 130, 260, 390, 520]);
	expect(inner.api.slides.sizes).toEqual([120, 120, 120, 120, 120]);
	expect(inner.api.pages.offsets).toEqual([0, 120, 240, 360, 480]);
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
	await expect.poll(() => api.track.progress).toBeCloseTo(250 / 400);
	transition.finish();
	await expect.poll(() => api.track.progress).toBe(1);
});

it('keeps live slide details attached to elements through reordering, resizing and removal', async () => {
	const { api, ready, fixture, target } = render({ slidesPerView: 2 });
	const { slides, navigation, pages } = api;
	const { current, previous } = slides;
	expect(pages.isFirst).toBe(false);
	expect(pages.isLast).toBe(false);
	expect(navigation.canGoTo(1)).toBe(false);
	await ready();
	await expect.poll(() => slides.countInView).toBe(2);
	expect(slides.elementsInView).toEqual(slides.elements.slice(0, 2));
	expect(Object.isFrozen(slides.elementsInView)).toBe(true);
	expect(slides.getById('a')).toBe(current.element);
	expect(slides.get(0)).toBe(current.element);
	expect(current.isInView).toBe(true);
	expect(previous.id).toBeNull();
	expect(pages.previous).toBeNull();
	expect(navigation.canGoToFirst).toBe(false);
	expect(navigation.canGoToLast).toBe(true);
	expect(navigation.canGoTo(1)).toBe(true);
	expect(navigation.goToId('b', { animate: false })).toBe(true);
	expect(pages.previous).toBe(1);
	expect(current.id).toBe('b');
	expect(current.size).toBe(150);
	expect(current.offset).toBe(150);
	expect(previous.id).toBe('a');
	flushSync(() => fixture.replace(['c', 'b', 'a', 'd', 'e']));
	await ready();
	expect(previous.index).toBe(0);
	expect(previous.element).toBe(slides.get(2));
	expect(previous.offset).toBe(300);
	await expect.poll(() => previous.isInView).toBe(true);
	target.style.width = '400px';
	await expect.poll(() => previous.size).toBe(200);
	expect(previous.offset).toBe(400);
	flushSync(() => fixture.replace(['c', 'b', 'd', 'e']));
	await ready();
	expect(previous.size).toBe(0);
	expect(previous.offset).toBe(0);
	expect(previous.isInView).toBe(false);
	expect(slides.getById('a')).toBeNull();
	expect(navigation.goToId('e')).toBe(true);
	expect(current.id).toBe('e');
	expect(pages.isLast).toBe(true);
	expect(navigation.canGoToLast).toBe(false);
	expect(navigation.canGoTo(3)).toBe(false);
	expect(navigation.canGoToFirst).toBe(true);
});

it('keeps lookup local and exact even when direct navigation wraps', async () => {
	const { api, ready, fixture } = render({ loop: true });
	const { slides, navigation, root, track } = api;
	await ready();
	for (const index of [-1, 5, 0.5, NaN]) expect(slides.get(index)).toBeNull();
	expect(navigation.canGoTo(0.5)).toBe(false);
	expect(navigation.canGoTo(5)).toBe(false);
	expect(navigation.canGoTo(-1)).toBe(true);
	expect(navigation.goToId('missing')).toBe(false);
	expect(navigation.goToPrev({ animate: false })).toBe(true);
	await expect.poll(() => track.position).toBe(1200);
	flushSync(() => fixture.hide());
	expect(root.element).toBeNull();
	expect(track.element).toBeNull();
	expect(slides.get(0)).toBeNull();
	expect(slides.getById('a')).toBeNull();
	expect(navigation.goToId('a')).toBe(false);
	expect(navigation.canGoToLast).toBe(false);
});

it('exposes aligned bounds and rendered motion on the logical axis', async () => {
	const { api, ready, target } = render({
		slidesPerView: 'auto',
		align: 'center',
		gap: 10,
		dir: 'rtl',
	});
	await ready();
	const { root, track, motion } = api;
	expect(root.element).toBe(target.querySelector('.ssc-root'));
	expect(track.element).toBe(target.querySelector('.ssc-track'));
	expect(root.orientation).toBe('horizontal');
	expect(track.align).toBe('center');
	expect(track.gap).toBe(10);
	expect(track.minScroll).toBe(-90);
	expect(track.maxScroll).toBe(430);
	expect(track.position).toBe(-90);
	expect(motion.isDraggable).toBe(true);
	expect(motion.transition).toBe('slide');
	api.navigation.goToNext({ animate: false });
	expect(motion.isTransitioning).toBe(true);
	await expect.poll(() => motion.isTransitioning).toBe(false);
	expect(track.position).toBe(40);
});

it('resumes playback without discarding actual hover, focus or viewport state', async () => {
	const playback = autoplay();
	const { api, ready } = render({ modules: [playback] });
	await ready();
	const { root } = api;
	expect(playback.mode).toBe('interval');
	expect(playback.delay).toBe(4000);
	expect(root.isDocumentInView).toBe(document.visibilityState === 'visible');
	root.element!.scrollIntoView();
	await expect.poll(() => root.isInView).toBe(true);
	const button = document.createElement('button');
	root.element!.append(button);
	root.element!.dispatchEvent(new PointerEvent('pointerenter'));
	playback.toggle();
	expect(playback.isPausedUntilResume).toBe(true);
	button.focus();
	playback.toggle();
	expect(playback.state).toBe('playing');
	expect(root.isHovered).toBe(true);
	expect(root.isFocused).toBe(true);
	button.blur();
	expect(root.isFocused).toBe(false);
	root.element!.dispatchEvent(new PointerEvent('pointerleave'));
	expect(root.isHovered).toBe(false);
	root.element!.dispatchEvent(new PointerEvent('pointerenter'));
	expect(playback.state).toBe('paused');
	root.element!.style.display = 'none';
	await expect.poll(() => root.isInView).toBe(false);
});
