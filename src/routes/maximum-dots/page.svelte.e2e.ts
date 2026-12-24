import { test, expect } from '@playwright/test';
import { defaultSlides } from '../fixtures.js';
import { dot, expectAligned, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Maximum dots', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/maximum-dots'));

	test('should animate the track while the dot window shifts and preserve keyboard focus', async ({
		page,
	}) => {
		const toolbar = page.getByRole('toolbar');
		await expect(toolbar.getByRole('button')).toHaveCount(6);
		await expect(dot(page, 1)).toHaveAccessibleDescription(defaultSlides[0].alt);
		await dot(page, 1).evaluate((button) => {
			button.addEventListener('outrostart', () => {
				button.closest('ul')!.dataset.outro = 'true';
			});
		});
		await dot(page, 1).press('End');
		await expect(toolbar).toHaveAttribute('data-outro', 'true');
		await expect(dot(page, 12)).toHaveAccessibleDescription(defaultSlides[11].alt);
		await expect(dot(page, 12)).toBeFocused();
		await expectSettled(page, 12);
		await expect(dot(page, 7)).toHaveAttribute('data-edge-depth', '1');

		// The outgoing dots must not resize the row and cancel the track transition.
		const track = page.locator('.ssc-track__inner');
		await track.evaluate((element) => {
			element.addEventListener(
				'transitionend',
				(event) => {
					if (
						event instanceof TransitionEvent &&
						event.target === element &&
						event.propertyName === 'transform'
					)
						element.dataset.animated = 'true';
				},
				{ once: true }
			);
		});
		await page.keyboard.press('Home');
		await expect(track).toHaveAttribute('data-animated', 'true');
		await expectSettled(page, 1);
		await expectAligned(page, 1);
		await expect(dot(page, 1)).toBeFocused();
		await expect(toolbar.getByRole('button')).toHaveCount(6);
	});

	test('should keep the same six dots when reversing a step', async ({ page }) => {
		await dot(page, 6).click();
		await expectSettled(page, 6);
		await expect(dot(page, 3)).toBeVisible();
		await expect(dot(page, 8)).toBeVisible();
		await dot(page, 6).press('ArrowLeft');
		await expectSettled(page, 5);
		await expect(dot(page, 3)).toBeVisible();
		await expect(dot(page, 8)).toBeVisible();
		await expect(dot(page, 5)).toBeFocused();
	});
});
