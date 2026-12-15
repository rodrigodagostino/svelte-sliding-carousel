<script lang="ts">
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselPaginationProps } from '$lib/types/props.js';

	let {
		ref = $bindable(null),
		mode = 'dots',
		thumbnail,
		...restProps
	}: CarouselPaginationProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-pagination', restProps.class]);
	const slideCount = $derived(rootState.slides.length);
	const pageCount = $derived(slideCount ? rootState.lastNavigableIndex + 1 : 0);
	const currentPage = $derived(Math.min(rootState.activeIndex + 1, pageCount));
	const isThumbnails = $derived(mode === 'thumbnails');
	const items = $derived(isThumbnails ? rootState.slides : rootState.slides.slice(0, pageCount));

	$effect(() => {
		if (!isThumbnails || !ref || !slideCount) return;
		const strip = ref;
		const active = strip.children[rootState.activeIndex];
		if (!(active instanceof HTMLElement)) return;

		// Scroll only the strip, so autoplay never moves the surrounding page.
		const observer = new ResizeObserver(() => {
			const start = active.offsetLeft;
			const end = start + active.offsetWidth - strip.clientWidth;
			// Always retarget an in-flight scroll, even if the new item is already visible.
			strip.scrollTo({ left: Math.min(start, Math.max(strip.scrollLeft, end)) });
		});
		observer.observe(strip);
		observer.observe(active);
		return () => observer.disconnect();
	});
</script>

{#if mode === 'dots' || isThumbnails}
	<ul bind:this={ref} class={classes} data-mode={mode}>
		{#each items as { id }, index (id)}
			{@const isActive = index === rootState.activeIndex}
			<li>
				<button
					type="button"
					class={isThumbnails ? 'ssc-pagination__thumbnail' : 'ssc-pagination__page'}
					data-is-active={isActive}
					aria-current={isActive ? 'true' : undefined}
					aria-label="Go to slide {index + 1}"
					onclick={() => rootState.goTo(Math.min(index, rootState.lastNavigableIndex))}
				>
					{#if isThumbnails}
						{#if thumbnail}
							{@render thumbnail(index, isActive)}
						{:else}
							{index + 1}
						{/if}
					{/if}
				</button>
			</li>
		{/each}
	</ul>
{:else if mode === 'counter' && slideCount}
	<div
		bind:this={ref}
		class={classes}
		data-mode={mode}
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
		data-mode={mode}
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
	.ssc-pagination[data-mode='dots'],
	.ssc-pagination[data-mode='thumbnails'] {
		display: flex;
		list-style-type: none;
		padding-inline-start: 0;
		margin-inline-start: 0;
	}

	.ssc-pagination[data-mode='thumbnails'] {
		min-width: 0;
		position: relative;
		overflow-x: auto;
	}

	.ssc-pagination[data-mode='thumbnails'] > li {
		flex: none;
	}

	.ssc-pagination[data-mode='progress'] {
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
		.ssc-pagination[data-mode='thumbnails'] {
			scroll-behavior: smooth;
		}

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
