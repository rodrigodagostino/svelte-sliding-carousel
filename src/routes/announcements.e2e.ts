import { test, expect } from '@playwright/test';
import { activate, dot, expectSettled, openCarouselPage } from './test-helpers.js';

test.describe('Carousel - Announcements', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/'));

	test('should announce only the settled destination after interrupted navigation', async ({
		page,
	}) => {
		const status = page.getByRole('status');
		await expect(status).toHaveAttribute('aria-live', 'polite');
		await expect(status).toHaveAttribute('aria-atomic', 'true');
		await expect(status).toBeEmpty();
		await activate(dot(page, 3));
		await expect(page.locator('.ssc-root')).toHaveAttribute('data-motion-state', 'snapping');
		await expect(status).toBeEmpty();
		await page.keyboard.press('ArrowRight');
		await expectSettled(page, 4);
		await expect(status).toHaveText('Slide 4 of 12');
		await activate(dot(page, 3));
		await expectSettled(page, 3);
		await expect(status).toHaveText('Slide 3 of 12');
	});
});
