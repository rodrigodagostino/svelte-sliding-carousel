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
	<div class="ssc-wrapper">
		<Carousel.Track>
			{#each slides as { id, imgSrc, alt }, index (id)}
				<Carousel.Slide id="slide-{id}" {index}>
					<img src={imgSrc} {alt} />
				</Carousel.Slide>
			{/each}
		</Carousel.Track>
		<Carousel.Pagination mode="progress" />
	</div>
	<div class="ssc-navigation">
		<Carousel.ButtonFirst />
		<Carousel.ButtonPrev />
		<Carousel.ButtonNext />
		<Carousel.ButtonLast />
	</div>
</Carousel.Root>

<style>
	:global([data-page-pathname='with-progress']) {
		:global(.ssc-root) {
			display: grid;
			grid-template-columns: 1fr;
			align-items: end;
			max-width: 50rem;
			margin-inline: auto;
		}

		img {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		.ssc-wrapper {
			grid-column: 1;
			grid-row: 1;
			border-radius: 1rem;
			position: relative;
			overflow: hidden;
		}

		:global(.ssc-pagination) {
			position: absolute;
			bottom: 0;
			background-color: transparent !important;
			border-radius: 0 0 9999px 9999px;
			box-shadow: none !important;
			z-index: 10;
		}

		.ssc-navigation {
			display: flex;
			justify-content: end;
			align-items: center;
			margin-top: 1rem;
			gap: 0.5rem;
		}

		:global(.ssc-button-first) {
			margin-inline-start: auto;
		}
	}
</style>
