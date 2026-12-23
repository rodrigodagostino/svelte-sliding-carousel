import { test, expect } from '@playwright/test';
import { dot, expectSettled, openCarouselPage } from '../test-helpers.js';

test.describe('Carousel - Autoplay', () => {
	test.beforeEach(async ({ page }) => {
		await page.clock.install();
		await openCarouselPage(page, '/autoplay');
	});

	test('shows elapsed time for each autoplay interval and resets when disabled', async ({
		page,
	}) => {
		const progress = page.getByRole('progressbar', { name: 'Time elapsed before the next page' });
		const fraction = () =>
			progress.locator('.ssc-autoplay-progress__fill').evaluate((fill) => {
				const bar = fill.parentElement!.getBoundingClientRect();
				return (fill.getBoundingClientRect().right - bar.left) / bar.width;
			});
		const enabled = page.getByRole('checkbox', { name: 'Enabled', exact: true });
		await page.getByRole('checkbox', { name: 'Pause on hover' }).uncheck();
		await enabled.uncheck();
		await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
		await enabled.check();
		await page.clock.fastForward(2000);
		await expect(progress).toHaveAttribute('aria-valuenow', '50');
		expect(await fraction()).toBeCloseTo(0.5);
		await page.clock.fastForward(2000);
		expect(await fraction()).toBeCloseTo(0);
		await page.clock.fastForward(1000);
		expect(await fraction()).toBeCloseTo(0.25);

		await page.getByRole('slider', { name: 'Delay' }).press('End');
		expect(await fraction()).toBeCloseTo(0);
		await page.clock.fastForward(5000);
		expect(await fraction()).toBeCloseTo(0.5);
		await enabled.uncheck();
		await page.clock.fastForward(1000);
		await expect(progress).toHaveAttribute('aria-valuenow', '0');
		expect(await fraction()).toBeCloseTo(0);
	});

	test('should advance silently and honor explicit pause and resume', async ({ page }) => {
		const status = page.getByRole('status');
		await page.clock.fastForward(4000);
		await expectSettled(page, 2);
		await expect(status).toBeEmpty();

		await page.getByRole('button', { name: 'Pause autoplay' }).click();
		await page.mouse.move(0, 0);
		await page.clock.fastForward(8000);
		await expectSettled(page, 2);
		await page.getByRole('button', { name: 'Resume autoplay' }).click();
		await page.clock.fastForward(4000);
		await expectSettled(page, 3);
		await expect(status).toBeEmpty();
	});

	test('should resume after hover but stay paused after keyboard focus leaves', async ({
		page,
	}) => {
		await page.locator('.ssc-track').hover();
		await expect(page.getByRole('button', { name: 'Pause autoplay' })).toBeVisible();
		await page.clock.fastForward(4000);
		await expectSettled(page, 1);
		await page.mouse.move(0, 0);
		await expect(page.getByText('Playing automatically.')).toBeVisible();
		await page.clock.fastForward(4000);
		await expectSettled(page, 2);

		await dot(page, 2).focus();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('button', { name: 'Resume autoplay' })).toBeVisible();
		await page.clock.fastForward(4000);
		await expectSettled(page, 2);
	});

	test('shows the playback control only while autoplay is enabled', async ({ page }) => {
		const enabled = page.getByRole('checkbox', { name: 'Enabled', exact: true });
		const button = page.getByRole('button', { name: /^(Pause|Resume) autoplay$/ });
		await expect(button).toBeVisible();
		await enabled.uncheck();
		await expect(button).toHaveCount(0);
		await enabled.check();
		await expect(button).toHaveAccessibleName('Pause autoplay');
	});

	test('should stop on the last slide when configured to do so', async ({ page }) => {
		await page.getByRole('checkbox', { name: 'Stop on last slide' }).check();
		await dot(page, 11).click();
		await expectSettled(page, 11);
		await page.getByRole('slider', { name: 'Delay' }).focus();
		await page.mouse.move(0, 0);
		await page.clock.fastForward(4000);
		await expectSettled(page, 12);
		await expect(page.getByText('Stopped at the last slide.')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Resume autoplay' })).toBeVisible();
		await page.clock.fastForward(4000);
		await expectSettled(page, 12);
	});
});

test.describe('Carousel - Reduced motion', () => {
	test.use({ reducedMotion: 'reduce' });

	test('should start paused and let the user opt back in', async ({ page }) => {
		await page.clock.install();
		await openCarouselPage(page, '/autoplay');
		const resume = page.getByRole('button', { name: 'Resume autoplay' });
		await expect(resume).toBeVisible();
		await page.clock.fastForward(4000);
		await expectSettled(page, 1);
		await resume.click();
		await page.clock.fastForward(4000);
		await expectSettled(page, 2);
		await expect(page.locator('.ssc-track__inner')).toHaveCSS('transition-duration', '0s');
	});
});
