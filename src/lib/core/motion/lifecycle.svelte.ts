import { untrack } from 'svelte';
import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { ChangeEvent, NavigationOptions, CarouselRootProps } from '#lib/types/index.js';
import { announce, readPosition } from '#lib/utils/index.js';
import { createSlideEvents } from './events.js';

export type MotionLifecycle = ReturnType<typeof createMotionLifecycle>;

export function createMotionLifecycle(carousel: CarouselState, getProps: () => CarouselRootProps) {
	let finalizeSnap = $state.raw<(() => void) | null>(null);
	const events = createSlideEvents(carousel, getProps);
	let settledSlideIndex = 0;
	let announcement = $state('');

	// Slide registration and removal can also change the current slide index.
	$effect(() => {
		if (
			carousel.slides.current.element !== events.currentSlide ||
			carousel.slides.current.index !== events.currentSlideIndex
		)
			untrack(() => handleSnapStart('programmatic'));
	});

	// The total can change without moving the current slide.
	$effect(() => {
		void carousel.slides.count;
		announcement = '';
	});

	$effect(() => {
		if (
			!carousel.navigation.isLoopEnabled &&
			carousel.slides.committedIndex > carousel.navigation.lastIndex
		) {
			untrack(() => {
				carousel.navigation.goTo(carousel.navigation.lastIndex);
				handleSnapStart('programmatic');
			});
		}
	});

	// Restart the fallback when a new destination interrupts a transition.
	$effect(() => {
		void carousel.track.targetOffset;
		if (carousel.motion.state !== 'snapping' || !carousel.track.innerElement) return;

		const duration =
			parseFloat(getComputedStyle(carousel.track.innerElement).transitionDuration) * 1000 || 0;
		const finish = finalizeSnap;
		const timeout = setTimeout(
			() => {
				if (finish === finalizeSnap) finish?.();
			},
			duration ? duration + 50 : 0
		);

		return () => clearTimeout(timeout);
	});

	function resolveTransition({ animate, duration, easing }: NavigationOptions) {
		if (animate === false) duration = 0;
		else if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 0)
			duration = undefined;
		if (typeof easing !== 'string' || !CSS.supports('transition-timing-function', easing))
			easing = undefined;

		return { duration, easing };
	}

	function handleSnapStart(deviceType: ChangeEvent['deviceType'], options?: NavigationOptions) {
		carousel.autoplay.deviceType = deviceType;
		// Only explicit API calls carry options. Layout corrections share their device type.
		carousel.motion.transitionOverride = options && resolveTransition(options);
		const shouldAnnounce = !!options && options.announce !== false;
		if (options) carousel.motion.state = 'snapping';
		if (carousel.motion.state === 'snapping')
			finalizeSnap = () => handleSnapEnd(deviceType, shouldAnnounce);
		else if (carousel.motion.state === 'idle') updateAnnouncement(deviceType);
		events.handleChange(deviceType);
	}

	function handleTransitionEnd({ target, propertyName }: TransitionEvent) {
		const trackInner = carousel.track.innerElement;
		const targetOffset = carousel.track.targetOffset;
		if (
			target !== trackInner ||
			!trackInner ||
			propertyName !== (carousel.motion.isStacked ? '--ssc-stack-position' : 'transform')
		)
			return;

		// An interrupted transition may have queued its end event before the new move.
		if (Math.abs(readPosition(trackInner, carousel.track.positionOptions) - targetOffset) < 0.5)
			finalizeSnap?.();
	}

	function handleSnapEnd(deviceType: ChangeEvent['deviceType'], shouldAnnounce = false) {
		interruptSnap();
		carousel.motion.state = 'idle';
		if (!carousel.track.element || !events.currentSlide) return;

		updateAnnouncement(deviceType, shouldAnnounce);
		events.emit('onsnap', deviceType);
	}

	function updateAnnouncement(deviceType: ChangeEvent['deviceType'], shouldAnnounce = false) {
		// Drag previews and interrupted transitions can pass through several slides.
		const currentSlideIndex = carousel.slides.current.index;
		const slides = carousel.slides.elements;
		const hasChanged = currentSlideIndex !== settledSlideIndex;
		settledSlideIndex = currentSlideIndex;

		if (deviceType === 'autoplay' || (deviceType === 'programmatic' && !shouldAnnounce))
			announcement = '';
		else if (hasChanged) {
			announcement = (getProps().announcements ?? announce).changed({
				deviceType,
				currentSlide: slides[currentSlideIndex],
				currentSlideIndex,
				slideCount: slides.length,
			});
		}
	}

	function handleScroll() {
		if (events.currentSlideIndex === carousel.slides.current.index) return;
		carousel.autoplay.deviceType = 'autoplay';
		updateAnnouncement('autoplay');
		events.handleChange('autoplay');
	}

	function interruptSnap() {
		finalizeSnap = null;
		carousel.motion.transitionOverride = undefined;
	}

	return {
		get announcement() {
			return announcement;
		},
		events,
		handleScroll,
		startSnap: handleSnapStart,
		endSnap: handleSnapEnd,
		handleTransitionEnd,
		interruptSnap,
		finishSnap: () => finalizeSnap?.(),
	};
}
