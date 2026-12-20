import { test, expect } from '@playwright/test';
import { dot, expectAligned, expectSettled, openCarouselPage, slide } from '../test-helpers.js';

test.describe('Carousel - Rewind', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/loop-and-rewind'));

	test('should rewind between ends while keeping the slides in their original order', async ({
		page,
	}) => {
		await dot(page, 1).press('ArrowLeft');
		await expectSettled(page, 12);
		await expectAligned(page, 12);
		const first = await slide(page, 1).boundingBox();
		const last = await slide(page, 12).boundingBox();
		expect(first!.x).toBeLessThan(last!.x);
		await expect(page.getByRole('button', { name: 'Go to next slide' })).toBeEnabled();
		await page.keyboard.press('ArrowRight');
		await expectSettled(page, 1);
		await expectAligned(page, 1);
		await expect(page.getByRole('button', { name: 'Go to previous slide' })).toBeEnabled();
	});
});
