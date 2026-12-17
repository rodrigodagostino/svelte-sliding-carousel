<script lang="ts">
	import CarouselIcon from '$lib/components/CarouselIcon.svelte';
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselButtonProps } from '$lib/types/props.js';
	import { dispatch, getClickDeviceType } from '$lib/utils/index.js';

	let {
		ref = $bindable(null),
		children,
		'aria-label': label,
		onclick,
		...restProps
	}: CarouselButtonProps = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-button-next', restProps.class]);

	const isDisabled = $derived(!rootState.canGoToNext || !!restProps.disabled);

	function handleClick(e: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (isDisabled) return;
		onclick?.(e);
		if (e.defaultPrevented) return;
		rootState.goToNext();
		dispatch(e.currentTarget, 'snapstart', { deviceType: getClickDeviceType(e) });
	}
</script>

<button
	{...restProps}
	bind:this={ref}
	type="button"
	class={classes}
	aria-label={label?.trim() || (children ? undefined : 'Go to next slide')}
	aria-disabled={isDisabled}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name={rootState.isRTL ? 'chevron-left' : 'chevron-right'} />
	{/if}
</button>

<style>
	.ssc-button-next {
		display: flex;
	}
</style>
