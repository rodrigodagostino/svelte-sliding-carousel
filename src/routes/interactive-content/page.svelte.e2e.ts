import { test, expect } from '@playwright/test';
import { bounds, dot, expectSettled, openCarouselPage, slide } from '../test-helpers.js';

test.describe('Carousel - Interactive content', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/interactive-content'));

	test('should keep offscreen controls out of the tab order', async ({ page }) => {
		await expect(slide(page, 2)).toHaveJSProperty('inert', true);
		await slide(page, 1)
			.getByRole('link', { name: /View original/ })
			.focus();
		await page.keyboard.press('Tab');
		await expect(dot(page, 1)).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expectSettled(page, 2);
		await expect(slide(page, 1)).toHaveJSProperty('inert', true);
		await expect(slide(page, 2)).toHaveJSProperty('inert', false);
		await page.keyboard.press('Shift+Tab');
		await expect(slide(page, 2).getByRole('link')).toBeFocused();
	});

	test('should suppress the click following a drag without swallowing the next click', async ({
		page,
	}) => {
		const caption = slide(page, 1).getByRole('textbox', { name: 'Caption' });
		await caption.fill('Keep this');
		const reset = slide(page, 1).getByRole('button', { name: 'Reset' });
		const { x, y, width, height } = await bounds(reset);
		// Drag outwards from the first slide and release over the same button.
		await page.mouse.move(x + width / 2, y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + width / 2 + 12, y + height / 2, { steps: 3 });
		await expect(page.locator('.ssc-root')).toHaveAttribute('data-motion-state', 'dragging');
		await page.mouse.up();
		await expectSettled(page, 1);
		await expect(caption).toHaveValue('Keep this');
		await reset.click();
		await expect(caption).toHaveValue('');
	});

	test('should leave range gestures and checkbox clicks to the editor', async ({ page }) => {
		const brightness = slide(page, 1).getByRole('slider', { name: /Brightness/ });
		const { x, y, width, height } = await bounds(brightness);
		await page.mouse.move(x + width / 2, y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + width * 0.8, y + height / 2, { steps: 5 });
		await expect(page.locator('.ssc-root')).toHaveAttribute('data-motion-state', 'idle');
		await page.mouse.up();
		expect(Number(await brightness.inputValue())).toBeGreaterThan(100);
		await slide(page, 1).getByRole('checkbox', { name: 'Black and white' }).check();
		await expectSettled(page, 1);
	});
});
