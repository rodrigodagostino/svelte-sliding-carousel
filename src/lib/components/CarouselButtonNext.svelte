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

	const classes = $derived(['ssc-button-next', restProps.class]);

	function handleClick(event: MouseEvent) {
		if (!rootState.canGoToNext) return;
		rootState.goToNext();
		dispatch(ref!, 'snapstart', { deviceType: getClickDeviceType(event) });
	}
</script>

<button
	bind:this={ref}
	class={classes}
	aria-disabled={!rootState.canGoToNext}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name="chevron-right" />
	{/if}
</button>

<style>
	.ssc-button-next {
		display: flex;
	}
</style>
