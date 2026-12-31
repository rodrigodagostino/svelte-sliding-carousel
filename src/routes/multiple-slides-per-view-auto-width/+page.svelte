<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const auto = $derived(layout.props.slidesPerView === 'auto');
	const patterns = {
		Mixed: [24, 16, 32, 20, 28, 16],
		Alternating: [32, 12],
		Equal: [20],
	};
	let pattern = $state<keyof typeof patterns>('Mixed');
	let scale = $state(100);
	const widths = $derived(patterns[pattern]);
</script>

<svelte:head>
	<title>Multiple slides per view (auto width) — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props}>
			<div class="gallery">
				<Carousel.Track>
					{#each defaultSlides as { id, imgSrc, alt }, index (id)}
						<Carousel.Slide {id} {index}>
							<img
								src={imgSrc}
								{alt}
								style:width={auto
									? `calc(${(widths[index % widths.length] * scale) / 100} * min(1rem, 2.5cqw))`
									: '100%'}
							/>
						</Carousel.Slide>
					{/each}
				</Carousel.Track>
				<Carousel.ButtonPrev />
				<Carousel.ButtonNext />
			</div>
			<Carousel.Pagination />
		</Carousel.Root>
		<p>
			{#if auto}
				Each slide sets its own width. Change the pattern or scale to see how the snap points move.
			{:else}
				Change the slide count or gap to see how the photos share the available space.
			{/if}
		</p>
	</div>
	<section>
		<h1>{auto ? 'Auto width' : 'Slides per view'}</h1>
		<fieldset>
			{#if auto}
				<label>
					Width pattern
					<select bind:value={pattern}>
						{#each Object.keys(patterns) as name (name)}
							<option>{name}</option>
						{/each}
					</select>
				</label>
				<label>
					Width scale <b>{scale}%</b>
					<input
						type="range"
						min="50"
						max="125"
						step="5"
						bind:value={scale}
						aria-label="Width scale"
						aria-valuetext={`${scale}%`}
					/>
				</label>
			{:else}
				<label>
					Visible slides <b>{layout.props.slidesPerView}</b>
					<input
						type="range"
						min="1"
						max="6"
						aria-label="Visible slides"
						bind:value={
							() => layout.props.slidesPerView, (value) => layout.setProp('slidesPerView', value)
						}
					/>
				</label>
			{/if}
			<label>
				Gap <b>{layout.props.gap}px</b>
				<input
					type="range"
					min="0"
					max="40"
					aria-label="Gap"
					aria-valuetext={`${layout.props.gap}px`}
					bind:value={() => layout.props.gap, (value) => layout.setProp('gap', value)}
				/>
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
	:global([data-page-pathname='multiple-slides-per-view-auto-width']) {
		.preview {
			container-type: inline-size;
		}

		img {
			aspect-ratio: 4 / 3;
			min-height: 7rem;
			max-height: 22rem;
			object-fit: cover;
		}

		:global(.ssc-root[data-slides-per-view='auto']) img {
			height: clamp(9rem, 45cqw, 18rem);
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
