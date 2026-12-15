<script lang="ts">
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselButtonProps } from '$lib/types/props.js';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: CarouselButtonProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-button-last', restProps.class]);

	const disabled = $derived(rootState.activeIndex === rootState.lastNavigableIndex);

	function handleClick() {
		if (!disabled) rootState.goTo(rootState.lastNavigableIndex);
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
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="24"
			height="24"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="m6 17 5-5-5-5" />
			<path d="m13 17 5-5-5-5" />
		</svg>
	{/if}
</button>

<style>
	.ssc-button-last {
		display: flex;
	}
</style>
