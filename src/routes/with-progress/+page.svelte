<script>
	import { Carousel } from '$lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';

	const layoutState = getLayoutState();

	let slides = defaultSlides;
</script>

<svelte:head>
	<title>With progress — Svelte Sliding Carousel</title>
</svelte:head>

<Carousel.Root {...layoutState.props}>
	<Carousel.Track>
		{#each slides as { id, imgSrc }, index (id)}
			<Carousel.Slide id="slide-{id}" {index}>
				<img src={imgSrc} alt="" />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<div class="ssc-navigation">
		<Carousel.Pagination mode="progress" />
		<Carousel.ButtonFirst />
		<Carousel.ButtonPrev />
		<Carousel.ButtonNext />
		<Carousel.ButtonLast />
	</div>
</Carousel.Root>

<style>
	:global([data-page-pathname='with-progress']) {
		:global(.ssc-root) {
			max-width: 50rem;
			margin-inline: auto;
		}

		img {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		.ssc-navigation {
			display: flex;
			justify-content: space-between;
			align-items: center;
			margin-top: 1rem;
			gap: 0.5rem;
		}

		:global(.ssc-pagination) {
			max-width: 16rem;
		}

		:global(.ssc-button-first) {
			margin-inline-start: auto;
		}
	}
</style>
