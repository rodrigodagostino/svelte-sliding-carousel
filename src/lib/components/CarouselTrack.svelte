<!--
@component
## <Carousel.Track>
Serves as the viewport inside `<Carousel.Root>`. Measures the slides and moves the inner list as the user drags or navigates.

### Props
- `ref`: reference to the outer track element (HTMLDivElement). `[$bindable]` Default: `null`.
- `children`: `<Carousel.Slide>` components to be rendered inside the list. Default: no content.

### Usage
```svelte
	<Carousel.Track>
		{#each slides as { id, imgSrc, alt }, index (id)}
			<Carousel.Slide id="slide-{id}" {index}>
				<img src={imgSrc} {alt} />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
```
-->

<script lang="ts">
	import { getCarouselRootState } from '#lib/states/carousel.svelte.js';
	import type { CarouselTrackProps } from '#lib/types/props.js';
	import { readPosition } from '#lib/utils/index.js';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: CarouselTrackProps & { class?: string } = $props();

	let innerRef: HTMLUListElement | null = $state(null);

	const rootState = getCarouselRootState();

	$effect(() => {
		rootState.track = ref;
		rootState.trackInner = innerRef;
		return () => {
			rootState.track = null;
			rootState.trackInner = null;
		};
	});

	const gap = $derived(rootState.props.gap);
	$effect(() => {
		void gap;
		const { slides, isStacked, isVertical } = rootState;
		if (!innerRef) return;
		const track = innerRef;
		let observing = true;

		function measure() {
			if (!observing) return;
			rootState.measuredSlides = slides;
			const { columnGap, rowGap, direction } = getComputedStyle(track);
			const isRTL = direction === 'rtl';
			const gap = isStacked ? 0 : parseFloat(isVertical ? rowGap : columnGap) || 0;
			const size = isVertical ? 'offsetHeight' : 'offsetWidth';
			const visibleTrackSize = track[size];
			// A stack occupies one grid cell but still has one logical viewport per page.
			const sizes = slides.map((slide) => (isStacked ? visibleTrackSize : slide[size]));
			const offsets = slides.map((slide, index) => {
				if (isStacked) return index * visibleTrackSize;
				if (isVertical) return slide.offsetTop;
				return isRTL ? visibleTrackSize - slide.offsetLeft - sizes[index] : slide.offsetLeft;
			});
			const last = slides.length - 1;
			rootState.isRTL = isRTL;
			rootState.visibleTrackSize = visibleTrackSize;
			rootState.slideSizes = sizes;
			rootState.slideOffsets = offsets;
			rootState.trackGap = gap;
			rootState.trackSize = last < 0 ? 0 : offsets[last] + sizes[last] - offsets[0] + gap;
		}

		const resizeObserver = new ResizeObserver(measure);
		resizeObserver.observe(track);
		for (const slide of slides) resizeObserver.observe(slide);

		// An inherited direction change can reverse the layout without resizing it.
		const directionObserver = new MutationObserver(measure);
		for (let node: HTMLElement | null = track; node; node = node.parentElement)
			directionObserver.observe(node, { attributeFilter: ['dir'] });

		return () => {
			observing = false;
			rootState.measuredSlides = null;
			resizeObserver.disconnect();
			directionObserver.disconnect();
		};
	});

	function setInactive(slide: HTMLLIElement, inactive: boolean) {
		const root = rootState.ref;
		if (inactive && root && slide.contains(document.activeElement)) {
			// Keep focus in the carousel without making the root a permanent click target.
			root.tabIndex = -1;
			root.focus({ preventScroll: true });
			root.addEventListener('blur', () => root.removeAttribute('tabindex'), { once: true });
		}
		slide.inert = inactive;
	}

	$effect(() => {
		if (!ref) return;

		const slides = rootState.slides;
		// All stacked items intersect the viewport. Only the current page is interactive.
		if (rootState.isStacked) {
			const current = rootState.currentSlideIndex;
			slides.forEach((slide, index) => setInactive(slide, index !== current));
			rootState.visibleSlideIndexes = Object.freeze(slides.length ? [current] : []);
			return;
		}

		// A neighboring slide can touch the track edge without being visible.
		const threshold = 0.01;
		const visible = new WeakSet<HTMLLIElement>();
		let observing = true;
		const observer = new IntersectionObserver(
			(entries) => {
				if (!observing) return;
				for (const entry of entries) {
					const slide = entry.target as HTMLLIElement;
					const isOffscreen = entry.intersectionRatio < threshold;
					setInactive(slide, isOffscreen);
					if (isOffscreen) visible.delete(slide);
					else visible.add(slide);
				}
				rootState.visibleSlideIndexes = Object.freeze(
					slides.flatMap((slide, index) => (visible.has(slide) ? [index] : []))
				);
			},
			{ root: ref, threshold }
		);
		for (const slide of slides) observer.observe(slide);
		return () => {
			observing = false;
			rootState.visibleSlideIndexes = Object.freeze([]);
			observer.disconnect();
		};
	});

	$effect(() => {
		if (rootState.isDragging || rootState.usesScrollPosition) return;

		const target = rootState.targetOffset;
		// During a CSS transition the rendered transform can be between page offsets.
		if (rootState.motionState !== 'snapping' || !innerRef) {
			rootState.trackPosition = target;
			return;
		}

		const track = innerRef;
		let frame = requestAnimationFrame(function sync() {
			const position = readPosition(track, rootState);
			if (Math.abs(position - target) < 0.5) {
				rootState.trackPosition = target;
				return;
			}
			rootState.trackPosition = position;
			frame = requestAnimationFrame(sync);
		});

		return () => cancelAnimationFrame(frame);
	});

	// Consume only the click generated by the drag. Keyboard and scripted clicks have detail 0.
	function handleClickCapture(e: MouseEvent) {
		if (rootState.pointerId === undefined || e.detail === 0) return;
		if ('pointerId' in e && e.pointerId !== rootState.pointerId) return;

		rootState.pointerId = undefined;
		e.preventDefault();
		e.stopImmediatePropagation();
	}

	function handleDragStart(e: DragEvent) {
		if (rootState.isDraggable) e.preventDefault();
	}

	const classes = $derived(['ssc-track', restProps.class]);
	const styleTransform = $derived.by(() => {
		if (rootState.isStacked) return;
		const offset = -rootState.displayPosition * rootState.directionStep;
		return rootState.isVertical
			? `translate3d(0, ${offset}px, 0)`
			: `translate3d(${offset}px, 0, 0)`;
	});
</script>

<div
	bind:this={ref}
	class={classes}
	role="presentation"
	data-motion-state={rootState.motionState}
	data-orientation={rootState.props.orientation}
	data-transition={rootState.transitionType}
	data-draggable={rootState.isDraggable}
	onpointerdowncapture={() => (rootState.pointerId = undefined)}
	onclickcapture={handleClickCapture}
	ondragstart={handleDragStart}
>
	<!-- Preserve list semantics in Safari when list-style is none. -->
	<ul
		bind:this={innerRef}
		class="ssc-track__inner"
		role="list"
		style:transform={styleTransform}
		style:--ssc-stack-position={rootState.isStacked ? rootState.displayPosition : undefined}
	>
		{@render children?.()}
	</ul>
</div>

<style>
	/* Animate a logical offset for stacks so progress, interruption and snap events
	   follow the same CSS timing as the individual slides. */
	@property --ssc-stack-position {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}

	.ssc-track {
		display: flow-root;
		overflow: clip;

		&[data-draggable='true'] {
			touch-action: pan-y pinch-zoom;
			cursor: grab;
		}

		&[data-orientation='vertical'] {
			&[data-draggable='true'] {
				touch-action: pan-x pinch-zoom;
			}

			& > .ssc-track__inner {
				flex-direction: column;
				height: 100%;
				margin-block: 0;
				grid-template-rows: minmax(0, 1fr);

				& > :global(.ssc-slide) {
					min-height: 0;
				}
			}
		}

		&[data-motion-state^='drag'][data-draggable='true'] {
			cursor: grabbing;
		}

		/* Let a press clear existing text selections so label clicks activate their controls. */
		&[data-motion-state='dragging'][data-draggable='true'] {
			user-select: none;
		}

		&:is([data-transition='fade'], [data-transition='cards']) > .ssc-track__inner {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			isolation: isolate;
			transition-property: --ssc-stack-position;

			& > :global(.ssc-slide) {
				grid-area: 1 / 1;
				min-width: 0;
			}
		}

		/* Add the two weighted images without dimming the midpoint. */
		&[data-transition='fade'] > .ssc-track__inner > :global(.ssc-slide) {
			mix-blend-mode: plus-lighter;
		}

		&[data-transition='coverflow'] {
			perspective: 1200px;

			& > .ssc-track__inner {
				transform-style: preserve-3d;
			}
		}

		@media (prefers-reduced-motion: no-preference) {
			&[data-motion-state='snapping'] {
				& > .ssc-track__inner {
					transition-duration: var(--ssc-transition-duration, 520ms);
					transition-timing-function: var(--ssc-transition-easing, cubic-bezier(0.32, 0.72, 0, 1));
				}

				&[data-transition='fade'] > .ssc-track__inner > :global(.ssc-slide) {
					transition: opacity var(--ssc-transition-duration) var(--ssc-transition-easing);
				}
			}
		}
	}

	.ssc-track__inner {
		display: flex;
		gap: var(--ssc-gap, 0);
		list-style: none;
		padding-inline-start: 0;
		margin-inline-start: 0;
		transition-property: transform;
		backface-visibility: hidden;
		position: relative;
	}
</style>
