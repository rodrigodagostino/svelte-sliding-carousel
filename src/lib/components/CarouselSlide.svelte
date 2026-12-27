<!--
@component
## <Carousel.Slide>
Serves as an individual slide within `<Carousel.Track>`.

### Props
- `ref`: reference to the slide element (HTMLLIElement). `[$bindable]` Default: `null`.
- `id`: unique identifier for the slide.
- `index`: zero-based position of the slide in the carousel.
- `aria-label`: accessible name of the slide. Default: its position, e.g. `3 of 12`.
- `aria-labelledby`: IDs of elements providing the name. Takes precedence over `aria-label`.
- `aria-description`: supplementary plain-text description.
- `aria-describedby`: IDs of elements providing the description. Takes precedence over `aria-description`.
- `aria-details`: IDs of elements with extended or structured information.
- `aria-roledescription`: localized description of the slide’s role. Default: `slide`.
- `children`: content to be rendered inside the slide. Default: no content.

### Usage
```svelte
	<Carousel.Slide id="slide-{id}" {index}>
		<img src={imgSrc} {alt} />
	</Carousel.Slide>
```
-->

<script lang="ts">
	import { getCarouselRootState } from '#lib/states/carousel.svelte.js';
	import {
		getAccessibleTextAttributes,
		getCardStyles,
		getCoverflowTransform,
		getStackPosition,
	} from '#lib/utils/index.js';
	import type { CarouselSlideProps } from '#lib/types/props.js';

	let {
		ref = $bindable(null),
		id,
		index,
		'aria-roledescription': roleDescription,
		children,
		...restProps
	}: CarouselSlideProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	// Keyed slides can move without remounting. Keep registration in index order.
	$effect(() => {
		const slide = ref;
		if (!slide) return;
		rootState.slideIndices.set(slide, index);
		return () => {
			rootState.slideIndices.delete(slide);
		};
	});

	const classes = $derived([
		'ssc-slide',
		{ 'ssc-slide--fixed': rootState.isStacked || rootState.props.slidesPerView !== 'auto' },
		restProps.class,
	]);
	const isCurrent = $derived(rootState.currentSlideIndex === index);
	const isVisible = $derived(rootState.visibleSlideIndexes.includes(index));

	// The total is only known once the slides have mounted.
	const slideCount = $derived(rootState.slideCount);
	const position = $derived(
		slideCount > index ? `${index + 1} of ${slideCount}` : String(index + 1)
	);

	const loopOffset = $derived.by(() => {
		if (rootState.isStacked) return 0;
		const { slideOffsets, trackSize } = rootState;
		if (!trackSize) return 0;
		const offset = slideOffsets[index] ?? 0;
		// Perspective can pull an offscreen slide back into view. Recycle the
		// farthest slide instead of one that has just crossed the track edge.
		if (rootState.transitionType === 'coverflow' && rootState.isLoopEnabled) {
			const center = rootState.renderedPosition + rootState.visibleTrackSize / 2;
			return (
				Math.round((center - offset - rootState.slideSizes[index] / 2) / trackSize) * trackSize
			);
		}
		return Math.ceil((rootState.windowStart - offset) / trackSize - 1e-6) * trackSize;
	});

	const stackOffset = $derived.by(() => {
		// Fade interpolates the endpoints in CSS. Cards follow the live position
		// so they can exchange stacking order halfway through a move.
		const { transitionType: type, visibleTrackSize, isLoopEnabled } = rootState;
		const offset = type === 'cards' ? rootState.renderedPosition : rootState.displayPosition;
		const page = visibleTrackSize ? offset / visibleTrackSize : 0;
		return getStackPosition(index, page, slideCount, isLoopEnabled);
	});

	const cardStyles = $derived(
		rootState.transitionType === 'cards'
			? getCardStyles(stackOffset, rootState.directionStep, rootState.isVertical)
			: undefined
	);

	const styleTranslate = $derived.by(() => {
		if (!loopOffset) return;
		return rootState.isVertical ? `0 ${loopOffset}px` : `${loopOffset * rootState.directionStep}px`;
	});
	const styleTransform = $derived.by(() => {
		if (rootState.transitionType !== 'coverflow') return cardStyles?.transform;
		// Measure before transforms and include the same loop shift applied to the slide.
		const size = rootState.slideSizes[index];
		if (!size) return;
		const center = rootState.slideOffsets[index] + loopOffset + size / 2;
		const distance = center - rootState.renderedPosition - rootState.visibleTrackSize / 2;
		return getCoverflowTransform((rootState.directionStep * distance) / size, rootState.isVertical);
	});
	const styleOpacity = $derived(
		rootState.transitionType === 'fade'
			? Math.max(0, 1 - Math.abs(stackOffset))
			: cardStyles?.opacity
	);
	const styleZIndex = $derived(cardStyles?.zIndex);
</script>

<li
	bind:this={ref}
	{id}
	class={classes}
	style:translate={styleTranslate}
	style:transform={styleTransform}
	style:opacity={styleOpacity}
	style:z-index={styleZIndex}
	data-slide-id={id}
	data-slide-index={index}
	data-is-current={isCurrent}
	data-is-visible={isVisible}
	aria-roledescription={roleDescription?.trim() || 'slide'}
	aria-details={restProps['aria-details']?.trim() || undefined}
	{...getAccessibleTextAttributes(restProps, position)}
	aria-current={isCurrent ? 'true' : undefined}
>
	{@render children?.()}
</li>

<style>
	.ssc-slide {
		flex-shrink: 0;
	}

	.ssc-slide--fixed {
		min-width: 0;
		flex-basis: calc(
			(100% - (var(--ssc-slides-per-view, 1) - 1) * var(--ssc-gap, 0px)) /
				var(--ssc-slides-per-view, 1)
		);
	}
</style>
