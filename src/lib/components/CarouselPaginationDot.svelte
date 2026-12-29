<!--
@component
## <Carousel.PaginationDot>
Renders a page button inside the `dot` snippet of `<Carousel.Pagination>`. Pagination manages focus, keyboard navigation and the current page.

### Props
- `ref`: reference to the button element (HTMLButtonElement). `[$bindable]` Default: `null`.
- `aria-label`: accessible name of the button. Default: `Go to slide N`.
- `aria-labelledby`: IDs of elements providing the name. Takes precedence over `aria-label`.
- `aria-description`: supplementary plain-text description.
- `aria-describedby`: IDs of elements providing the description. Takes precedence over `aria-description`.
- `children`: content that replaces the default dot.

### Usage
```svelte
	<Carousel.Pagination maxDots={5}>
		{#snippet dot({ index })}
			<Carousel.PaginationDot aria-label="Go to page {index + 1}" />
		{/snippet}
	</Carousel.Pagination>
```
-->

<script lang="ts">
	import { scale } from 'svelte/transition';
	import { getCarouselPaginationState } from '#lib/states/pagination.svelte.js';
	import type { CarouselPaginationDotProps } from '#lib/types/props.js';
	import { getAccessibleTextAttributes } from '#lib/utils/index.js';

	let {
		ref = $bindable(null),
		children,
		onclick,
		onkeydown,
		onfocus,
		onblur,
		...restProps
	}: CarouselPaginationDotProps = $props();

	const pagination = getCarouselPaginationState();

	const classes = $derived(['ssc-pagination-dot', restProps.class]);
	const page = $derived(pagination.getPage(ref));
	const isCurrent = $derived(page?.isCurrent ?? false);

	function handleClick(e: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (!page || isCurrent) return;

		onclick?.(e);
		if (!e.defaultPrevented) pagination.handleClick(e, page.index);
	}
</script>

<button
	{...restProps}
	bind:this={ref}
	type="button"
	class={classes}
	data-is-current={isCurrent}
	data-edge-depth={page ? pagination.getEdgeDepth(page.index) : undefined}
	tabindex={page && page.id === pagination.tabStopId ? 0 : -1}
	aria-current={isCurrent ? 'true' : undefined}
	aria-disabled={isCurrent}
	{...getAccessibleTextAttributes(restProps, page ? `Go to slide ${page.index + 1}` : undefined)}
	onclick={handleClick}
	onkeydown={(e) => {
		onkeydown?.(e);
		pagination.handleKeyDown(e);
	}}
	onfocus={(e) => {
		pagination.setFocusedId(page?.id ?? null);
		onfocus?.(e);
	}}
	onblur={(e) => {
		if (!e.currentTarget.inert) pagination.setFocusedId(null);
		onblur?.(e);
	}}
	transition:scale|global={{ duration: pagination.dotDuration() }}
>
	{@render children?.()}
</button>

<style>
	.ssc-pagination-dot {
		min-width: 0.75rem;
		min-height: 0.75rem;
		padding: 0;
	}
</style>
