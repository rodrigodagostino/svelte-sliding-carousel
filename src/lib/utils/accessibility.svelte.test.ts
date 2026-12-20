import { expect, it } from 'vitest';
import { announce } from './accessibility.js';

it('announces the one-based slide position and total for either input device', () => {
	const activeSlide = document.createElement('li');
	const first = { activeSlide, activeSlideIndex: 0, slideCount: 5 };
	expect(announce.changed({ ...first, deviceType: 'keyboard' })).toBe('Slide 1 of 5');
	expect(announce.changed({ ...first, activeSlideIndex: 4, deviceType: 'pointer' })).toBe(
		'Slide 5 of 5'
	);
});
