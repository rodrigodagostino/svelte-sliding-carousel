import { test, expect } from '@playwright/test';
import { bounds, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Progress', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/with-progress'));

	test('should update both the progress value and the visible fill', async ({ page }) => {
		const bar = page.getByRole('progressbar', { name: 'Carousel progress' });
		const fill = bar.locator('.ssc-pagination-progress__fill');
		await expect(bar).toHaveAttribute('aria-valuemax', '100');
		await expect(bar).toHaveAttribute('aria-valuenow', '0');
		const fraction = () =>
			fill.evaluate((element) => {
				const bounds = element.parentElement!.getBoundingClientRect();
				return (element.getBoundingClientRect().right - bounds.left) / bounds.width;
			});
		await expect.poll(fraction).toBeCloseTo(0);
		const { x, y, width, height } = await bounds(page.locator('.ssc-track'));
		await page.mouse.move(x + width * 0.75, y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + width * 0.25, y + height / 2);
		await expect.poll(fraction).toBeCloseTo(0.5 / 11);
		await page.mouse.up();
		await page.getByRole('button', { name: 'Go to last slide' }).click();
		await expectSettled(page, 12);
		await expect(bar).toHaveAttribute('aria-valuenow', '100');
		await expect.poll(fraction).toBeCloseTo(1);
	});
});
