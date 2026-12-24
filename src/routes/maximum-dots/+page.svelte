<script lang="ts">
	import { Carousel } from '$lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	let maxDots = $state(6);
</script>

<svelte:head>
	<title>Maximum dots — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props}>
			<div class="gallery">
				<Carousel.Track>
					{#each defaultSlides as { id, imgSrc, alt }, index (id)}
						<Carousel.Slide {id} {index}>
							<img src={imgSrc} {alt} />
						</Carousel.Slide>
					{/each}
				</Carousel.Track>
				<Carousel.ButtonPrev />
				<Carousel.ButtonNext />
			</div>
			<Carousel.Pagination {maxDots}>
				{#snippet dot({ index })}
					<Carousel.PaginationDot aria-description={defaultSlides[index].alt} />
				{/snippet}
			</Carousel.Pagination>
		</Carousel.Root>
		<p>
			Smaller dots indicate more slides in that direction. Try a limit of four and reverse direction
			halfway through the slides.
		</p>
	</div>

	<section>
		<h1>Pagination dots</h1>
		<fieldset>
			<label>
				Maximum dots <b>{maxDots}</b>
				<input
					type="range"
					min="1"
					max={defaultSlides.length}
					aria-label="Maximum dots"
					bind:value={maxDots}
				/>
			</label>
			<label>
				Loop
				<select bind:value={() => layout.props.loop, (value) => layout.setProp('loop', value)}>
					<option value={false}>Off</option>
					<option value={true}>Infinite</option>
					<option value="rewind">Rewind</option>
				</select>
			</label>
		</fieldset>
	</section>
</div>

<style>
	:global([data-page-pathname='maximum-dots']) {
		img {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		:global(.ssc-pagination) {
			align-items: center;
			justify-content: center;
			margin-block-start: 1.25rem;
		}

		:global(.ssc-button-prev, .ssc-button-next) {
			position: absolute;
			top: 50%;
		}

		:global(.ssc-button-prev) {
			inset-inline-start: 0;
			transform: translate(-50%, -50%);
		}

		:global(.ssc-button-next) {
			inset-inline-end: 0;
			transform: translate(50%, -50%);
		}
	}
</style>
