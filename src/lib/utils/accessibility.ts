import type { CarouselAnnouncements } from '../types/accessibility.js';

export const announce: CarouselAnnouncements = {
	changed: ({ currentSlideIndex, slideCount }) => `Slide ${currentSlideIndex + 1} of ${slideCount}`,
};
