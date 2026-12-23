<script lang="ts">
	import { Carousel } from '$lib/index.js';
	import { defaultSlides as slides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';

	const layoutState = getLayoutState();
	let api = $state.raw<Carousel.API | null>(null);
</script>

<svelte:head>
	<title>With progress — Svelte Sliding Carousel</title>
</svelte:head>

<Carousel.Root {...layoutState.props} bind:api>
	<div class="ssc-wrapper">
		<Carousel.Track>
			{#each slides as { id, imgSrc, alt }, index (id)}
				<Carousel.Slide id="slide-{id}" {index}>
					<img src={imgSrc} {alt} />
				</Carousel.Slide>
			{/each}
		</Carousel.Track>
	</div>
	{#if api?.pageCount}
		<div
			class="ssc-pagination-progress"
			role="progressbar"
			aria-label="Carousel progress"
			aria-valuemin="0"
			aria-valuenow={api.currentPage}
			aria-valuemax={api.pageCount}
			aria-valuetext="Page {api.currentPage} of {api.pageCount}"
		>
			<div
				class="ssc-pagination-progress__fill"
				style:scale={api.isRTL ? '-1 1' : undefined}
				style:transform="translate3d({(api.progress - 1) * 100}%, 0, 0)"
			></div>
		</div>
	{/if}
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

		.ssc-pagination-progress {
			margin-block-start: 1rem;
			width: 100%;
			min-width: 0;
			height: 0.5rem;
			overflow: hidden;
			color: var(--ssc-indigo-500);
			background-color: var(--ssc-gray-100);
			border-radius: 0.25rem;
			box-shadow: inset 0 0 0 1px var(--ssc-gray-300);
		}

		.ssc-pagination-progress__fill {
			width: 100%;
			height: 100%;
			background-color: currentColor;

			@media (forced-colors: active) {
				background-color: CanvasText;
			}

			@media (prefers-reduced-motion: no-preference) {
				transition: transform var(--ssc-transition-duration) var(--ssc-transition-easing);
			}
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
