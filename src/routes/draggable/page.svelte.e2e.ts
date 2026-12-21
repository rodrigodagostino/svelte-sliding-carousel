import { test, expect } from '@playwright/test';
import {
	bounds,
	dot,
	expectAligned,
	expectSettled,
	openCarouselPage,
	slide,
} from '../test-helpers.js';

test.describe('Carousel - Draggable', () => {
	test.beforeEach(async ({ page }) => openCarouselPage(page, '/draggable'));

	test('should preview distance-only drags and revert a canceled drag', async ({ page }) => {
		await page.getByRole('combobox', { name: 'Preset' }).selectOption('Distance only');
		const track = page.locator('.ssc-track');
		const { x, y, width, height } = await bounds(track);
		const move = (fraction: number) => page.mouse.move(x + width * fraction, y + height / 2);

		await move(0.9);
		await page.mouse.down();
		await expect(track).toHaveAttribute('data-motion-state', 'drag-starting');
		await move(0.3);
		await expect(track).toHaveAttribute('data-motion-state', 'dragging');
		await expect(dot(page, 1)).toHaveAttribute('aria-current', 'true');
		await move(0.15);
		await expect(dot(page, 2)).toHaveAttribute('aria-current', 'true');
		await expect(slide(page, 2)).toHaveAttribute('aria-current', 'true');
		await expect(page.getByRole('status')).toBeEmpty();

		await page.evaluate(() => window.dispatchEvent(new Event('blur')));
		await page.mouse.up();
		await expectSettled(page, 1);
		await expect(slide(page, 1)).toHaveAttribute('aria-current', 'true');
		await expect(slide(page, 2)).not.toHaveAttribute('aria-current');
		await expectAligned(page, 1);
		await expect(page.getByRole('status')).toBeEmpty();
	});

	test('should respect hard stops and allow disabling drag while keeping navigation available', async ({
		page,
	}) => {
		await page.getByRole('combobox', { name: 'Preset' }).selectOption('Hard stops');
		const track = page.locator('.ssc-track');
		const { x, y, width, height } = await bounds(track);
		await page.mouse.move(x + width / 2, y + height / 2);
		await page.mouse.down();
		await page.mouse.move(x + width * 0.8, y + height / 2, { steps: 6 });
		await expect(track).toHaveAttribute('data-motion-state', 'dragging');
		await expectAligned(page, 1);
		await page.mouse.up();
		await expectSettled(page, 1);

		await page.getByRole('checkbox', { name: 'Enabled' }).uncheck();
		await expect(track).toHaveAttribute('data-draggable', 'false');
		await dot(page, 2).click();
		await expectSettled(page, 2);
	});

	test('should commit the next slide on release and announce it', async ({ page, isMobile }) => {
		const { x, y, width, height } = await bounds(page.locator('.ssc-track'));
		const start = x + width * 0.85;
		const end = x + width * 0.15;
		const middle = y + height / 2;
		if (isMobile) {
			// Playwright's touchscreen API only supports taps. Send a native swipe through Chromium.
			const session = await page.context().newCDPSession(page);
			await session.send('Input.dispatchTouchEvent', {
				type: 'touchStart',
				touchPoints: [{ x: start, y: middle }],
			});
			await session.send('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x: end, y: middle }],
			});
			await expect(page.locator('.ssc-track')).toHaveAttribute('data-motion-state', 'dragging');
			await expect(slide(page, 1)).toHaveAttribute('data-is-current', 'true');
			await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
			await session.detach();
		} else {
			await page.mouse.move(start, middle);
			await page.mouse.down();
			await page.mouse.move(end, middle, { steps: 8 });
			await expect(slide(page, 1)).toHaveAttribute('data-is-current', 'true');
			await page.mouse.up();
		}
		await expectSettled(page, 2);
		await expectAligned(page, 2);
		await expect(page.getByRole('status')).toHaveText('Slide 2 of 5');
	});
});
