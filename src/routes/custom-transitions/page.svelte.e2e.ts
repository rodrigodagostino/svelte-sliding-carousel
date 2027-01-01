import { expect, test, type Page } from '@playwright/test';
import {
	bounds,
	dot,
	expectAligned,
	expectSettled,
	openCarouselPage,
	slide,
	startHorizontalDrag,
} from '../test-helpers.js';

test.beforeEach(async ({ page }) => openCarouselPage(page, '/custom-transitions'));

function transform(page: Page, number: number) {
	return slide(page, number).evaluate((el) =>
		new DOMMatrix(getComputedStyle(el).transform).toJSON()
	);
}

test('shows the source and remembers settings for each custom transition', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const select = page.getByLabel('Transition type');
	await expect(select.locator('option')).toHaveText(['Zoom', 'Wave', 'Flip']);
	await page.getByLabel('Scale').fill('0.6');
	await page.getByLabel('Duration').fill('400');
	await dot(page, 2).click();
	await expectSettled(page, 2);
	await page.locator('summary').click();
	const code = page.locator('pre code');
	await expect(code).toContainText('@rodrigodagostino/svelte-sliding-carousel/transitions');
	await expect(code).toContainText("createTransition('zoom'");
	await select.selectOption('wave');
	await expect(code).toContainText("createTransition('wave'");
	await expectAligned(page, 2, 'center');
	await page.getByLabel('Wave height').fill('0');
	await expect.poll(async () => (await transform(page, 2)).m42).toBeCloseTo(0);
	await select.selectOption('flip');
	await expect(code).toContainText("createTransition('flip'");
	await page.getByLabel('Perspective').fill('900');
	await expect.poll(async () => (await transform(page, 2)).m34).toBeCloseTo(-1 / 900, 6);
	await expect(page.locator('.ssc-slide:not([inert])')).toHaveCount(1);
	await select.selectOption('zoom');
	await expect(page.getByLabel('Scale')).toHaveValue('0.6');
	await expect(page.getByLabel('Duration')).toHaveValue('400');
	await expect(slide(page, 2)).toHaveCSS('opacity', '1');
	await expect(slide(page, 3)).toHaveCSS('opacity', '0');
	expect((await transform(page, 2)).m34).toBe(0);
});

test('wave lifts the center photo and mirrors its neighbors across the loop in RTL', async ({
	page,
}) => {
	await page.getByLabel('Transition type').selectOption('wave');
	await expectAligned(page, 1, 'center');
	await expect.poll(async () => (await transform(page, 1)).m42).toBeLessThan(0);
	expect((await transform(page, 12)).m12).toBeLessThan(0);
	expect((await transform(page, 2)).m12).toBeGreaterThan(0);
	await page.getByLabel('Tilt').fill('12');
	const track = await bounds(page.locator('.ssc-track'));
	const left = await bounds(slide(page, 12).locator('img'));
	const right = await bounds(slide(page, 2).locator('img'));
	expect(left.x).toBeGreaterThanOrEqual(track.x);
	expect(right.x + right.width).toBeLessThanOrEqual(track.x + track.width);
	await page.getByLabel('Direction').selectOption('rtl');
	await expect.poll(async () => (await transform(page, 2)).m12).toBeLessThan(0);
	await dot(page, 1).press('ArrowRight');
	await expectSettled(page, 12);
	await expectAligned(page, 12, 'center');
	expect((await transform(page, 12)).m42).toBeLessThan(0);
	expect((await transform(page, 1)).m42).toBeGreaterThan(0);
});

for (const type of ['zoom', 'wave', 'flip']) {
	test(`${type} follows a drag and settles on the next photo`, async ({ page, isMobile }) => {
		await page.getByLabel('Transition type').selectOption(type);
		const track = page.locator('.ssc-track');
		await expect(track).toHaveAttribute('data-transition', type);
		const { x, y, width, height } = await bounds(track);
		const start = x + width * 0.8;
		const step = type === 'wave' ? width / 3 : width;
		const release = await startHorizontalDrag(
			page,
			isMobile,
			start,
			start - 0.6 * step,
			y + height / 2
		);
		if (type === 'zoom') {
			await expect.poll(async () => (await transform(page, 1)).m11).toBeCloseTo(0.88, 1);
			await expect
				.poll(() => slide(page, 1).evaluate((el) => Number(getComputedStyle(el).opacity)))
				.toBeCloseTo(0.4, 1);
		} else if (type === 'wave') {
			await expect.poll(async () => (await transform(page, 1)).m12).toBeLessThan(0);
			expect((await transform(page, 2)).m12).toBeGreaterThan(0);
		} else {
			await expect(slide(page, 1)).toHaveCSS('opacity', '0');
			await expect.poll(async () => (await transform(page, 2)).m43).toBeLessThan(0);
			await expect
				.poll(async () => (await transform(page, 2)).m13)
				.toBeCloseTo(Math.sin(Math.PI * 0.4), 1);
		}
		await release();
		await expectSettled(page, 2);
		await expect(slide(page, 2)).toHaveCSS('opacity', '1');
		await expectAligned(page, 2, 'center');
		if (type !== 'wave') await expect(slide(page, 1)).toHaveAttribute('inert', '');
	});
}
