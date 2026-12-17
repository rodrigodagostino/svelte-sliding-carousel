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

	const classes = $derived(['ssc-button-first', restProps.class]);

	const isDisabled = $derived(rootState.activeIndex === 0 || !!restProps.disabled);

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
	aria-label={label?.trim() || (children ? undefined : 'Go to first slide')}
	aria-disabled={isDisabled}
	onclick={handleClick}
>
	{#if children}
		{@render children()}
	{:else}
		<CarouselIcon name={rootState.isRTL ? 'chevrons-right' : 'chevrons-left'} />
	{/if}
</button>

<style>
	.ssc-button-first {
		display: flex;
	}
</style>
