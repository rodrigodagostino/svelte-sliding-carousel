<script lang="ts">
	import { Carousel } from '$lib/index.js';
	import { resolveWheelOptions } from '$lib/utils/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const slides = defaultSlides.slice(0, 5);
	const wheel = $derived(layout.props.wheel);
	let previous = $state(resolveWheelOptions());
	const options = $derived(wheel ? resolveWheelOptions(wheel) : previous);
	const flags = [
		{ key: 'releaseOnEdges', label: 'Release on edges' },
		{ key: 'invert', label: 'Invert direction' },
	] as const;

	function toggleWheel() {
		if (wheel) previous = options;
		layout.setProp('wheel', wheel ? false : previous);
	}
</script>

<svelte:head>
	<title>Wheel gestures — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props} aria-label="Photo gallery">
			<Carousel.Track>
				{#each slides as { id, imgSrc, alt }, index (id)}
					<Carousel.Slide {id} {index}>
						<img src={imgSrc} {alt} draggable="false" />
					</Carousel.Slide>
				{/each}
			</Carousel.Track>
			<div class="ssc-navigation">
				<Carousel.ButtonPrev />
				<Carousel.Pagination />
				<Carousel.ButtonNext />
			</div>
		</Carousel.Root>
		<p aria-live="polite">
			{#if !wheel}
				Wheel navigation is off. Try the arrows or pagination dots.
			{:else if options.axis === 'x'}
				Swipe horizontally on a trackpad or hold Shift while scrolling over the photo.
			{:else if options.axis === 'y'}
				Scroll vertically over the photo to change slides.
			{:else}
				Scroll horizontally or vertically over the photo to change slides.
			{/if}
		</p>
	</div>
	<section>
		<header>
			<h1>Wheel gestures</h1>
			<label><input type="checkbox" checked={!!wheel} onchange={toggleWheel} /> Enabled</label>
		</header>
		<fieldset disabled={!wheel}>
			<label>
				Axis
				<select
					bind:value={() => options.axis, (axis) => layout.setProp('wheel', { ...options, axis })}
				>
					<option value="x">Horizontal</option>
					<option value="y">Vertical</option>
					<option value="both">Both</option>
				</select>
			</label>
			<label>
				Threshold <b>{options.threshold}px</b>
				<input
					type="range"
					min="0"
					max="200"
					step="5"
					aria-label="Threshold"
					aria-valuetext="{options.threshold} pixels"
					bind:value={
						() => options.threshold,
						(threshold) => layout.setProp('wheel', { ...options, threshold })
					}
				/>
			</label>
			{#each flags as { key, label } (key)}
				<label>
					{label}
					<input
						type="checkbox"
						bind:checked={
							() => options[key], (value) => layout.setProp('wheel', { ...options, [key]: value })
						}
					/>
				</label>
			{/each}
		</fieldset>
	</section>
</div>

<style>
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
	}
</style>
