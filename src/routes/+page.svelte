<script>
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from './fixtures.js';
	import { getLayoutState } from './states.svelte.js';
	import '#lib/styles.css';

	const layoutState = getLayoutState();

	let slides = defaultSlides;
</script>

<svelte:head>
	<title>Basic — Svelte Sliding Carousel</title>
</svelte:head>

<Carousel.Root {...layoutState.props} aria-label="Photo gallery">
	<Carousel.Track>
		{#each slides as { id, imgSrc, alt }, index (id)}
			<Carousel.Slide id="slide-{id}" {index}>
				<img src={imgSrc} {alt} />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<div class="ssc-navigation">
		<Carousel.Pagination />
		<div class="ssc-navigation__buttons">
			<Carousel.ButtonFirst />
			<Carousel.ButtonPrev />
			<Carousel.ButtonNext />
			<Carousel.ButtonLast />
		</div>
	</div>
</Carousel.Root>

<style>
	:global([data-page-pathname='']) {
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
			flex-wrap: wrap;
			justify-content: center;
			align-items: center;
			margin-top: 1rem;
			gap: 0.5rem;

			@media (min-width: 37.5em) {
				justify-content: space-between;
			}
		}

		.ssc-navigation__buttons {
			display: flex;
			gap: 0.5rem;
		}

		:global(.ssc-button-first) {
			margin-inline-start: auto;
		}
	}
</style>
