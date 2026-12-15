<script lang="ts">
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
			aria-hidden="true"
		>
			<path d="m11 17-5-5 5-5" />
			<path d="m18 17-5-5 5-5" />
		</svg>
	{/if}
</button>

<style>
	.ssc-button-first {
		display: flex;
	}
</style>
