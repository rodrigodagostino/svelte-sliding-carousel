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
	import { createSlidePosition } from '#lib/core/positioning/slide.svelte.js';
	import { getCarouselState } from '#lib/states/carousel.svelte.js';
	import { getAccessibleTextAttributes } from '#lib/utils/index.js';
	import type { CarouselSlideProps } from '#lib/types/props.js';

	let {
		ref = $bindable(null),
		id,
		index,
		'aria-roledescription': roleDescription,
		children,
		...restProps
	}: CarouselSlideProps & { class?: string } = $props();

	const carousel = getCarouselState();
	const { root, slides, motion } = carousel;

	// Keyed slides can move without remounting. Keep registration in index order.
	$effect(() => {
		const slide = ref;
		if (!slide) return;

		slides.indices.set(slide, index);

		return () => {
			slides.indices.delete(slide);
		};
	});

	const classes = $derived([
		'ssc-slide',
		{ 'ssc-slide--fixed': motion.isStacked || root.props.slidesPerView !== 'auto' },
		restProps.class,
	]);
	const isCurrent = $derived(slides.current.index === index);
	const isInView = $derived(slides.indexesInView.has(index));

	// The total is only known once the slides have mounted.
	const slideCount = $derived(slides.count);
	const position = $derived(
		slideCount > index ? `${index + 1} of ${slideCount}` : String(index + 1)
	);

	const slideStyles = createSlidePosition(carousel, () => index);

	// CSS variable names are dynamic, so update only properties supplied by this effect.
	$effect(() => {
		const slide = ref;
		if (!slide) return;

		let previous: Record<string, string> | undefined;
		$effect(() => {
			const properties = slideStyles.customProperties;
			for (const name in previous) {
				if (properties?.[name] === undefined) slide.style.removeProperty(name);
			}
			for (const name in properties) {
				if (properties[name] !== previous?.[name]) slide.style.setProperty(name, properties[name]);
			}
			previous = properties;
		});
		return () => {
			for (const name in previous) slide.style.removeProperty(name);
		};
	});
</script>

<li
	bind:this={ref}
	{id}
	class={classes}
	style:translate={slideStyles.translate}
	style:transform={slideStyles.transform}
	style:transform-origin={slideStyles.transformOrigin}
	style:opacity={slideStyles.opacity}
	style:z-index={slideStyles.zIndex}
	style:filter={slideStyles.filter}
	style:clip-path={slideStyles.clipPath}
	style:border-radius={slideStyles.borderRadius}
	style:box-shadow={slideStyles.boxShadow}
	style:backface-visibility={slideStyles.backfaceVisibility}
	data-slide-id={id}
	data-slide-index={index}
	data-is-current={isCurrent}
	data-is-in-view={isInView}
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
