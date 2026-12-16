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

	const classes = $derived(['ssc-button-last', restProps.class]);

	const disabled = $derived(rootState.activeIndex === rootState.lastNavigableIndex);

	function handleClick(event: MouseEvent) {
		if (disabled) return;
		rootState.goTo(rootState.lastNavigableIndex);
		dispatch(ref!, 'snapstart', { deviceType: getClickDeviceType(event) });
	}
</script>

<button
	bind:this={ref}
	type="button"
	class={classes}
	aria-label={children ? undefined : 'Go to last slide'}
	aria-disabled={disabled}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name="chevrons-right" />
	{/if}
</button>

<style>
	.ssc-button-last {
		display: flex;
	}
</style>
