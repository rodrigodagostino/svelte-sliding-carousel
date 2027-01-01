import { test, expect } from '@playwright/test';
import {
	bounds,
	dot,
	expectAligned,
	expectSettled,
	openCarouselPage,
	slide,
	startHorizontalDrag,
} from '../test-helpers.js';

test.beforeEach(async ({ page }) => openCarouselPage(page, '/transitions'));

test('shows the selected effect’s controls and keeps its settings separate', async ({ page }) => {
	const select = page.getByLabel('Transition type');
	const rotation = page.getByLabel('Rotation', { exact: true });
	const slidesPerView = page.getByLabel('Slides per view');
	const track = page.locator('.ssc-track');

	await expect(select.locator('option')).toHaveText([
		'Slide',
		'Fade',
		'Coverflow',
		'Focus',
		'Cards',
	]);
	await expect(rotation).toHaveValue('45');
	await expect(page.getByLabel('Depth')).toHaveValue('140');
	await expect(page.getByLabel('Stretch')).toHaveValue('18');
	await expect(slidesPerView).toBeVisible();
	await rotation.fill('30');
	await page.getByLabel('Perspective').fill('900');
	await expect(track).toHaveCSS('perspective', '900px');
	await page.getByLabel('Duration').fill('480');
	await page.getByLabel('Easing').selectOption('linear');

	await select.selectOption('focus');
	await expect(slidesPerView).toBeVisible();
	await expectAligned(page, 1);
	await expect(page.getByLabel('Neighbor scale')).toHaveValue('0.85');
	await page.getByLabel('Neighbor scale').fill('0.7');
	await expect
		.poll(() => slide(page, 2).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11))
		.toBeCloseTo(0.7);

	await select.selectOption('cards');
	await expect(page.getByLabel('Perspective')).toBeHidden();
	await expect(slidesPerView).toBeHidden();
	await expect(rotation).toHaveValue('2');
	await expect(page.getByLabel('Offset')).toHaveValue('6');
	await expect(page.getByLabel('Spread', { exact: true })).toHaveValue('28');
	await expect(page.getByLabel('Spread rotation')).toHaveValue('6');
	await expect(page.getByLabel('Scale', { exact: true })).toHaveValue('0.84');
	await expect(page.getByLabel('Scale step')).toHaveValue('0.055');
	await page.getByLabel('Stack limit').fill('1');
	await expect(slide(page, 2)).toHaveCSS('opacity', '0');

	await select.selectOption('fade');
	await expect(rotation).toBeHidden();
	await expect(slidesPerView).toBeHidden();
	await expect(page.getByRole('slider')).toHaveCount(1);

	await select.selectOption('slide');
	await expect(slidesPerView).toBeVisible();
	await expect(page.getByRole('slider')).toHaveCount(1);
	await expect(page.getByLabel('Duration')).toHaveValue('480');
	await expect(page.getByLabel('Easing')).toHaveValue('linear');

	await select.selectOption('coverflow');
	await expect(rotation).toHaveValue('30');
	await expect(track).toHaveCSS('perspective', '900px');
});

test('auto sizes each slide and keeps the selected photo when switching effects and counts', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const select = page.getByLabel('Transition type');
	const count = page.getByLabel('Slides per view');
	const widths = () =>
		page
			.locator('.ssc-slide')
			.evaluateAll((slides) => slides.slice(0, 3).map((slide) => slide.clientWidth));
	await count.selectOption('auto');
	await expect(page.locator('.ssc-root')).toHaveAttribute('data-slides-per-view', 'auto');
	await expect.poll(async () => new Set(await widths()).size).toBe(3);
	await dot(page, 2).click();
	await expectSettled(page, 2);
	await expectAligned(page, 2, 'center');
	await select.selectOption('slide');
	await expectAligned(page, 2, 'center');
	await select.selectOption('focus');
	await expectAligned(page, 2);
	await expect
		.poll(() =>
			page.locator('.ssc-slide').evaluateAll((slides) => {
				const boxes = slides.slice(0, 5).map((slide) => slide.getBoundingClientRect());
				return Math.max(
					...boxes.slice(1).map((box, i) => Math.abs(box.left - boxes[i].right - 12))
				);
			})
		)
		.toBeLessThan(0.5);
	await select.selectOption('cards');
	await expect(count).toBeHidden();
	await expect.poll(async () => new Set(await widths()).size).toBe(1);
	await select.selectOption('slide');
	await expect(count).toHaveValue('auto');
	await expect.poll(async () => new Set(await widths()).size).toBe(3);
	await count.selectOption('3');
	await expect.poll(async () => new Set(await widths()).size).toBe(1);
	await expectAligned(page, 2, 'center');
});

test('focus moves the track and scales the slides in the same frame on arrow clicks', async ({
	page,
}) => {
	await page.getByLabel('Transition type').selectOption('focus');
	await page.getByLabel('Neighbor scale').fill('0.5');
	for (const direction of ['next', 'prev']) {
		const errors = await page.locator(`.ssc-button-${direction}`).evaluate(async (button) => {
			const root = button.closest('.ssc-root')!;
			const track = root.querySelector('.ssc-track__inner')!;
			const [first, second] = track.querySelectorAll<HTMLElement>('.ssc-slide');
			const step = second.offsetLeft - first.offsetLeft;
			const errors: number[] = [];
			(button as HTMLButtonElement).click();
			do {
				await new Promise(requestAnimationFrame);
				const offset = -new DOMMatrix(getComputedStyle(track).transform).m41;
				const scale = new DOMMatrix(getComputedStyle(first).transform).m11;
				// Half scale on the first slide means the track has moved one full step.
				errors.push(Math.abs(offset - 2 * (1 - scale) * step));
			} while (root.getAttribute('data-motion-state') === 'snapping');
			return errors;
		});
		expect(Math.max(...errors)).toBeLessThan(1);
		await expectSettled(page, direction === 'next' ? 2 : 1);
	}
});

test('coverflow mirrors the neighbors of the centered slide', async ({ page }) => {
	const rotation = (number: number) =>
		slide(page, number).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m13);
	await expectAligned(page, 1, 'center');
	expect(await rotation(2)).toBeGreaterThan(0);
	await dot(page, 1).press('ArrowRight');
	await expectSettled(page, 2);
	await expectAligned(page, 2, 'center');
	await expect.poll(() => rotation(2)).toBeCloseTo(0);
	expect(await rotation(1)).toBeLessThan(0);
	expect(await rotation(3)).toBeGreaterThan(0);
	await page.getByLabel('Direction').selectOption('rtl');
	await expect.poll(() => rotation(1)).toBeGreaterThan(0);
	expect(await rotation(3)).toBeLessThan(0);
});

test('coverflow keeps the second and third neighbors overlapping on both sides', async ({
	page,
}) => {
	await dot(page, 4).click();
	await expectSettled(page, 4);
	await expectAligned(page, 4, 'center');
	for (const [left, right] of [
		[1, 2],
		[6, 7],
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
	await dot(page, 2).press('ArrowRight');
	await expectSettled(page, 3);
	await select.selectOption('slide');
	await expectAligned(page, 3, 'center');
	await expect(slide(page, 3)).toHaveCSS('transform', 'none');
	await expect(page.locator('.ssc-slide:not([inert])')).toHaveCount(3);
});

test('cards frame a portrait photo with mirrored neighbors', async ({ page }) => {
	await page.getByLabel('Transition type').selectOption('cards');
	await dot(page, 3).click();
	await expectSettled(page, 3);
	const front = await bounds(slide(page, 3).locator('img'));
	const { width } = await bounds(page.locator('.ssc-track'));
	expect(front.width / width).toBeCloseTo(0.84, 3);
	expect(front.width / front.height).toBeCloseTo(5 / 7);
	const center = front.x + front.width / 2;
	for (const [before, after, offset] of [
		[2, 4, 0.06],
		[1, 5, 0.1],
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
		.poll(async () => (await bounds(slide(page, 4).locator('img'))).x)
		.toBeLessThan(front.x);
});

for (const type of ['fade', 'cards', 'focus']) {
	test(`${type} follows a drag, then snaps to the next page`, async ({ page, isMobile }) => {
		await page.getByLabel('Transition type').selectOption(type);
		// A wide resting stack should still spread by only 28% at the midpoint.
		if (type === 'cards') await page.getByLabel('Offset').fill('20');
		const track = page.locator('.ssc-track');
		await expect(track).toHaveAttribute('data-transition', type);
		const { x, y, width, height } = await bounds(track);
		const start = x + width * 0.8;
		// Measure cards just past the midpoint so the swipe also commits on release.
		const step = type === 'focus' ? (width + 12) / 3 : width;
		const end = start - step * (type === 'cards' ? 0.51 : 0.6);
		const middle = y + height / 2;
		const release = await startHorizontalDrag(page, isMobile, start, end, middle);
		if (type === 'focus') {
			const first = slide(page, 1);
			await expect
				.poll(() => first.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11))
				.toBeCloseTo(0.91, 1);
			const boxes = await page
				.locator('.ssc-slide')
				.evaluateAll((slides) =>
					slides.slice(0, 4).map((slide) => slide.getBoundingClientRect().toJSON())
				);
			for (let i = 1; i < boxes.length; i++) {
				expect(boxes[i].left - boxes[i - 1].right).toBeCloseTo(12, 0);
			}
		} else if (type === 'fade') {
			await expect
				.poll(() => slide(page, 1).evaluate((el) => Number(getComputedStyle(el).opacity)))
				.toBeCloseTo(0.4, 1);
		} else {
			const translation = (number: number) =>
				slide(page, number).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
			await expect.poll(async () => (await translation(1)) / width).toBeCloseTo(-0.28);
			expect((await translation(2)) / width).toBeCloseTo(0.28);
		}
		await release();
		await expectSettled(page, 2);
		await expect(slide(page, 2)).toHaveCSS('opacity', '1');
		await expect(slide(page, 1)).toHaveCSS('opacity', type === 'fade' ? '0' : '1');
		await expect(slide(page, 1)).toHaveAttribute('inert', '');
	});
}
