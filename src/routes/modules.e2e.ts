import { expect, test } from '@playwright/test';
import { expectSettled, openCarouselPage } from './test-helpers.js';

test('switches playback modules independently of wheel navigation', async ({ page, isMobile }) => {
	// The basic demo’s four navigation buttons need landscape on a phone.
	if (isMobile) await page.setViewportSize({ width: 851, height: 393 });
	await openCarouselPage(page, '/');
	await page.getByRole('button', { name: 'Show controls' }).click();
	const autoplay = page.getByRole('checkbox', { name: 'autoplay' });
	const autoScroll = page.getByRole('checkbox', { name: 'autoScroll' });
	const wheel = page.getByRole('checkbox', { name: 'wheel' });
	const track = page.locator('.ssc-track');

	await expect(autoplay).not.toBeChecked();
	await expect(autoScroll).not.toBeChecked();
	await expect(wheel).not.toBeChecked();
	await wheel.check();
	await autoplay.check();
	await autoScroll.check();
	await page.mouse.move(0, 0);
	await expect(track).toHaveAttribute('data-motion-state', 'scrolling');
	await expect(autoplay).not.toBeChecked();
	await autoplay.check();
	await expect(autoScroll).not.toBeChecked();
	await expect(track).toHaveAttribute('data-motion-state', 'idle');
	await autoplay.uncheck();
	await expect(wheel).toBeChecked();
	await page.keyboard.press('Escape');
	await track.hover();
	await page.mouse.wheel(200, 0);
	await expectSettled(page, 2);
});

test('keeps the layout and autoplay demo controls in sync', async ({ page }) => {
	await openCarouselPage(page, '/autoplay');
	const enabled = page.getByRole('checkbox', { name: 'Enabled', exact: true });
	const autoplay = page.getByRole('checkbox', { name: 'autoplay' });
	await page.getByRole('button', { name: 'Show controls' }).click();
	await expect(autoplay).toBeChecked();
	await autoplay.uncheck();
	await expect(enabled).not.toBeChecked();
	await expect(page.getByRole('slider', { name: 'Delay' })).toBeDisabled();
	await page.keyboard.press('Escape');
	await enabled.check();
	await page.getByRole('button', { name: 'Show controls' }).click();
	await expect(autoplay).toBeChecked();
});
