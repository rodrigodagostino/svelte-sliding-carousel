<script lang="ts">
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselPaginationProps } from '$lib/types/props.js';

	let {
		ref = $bindable(null),
		mode = 'dots',
		...restProps
	}: CarouselPaginationProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-pagination', restProps.class]);
	const slideCount = $derived(rootState.slides.length);
	const pageCount = $derived(slideCount ? rootState.lastNavigableIndex + 1 : 0);
	const currentPage = $derived(Math.min(rootState.activeIndex + 1, pageCount));
</script>

{#if mode === 'dots'}
	<ul bind:this={ref} class={classes}>
		{#each rootState.slides.slice(0, pageCount) as { id }, index (id)}
			{@const handleClick = () => rootState.goTo(index)}
			<li>
				<button
					class="ssc-pagination__page"
					data-is-active={index === rootState.activeIndex}
					aria-label="Go to slide {index + 1}"
					onclick={handleClick}
				></button>
			</li>
		{/each}
	</ul>
{:else if mode === 'counter' && slideCount}
	<div
		bind:this={ref}
		class={classes}
		role="status"
		aria-label="Slide counter"
		aria-live={rootState.isPlaying ? 'off' : 'polite'}
	>
		{rootState.activeIndex + 1} / {slideCount}
	</div>
{:else if pageCount}
	<div
		bind:this={ref}
		class={classes}
		role="progressbar"
		aria-label="Carousel progress"
		aria-valuemin="0"
		aria-valuenow={currentPage}
		aria-valuemax={pageCount}
		aria-valuetext="Page {currentPage} of {pageCount}"
	>
		<div class="ssc-pagination__fill" style:transform="scaleX({currentPage / pageCount})"></div>
	</div>
{/if}

<style>
	ul.ssc-pagination {
		display: flex;
		list-style-type: none;
		padding-inline-start: 0;
		margin-inline-start: 0;
	}

	.ssc-pagination[role='progressbar'] {
		width: 100%;
		min-width: 0;
		height: 0.5rem;
		overflow: hidden;
	}

	.ssc-pagination__fill {
		height: 100%;
		background-color: currentColor;
		transform-origin: left;
	}

	@media (prefers-reduced-motion: no-preference) {
		.ssc-pagination__fill {
			transition: transform var(--ssc-transition-duration) var(--ssc-transition-easing);
		}
	}

	.ssc-pagination__page {
		min-width: 0.75rem;
		min-height: 0.75rem;
		padding: 0;
	}
</style>
