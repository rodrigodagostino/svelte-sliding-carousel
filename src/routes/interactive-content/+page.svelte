<script lang="ts">
	import { Carousel } from '$lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '$lib/styles.css';

	const layoutState = getLayoutState();
	const defaults = { caption: '', brightness: 100, monochrome: false };
	const descriptions = [
		'A tabby cat in profile against a dark blue background',
		'A striped kitten looking straight up',
		'A close-up of a brown tabby with blue-green eyes',
		'A cat sitting on a wooden floor, seen from above',
		'A silver tabby with pale green eyes',
	];
	const slides = $state(
		descriptions.map((alt, index) => ({ ...defaultSlides[index], alt, ...defaults }))
	);

	// Keep controls on offscreen slides out of the tab order.
	function focusWhenVisible(node: HTMLElement) {
		const observer = new IntersectionObserver(
			([entry]) => {
				node.inert = entry.intersectionRatio < 0.01;
			},
			{ root: node.closest('.ssc-track'), threshold: 0.01 }
		);
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}
</script>

<svelte:head>
	<title>Interactive content — Svelte Sliding Carousel</title>
</svelte:head>

<Carousel.Root {...layoutState.props} class="interactive" aria-label="Photo editor">
	<Carousel.Track>
		{#each slides as slide, index (slide.id)}
			{@const title = `Photo ${index + 1}`}
			<Carousel.Slide id="slide-{slide.id}" {index} aria-label={title}>
				<div class="editor">
					<figure>
						<img
							src={slide.imgSrc}
							alt={slide.alt}
							style:filter="brightness({slide.brightness}%) grayscale({Number(slide.monochrome)})"
						/>
						{#if slide.caption}
							<figcaption>{slide.caption}</figcaption>
						{/if}
					</figure>
					<div class="controls" use:focusWhenVisible>
						<h2>{title}</h2>
						<label>
							Caption
							<input
								type="text"
								placeholder="Add a caption"
								maxlength="80"
								bind:value={slide.caption}
							/>
						</label>
						<label>
							<span>Brightness <b>{slide.brightness}%</b></span>
							<input type="range" min="25" max="175" bind:value={slide.brightness} />
						</label>
						<label class="check">
							<input type="checkbox" bind:checked={slide.monochrome} />
							Black and white
						</label>
						<div class="actions">
							<button type="button" class="button" onclick={() => Object.assign(slide, defaults)}>
								Reset
							</button>
							<a
								href="https://pexels.com/photo/{new URL(slide.imgSrc).pathname.split('/')[2]}"
								target="_blank"
								rel="external noopener noreferrer"
							>
								View original ↗︎
							</a>
						</div>
					</div>
				</div>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<div class="ssc-navigation">
		<Carousel.Pagination />
		<Carousel.ButtonPrev />
		<Carousel.ButtonNext />
	</div>
</Carousel.Root>

<style>
	:global([data-page-pathname='interactive-content']) {
		:global(.ssc-root.interactive) {
			width: 60rem;
			max-width: 100%;
		}

		:global(.interactive[data-slides-per-view='auto'] .ssc-slide) {
			width: 100%;
		}

		.ssc-navigation {
			display: flex;
			justify-content: space-between;
			align-items: center;
			margin-top: 1rem;
			gap: 0.5rem;
		}

		:global(.ssc-button-prev) {
			margin-inline-start: auto;
		}

		.editor {
			container-type: inline-size;
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			height: 100%;
			background: var(--ssc-white-rich);
		}

		figure {
			position: relative;
			min-height: 26rem;
			background: var(--ssc-gray-800);
		}

		img {
			position: absolute;
			width: 100%;
			height: 100%;
			object-fit: cover;
		}

		figcaption {
			position: absolute;
			inset: auto 0 0;
			padding: 3rem 1.5rem 1.5rem;
			background: linear-gradient(transparent, rgb(0 0 0 / 80%));
			color: white;
			overflow-wrap: anywhere;
		}

		.controls {
			display: grid;
			align-content: center;
			gap: 1.25rem;
			width: 22rem;
			padding: 2.5rem;
			cursor: auto;
		}

		label {
			display: grid;
			gap: 0.5rem;
		}

		input {
			width: 100%;
			margin: 0;
		}

		input[type='text'] {
			padding: 0.625rem;
		}

		input[type='checkbox'] {
			width: 1.125rem;
			height: 1.125rem;
		}

		.check,
		.actions,
		span {
			display: flex;
			align-items: center;
		}

		.actions,
		span {
			justify-content: space-between;
			gap: 0.75rem;
			flex-wrap: wrap;
		}

		b {
			font-variant-numeric: tabular-nums;
		}

		@container (width < 42rem) {
			figure,
			.controls {
				grid-column: 1 / -1;
				width: 100%;
			}

			figure {
				min-height: clamp(10rem, 45cqw, 16rem);
			}

			.controls {
				padding: 1.25rem 2rem;
				gap: 0.875rem;
			}
		}
	}
</style>
