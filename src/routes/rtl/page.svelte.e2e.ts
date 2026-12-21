import { test, expect } from '@playwright/test';
import { bounds, dot, expectAligned, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - RTL', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/rtl'));

	test('should reverse arrow keys and realign the current slide on direction changes', async ({
		page,
	}) => {
		await expectAligned(page, 1, 'right');
		await dot(page, 1).press('ArrowLeft');
		await expectSettled(page, 2);
		await expect(dot(page, 2)).toBeFocused();
		await expectAligned(page, 2, 'right');

		await page.getByRole('combobox', { name: 'Direction' }).selectOption('ltr');
		await expectAligned(page, 2);
		await dot(page, 2).press('ArrowRight');
		await expectSettled(page, 3);
		await expectAligned(page, 3);
	});

	test('should advance when dragging right', async ({ page }) => {
		const { x, y, width, height } = await bounds(page.locator('.ssc-track'));
		await page.mouse.move(x + width * 0.3, y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + width * 0.58, y + height / 2, { steps: 8 });
		await page.mouse.up();
		await expectSettled(page, 2);
		await expectAligned(page, 2, 'right');
	});
});
