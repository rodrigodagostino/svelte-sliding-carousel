import { untrack } from 'svelte';
import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { MotionLifecycle } from './lifecycle.svelte.js';
import type { CarouselRootProps } from '#lib/types/index.js';
import { getClickDeviceType, startAutoScroll } from '#lib/utils/index.js';

export function createAutoplay(
	carousel: CarouselState,
	lifecycle: MotionLifecycle,
	getAutoplay: () => CarouselRootProps['autoplay']
) {
	const isAutoplayEnabled = $derived(!!getAutoplay());
	$effect(() => {
		carousel.autoplay.deviceType = 'programmatic';
		if (getAutoplay()) carousel.autoplay.isStopped = false;
	});

	$effect(() => {
		if (!isAutoplayEnabled) {
			carousel.autoplay.isPausedUntilResume = false;
			return;
		}

		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
		function handleMotionChange() {
			if (reducedMotion.matches) pauseAutoplay();
		}

		handleMotionChange();
		reducedMotion.addEventListener('change', handleMotionChange);

		return () => reducedMotion.removeEventListener('change', handleMotionChange);
	});

	// Start a finite backward run at its far end, only on initial measurement.
	const scrollStartIndex = $derived(
		carousel.autoplay.continuous?.direction === 'backward' ? carousel.navigation.lastIndex : 0
	);
	let scrollInitialized = false;
	$effect(() => {
		if (!carousel.autoplay.continuous) {
			carousel.autoplay.scrollFraction = 0;
			scrollInitialized = false;
			return;
		}

		if (scrollInitialized || !carousel.root.isReady || carousel.pages.count < 2) return;

		scrollInitialized = true;
		if (
			scrollStartIndex &&
			!carousel.navigation.isLoopEnabled &&
			carousel.slides.currentAbsoluteIndex === 0
		) {
			carousel.slides.currentAbsoluteIndex = scrollStartIndex;
			untrack(() => lifecycle.startSnap('autoplay'));
		}
	});

	const scrollVelocity = $derived.by(() => {
		if (
			!carousel.autoplay.usesScrollPosition ||
			!carousel.root.isReady ||
			!carousel.autoplay.isPlaying
		)
			return 0;

		const { speed = 40, direction } = carousel.autoplay.continuous!;
		const magnitude = Number.isFinite(speed) && speed > 0 ? speed : 40;

		return direction === 'backward' ? -magnitude : magnitude;
	});
	$effect(() => {
		if (!scrollVelocity) return;

		carousel.motion.state = 'scrolling';
		const stop = startAutoScroll(scrollVelocity, (delta) => {
			carousel.autoplay.advanceScroll(delta);
			lifecycle.handleScroll();
		});

		return () => {
			stop();
			if (carousel.motion.state === 'scrolling') carousel.motion.state = 'idle';
		};
	});

	let autoplayState: typeof carousel.autoplay.state = 'stopped';
	$effect(() => {
		const next = carousel.autoplay.state;
		if (next === autoplayState || (autoplayState === 'stopped' && next === 'paused')) return;

		const wasPaused = autoplayState === 'paused';
		autoplayState = next;

		untrack(() => {
			const { emit } = lifecycle.events;
			const { deviceType } = carousel.autoplay;
			if (next === 'stopped') emit('onautoplaystop', deviceType);
			else if (next === 'paused') emit('onautoplaypause', deviceType);
			else if (wasPaused) emit('onautoplayresume', deviceType);
			else emit('onautoplaystart', deviceType);
		});
	});

	$effect(() => {
		const position = carousel.slides.currentAbsoluteIndex;
		const { autoplay } = carousel.root.props;
		if (
			!carousel.autoplay.isPlaying ||
			typeof autoplay !== 'object' ||
			autoplay.mode === 'continuous'
		)
			return;

		const delay = carousel.autoplay.delay!;
		carousel.autoplay.timer = { position, start: performance.now(), delay };
		const timeout = setTimeout(() => {
			if (carousel.slides.currentAbsoluteIndex !== position) return;

			carousel.navigation.goToNext();
			lifecycle.startSnap('autoplay');
			if (
				autoplay.stopOnLastSlide &&
				carousel.slides.current.index === carousel.navigation.lastIndex
			)
				carousel.autoplay.isStopped = true;
		}, delay);

		return () => {
			clearTimeout(timeout);
			carousel.autoplay.timer = null;
		};
	});

	function handleVisibilityChange() {
		carousel.autoplay.deviceType = 'programmatic';
		carousel.root.isDocumentInView = document.visibilityState === 'visible';
	}

	function pauseAutoplay(e?: MouseEvent) {
		carousel.autoplay.deviceType = e ? getClickDeviceType(e) : 'programmatic';
		carousel.autoplay.isPausedUntilResume = true;
	}

	function resumeAutoplay(e?: MouseEvent) {
		carousel.autoplay.deviceType = e ? getClickDeviceType(e) : 'programmatic';
		carousel.autoplay.isPausedUntilResume = false;
		carousel.autoplay.isStopped = false;
		// Explicitly resuming takes precedence until the next hover or focus.
		carousel.autoplay.ignoreHover = carousel.root.isHovered;
		carousel.autoplay.ignoreFocus = carousel.root.isFocused;
		if (!carousel.autoplay.canPlay) {
			carousel.navigation.goTo(scrollStartIndex);
			lifecycle.startSnap(carousel.autoplay.deviceType);
		}
	}

	function handlePointerEnter() {
		carousel.autoplay.deviceType = 'pointer';
		carousel.autoplay.ignoreHover = false;
		carousel.root.isHovered = true;
	}

	function handlePointerLeave() {
		carousel.autoplay.deviceType = 'pointer';
		carousel.root.isHovered = false;
	}

	return {
		pause: pauseAutoplay,
		resume: resumeAutoplay,
		handleVisibilityChange,
		handlePointerEnter,
		handlePointerLeave,
	};
}
