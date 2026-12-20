import { test, expect } from '@playwright/test';
import { dot, expectAligned, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Centered slides', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/centered-slides'));

	test('should center both endpoints and support zero-duration navigation', async ({ page }) => {
		await expectAligned(page, 1, 'center');
		await dot(page, 1).press('End');
		await expectSettled(page, 12);
		await expectAligned(page, 12, 'center');

		await page.getByRole('slider', { name: 'Transition duration' }).press('Home');
		await page.locator('.ssc-track').scrollIntoViewIfNeeded();
		await dot(page, 12).press('Home');
		await expectSettled(page, 1);
		await expectAligned(page, 1, 'center');
		await expect(page.getByRole('status')).toHaveText('Slide 1 of 12');
	});
});
