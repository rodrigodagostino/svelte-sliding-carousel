import { test, expect } from '@playwright/test';
import { dot, expectAligned, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Loop', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/loop'));

	test('should cross both seams by one slide without cloning slides', async ({ page }) => {
		const track = page.locator('.ssc-track__inner');
		await dot(page, 1).press('ArrowLeft');
		await expectSettled(page, 12);
		await expectAligned(page, 12);
		// Crossing backwards moves the track one width to the right.
		await expect
			.poll(() =>
				track.evaluate((element) => {
					const offset = new DOMMatrix(getComputedStyle(element).transform).m41;
					return offset / element.getBoundingClientRect().width;
				})
			)
			.toBeCloseTo(1);

		await page.keyboard.press('ArrowRight');
		await expectSettled(page, 1);
		await expectAligned(page, 1);
		await expect(track.locator('.ssc-slide')).toHaveCount(12);
		await expect(dot(page, 1)).toBeFocused();
	});
});
