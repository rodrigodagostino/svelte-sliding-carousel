import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { MotionLifecycle } from '../motion/lifecycle.svelte.js';
import {
	applyResistance,
	createVelocityTracker,
	endPointerSession,
	getDragIndex,
	isActivePointer,
	readPosition,
	removeResistance,
	resolveDragOptions,
	startPointerSession,
} from '#lib/utils/index.js';

export function createPointer(carousel: CarouselState, lifecycle: MotionLifecycle) {
	let pointerSession: AbortController | null = null;
	let pointerMoveRafId: number | null = null;
	let cancelDrag: (() => void) | undefined;

	$effect(() => {
		if (!carousel.motion.isDraggable || !carousel.track.element) return;

		return () => cancelDrag?.();
	});

	function handlePointerDown(e: PointerEvent) {
		const track = carousel.track.element;
		const trackInner = carousel.track.innerElement;
		if (
			!carousel.motion.isDraggable ||
			!track ||
			!trackInner ||
			!carousel.slides.current.element ||
			cancelDrag ||
			!e.isPrimary ||
			e.button !== 0 ||
			e.defaultPrevented
		)
			return;

		if (
			!(e.target instanceof Element) ||
			e.target.closest('.ssc-root') !== carousel.root.element ||
			e.target.closest('.ssc-track') !== track
		)
			return;

		const { pointerId, target } = e;
		// Leave text selection, native pickers and slider gestures to their controls.
		if (
			(target instanceof HTMLElement && target.isContentEditable) ||
			target.closest('textarea, select') ||
			(target instanceof HTMLInputElement &&
				!['button', 'submit', 'reset', 'image', 'checkbox', 'radio'].includes(target.type))
		)
			return;

		lifecycle.interruptSnap();
		carousel.autoplay.deviceType = 'pointer';
		target.setPointerCapture(pointerId);
		const trackOffset = carousel.track.cycleOffset;
		const pageOffsets = carousel.pages.offsets;
		const isLoopEnabled = carousel.navigation.isLoopEnabled;
		const trackSize = carousel.track.size;
		const directionStep = carousel.track.directionStep;
		const isVertical = carousel.root.isVertical;
		const options = resolveDragOptions(carousel.root.props.draggable);
		const pressedDuringScroll = carousel.autoplay.usesScrollPosition;
		const position = readPosition(trackInner, carousel.track.positionOptions);
		const min = pageOffsets[0];
		const max = pageOffsets.at(-1)!;
		const origin = isLoopEnabled
			? position - trackOffset
			: removeResistance(position - trackOffset, min, max, options.maxOverdrag);
		const coordinate = isVertical ? 'clientY' : 'clientX';
		const crossCoordinate = isVertical ? 'clientX' : 'clientY';
		const start = e[coordinate];
		const crossStart = e[crossCoordinate];
		const velocity = createVelocityTracker(e, coordinate);
		carousel.track.measuredPosition = position;
		carousel.motion.state = 'drag-starting';

		pointerSession = startPointerSession(pointerSession);
		const { signal } = pointerSession;
		const handleBlur = () => handlePointerEnd();
		cancelDrag = handleBlur;
		track.addEventListener('pointermove', handlePointerMove, { signal });
		track.addEventListener('pointerup', handlePointerEnd, { signal });
		track.addEventListener('pointercancel', handlePointerEnd, { signal });
		track.addEventListener('lostpointercapture', handlePointerEnd, { signal });
		window.addEventListener('blur', handleBlur, { signal });

		lifecycle.events.emitDrag('ondragstart', track);

		function dragIndex(position: number, speed: number) {
			return getDragIndex(
				position,
				speed,
				pageOffsets,
				isLoopEnabled ? trackSize : 0,
				carousel.navigation.isRewindEnabled ? carousel.slides.committedIndex : undefined,
				options,
				origin
			);
		}

		function getDistance(e: PointerEvent) {
			return (start - e[coordinate]) * directionStep;
		}

		let distance = 0;
		function handlePointerMove(e: PointerEvent) {
			if (!isActivePointer(e, pointerId) || !carousel.motion.isDragging) return;

			distance = getDistance(e);
			velocity(e);
			if (carousel.motion.state === 'drag-starting') {
				if (!distance || Math.abs(distance) < options.startThreshold) return;

				if (Math.abs(e[crossCoordinate] - crossStart) > Math.abs(distance))
					return handlePointerEnd();

				carousel.motion.state = 'dragging';
			}
			if (pointerMoveRafId === null) pointerMoveRafId = requestAnimationFrame(updateDrag);
		}

		function updateDrag() {
			pointerMoveRafId = null;
			if (carousel.motion.state !== 'dragging' || !carousel.slides.current.element) return;

			const raw = origin + distance;
			carousel.track.measuredPosition =
				trackOffset + (isLoopEnabled ? raw : applyResistance(raw, min, max, options.maxOverdrag));
			if (options.updateCurrentSlideIndex === 'drag') {
				carousel.navigation.previewDrag(dragIndex(raw, 0));
				lifecycle.events.handleChange('pointer');
			}

			lifecycle.events.emitDrag('ondrag', track!);
		}

		function handlePointerEnd(e?: PointerEvent) {
			if (e && !isActivePointer(e, pointerId)) return;

			pointerSession = endPointerSession(pointerSession);
			cancelDrag = undefined;
			if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
			if (pointerMoveRafId !== null) {
				cancelAnimationFrame(pointerMoveRafId);
				updateDrag();
			}

			const wasDragging = carousel.motion.state === 'dragging';
			const isCanceled = e?.type !== 'pointerup' || !carousel.motion.isDragging;
			if (carousel.motion.isDragging) {
				if (wasDragging && !isCanceled) {
					carousel.motion.pointerId = pointerId;
					carousel.navigation.goTo(dragIndex(origin + getDistance(e), velocity(e) * directionStep));
				} else if (!wasDragging && pressedDuringScroll && carousel.autoplay.continuous) {
					carousel.motion.state = 'idle';
				} else {
					carousel.navigation.goTo(carousel.slides.committedIndex);
				}
				lifecycle.startSnap('pointer');
			}

			if (!lifecycle.events.currentSlide) return;

			lifecycle.events.emitRelease(track!, isCanceled);

			// Releasing exactly at a snap point leaves no transform to animate.
			if (wasDragging && carousel.motion.state === 'idle') lifecycle.endSnap('pointer');
		}
	}

	function destroy() {
		pointerSession = endPointerSession(pointerSession);
		if (pointerMoveRafId !== null) cancelAnimationFrame(pointerMoveRafId);
		cancelDrag = undefined;
	}

	return { handlePointerDown, cancel: () => cancelDrag?.(), destroy };
}
