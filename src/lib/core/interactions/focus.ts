import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { MotionLifecycle } from '../motion/lifecycle.svelte.js';

export function createFocusHandlers(carousel: CarouselState, lifecycle: MotionLifecycle) {
	function handleFocusIn(e: FocusEvent) {
		const { target } = e;
		if (!(target instanceof Element)) return;

		const isKeyboardFocus = target.matches(':focus-visible');
		carousel.autoplay.deviceType = isKeyboardFocus ? 'keyboard' : 'pointer';
		carousel.autoplay.ignoreFocus = false;
		carousel.root.isFocused = true;

		// Pointer focus precedes a click and must not reverse the control's action.
		const { autoplay } = carousel.root.props;
		if (isKeyboardFocus && typeof autoplay === 'object' && autoplay.pauseOnFocus)
			carousel.autoplay.isPausedUntilResume = true;

		// A partially visible slide can still have a control entirely outside the track.
		const track = carousel.track.element;
		const currentSlideIndex = carousel.slides.current.index;
		const slides = carousel.slides.elements;
		const isVertical = carousel.root.isVertical;
		if (!track || carousel.motion.isDragging) return;
		if (target.closest('.ssc-track') !== track) return;

		const bounds = track.getBoundingClientRect();
		const control = target.getBoundingClientRect();
		const before = isVertical ? control.bottom <= bounds.top : control.right <= bounds.left;
		const after = isVertical ? control.top >= bounds.bottom : control.left >= bounds.right;
		if (!before && !after) return;

		const index = slides.findIndex((slide) => slide.contains(target));
		if (index < 0 || index === currentSlideIndex) return;

		let destination = Math.min(index, carousel.navigation.lastNavigableIndex);
		if (carousel.navigation.isLoopEnabled) {
			const isBefore = carousel.track.directionStep === 1 ? before : after;
			if (isBefore && index > currentSlideIndex) destination -= slides.length;
			if (!isBefore && index < currentSlideIndex) destination += slides.length;
		}
		carousel.navigation.goTo(destination);
		lifecycle.startSnap('keyboard');
	}

	function handleFocusOut(e: FocusEvent) {
		if (carousel.root.element?.contains(e.relatedTarget as Node | null)) return;

		carousel.autoplay.deviceType = 'keyboard';
		carousel.root.isFocused = false;
	}

	return { handleFocusIn, handleFocusOut };
}
