import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { MotionLifecycle } from '../motion/lifecycle.svelte.js';
import {
	createWheelTracker,
	getWheelDelta,
	hasNativeWheelTarget,
	resolveWheelOptions,
} from '#lib/utils/index.js';

export function setupWheel(carousel: CarouselState, lifecycle: MotionLifecycle) {
	const wheel = $derived(carousel.root.props.wheel);
	$effect(() => {
		const track = carousel.track.element;
		if (
			!wheel ||
			!track ||
			!carousel.root.isReady ||
			carousel.pages.count < 2 ||
			carousel.motion.isDragging
		)
			return;

		const options = resolveWheelOptions(wheel, carousel.root.isVertical ? 'y' : 'x');
		const isRTL = carousel.root.isRTL;
		const shouldNavigate = createWheelTracker(options.threshold);

		const handleWheel = (e: WheelEvent) => {
			if (e.defaultPrevented || e.ctrlKey || e.metaKey || !(e.target instanceof Element)) return;

			const movement = getWheelDelta(e, options.axis, track);
			if (
				!movement ||
				e.target.closest('.ssc-root') !== carousel.root.element ||
				hasNativeWheelTarget(e.target, track, movement.axis)
			)
				return;

			const { axis, delta } = movement;
			const distance = delta * (axis === 'x' && isRTL ? -1 : 1) * (options.invert ? -1 : 1);
			const forward = distance > 0;
			const canMove = forward ? carousel.navigation.canGoToNext : carousel.navigation.canGoToPrev;
			if (canMove || !options.releaseOnEdges) e.preventDefault();

			// A reversal resets the accumulated distance even when the page takes over at an edge.
			if (!shouldNavigate(distance, axis, e.timeStamp) || !canMove) return;
			if (forward) carousel.navigation.goToNext();
			else carousel.navigation.goToPrev();
			lifecycle.startSnap('wheel');
		};

		track.addEventListener('wheel', handleWheel, { passive: false });

		return () => track.removeEventListener('wheel', handleWheel);
	});
}
