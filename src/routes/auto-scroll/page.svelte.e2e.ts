import { expect, test, type Page } from '@playwright/test';
import { bounds, expectAligned, openCarouselPage, slide } from '../test-helpers.js';

function position(page: Page) {
	return page
		.locator('.ssc-track__inner')
		.evaluate((list) => new DOMMatrixReadOnly(getComputedStyle(list).transform).m41);
}

test('scrolls at the configured speed, freezes between slides and resumes silently', async ({
	page,
}) => {
	await page.clock.install();
	await openCarouselPage(page, '/auto-scroll');
	const root = page.locator('.ssc-root');
	await expect(root).toHaveAttribute('data-motion-state', 'scrolling');
	await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
	const start = await position(page);
	await page.clock.runFor(1000);
	const moved = await position(page);
	const bar = page.getByRole('progressbar', { name: 'Carousel progress' });
	const fraction = () =>
		bar.locator('.ssc-autoplay-progress__fill').evaluate((fill) => {
			const bounds = fill.parentElement!.getBoundingClientRect();
			return (fill.getBoundingClientRect().right - bounds.left) / bounds.width;
		});
	const cycle = await page.locator('.ssc-track__inner').evaluate((list) => {
		const gap = parseFloat(getComputedStyle(list).columnGap);
		return Array.from(list.children).reduce(
			(total, item) => total + item.getBoundingClientRect().width + gap,
			0
		);
	});
	expect(await fraction()).toBeCloseTo(-moved / cycle, 3);
	expect(Math.abs(start - moved - 40)).toBeLessThan(1);
	await page.locator('.ssc-track').hover();
	await expect(root).toHaveAttribute('data-motion-state', 'idle');
	await page.clock.runFor(500);
	expect(await position(page)).toBe(moved);
	expect(await fraction()).toBeCloseTo(-moved / cycle, 3);
	await page.mouse.move(0, 0);
	await expect(root).toHaveAttribute('data-motion-state', 'scrolling');
	await page.clock.runFor(6000);
	await expect(slide(page, 1)).toHaveAttribute('data-is-current', 'false');
	await expect(page.getByRole('status')).toBeEmpty();
	await page.getByRole('button', { name: 'Pause autoplay' }).click();
	const paused = await position(page);
	await page.mouse.move(0, 0);
	await page.clock.runFor(500);
	expect(await position(page)).toBe(paused);
	await page.getByRole('button', { name: 'Resume autoplay' }).click();
	await page.clock.runFor(500);
	expect(await position(page)).toBeLessThan(paused);
});

test('starts paused for reduced motion and scrolls backward across the seam', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.install();
	await openCarouselPage(page, '/auto-scroll');
	await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
	expect(await position(page)).toBe(0);
	await page.getByRole('combobox', { name: 'Direction' }).selectOption('backward');
	await page.getByRole('slider', { name: 'Speed' }).press('End');
	await page.getByRole('button', { name: 'Resume autoplay' }).click();
	const first = slide(page, 1);
	const x = () => first.evaluate((item) => item.getBoundingClientRect().left);
	const before = await x();
	const width =
		(await slide(page, 2).evaluate((item) => item.getBoundingClientRect().left)) - before;
	await page.clock.runFor(Math.ceil((width + 25) / 0.3));
	expect(Math.abs((await x()) - before - width - 20)).toBeLessThan(7);
	await expect(page.locator('.ssc-slide').last()).toHaveAttribute('aria-current', 'true');
});

test('hands off to dragging and wheel navigation before resuming', async ({ page }) => {
	await openCarouselPage(page, '/auto-scroll');
	const track = page.locator('.ssc-track');
	const { x, y, width, height } = await bounds(track);
	await page.mouse.move(x + width * 0.7, y + height / 2);
	await expect(track).toHaveAttribute('data-motion-state', 'idle');
	const paused = await position(page);
	await page.mouse.down();
	await page.mouse.up();
	expect(await position(page)).toBe(paused);

	await page.mouse.down();
	await page.mouse.move(x + width * 0.45, y + height / 2, { steps: 5 });
	await expect(track).toHaveAttribute('data-motion-state', 'dragging');
	await page.mouse.up();
	await expect(track).toHaveAttribute('data-motion-state', 'idle');
	const index = await page
		.locator('.ssc-slide[aria-current=true]')
		.getAttribute('data-slide-index');
	await expectAligned(page, Number(index) + 1);
	await page.mouse.wheel(200, 0);
	await expectAligned(page, Number(index) + 2);
	await page.mouse.move(0, 0);
	await expect(track).toHaveAttribute('data-motion-state', 'scrolling');
});
