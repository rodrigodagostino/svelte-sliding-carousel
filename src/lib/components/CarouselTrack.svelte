<script lang="ts">
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselTrackProps } from '$lib/types/props.js';
	import {
		applyResistance,
		createVelocityTracker,
		getDragIndex,
		removeResistance,
		resolveDragOptions,
	} from '$lib/utils/drag.js';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: CarouselTrackProps & { class?: string } = $props();

	let innerRef: HTMLUListElement | null = $state(null);

	const rootState = getCarouselRootState();
	const draggable = $derived(rootState.props.draggable && rootState.snapOffsets.length > 1);

	function readPosition(track: HTMLElement) {
		const { transform } = getComputedStyle(track);
		return transform === 'none' ? 0 : -new DOMMatrixReadOnly(transform).m41;
	}

	$effect(() => {
		rootState.track = ref;
	});

	$effect(() => {
		void rootState.props.gap;
		const { slides } = rootState;
		if (!innerRef) return;
		const track = innerRef;
		const observer = new ResizeObserver(() => {
			const first = slides[0];
			const last = slides[slides.length - 1];
			const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
			rootState.viewportWidth = track.offsetWidth;
			rootState.slideOffsets = slides.map((slide) => slide.offsetLeft);
			rootState.slideWidths = slides.map((slide) => slide.offsetWidth);
			rootState.totalWidth =
				first && last ? last.offsetLeft + last.offsetWidth - first.offsetLeft + gap : 0;
		});
		observer.observe(track);
		for (const slide of slides) observer.observe(slide);
		return () => observer.disconnect();
	});

	$effect(() => {
		if (rootState.isDragging) return;

		const target = rootState.targetOffset;
		if (!rootState.isLooping || !innerRef) {
			rootState.trackPosition = target;
			return;
		}

		const track = innerRef;
		let frame = requestAnimationFrame(function sync() {
			const position = readPosition(track);
			if (Math.abs(position - target) < 0.5) {
				rootState.trackPosition = target;
				return;
			}
			rootState.trackPosition = position;
			frame = requestAnimationFrame(sync);
		});

		return () => cancelAnimationFrame(frame);
	});

	$effect(() => {
		void rootState.targetOffset;
		if (rootState.motionState !== 'snapping' || !innerRef) return;

		const duration = parseFloat(getComputedStyle(innerRef).transitionDuration) * 1000 || 0;
		const timeout = setTimeout(() => (rootState.motionState = 'idle'), duration + 50);

		return () => clearTimeout(timeout);
	});

	function handleTransitionEnd(event: TransitionEvent) {
		if (
			rootState.motionState === 'snapping' &&
			event.target === event.currentTarget &&
			event.propertyName === 'transform'
		)
			rootState.motionState = 'idle';
	}

	let cancelDrag: (() => void) | undefined;

	$effect(() => {
		if (!draggable || !ref) return;
		return () => cancelDrag?.();
	});

	function handleDragStart(event: DragEvent) {
		if (draggable) event.preventDefault();
	}

	function handlePointerDown(start: PointerEvent) {
		if (!draggable || !ref || !innerRef || cancelDrag || !start.isPrimary || start.button !== 0)
			return;
		if (!(start.target instanceof Element) || start.target.closest('.ssc-track') !== ref) return;

		const { pointerId, target } = start;
		target.setPointerCapture(pointerId);
		const { cycleOffset, snapOffsets, isLooping, totalWidth } = rootState;
		const options = resolveDragOptions(rootState.props.draggable);
		const position = readPosition(innerRef);
		const min = snapOffsets[0];
		const max = snapOffsets.at(-1)!;
		const origin = isLooping
			? position - cycleOffset
			: removeResistance(position - cycleOffset, min, max, options.maxOverdrag);
		const velocity = createVelocityTracker(start);
		rootState.trackPosition = position;
		rootState.motionState = 'drag-starting';

		const session = new AbortController();
		const { signal } = session;
		const handleBlur = () => handlePointerEnd();
		cancelDrag = handleBlur;
		ref.addEventListener('pointermove', handlePointerMove, { signal });
		ref.addEventListener('pointerup', handlePointerEnd, { signal });
		ref.addEventListener('pointercancel', handlePointerEnd, { signal });
		ref.addEventListener('lostpointercapture', handlePointerEnd, { signal });
		window.addEventListener('blur', handleBlur, { signal });

		function dragIndex(position: number, speed: number) {
			return getDragIndex(
				position,
				speed,
				snapOffsets,
				isLooping ? totalWidth : 0,
				rootState.isRewinding ? rootState.committedIndex : undefined,
				options,
				origin
			);
		}

		function handlePointerMove(event: PointerEvent) {
			if (event.pointerId !== pointerId || !rootState.isDragging) return;
			const distance = start.clientX - event.clientX;
			velocity(event);
			if (rootState.motionState === 'drag-starting') {
				if (Math.abs(distance) < options.startThreshold) return;
				if (Math.abs(event.clientY - start.clientY) > Math.abs(distance)) return handlePointerEnd();
				rootState.motionState = 'dragging';
			}
			const raw = origin + distance;
			if (options.updateActiveIndex === 'drag') rootState.dragIndex = dragIndex(raw, 0);
			rootState.trackPosition =
				cycleOffset + (isLooping ? raw : applyResistance(raw, min, max, options.maxOverdrag));
		}

		function handlePointerEnd(event?: PointerEvent) {
			if (event && event.pointerId !== pointerId) return;

			session.abort();
			cancelDrag = undefined;
			if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
			if (!rootState.isDragging) return;

			if (event?.type !== 'pointerup' || rootState.motionState !== 'dragging') {
				rootState.goTo(rootState.committedIndex);
				return;
			}

			rootState.goTo(dragIndex(origin + start.clientX - event.clientX, velocity(event)));
		}
	}

	const classes = $derived(['ssc-track', restProps.class]);
	const position = $derived(
		rootState.isDragging ? rootState.trackPosition : rootState.targetOffset
	);
	const styleTransform = $derived(`translate3d(${-position}px, 0, 0)`);
</script>

<div
	bind:this={ref}
	class={classes}
	role="group"
	data-draggable={draggable}
	onpointerdown={handlePointerDown}
	ondragstart={handleDragStart}
>
	<ul
		bind:this={innerRef}
		class="ssc-track__inner"
		style:transform={styleTransform}
		ontransitionend={handleTransitionEnd}
	>
		{@render children?.()}
	</ul>
</div>

<style>
	.ssc-track {
		overflow: hidden;
	}

	.ssc-track[data-draggable='true'] {
		touch-action: pan-y pinch-zoom;
		cursor: grab;
	}

	:global(.ssc-root[data-motion-state^='drag']) .ssc-track[data-draggable='true'] {
		cursor: grabbing;
		user-select: none;
	}

	.ssc-track__inner {
		display: flex;
		gap: var(--ssc-gap, 0);
		list-style: none;
		padding-inline-start: 0;
		margin-inline-start: 0;
		backface-visibility: hidden;
		position: relative;
	}

	@media (prefers-reduced-motion: no-preference) {
		:global(.ssc-root[data-motion-state='snapping']) .ssc-track__inner {
			transition: transform var(--ssc-transition-duration, 520ms)
				var(--ssc-transition-easing, cubic-bezier(0.32, 0.72, 0, 1));
		}
	}
</style>
