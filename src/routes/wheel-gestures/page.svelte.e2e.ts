import { test, expect } from '@playwright/test';
import { dot, expectAligned, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Wheel gestures', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/wheel-gestures'));

	test('should accept successive wheel clicks while snapping', async ({ page }) => {
		await page.getByRole('combobox', { name: 'Axis' }).selectOption('both');
		await page.locator('.ssc-track').hover();
		for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 200);
		await expectSettled(page, 4);
		await expectAligned(page, 4);
		await expect(page.getByRole('status')).toHaveText('Slide 4 of 5');
	});

	test('should snap on a horizontal swipe and announce the settled slide', async ({ page }) => {
		await page.locator('.ssc-track').hover();
		await page.mouse.wheel(200, 0);
		await expectSettled(page, 2);
		await expectAligned(page, 2);
		await expect(dot(page, 2)).toHaveAttribute('aria-current', 'true');
		await expect(page.getByRole('status')).toHaveText('Slide 2 of 5');
	});

	test('should update the axis and direction and preserve settings when disabled', async ({
		page,
	}) => {
		const track = page.locator('.ssc-track');
		const enabled = page.getByRole('checkbox', { name: 'Enabled' });
		await page.getByRole('combobox', { name: 'Axis' }).selectOption('both');
		await track.hover();
		await page.mouse.wheel(0, 200);
		await expectSettled(page, 2);

		await page.getByRole('checkbox', { name: 'Invert direction' }).check();
		await enabled.uncheck();
		await enabled.check();
		await track.hover();
		await page.mouse.wheel(0, 200);
		await expectSettled(page, 1);
	});

	test('should ignore wheel input while the pointer is pressed', async ({ page }) => {
		const track = page.locator('.ssc-track');
		await track.hover();
		await page.mouse.down();
		await expect(track).toHaveAttribute('data-motion-state', 'drag-starting');
		await track.dispatchEvent('wheel', { deltaX: 100, cancelable: true });
		await expect(track).toHaveAttribute('data-motion-state', 'drag-starting');
		await page.mouse.up();
		await expectSettled(page, 1);
	});

	test('should leave vertical scrolling to the page by default and at the last slide', async ({
		page,
	}) => {
		await page.addStyleTag({ content: 'body { padding-bottom: 200vh }' });
		const track = page.locator('.ssc-track');
		for (const number of [1, 5]) {
			if (number === 5) {
				await page.getByRole('combobox', { name: 'Axis' }).selectOption('y');
				await dot(page, 5).click();
				await expectSettled(page, 5);
			}
			await track.hover();
			const top = await page.evaluate(() => scrollY);
			await page.mouse.wheel(0, 100);
			await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top);
			await expectSettled(page, number);
		}
	});
});
