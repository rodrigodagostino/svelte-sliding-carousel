import { test, expect } from '@playwright/test';
import { dot, expectAligned, expectSettled, openCarouselPage, slide } from '../test-helpers.js';

test.describe('Carousel - Auto width', () => {
	test.beforeEach(async ({ page }) =>
		openCarouselPage(page, '/multiple-slides-per-view-auto-width')
	);

	test('should remeasure uneven slides and gaps without losing the current slide', async ({
		page,
	}) => {
		await dot(page, 2).click();
		await expectSettled(page, 2);
		await expectAligned(page, 2);
		const first = slide(page, 1);
		const width = await first.evaluate((item) => item.getBoundingClientRect().width);
		await page.getByRole('combobox', { name: 'Width pattern' }).selectOption('Alternating');
		await expect
			.poll(() => first.evaluate((item) => item.getBoundingClientRect().width))
			.toBeGreaterThan(width);
		await expectAligned(page, 2);

		await page.getByRole('slider', { name: 'Gap' }).press('End');
		await expect(page.locator('.ssc-track__inner')).toHaveCSS('column-gap', '40px');
		await expectAligned(page, 2);
		await page.getByRole('combobox', { name: 'Alignment' }).selectOption('end');
		await expectAligned(page, 2, 'right');
	});
});
