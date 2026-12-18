<script>
	import { Carousel } from '$lib/index.js';
	import { defaultSlides as slides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';

	const layoutState = getLayoutState();
</script>

<svelte:head>
	<title>With thumbnails — Svelte Sliding Carousel</title>
</svelte:head>

<Carousel.Root {...layoutState.props}>
	{#snippet autoplayControl(isPaused, pause, resume)}
		<button type="button" class="button" onclick={isPaused ? resume : pause}>
			{isPaused ? 'Resume autoplay' : 'Pause autoplay'}
		</button>
	{/snippet}
	<Carousel.Track>
		{#each slides as { id, imgSrc, alt }, index (id)}
			<Carousel.Slide {id} {index}>
				<img class="slide-image" src={imgSrc} {alt} />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<div class="ssc-navigation">
		<Carousel.Pagination mode="thumbnails">
			{#snippet thumbnail(index)}
				<img src={slides[index].imgSrc} alt="" />
			{/snippet}
		</Carousel.Pagination>
		<Carousel.ButtonFirst />
		<Carousel.ButtonPrev />
		<Carousel.ButtonNext />
		<Carousel.ButtonLast />
	</div>
</Carousel.Root>

<style>
	:global([data-page-pathname='with-thumbnails']) {
		.button {
			margin-block-end: 1rem;
		}

		:global(.ssc-root) {
			width: 100%;
			max-width: 50rem;
			margin-inline: auto;
		}

		.slide-image {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		.ssc-navigation {
			display: flex;
			flex-wrap: wrap;
			justify-content: center;
			align-items: center;
			gap: 0.5rem;
			margin-top: 1rem;
		}

		@media (min-width: 24rem) {
			.ssc-navigation {
				flex-wrap: nowrap;
				justify-content: space-between;
			}

			:global(.ssc-pagination) {
				padding-inline-start: 0.25rem;
				margin-inline-end: 1rem !important;
			}

			:global(.ssc-button-first) {
				margin-inline-start: auto;
			}
		}
	}
</style>
