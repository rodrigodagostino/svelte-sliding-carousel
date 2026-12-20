import { test, expect } from '@playwright/test';
import { dot, expectSettled, openCarouselPage } from './test-helpers.js';

test.describe('Carousel - Keyboard', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/'));

	test('should move focus with arrow keys, Home and End and keep one tab stop', async ({
		page,
	}) => {
		const toolbar = page.getByRole('toolbar', { name: 'Choose a slide' });
		await dot(page, 1).focus();
		for (const [key, number] of [
			['ArrowRight', 2],
			['End', 12],
			['ArrowLeft', 11],
			['Home', 1],
		] as const) {
			await page.keyboard.press(key);
			await expect(dot(page, number)).toBeFocused();
			await expect(dot(page, number)).toHaveAttribute('aria-current', 'true');
			await expect(toolbar.locator('button[tabindex="0"]')).toHaveCount(1);
		}
		await expectSettled(page, 1);
		await page.keyboard.press('Tab');
		await expect(page.getByRole('button', { name: 'Go to first slide' })).toBeFocused();
	});

	test('should keep unavailable controls focusable without activating them', async ({ page }) => {
		const previous = page.getByRole('button', { name: 'Go to previous slide' });
		await previous.focus();
		await page.keyboard.press('Enter');
		await expect(previous).toBeFocused();
		await expectSettled(page, 1);
		await page.keyboard.press('Tab');
		await page.keyboard.press('Space');
		await expectSettled(page, 2);
		await expect(previous).toBeEnabled();
	});
});
