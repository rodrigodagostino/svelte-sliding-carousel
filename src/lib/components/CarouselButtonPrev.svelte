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

	const classes = $derived(['ssc-button-prev', restProps.class]);

	function handleClick() {
		rootState.goToPrev();
	}
</script>

<button
	bind:this={ref}
	class={classes}
	aria-disabled={!rootState.canGoToPrev}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name="chevron-left" />
	{/if}
</button>

<style>
	.ssc-button-prev {
		display: flex;
	}
</style>
