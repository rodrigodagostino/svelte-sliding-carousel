import { test, expect } from '@playwright/test';
import { expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Progress', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/with-progress'));

	test('should update both the progress value and the visible fill', async ({ page }) => {
		const bar = page.getByRole('progressbar', { name: 'Carousel progress' });
		const fill = bar.locator('.ssc-pagination-progress__fill');
		await expect(bar).toHaveAttribute('aria-valuemax', '12');
		await expect(bar).toHaveAttribute('aria-valuenow', '1');
		const fraction = () =>
			fill.evaluate((element) => {
				const bounds = element.parentElement!.getBoundingClientRect();
				return (element.getBoundingClientRect().right - bounds.left) / bounds.width;
			});
		await expect.poll(fraction).toBeCloseTo(1 / 12);
		await page.getByRole('button', { name: 'Go to last slide' }).click();
		await expectSettled(page, 12);
		await expect(bar).toHaveAttribute('aria-valuenow', '12');
		await expect(bar).toHaveAttribute('aria-valuetext', 'Page 12 of 12');
		await expect.poll(fraction).toBeCloseTo(1);
	});
});
