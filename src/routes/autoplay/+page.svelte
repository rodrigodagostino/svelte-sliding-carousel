<script lang="ts">
	import { Carousel } from '$lib/index.js';
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import { defaultAutoplay, defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const flags = [
		{ key: 'pauseOnHover', label: 'Pause on hover' },
		{ key: 'pauseOnFocus', label: 'Pause on focus' },
		{ key: 'pauseOnVisibilityChange', label: 'Pause when tab is hidden' },
		{ key: 'stopOnLastSlide', label: 'Stop on last slide' },
	] as const;

	const autoplay = $derived(layout.props.autoplay);
	let previous = $state(defaultAutoplay);
	const options = $derived(
		autoplay === true ? defaultAutoplay : autoplay ? { ...defaultAutoplay, ...autoplay } : previous
	);

	function toggleAutoplay() {
		if (autoplay) previous = options;
		layout.setProp('autoplay', autoplay ? false : previous);
	}
</script>

<svelte:head>
	<title>Autoplay — Svelte Sliding Carousel</title>
</svelte:head>

{#snippet autoplayStatus()}
	{@const carousel = getCarouselRootState()}
	{@const autoplayOptions = carousel.props.autoplay}
	<p aria-live="polite">
		{#if !autoplayOptions}
			Autoplay is off.
		{:else if carousel.isStopped || !carousel.canGoToNext}
			Stopped at the last slide.
		{:else if carousel.isPausedByUser}
			Autoplay is paused.
		{:else if carousel.isDragging}
			Paused while dragging.
		{:else if typeof autoplayOptions === 'object' && autoplayOptions.pauseOnHover && carousel.isHovered}
			Paused while the pointer is over the carousel.
		{:else if typeof autoplayOptions === 'object' && autoplayOptions.pauseOnFocus && carousel.isFocused}
			Paused while the carousel has focus.
		{:else if carousel.isPaused}
			Paused while the tab is hidden.
		{:else}
			Playing automatically.
		{/if}
	</p>
{/snippet}

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props}>
			{#snippet autoplayControl(isPaused, pause, resume)}
				<button type="button" class="button" onclick={isPaused ? resume : pause}>
					{isPaused ? 'Resume autoplay' : 'Pause autoplay'}
				</button>
			{/snippet}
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
			{@render autoplayStatus()}
		</Carousel.Root>
	</div>

	<section>
		<header>
			<h1>Autoplay</h1>
			<label>
				<input type="checkbox" checked={!!autoplay} onchange={toggleAutoplay} />
				Enabled
			</label>
		</header>
		<fieldset disabled={!autoplay}>
			<label>
				Delay <b>{options.delay / 1000}s</b>
				<input
					type="range"
					min="500"
					max="10000"
					step="500"
					aria-label="Delay"
					aria-valuetext={`${options.delay / 1000} seconds`}
					bind:value={
						() => options.delay, (delay) => layout.setProp('autoplay', { ...options, delay })
					}
				/>
			</label>
			{#each flags as { key, label } (key)}
				<label>
					{label}
					<input
						type="checkbox"
						bind:checked={
							() => options[key],
							(value) => layout.setProp('autoplay', { ...options, [key]: value })
						}
					/>
				</label>
			{/each}
		</fieldset>
		<label>
			Loop
			<select bind:value={() => layout.props.loop, (value) => layout.setProp('loop', value)}>
				<option value={false}>Off</option>
				<option value={true}>Infinite</option>
				<option value="rewind">Rewind</option>
			</select>
		</label>
	</section>
</div>

<style>
	:global([data-page-pathname='autoplay']) {
		.button {
			margin-block-end: 1rem;
		}

		img {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		:global(.ssc-pagination) {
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
