<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layoutState = getLayoutState();
	let api = $state.raw<Carousel.API | null>(null);

	let separator = $state('/');
</script>

<svelte:head>
	<title>With counter — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layoutState.props} bind:api>
			<Carousel.Track>
				{#each defaultSlides as { id, imgSrc, alt }, index (id)}
					<Carousel.Slide id="slide-{id}" {index}>
						<img src={imgSrc} {alt} />
					</Carousel.Slide>
				{/each}
			</Carousel.Track>
			<div class="ssc-navigation">
				{#if api?.slides.count}
					<div class="ssl-pagination-counter" role="group" aria-label="Slide counter">
						{api.slides.current.index + 1}
						{separator}
						{api.slides.count}
					</div>
				{/if}
				<Carousel.ButtonFirst />
				<Carousel.ButtonPrev />
				<Carousel.ButtonNext />
				<Carousel.ButtonLast />
			</div>
		</Carousel.Root>
	</div>

	<section>
		<h1>Slide counter</h1>
		<fieldset>
			<label>
				Separator
				<input type="text" bind:value={separator} list="separators" />
			</label>
			<datalist id="separators">
				<option value="/"></option>
				<option value="of"></option>
				<option value="·"></option>
			</datalist>
			<label>
				Loop
				<select
					bind:value={() => layoutState.props.loop, (value) => layoutState.setProp('loop', value)}
				>
					<option value={false}>Off</option>
					<option value={true}>Infinite</option>
					<option value="rewind">Rewind</option>
				</select>
			</label>
		</fieldset>
	</section>
</div>

<style>
	:global([data-page-pathname='with-counter']) {
		input[type='text']:enabled {
			width: 9.5rem;
			padding: 0.5rem;
			cursor: text;
		}

		.ssl-pagination-counter {
			font-variant-numeric: tabular-nums;
			white-space: nowrap;
			min-width: 0;
			overflow-wrap: anywhere;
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

		:global(.ssc-button-first) {
			margin-inline-start: auto;
		}
	}
</style>
