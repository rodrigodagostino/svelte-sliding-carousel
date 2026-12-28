<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import AutoplayButton from '#lib/fixtures/AutoplayButton.svelte';
	import { defaultSlides as slides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';

	const layout = getLayoutState();
	let api = $state.raw<Carousel.API | null>(null);
	let initialized = false;

	$effect(() => {
		if (!api?.root.isReady || initialized) return;
		initialized = true;
		api.navigation.goTo(1, { animate: false, announce: false });
	});
</script>

<svelte:head>
	<title>Programmatic controls — Svelte Sliding Carousel</title>
</svelte:head>

<section>
	<Carousel.Root {...layout.props} bind:api aria-label="Photo gallery">
		<AutoplayButton {api} />
		<Carousel.Track>
			{#each slides as { id, imgSrc, alt }, index (id)}
				<Carousel.Slide {id} {index}>
					<img src={imgSrc} {alt} />
				</Carousel.Slide>
			{/each}
		</Carousel.Track>
	</Carousel.Root>

	<div class="controls">
		<button
			type="button"
			class="button"
			disabled={!api?.navigation.canGoToPrev}
			onclick={() => api?.navigation.goToPrev()}
		>
			Previous
		</button>
		<label>
			Position
			<select
				disabled={!api?.root.isReady || api.motion.isDragging}
				value={api?.slides.current.index}
				onchange={(event) =>
					api?.navigation.goTo(Number(event.currentTarget.value), {
						duration: 300,
						easing: 'ease-out',
					})}
			>
				{#each Array(api?.pages.count ?? 0).keys() as index (index)}
					<option value={index}>{index + 1}</option>
				{/each}
			</select>
			of {api?.pages.count ?? 0}
		</label>
		<button
			type="button"
			class="button"
			disabled={!api?.navigation.canGoToNext}
			onclick={() => api?.navigation.goToNext()}
		>
			Next
		</button>
	</div>
	<p>Visible slides: {api?.slides.indexesInView.map((index) => index + 1).join(', ') || '—'}</p>
</section>

<style>
	section {
		max-width: 50rem;
		margin-inline: auto;
		text-align: center;
	}

	img {
		width: 100%;
		aspect-ratio: 4/3;
		object-fit: cover;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin-block: 1rem;
	}

	select {
		padding: 0.5rem;
	}

	button:disabled {
		opacity: 0.55;
	}
</style>
