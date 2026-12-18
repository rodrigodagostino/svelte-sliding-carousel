import type { CarouselAnnouncements } from '../types/accessibility.js';

export const announce: CarouselAnnouncements = {
	changed: ({ activeSlideIndex, slideCount }) => `Slide ${activeSlideIndex + 1} of ${slideCount}`,
};
