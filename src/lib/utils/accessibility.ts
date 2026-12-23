import type { CarouselAnnouncements } from '../types/accessibility.js';
import type { AccessibleTextProps, CarouselButtonProps } from '../types/props.js';

export function getAccessibleTextAttributes(
	props: Pick<CarouselButtonProps, keyof AccessibleTextProps>,
	defaultLabel?: string
) {
	return {
		'aria-label': props['aria-label']?.trim() || defaultLabel,
		'aria-labelledby': props['aria-labelledby']?.trim() || undefined,
		'aria-description': props['aria-description']?.trim() || undefined,
		'aria-describedby': props['aria-describedby']?.trim() || undefined,
	};
}

export const announce: CarouselAnnouncements = {
	changed: ({ currentSlideIndex, slideCount }) => `Slide ${currentSlideIndex + 1} of ${slideCount}`,
};
