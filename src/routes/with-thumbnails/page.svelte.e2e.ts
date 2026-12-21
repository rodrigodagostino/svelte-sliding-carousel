import { test, expect } from '@playwright/test';
import { dot, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Thumbnails', () => {
	test.beforeEach(async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await openCarouselPage(page, '/with-thumbnails');
	});

	test('should scroll the thumbnail strip to reveal the selected slide', async ({ page }) => {
		const strip = page.getByRole('toolbar');
		await expect(strip.getByRole('button')).toHaveCount(12);
		await dot(page, 2).click();
		await expectSettled(page, 2);
		await page.getByRole('button', { name: 'Go to last slide' }).click();
		await expectSettled(page, 12);
		await expect(dot(page, 12)).toHaveAttribute('aria-current', 'true');
		await expect(dot(page, 12)).toHaveAttribute('data-is-current', 'true');
		// The strip is narrower than a thumbnail on small screens.
		await expect(dot(page, 12)).toBeInViewport({ ratio: 0.5 });
		await expect(dot(page, 1)).not.toBeInViewport();
		await dot(page, 12).press('Home');
		await expectSettled(page, 1);
		await expect(dot(page, 1)).toBeFocused();
		await expect(dot(page, 12)).not.toBeInViewport();
		await expect(dot(page, 1)).toBeInViewport({ ratio: 0.5 });
	});
});
