<script lang="ts">
	import { Carousel } from '$lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const isRTL = $derived(layout.props.dir === 'rtl');
</script>

<svelte:head>
	<title>Right-to-left (RTL) — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props} aria-label="Numbered photos">
			<div class="gallery">
				<Carousel.Track>
					{#each defaultSlides as { id, imgSrc, alt }, index (id)}
						<Carousel.Slide {id} {index}>
							<img src={imgSrc} {alt} />
							<span class="number" aria-hidden="true">{index + 1}</span>
						</Carousel.Slide>
					{/each}
				</Carousel.Track>
				<Carousel.ButtonPrev />
				<Carousel.ButtonNext />
			</div>
			<Carousel.Pagination maxDots={7} />
		</Carousel.Root>
		<p>
			{#if layout.props.draggable}
				Drag {isRTL ? 'right' : 'left'} to advance.
			{/if}
			With a dot focused, press {isRTL ? 'Left Arrow' : 'Right Arrow'} to go to the next slide.
		</p>
	</div>

	<section>
		<h1>Right-to-left (RTL)</h1>
		<fieldset>
			<label>
				Direction
				<select bind:value={() => layout.props.dir, (value) => layout.setProp('dir', value)}>
					<option value="auto">Automatic</option>
					<option value="rtl">Right to left</option>
					<option value="ltr">Left to right</option>
				</select>
			</label>
			<label>
				Alignment
				<select bind:value={() => layout.props.align, (value) => layout.setProp('align', value)}>
					<option value="start">Start</option>
					<option value="center">Center</option>
					<option value="end">End</option>
				</select>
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
	:global([data-page-pathname='rtl']) {
		:global(.ssc-slide) {
			position: relative;
		}

		img {
			width: 100%;
			aspect-ratio: 1;
			min-height: 9.5rem;
			max-height: 22rem;
			object-fit: cover;
		}

		.number {
			display: grid;
			place-items: center;
			position: absolute;
			inset-inline-start: 0.75rem;
			bottom: 0.75rem;
			width: 2rem;
			aspect-ratio: 1;
			border-radius: 50%;
			background-color: var(--ssc-white-rich);
			font-weight: 600;
		}

		:global(.ssc-slide[data-is-current='true']) .number {
			background-color: var(--ssc-indigo-600);
			color: var(--ssc-white-rich);
		}

		:global(.ssc-pagination) {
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
