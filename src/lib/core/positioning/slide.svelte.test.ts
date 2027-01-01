import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Fixture from '#lib/fixtures/Carousel.svelte';
import { createTransition, slide, type TransitionSlideStyles } from '#lib/transitions/index.js';

it('applies visual styles and inherited CSS variables only to their own slide', async () => {
	const transition = createTransition(
		'reveal',
		{ duration: 0 },
		{
			getSlideStyles({ position }): TransitionSlideStyles | undefined {
				if (position > 1) return;
				if (position !== 0) return { '--offset': `${position * 10}px` };
				return {
					transform: 'scale(0.9)',
					transformOrigin: '25% 50%',
					opacity: 0.8,
					zIndex: 2,
					filter: 'blur(2px)',
					clipPath: 'inset(5%)',
					borderRadius: '12px',
					boxShadow: '0 1px 2px black',
					backfaceVisibility: 'hidden',
					'--offset': '0px',
					'--progress': 0,
				};
			},
		}
	);
	const screen = await render(Fixture, { options: { transition } });
	const api = screen.component.getAPI()!;
	await vi.waitFor(() => expect(api.root.isReady).toBe(true));
	const [first, second, third] = api.slides.elements;
	const child = document.createElement('span');
	child.style.marginLeft = 'var(--offset)';
	first.append(child);
	first.style.setProperty('--theme-color', 'purple');

	expect(first.style.transform).toBe('scale(0.9)');
	expect(first.style.transformOrigin).toBe('25% 50%');
	expect(first.style.opacity).toBe('0.8');
	expect(first.style.zIndex).toBe('2');
	expect(first.style.filter).toBe('blur(2px)');
	expect(first.style.clipPath).toBe('inset(5%)');
	expect(first.style.borderRadius).toBe('12px');
	expect(first.style.boxShadow).toContain('1px 2px');
	expect(first.style.backfaceVisibility).toBe('hidden');
	expect(first.style.getPropertyValue('--progress')).toBe('0');
	expect(getComputedStyle(child).marginLeft).toBe('0px');
	expect(second.style.getPropertyValue('--offset')).toBe('10px');
	expect(third.style.getPropertyValue('--offset')).toBe('');

	api.navigation.goToNext();
	await expect.poll(() => getComputedStyle(child).marginLeft).toBe('-10px');
	expect(first.style.getPropertyValue('--progress')).toBe('');
	expect(first.style.filter).toBe('');
	expect(second.style.filter).toBe('blur(2px)');
	api.navigation.goToFirst();
	await expect.poll(() => third.style.getPropertyValue('--offset')).toBe('');
	await screen.rerender({ options: { transition: slide() } });
	expect(Array.from(first.style)).toEqual(['--theme-color']);
	expect(first.style.getPropertyValue('--theme-color')).toBe('purple');
	expect(second.style.getPropertyValue('--offset')).toBe('');
});

it('keeps layout and loop translation under carousel control', async () => {
	const transition = createTransition(
		'offset',
		{},
		{
			getLoopOffset({ index, slideCount, trackSize }) {
				return index === slideCount - 1 ? -trackSize : 0;
			},
			getSlideStyles() {
				return {
					'--offset': 1,
					'--ssc-gap': '400px',
					'--ssc-slides-per-view': 5,
					width: '1px',
					translate: '1px',
					pointerEvents: 'none',
				};
			},
		}
	);
	const screen = await render(Fixture, { options: { transition, loop: true, gap: 10 } });
	const api = screen.component.getAPI()!;
	await vi.waitFor(() => expect(api.root.isReady).toBe(true));
	const last = api.slides.elements[4];
	expect(last.style.translate).toBe(`${-api.track.size}px`);
	expect(last.style.width).toBe('');
	expect(last.style.pointerEvents).toBe('');
	expect(last.style.getPropertyValue('--ssc-gap')).toBe('');
	expect(last.style.getPropertyValue('--ssc-slides-per-view')).toBe('');
	expect(last.style.getPropertyValue('--offset')).toBe('1');
});
