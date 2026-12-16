<script lang="ts">
	import CarouselIcon from '$lib/components/CarouselIcon.svelte';
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselButtonProps } from '$lib/types/props.js';
	import { dispatch, getClickDeviceType } from '$lib/utils/index.js';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: CarouselButtonProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-button-prev', restProps.class]);

	function handleClick(event: MouseEvent) {
		if (!rootState.canGoToPrev) return;
		rootState.goToPrev();
		dispatch(ref!, 'snapstart', { deviceType: getClickDeviceType(event) });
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
