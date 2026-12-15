<script lang="ts">
	import CarouselIcon from '$lib/components/CarouselIcon.svelte';
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselButtonProps } from '$lib/types/props.js';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: CarouselButtonProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-button-first', restProps.class]);

	const disabled = $derived(rootState.activeIndex === 0);

	function handleClick() {
		if (!disabled) rootState.goTo(0);
	}
</script>

<button
	bind:this={ref}
	type="button"
	class={classes}
	aria-label={children ? undefined : 'Go to first slide'}
	aria-disabled={disabled}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name="chevrons-left" />
	{/if}
</button>

<style>
	.ssc-button-first {
		display: flex;
	}
</style>
