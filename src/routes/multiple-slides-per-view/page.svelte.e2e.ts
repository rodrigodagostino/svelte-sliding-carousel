import { test, expect } from '@playwright/test';
import { dot, expectAligned, expectSettled, openCarouselPage, slide } from '../test-helpers.js';

test.describe('Carousel - Multiple slides per view', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/multiple-slides-per-view'));

	test('restores slide width when the gap returns to zero', async ({ page }) => {
		const gap = page.getByRole('slider', { name: 'Gap' });
		await gap.press('Home');
		await expect(page.locator('.ssc-track__inner')).toHaveCSS('column-gap', '0px');
		const first = slide(page, 1);
		const initialWidth = await first.evaluate((el) => getComputedStyle(el).width);
		await gap.press('End');
		await expect(first).not.toHaveCSS('width', initialWidth);
		await gap.press('Home');
		await expect(first).toHaveCSS('width', initialWidth);
		await expectAligned(page, 3, 'right');
	});

	test('marks one slide and one pagination button as current', async ({ page }) => {
		async function expectCurrent(number: number) {
			await expectSettled(page, number);
			await expect(page.locator('.ssc-slide[aria-current]')).toHaveCount(1);
			await expect(slide(page, number)).toHaveAttribute('aria-current', 'true');
			await expect(page.locator('.ssc-pagination button[aria-current]')).toHaveCount(1);
			await expect(dot(page, number)).toHaveAttribute('data-is-current', 'true');
			await expect(dot(page, number)).toHaveAttribute('aria-current', 'true');
		}

		await expectCurrent(1);
		await dot(page, 1).press('ArrowRight');
		await expectCurrent(2);
		await expect(slide(page, 1)).toHaveAttribute('data-is-current', 'false');
		await expect(dot(page, 1)).toHaveAttribute('data-is-current', 'false');
	});

	test('marks all visible slides as the track moves', async ({ page }) => {
		const visible = page.locator('.ssc-slide[data-is-in-view="true"]');
		await expect(visible).toHaveCount(3);
		await expect(slide(page, 1)).toHaveAttribute('data-is-in-view', 'true');
		await expect(slide(page, 4)).toHaveAttribute('data-is-in-view', 'false');

		await dot(page, 1).press('ArrowRight');
		await expectSettled(page, 2);
		await expect(slide(page, 1)).toHaveAttribute('data-is-in-view', 'false');
		await expect(slide(page, 4)).toHaveAttribute('data-is-in-view', 'true');
		await expect(visible).toHaveCount(3);
	});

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
