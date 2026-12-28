<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import AutoplayButton from '#lib/fixtures/AutoplayButton.svelte';
	import { getCarouselState } from '#lib/states/carousel.svelte.js';
	import { defaultAutoplay, defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	let api = $state.raw<Carousel.API | null>(null);
	const flags = [
		{ key: 'pauseOnHover', label: 'Pause on hover' },
		{ key: 'pauseOnFocus', label: 'Pause on focus' },
		{ key: 'pauseOnVisibilityChange', label: 'Pause when tab is hidden' },
		{ key: 'stopOnLastSlide', label: 'Stop on last slide' },
	] as const;

	const autoplay = $derived(layout.props.autoplay);
	const progress = $derived(api?.autoplay.delayProgress ?? 0);
	let previous = $state(defaultAutoplay);
	const options = $derived(
		autoplay === true || (autoplay && autoplay.mode === 'continuous')
			? defaultAutoplay
			: autoplay
				? { ...defaultAutoplay, ...autoplay }
				: previous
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
	{const carousel = $derived(getCarouselState())}
	{const autoplayOptions = $derived(carousel.root.props.autoplay)}
	<p aria-live="polite">
		{#if !autoplayOptions}
			Autoplay is off.
		{:else if carousel.autoplay.isStopped || !carousel.navigation.canGoToNext}
			Stopped at the last slide.
		{:else if carousel.autoplay.isPausedUntilResume}
			Autoplay is paused.
		{:else if carousel.motion.isDragging}
			Paused while dragging.
		{:else if typeof autoplayOptions === 'object' && autoplayOptions.pauseOnHover && carousel.root.isHovered && !carousel.autoplay.ignoreHover}
			Paused while the pointer is over the carousel.
		{:else if typeof autoplayOptions === 'object' && autoplayOptions.pauseOnFocus && carousel.root.isFocused && !carousel.autoplay.ignoreFocus}
			Paused while the carousel has focus.
		{:else if carousel.autoplay.isPaused}
			Paused while the tab is hidden.
		{:else}
			Playing automatically.
		{/if}
	</p>
{/snippet}

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props} bind:api>
			<AutoplayButton {api} />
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
			<div
				class="ssc-autoplay-progress"
				role="progressbar"
				aria-label="Time elapsed before the next page"
				aria-valuemin="0"
				aria-valuenow={Math.round(progress * 100)}
				aria-valuemax="100"
			>
				<div
					class="ssc-autoplay-progress__fill"
					style:scale={api?.root.isRTL ? '-1 1' : undefined}
					style:transform="translate3d({(progress - 1) * 100}%, 0, 0)"
				></div>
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
		img {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		.ssc-autoplay-progress {
			width: 100%;
			min-width: 0;
			height: 0.5rem;
			margin-block-start: 1rem;
			color: var(--ssc-indigo-500);
			background-color: var(--ssc-gray-100);
			border-radius: 0.25rem;
			box-shadow: inset 0 0 0 1px var(--ssc-gray-300);
			overflow: hidden;
		}

		.ssc-autoplay-progress__fill {
			width: 100%;
			height: 100%;
			background-color: currentColor;
		}

		@media (forced-colors: active) {
			& .ssc-autoplay-progress__fill {
				background-color: CanvasText;
			}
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
