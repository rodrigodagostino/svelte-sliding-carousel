import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AccessibleText from '$lib/fixtures/AccessibleText.svelte';
import { announce } from './accessibility.js';

it('announces the one-based slide position and total for either input device', () => {
	const currentSlide = document.createElement('li');
	const first = { currentSlide, currentSlideIndex: 0, slideCount: 5 };
	expect(announce.changed({ ...first, deviceType: 'keyboard' })).toBe('Slide 1 of 5');
	expect(announce.changed({ ...first, currentSlideIndex: 4, deviceType: 'pointer' })).toBe(
		'Slide 5 of 5'
	);
});

it('uses referenced text before inline names and descriptions and restores defaults', async () => {
	const screen = await render(AccessibleText, {
		text: {
			'aria-label': '  Viajes  ',
			'aria-labelledby': ' title ',
			'aria-description': '  Explorar  ',
			'aria-describedby': ' help ',
		},
		details: ' details ',
	});
	const root = screen.container.querySelector<HTMLElement>('.ssc-root')!;
	const slide = screen.container.querySelector<HTMLElement>('#a')!;
	const pagination = screen.container.querySelector<HTMLElement>('.ssc-pagination')!;
	const buttons = screen.container.querySelectorAll<HTMLButtonElement>(
		'button:not(.ssc-pagination__dot)'
	);
	expect(buttons).toHaveLength(4);
	const elements = [root, slide, pagination, ...buttons];
	for (const element of elements) {
		await expect.element(element).toHaveAccessibleName('Destinos');
		await expect.element(element).toHaveAccessibleDescription('Elegí un destino.');
	}
	for (const element of [root, slide]) expect(element.getAttribute('aria-details')).toBe('details');
	await expect.element(slide).toHaveAttribute('aria-current', 'true');
	await expect.element(buttons[0]).toHaveAttribute('aria-disabled', 'true');
	await expect.element(screen.getByRole('button', { name: 'Go to slide 1' })).toBeVisible();

	await screen.rerender({ text: { 'aria-label': ' Viajes ', 'aria-description': ' Explorar ' } });
	for (const element of elements) {
		await expect.element(element).toHaveAccessibleName('Viajes');
		expect(element.getAttribute('aria-description')).toBe('Explorar');
		expect(element.hasAttribute('aria-describedby')).toBe(false);
	}

	await screen.rerender({
		text: {
			'aria-label': ' ',
			'aria-labelledby': '',
			'aria-description': ' ',
			'aria-describedby': ' ',
		},
		details: ' ',
	});
	for (const element of elements) {
		for (const attribute of [
			'aria-labelledby',
			'aria-description',
			'aria-describedby',
			'aria-details',
		]) {
			expect(element.hasAttribute(attribute)).toBe(false);
		}
	}
	await expect.element(root).toHaveAccessibleName('Slides');
	await expect.element(slide).toHaveAccessibleName('1 of 2');
	await expect.element(pagination).toHaveAccessibleName('Choose a slide');
	await expect.element(buttons[2]).toHaveAccessibleName('Go to next slide');
	await expect.element(buttons[3]).toHaveAccessibleName('Último');
});
