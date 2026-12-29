<!--
@component
## <Carousel.ButtonPrev>
Serves as a button that moves the track to the previous slide within `<Carousel.Root>`. Sets `aria-disabled` when navigation to that position is unavailable.

### Props
- `ref`: reference to the button element (HTMLButtonElement). `[$bindable]` Default: `null`.
- `aria-label`: accessible name of the button. Default: `Go to previous slide` when using the built-in icon.
- `aria-labelledby`: IDs of elements providing the name. Takes precedence over `aria-label`.
- `aria-description`: supplementary plain-text description.
- `aria-describedby`: IDs of elements providing the description. Takes precedence over `aria-description`.
- `children`: content that replaces the default icon. For custom icon-only buttons, provide `aria-label` or `aria-labelledby`. Default: a single chevron that follows the carousel orientation and reading direction.

### Events
- `onclick`: the button is activated. Call `event.preventDefault()` to cancel navigation.

### Usage
```svelte
	<Carousel.ButtonPrev />
```
-->

<script lang="ts">
	import CarouselIcon from '#lib/components/CarouselIcon.svelte';
	import { getCarouselState } from '#lib/states/carousel.svelte.js';
	import type { CarouselButtonProps } from '#lib/types/props.js';
	import { getAccessibleTextAttributes, dispatch, getClickDeviceType } from '#lib/utils/index.js';

	let { ref = $bindable(null), children, onclick, ...restProps }: CarouselButtonProps = $props();

	const { navigation } = getCarouselState();

	const classes = $derived(['ssc-button-prev', restProps.class]);

	const isDisabled = $derived(!navigation.canGoToPrev || !!restProps.disabled);

	function handleClick(e: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (isDisabled) return;

		onclick?.(e);
		if (e.defaultPrevented) return;

		navigation.goToPrev();
		dispatch(e.currentTarget, 'snapstart', { deviceType: getClickDeviceType(e) });
	}
</script>

<button
	{...restProps}
	bind:this={ref}
	type="button"
	class={classes}
	{...getAccessibleTextAttributes(restProps, children ? undefined : 'Go to previous slide')}
	aria-disabled={isDisabled}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name={`chevron-${navigation.prevArrow}`} />
	{/if}
</button>

<style>
	.ssc-button-prev {
		display: flex;
	}
</style>
