import { test, expect } from '@playwright/test';
import {
	bounds,
	dot,
	expectAligned,
	expectSettled,
	openCarouselPage,
	slide,
} from '../test-helpers.js';

test.beforeEach(async ({ page }) => openCarouselPage(page, '/vertical'));

test('uses vertical arrows in RTL and realigns when orientation changes', async ({ page }) => {
	await page.getByRole('combobox', { name: 'Direction' }).selectOption('rtl');
	await expect(page.getByRole('toolbar')).toHaveAttribute('aria-orientation', 'vertical');
	await expect(page.locator('.ssc-button-next .ssc-icon-chevron-down')).toBeVisible();
	await dot(page, 1).press('ArrowDown');
	await expectSettled(page, 2);
	await expectAligned(page, 2, 'top');
	await expect(dot(page, 2)).toBeFocused();
	await dot(page, 2).press('ArrowUp');
	await expectSettled(page, 1);
	await expectAligned(page, 1, 'top');
	await expect(dot(page, 1)).toBeFocused();
	await page.locator('.ssc-button-next').click();
	await expectSettled(page, 2);
	await expectAligned(page, 2, 'top');
	await page.getByRole('combobox', { name: 'Orientation' }).selectOption('horizontal');
	await expectAligned(page, 2, 'right');
	await dot(page, 2).press('ArrowLeft');
	await expectSettled(page, 3);
	await expectAligned(page, 3, 'right');
});

test('dragging up advances one slide with mouse or touch', async ({ page, isMobile }) => {
	const track = page.locator('.ssc-track');
	await expect(track).toHaveCSS('touch-action', 'pan-x pinch-zoom');
	const { x, y, width, height } = await bounds(track);
	const start = { x: x + width / 2, y: y + height * 0.75 };
	const end = { x: start.x, y: y + height * 0.48 };
	if (isMobile) {
		const session = await page.context().newCDPSession(page);
		await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
		await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
		await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await session.detach();
	} else {
		await page.mouse.move(start.x, start.y);
		await page.mouse.down();
		await page.mouse.move(end.x, end.y, { steps: 8 });
		await page.mouse.up();
	}
	await expectSettled(page, 2);
	await expectAligned(page, 2, 'top');
});

test('keeps the vertical focus gap in RTL', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.getByLabel('Direction').selectOption('rtl');
	await page.getByLabel('Transition type').selectOption('focus');
	await dot(page, 1).press('ArrowDown');
	await expectSettled(page, 2);
	await expectAligned(page, 2, 'top');
	const active = await bounds(slide(page, 2));
	const neighbor = await bounds(slide(page, 3));
	expect(neighbor.height / active.height).toBeCloseTo(0.85, 2);
	expect(neighbor.y - active.y - active.height).toBeCloseTo(12, 0);
});

test('orients coverflow and cards vertically and sizes stacked slides to the viewport', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const select = page.getByLabel('Transition type');
	const alignment = page.getByRole('combobox', { name: 'Alignment' });
	const track = page.locator('.ssc-track');
	await alignment.selectOption('end');
	await expectAligned(page, 1, 'bottom');
	await select.selectOption('coverflow');
	await expect(alignment).toHaveValue('center');
	const neighbor = slide(page, 2);
	await expect
		.poll(() => neighbor.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m23))
		.toBeGreaterThan(0);
	await alignment.selectOption('start');
	await expect(alignment).toHaveValue('start');
	await select.selectOption('cards');
	await expect(alignment).toBeDisabled();
	await expect
		.poll(() => neighbor.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
		.toBeGreaterThan(0);
	await select.selectOption('fade');
	await expect(alignment).toBeDisabled();
	await dot(page, 1).press('ArrowDown');
	await expectSettled(page, 2);
	await expect(neighbor).toHaveCSS('opacity', '1');
	await expect(slide(page, 1)).toHaveCSS('opacity', '0');
	expect((await bounds(neighbor)).height).toBeCloseTo((await bounds(track)).height);
});
