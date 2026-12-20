import { test, expect } from '@playwright/test';
import { activate, dot, expectSettled, openCarouselPage, slide } from './test-helpers.js';

test.describe('Carousel - Basic', () => {
	test('should expose the gallery, slide positions and accessible navigation controls', async ({
		page,
	}) => {
		await openCarouselPage(page, '/');
		const root = page.getByRole('group', { name: 'Photo gallery' });
		await expect(root).toHaveAttribute('aria-roledescription', 'carousel');
		await expect(root.getByRole('list')).toBeVisible();
		await expect(slide(page, 1)).toHaveAccessibleName('1 of 12');
		await expect(slide(page, 1)).toHaveAttribute('aria-roledescription', 'slide');
		for (const name of ['first', 'previous', 'next', 'last']) {
			const button = root.getByRole('button', { name: `Go to ${name} slide` });
			await expect(button).toHaveAttribute('type', 'button');
			await expect(button).toHaveAttribute(
				'aria-disabled',
				String(['first', 'previous'].includes(name))
			);
		}
		await expect(dot(page, 1)).toHaveAttribute('aria-current', 'true');
		await expect(dot(page, 1)).toBeDisabled();
	});

	test('should synchronize the slide, dots and boundary controls after each move', async ({
		page,
		isMobile,
	}) => {
		// The full toolbar with four navigation buttons needs landscape on a phone.
		if (isMobile) await page.setViewportSize({ width: 851, height: 393 });
		await openCarouselPage(page, '/');
		const next = page.getByRole('button', { name: 'Go to next slide' });
		const last = page.getByRole('button', { name: 'Go to last slide' });
		await activate(next);
		await expectSettled(page, 2);
		await expect(dot(page, 2)).toHaveAttribute('aria-current', 'true');

		await last.press('Enter');
		await expectSettled(page, 12);
		await expect(next).toBeDisabled();
		await expect(last).toBeDisabled();

		await activate(page.getByRole('button', { name: 'Go to previous slide' }));
		await expectSettled(page, 11);
		await expect(next).toBeEnabled();
		await activate(page.getByRole('button', { name: 'Go to first slide' }));
		await expectSettled(page, 1);
		await expect(dot(page, 1)).toHaveAttribute('aria-current', 'true');
	});
});
