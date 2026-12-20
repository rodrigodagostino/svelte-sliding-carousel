import { test, expect } from '@playwright/test';
import { expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Counter', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/with-counter'));

	test('should retain a custom separator as the current slide changes', async ({ page }) => {
		const counter = page.getByRole('group', { name: 'Slide counter' });
		await expect(counter).toHaveText('1 / 12');
		await page.getByLabel('Separator').fill('of');
		await page.getByRole('button', { name: 'Go to last slide' }).click();
		await expectSettled(page, 12);
		await expect(counter).toHaveText('12 of 12');
	});
});
