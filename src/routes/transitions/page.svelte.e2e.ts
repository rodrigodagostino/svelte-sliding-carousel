import { test, expect } from '@playwright/test';
import {
	bounds,
	dot,
	expectAligned,
	expectSettled,
	openCarouselPage,
	slide,
} from '../test-helpers.js';

test.beforeEach(async ({ page }) => openCarouselPage(page, '/transitions'));

test('coverflow restores slide width when the gap control returns to zero', async ({ page }) => {
	await page.getByRole('button', { name: 'Show controls' }).click();
	const gap = page.getByLabel('gap', { exact: true });
	await gap.fill('0');
	await expect(page.locator('.ssc-track__inner')).toHaveCSS('column-gap', '0px');

	const first = slide(page, 1);
	const initialWidth = await first.evaluate((el) => getComputedStyle(el).width);
	await gap.fill('12');
	await expect(first).not.toHaveCSS('width', initialWidth);
	await gap.fill('0');
	await expect(first).toHaveCSS('width', initialWidth);
	await expectAligned(page, 1, 'center');
});

test('coverflow mirrors its neighbors and follows the centered slide across a loop', async ({
	page,
}) => {
	const rotation = (number: number) =>
		slide(page, number).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m13);
	await expectAligned(page, 1, 'center');
	expect(await rotation(2)).toBeGreaterThan(0);
	expect(await rotation(12)).toBeLessThan(0);
	await dot(page, 1).press('ArrowLeft');
	await expectSettled(page, 12);
	await expectAligned(page, 12, 'center');
	await expect.poll(() => rotation(12)).toBeCloseTo(0);
	expect(await rotation(1)).toBeGreaterThan(0);
	await page.getByLabel('Direction').selectOption('rtl');
	await expect.poll(() => rotation(1)).toBeLessThan(0);
});

test('coverflow keeps the second and third neighbors overlapping on both sides', async ({
	page,
}) => {
	await page.locator('.ssc-track').evaluate((track) => (track.style.overflow = 'visible'));
	await expectAligned(page, 1, 'center');
	for (const [left, right] of [
		[10, 11],
		[3, 4],
	]) {
		const leftCardEnd = await slide(page, left).evaluate((el) => el.getBoundingClientRect().right);
		const rightCardStart = await slide(page, right).evaluate(
			(el) => el.getBoundingClientRect().left
		);
		expect(leftCardEnd).toBeGreaterThan(rightCardStart);
	}
});

test('switches effects while keeping the selected slide and restoring track geometry', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const select = page.getByLabel('Transition type');
	await select.selectOption('fade');
	await dot(page, 1).press('ArrowRight');
	await expectSettled(page, 2);
	await expect(slide(page, 1)).toHaveCSS('opacity', '0');
	await expect(slide(page, 2)).toHaveCSS('opacity', '1');
	await expect(page.locator('.ssc-slide:not([inert])')).toHaveCount(1);
	await select.selectOption('cards');
	await expect(slide(page, 3)).toHaveCSS('opacity', '1');
	await expect(slide(page, 3)).toHaveAttribute('inert', '');
	await expect(slide(page, 3)).not.toHaveCSS('transform', 'none');
	await dot(page, 2).press('ArrowLeft');
	await expectSettled(page, 1);
	await select.selectOption('slide');
	await expectAligned(page, 1, 'center');
	await expect(slide(page, 1)).toHaveCSS('transform', 'none');
	await expect(page.locator('.ssc-slide:not([inert])')).toHaveCount(3);
});

test('cards frame a portrait photo with mirrored neighbors across the loop', async ({ page }) => {
	await page.getByLabel('Transition type').selectOption('cards');
	const front = await bounds(slide(page, 1).locator('img'));
	const { width } = await bounds(page.locator('.ssc-track'));
	expect(front.width / front.height).toBeCloseTo(5 / 7);
	const center = front.x + front.width / 2;
	for (const [before, after, offset] of [
		[12, 2, 0.06],
		[11, 3, 0.1],
	]) {
		const left = await bounds(slide(page, before).locator('img'));
		const right = await bounds(slide(page, after).locator('img'));
		expect((right.x + right.width / 2 - center) / width).toBeCloseTo(offset, 3);
		expect(left.width).toBeCloseTo(right.width);
		expect(center - left.x).toBeCloseTo(right.x + right.width - center, 1);
		await expect(slide(page, before)).toHaveCSS('opacity', '1');
		await expect(slide(page, after)).toHaveCSS('opacity', '1');
	}
	await expect(page.locator('.ssc-slide:not([inert])')).toHaveCount(1);
	await page.getByLabel('Direction').selectOption('rtl');
	await expect
		.poll(async () => (await bounds(slide(page, 2).locator('img'))).x)
		.toBeLessThan(front.x);
});

for (const type of ['fade', 'cards']) {
	test(`${type} follows a drag, then snaps to the next page`, async ({ page, isMobile }) => {
		await page.getByLabel('Transition type').selectOption(type);
		const track = page.locator('.ssc-track');
		await expect(track).toHaveAttribute('data-transition', type);
		const { x, y, width, height } = await bounds(track);
		const start = x + width * 0.8;
		// Measure cards just past the midpoint so the swipe also commits on release.
		const end = x + width * (type === 'cards' ? 0.29 : 0.2);
		const middle = y + height / 2;
		const session = isMobile ? await page.context().newCDPSession(page) : null;
		if (session) {
			await session.send('Input.dispatchTouchEvent', {
				type: 'touchStart',
				touchPoints: [{ x: start, y: middle }],
			});
			await session.send('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x: end, y: middle }],
			});
		} else {
			await page.mouse.move(start, middle);
			await page.mouse.down();
			await page.mouse.move(end, middle, { steps: 5 });
		}
		if (type === 'fade') {
			await expect
				.poll(() => slide(page, 1).evaluate((el) => Number(getComputedStyle(el).opacity)))
				.toBeCloseTo(0.4, 1);
		} else {
			const translation = (number: number) =>
				slide(page, number).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
			await expect.poll(async () => (await translation(1)) / width).toBeCloseTo(-0.28);
			expect((await translation(2)) / width).toBeCloseTo(0.28);
		}
		if (session) {
			await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
			await session.detach();
		} else await page.mouse.up();
		await expectSettled(page, 2);
		await expect(slide(page, 2)).toHaveCSS('opacity', '1');
		await expect(slide(page, 1)).toHaveCSS('opacity', type === 'fade' ? '0' : '1');
		await expect(slide(page, 1)).toHaveAttribute('inert', '');
	});
}
