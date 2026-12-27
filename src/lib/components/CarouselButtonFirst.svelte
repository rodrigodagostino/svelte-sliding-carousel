<!--
@component
## <Carousel.ButtonFirst>
Serves as a button that moves the track to the first slide within `<Carousel.Root>`. Sets `aria-disabled` when navigation to that position is unavailable.

### Props
- `ref`: reference to the button element (HTMLButtonElement). `[$bindable]` Default: `null`.
- `aria-label`: accessible name of the button. Default: `Go to first slide` when using the built-in icon.
- `aria-labelledby`: IDs of elements providing the name. Takes precedence over `aria-label`.
- `aria-description`: supplementary plain-text description.
- `aria-describedby`: IDs of elements providing the description. Takes precedence over `aria-description`.
- `children`: content that replaces the default icon. For custom icon-only buttons, provide `aria-label` or `aria-labelledby`. Default: a double chevron that follows the carousel orientation and reading direction.

### Events
- `onclick`: the button is activated. Call `event.preventDefault()` to cancel navigation.

### Usage
```svelte
	<Carousel.ButtonFirst />
```
-->

<script lang="ts">
	import CarouselIcon from '$lib/components/CarouselIcon.svelte';
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselButtonProps } from '$lib/types/props.js';
	import { getAccessibleTextAttributes, dispatch, getClickDeviceType } from '$lib/utils/index.js';

	let { ref = $bindable(null), children, onclick, ...restProps }: CarouselButtonProps = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-button-first', restProps.class]);

	const isDisabled = $derived(rootState.currentSlideIndex === 0 || !!restProps.disabled);

	function handleClick(e: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (isDisabled) return;
		onclick?.(e);
		if (e.defaultPrevented) return;
		rootState.goTo(0);
		dispatch(e.currentTarget, 'snapstart', { deviceType: getClickDeviceType(e) });
	}
</script>

<button
	{...restProps}
	bind:this={ref}
	type="button"
	class={classes}
	{...getAccessibleTextAttributes(restProps, children ? undefined : 'Go to first slide')}
	aria-disabled={isDisabled}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name={`chevrons-${rootState.prevArrow}`} />
	{/if}
</button>

<style>
	.ssc-button-first {
		display: flex;
	}
</style>
