import { expect, test } from '@playwright/test';
import {
	activate,
	bounds,
	expectAligned,
	expectSettled,
	openCarouselPage,
} from '../test-helpers.js';

test('external controls follow the current and visible slides', async ({ page }) => {
	await openCarouselPage(page, '/programmatic-controls');
	const position = page.getByRole('combobox', { name: /Position/ });
	const status = page.getByRole('status');
	await expectSettled(page, 2);
	await expect(position).toHaveValue('1');
	await expect(status).toBeEmpty();
	await expect(page.getByText('Visible slides: 2, 3')).toBeVisible();

	await position.selectOption({ value: '10' });
	await expectSettled(page, 11);
	await expectAligned(page, 11);
	await expect(status).toHaveText('Slide 11 of 12');
	await expect(page.getByText('Visible slides: 11, 12')).toBeVisible();

	const next = page.getByRole('button', { name: 'Next slide', exact: true });
	await activate(next);
	await expectSettled(page, 12);
	await expectAligned(page, 12);
	await expect(next).toBeDisabled();
	await expect(position).toHaveValue('11');
	await expect(status).toHaveText('Slide 12 of 12');
	await expect(page.getByText('Visible slides: 12')).toBeVisible();

	await activate(page.getByRole('button', { name: 'Previous slide', exact: true }));
	await expectSettled(page, 11);
	await expect(position).toHaveValue('10');
	await expect(status).toHaveText('Slide 11 of 12');
});

test('programmatic transitions respect reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openCarouselPage(page, '/programmatic-controls');
	await expectSettled(page, 2);
	const transitions = await page.locator('.ssc-track__inner').evaluateHandle((track) => {
		const properties: string[] = [];
		track.addEventListener('transitionrun', (event) => {
			if (event instanceof TransitionEvent && event.target === track)
				properties.push(event.propertyName);
		});
		return properties;
	});
	await page.getByRole('combobox', { name: /Position/ }).selectOption('0');
	await expectSettled(page, 1);
	expect(await transitions.jsonValue()).toEqual([]);
	await expect(page.getByRole('status')).toHaveText('Slide 1 of 12');
	await expect(page.getByRole('button', { name: 'Previous slide', exact: true })).toBeDisabled();
});

test('a press and drag suspend the external controls until release', async ({ page }) => {
	await openCarouselPage(page, '/programmatic-controls');
	await expectSettled(page, 2);
	const track = page.locator('.ssc-track');
	const position = page.getByRole('combobox', { name: /Position/ });
	const next = page.getByRole('button', { name: 'Next slide', exact: true });
	const previous = page.getByRole('button', { name: 'Previous slide', exact: true });
	const { x, y, width, height } = await bounds(track);
	await page.mouse.move(x + width * 0.75, y + height / 2);
	await page.mouse.down();
	await expect(position).toBeDisabled();
	await page.mouse.move(x + width * 0.35, y + height / 2, { steps: 6 });
	await expect(next).toBeDisabled();
	await expect(previous).toBeDisabled();
	await page.mouse.up();
	await expect(position).toBeEnabled();
	await expect(position).not.toHaveValue('1');
});
