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
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import {
		getAccessibleTextAttributes,
		getCardStyles,
		getCoverflowTransform,
		getStackPosition,
	} from '$lib/utils/index.js';
	import type { CarouselSlideProps } from '$lib/types/props.js';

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

	const classes = $derived(['ssc-slide', restProps.class]);
	const isCurrent = $derived(rootState.currentSlideIndex === index);
	const isVisible = $derived(rootState.visibleSlideIndexes.includes(index));

	// The total is only known once the slides have mounted.
	const slideCount = $derived(rootState.slideCount);
	const position = $derived(
		slideCount > index ? `${index + 1} of ${slideCount}` : String(index + 1)
	);

	const loopOffset = $derived.by(() => {
		if (rootState.isStacked) return 0;
		const { slideOffsets, trackWidth } = rootState;
		if (!trackWidth) return 0;
		const offset = slideOffsets[index] ?? 0;
		// Perspective can pull an offscreen slide back into view. Recycle the
		// farthest slide instead of one that has just crossed the track edge.
		if (rootState.transitionType === 'coverflow' && rootState.isLoopEnabled) {
			const center = rootState.renderedPosition + rootState.visibleTrackWidth / 2;
			return (
				Math.round((center - offset - rootState.slideWidths[index] / 2) / trackWidth) * trackWidth
			);
		}
		return Math.ceil((rootState.windowStart - offset) / trackWidth - 1e-6) * trackWidth;
	});

	const stackOffset = $derived.by(() => {
		// Fade interpolates the endpoints in CSS. Cards follow the live position
		// so they can exchange stacking order halfway through a move.
		const { transitionType: type, visibleTrackWidth, isLoopEnabled } = rootState;
		const offset = type === 'cards' ? rootState.renderedPosition : rootState.displayPosition;
		const page = visibleTrackWidth ? offset / visibleTrackWidth : 0;
		return getStackPosition(index, page, slideCount, isLoopEnabled);
	});

	const cardStyles = $derived(
		rootState.transitionType === 'cards'
			? getCardStyles(stackOffset, rootState.directionStep)
			: undefined
	);

	const styleTranslate = $derived(
		loopOffset ? `${loopOffset * rootState.directionStep}px` : undefined
	);
	const styleTransform = $derived.by(() => {
		if (rootState.transitionType !== 'coverflow') return cardStyles?.transform;
		// Measure before transforms and include the same loop shift applied to the slide.
		const width = rootState.slideWidths[index];
		if (!width) return;
		const center = rootState.slideOffsets[index] + loopOffset + width / 2;
		const distance = center - rootState.renderedPosition - rootState.visibleTrackWidth / 2;
		return getCoverflowTransform((rootState.directionStep * distance) / width);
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
	aria-roledescription={roleDescription?.trim() || 'slide'}
	aria-details={restProps['aria-details']?.trim() || undefined}
	{...getAccessibleTextAttributes(restProps, position)}
	aria-current={isCurrent ? 'true' : undefined}
	style:translate={styleTranslate}
	style:transform={styleTransform}
	style:opacity={styleOpacity}
	style:z-index={styleZIndex}
	data-slide-id={id}
	data-slide-index={index}
	data-is-current={isCurrent}
	data-is-visible={isVisible}
>
	{@render children?.()}
</li>

<style>
	.ssc-slide {
		flex-shrink: 0;
	}

	:global(.ssc-root:not([data-slides-per-view='auto'])) .ssc-slide {
		width: calc(
			(100% - (var(--ssc-slides-per-view, 1) - 1) * var(--ssc-gap, 0px)) /
				var(--ssc-slides-per-view, 1)
		);
	}
</style>
