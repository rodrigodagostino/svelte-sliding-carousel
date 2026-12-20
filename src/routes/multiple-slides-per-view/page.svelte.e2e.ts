import { test, expect } from '@playwright/test';
import { dot, expectAligned, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Multiple slides per view', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/multiple-slides-per-view'));

	test('should clamp the last page when more slides fit and keep the track aligned on resize', async ({
		page,
	}) => {
		const dots = page.getByRole('toolbar').getByRole('button');
		await expect(dots).toHaveCount(10);
		await dot(page, 1).press('End');
		await expectSettled(page, 10);
		await expectAligned(page, 12, 'right');

		await page.getByRole('slider', { name: 'Visible slides' }).press('ArrowRight');
		await expect(dots).toHaveCount(9);
		await expectSettled(page, 9);
		await expect(page.getByRole('button', { name: 'Go to next slide' })).toBeDisabled();
		await expect(page.getByRole('status')).toBeEmpty();

		await page.setViewportSize({ width: 640, height: 800 });
		await expectAligned(page, 9);
		await expectAligned(page, 12, 'right');
	});
});
