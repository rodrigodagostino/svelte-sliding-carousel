<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import type { PageProps } from './$types.js';
	import '#lib/styles.css';
	import '../playground.css';

	let { data }: PageProps = $props();
	const layout = getLayoutState();
	const defaults = { scale: 1.4, opacity: 100, grayscale: 0 };
	let appearance = $state({ ...defaults });
	const sliders = [
		{ key: 'scale', label: 'Current slide scale', min: 1, max: 2, step: 0.05, unit: '×' },
		{ key: 'opacity', label: 'Other slides’ opacity', min: 0, max: 100, step: 5, unit: '%' },
		{ key: 'grayscale', label: 'Other slides’ grayscale', min: 0, max: 100, step: 5, unit: '%' },
	] as const;

	const drag = $derived(typeof layout.props.draggable === 'object' ? layout.props.draggable : {});
	const duration = $derived(layout.props.transition?.duration ?? 520);

	function setUpdateMode(updateCurrentSlideIndex: 'drag' | 'release') {
		layout.setProp('draggable', { ...drag, updateCurrentSlideIndex });
	}

	function setDuration(duration: number) {
		layout.setProp('transition', { ...layout.props.transition, duration });
	}

	function reset() {
		appearance = { ...defaults };
		if (layout.props.draggable !== false) setUpdateMode('release');
		setDuration(data.carouselProps.transition.duration);
		layout.setProp('loop', false);
	}
</script>

<svelte:head>
	<title>Centered slides — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div
		class="preview"
		style:--current-scale={appearance.scale}
		style:--other-opacity={appearance.opacity / 100}
		style:--other-grayscale={appearance.grayscale / 100}
	>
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
			<Carousel.Pagination />
		</Carousel.Root>
		<p>
			Drag slowly to see when the next photo takes focus. Try fading the surrounding photos or
			turning them black and white.
		</p>
	</div>
	<section>
		<header>
			<h1>Centered slides</h1>
			<button type="button" class="button" onclick={reset}>Reset</button>
		</header>
		<fieldset>
			{#each sliders as { key, label, min, max, step, unit } (key)}
				<label>
					{label}
					<b>{appearance[key]}{unit}</b>
					<input
						type="range"
						{min}
						{max}
						{step}
						aria-label={label}
						aria-valuetext={`${appearance[key]}${unit}`}
						bind:value={appearance[key]}
					/>
				</label>
			{/each}
			<label>
				Transition duration <b>{duration}ms</b>
				<input
					type="range"
					min="0"
					max="2000"
					step="50"
					aria-label="Transition duration"
					aria-valuetext={`${duration} milliseconds`}
					bind:value={() => duration, setDuration}
				/>
			</label>
			<label>
				Current slide
				<select
					disabled={layout.props.draggable === false}
					bind:value={() => drag.updateCurrentSlideIndex ?? 'release', setUpdateMode}
				>
					<option value="release">On release</option>
					<option value="drag">While dragging</option>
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
	:global([data-page-pathname='centered-slides']) {
		img {
			width: 100%;
			aspect-ratio: 1;
			/* Reserve space above and below for the maximum 2× scale. */
			margin-block: 50%;
			border-radius: 1rem;
			object-fit: cover;
			opacity: var(--other-opacity);
			filter: grayscale(var(--other-grayscale));
		}

		:global(.ssc-slide[data-is-current='true']) {
			z-index: 1;
		}

		:global(.ssc-slide[data-is-current='true']) img {
			scale: var(--current-scale);
			opacity: 1;
			filter: none;
		}

		:global(.ssc-pagination) {
			margin-block-start: 1.25rem;
			justify-content: center;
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

		@media (prefers-reduced-motion: no-preference) {
			img {
				transition-property: scale, opacity, filter;
				transition-duration: var(--ssc-transition-duration);
				transition-timing-function: var(--ssc-transition-easing);
			}
		}
	}
</style>
