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

	test('marks a single current slide and dot while tracking all visible slides', async ({
		page,
	}) => {
		async function expectCurrent(number: number) {
			await expectSettled(page, number);
			await expect(page.locator('.ssc-slide[aria-current]')).toHaveCount(1);
			await expect(slide(page, number)).toHaveAttribute('aria-current', 'true');
			await expect(page.locator('.ssc-pagination button[aria-current]')).toHaveCount(1);
			await expect(dot(page, number)).toHaveAttribute('data-is-current', 'true');
			await expect(dot(page, number)).toHaveAttribute('aria-current', 'true');
		}

		const visible = page.locator('.ssc-slide[data-is-in-view="true"]');
		await expectCurrent(1);
		await expect(visible).toHaveCount(3);
		await expect(slide(page, 1)).toHaveAttribute('data-is-in-view', 'true');
		await expect(slide(page, 4)).toHaveAttribute('data-is-in-view', 'false');

		await dot(page, 1).press('ArrowRight');
		await expectCurrent(2);
		await expect(slide(page, 1)).toHaveAttribute('data-is-current', 'false');
		await expect(dot(page, 1)).toHaveAttribute('data-is-current', 'false');
		await expect(slide(page, 1)).toHaveAttribute('data-is-in-view', 'false');
		await expect(slide(page, 4)).toHaveAttribute('data-is-in-view', 'true');
		await expect(visible).toHaveCount(3);
	});

	test('reaches the final slide and keeps it aligned when more slides fit', async ({ page }) => {
		const dots = page.getByRole('toolbar').getByRole('button');
		const next = page.getByRole('button', { name: 'Go to next slide' });
		await expect(dots).toHaveCount(12);
		await dot(page, 10).click();
		await expectSettled(page, 10);
		await expect(next).toBeEnabled();
		await dot(page, 10).press('ArrowRight');
		await expectSettled(page, 11);
		await expectAligned(page, 11);
		await dot(page, 11).press('End');
		await expectSettled(page, 12);
		await expectAligned(page, 12);
		await expect(next).toBeDisabled();
		await expect(page.locator('.ssc-slide[data-is-in-view="true"]')).toHaveCount(1);

		await page.getByRole('slider', { name: 'Visible slides' }).press('ArrowRight');
		await expect(dots).toHaveCount(12);
		await expectSettled(page, 12);
		await expectAligned(page, 12);

		await page.setViewportSize({ width: 640, height: 800 });
		await expectAligned(page, 12);
	});
});
