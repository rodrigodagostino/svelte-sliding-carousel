import { expect, type Locator, type Page } from '@playwright/test';

export async function openCarouselPage(page: Page, path: string) {
	// Keep real image layout without depending on the external photo service.
	await page.route('https://images.pexels.com/**', (route) =>
		route.fulfill({
			contentType: 'image/svg+xml',
			body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"/>',
		})
	);
	await page.goto(path);
	// Slide registration and track measurement happen after hydration.
	await expect(page.locator('.ssc-track')).toHaveAttribute('data-draggable', 'true');
}

export function slide(page: Page, number: number) {
	return page.locator('.ssc-slide').nth(number - 1);
}

export function dot(page: Page, number: number) {
	return page.getByRole('button', { name: `Go to slide ${number}`, exact: true });
}

export async function expectSettled(page: Page, number: number) {
	await expect(slide(page, number)).toHaveAttribute('data-is-current', 'true');
	await expect(page.locator('.ssc-root')).toHaveAttribute('data-motion-state', 'idle');
	await expect(slide(page, number)).toBeInViewport();
}

// Measure the rendered position, including CSS transforms and loop translations.
export async function expectAligned(
	page: Page,
	number: number,
	edge: 'left' | 'right' | 'top' | 'bottom' | 'center' = 'left'
) {
	await expect
		.poll(() =>
			slide(page, number).evaluate((item, edge) => {
				const track = item.closest('.ssc-track')!.getBoundingClientRect();
				const rect = item.getBoundingClientRect();
				const position = (box: DOMRect) =>
					edge === 'center' ? box.left + box.width / 2 : box[edge];
				return Math.abs(position(rect) - position(track));
			}, edge)
		)
		.toBeLessThanOrEqual(1);
}

export async function bounds(locator: Locator) {
	await locator.scrollIntoViewIfNeeded();
	const box = await locator.boundingBox();
	if (!box) throw new Error(`Could not measure ${locator}`);
	return box;
}

export async function activate(button: Locator) {
	if (await button.page().evaluate(() => navigator.maxTouchPoints > 0)) {
		await button.evaluate((item) => item.scrollIntoView({ block: 'center', inline: 'center' }));
		await button.tap();
	} else await button.click();
}

export async function startHorizontalDrag(
	page: Page,
	isMobile: boolean,
	start: number,
	end: number,
	y: number
) {
	const session = isMobile ? await page.context().newCDPSession(page) : null;
	if (session) {
		await session.send('Input.dispatchTouchEvent', {
			type: 'touchStart',
			touchPoints: [{ x: start, y }],
		});
		await session.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: [{ x: end, y }],
		});
	} else {
		await page.mouse.move(start, y);
		await page.mouse.down();
		await page.mouse.move(end, y, { steps: 5 });
	}
	return async () => {
		if (session) {
			await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
			await session.detach();
		} else await page.mouse.up();
	};
}
