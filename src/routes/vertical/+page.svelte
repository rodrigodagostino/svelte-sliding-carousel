<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const isVertical = $derived(layout.props.orientation === 'vertical');
	const transition = $derived(layout.transition);
	const transitionType = $derived(transition?.type ?? 'slide');
</script>

<svelte:head>
	<title>Vertical — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props} aria-label="Numbered photos">
			<Carousel.Track>
				{#each defaultSlides as { id, imgSrc, alt }, index (id)}
					<Carousel.Slide {id} {index}>
						<img src={imgSrc} {alt} />
						<span aria-hidden="true">{index + 1}</span>
					</Carousel.Slide>
				{/each}
			</Carousel.Track>
			<div class="ssc-navigation">
				<Carousel.ButtonPrev />
				<Carousel.Pagination maxDots={5} />
				<Carousel.ButtonNext />
			</div>
		</Carousel.Root>
		<p>
			Drag {isVertical ? 'up' : layout.props.dir === 'rtl' ? 'right' : 'left'} to advance. Use the arrow
			keys on a dot to change slides.
		</p>
	</div>
	<section>
		<h1>Vertical carousel</h1>
		<fieldset>
			<label>
				Orientation
				<select
					bind:value={
						() => layout.props.orientation, (value) => layout.setProp('orientation', value)
					}
				>
					<option value="vertical">Vertical</option>
					<option value="horizontal">Horizontal</option>
				</select>
			</label>
			<label>
				Transition type
				<select
					bind:value={
						() => transitionType,
						(type) => {
							layout.setProp('transition', { ...transition, type });
							if (type === 'coverflow') layout.setProp('align', 'center');
						}
					}
				>
					<option value="slide">Slide</option>
					<option value="fade">Fade</option>
					<option value="coverflow">Coverflow</option>
					<option value="focus">Focus</option>
					<option value="cards">Cards</option>
				</select>
			</label>
			<label>
				Alignment
				<select
					disabled={transitionType === 'cards' || transitionType === 'fade'}
					bind:value={() => layout.props.align, (value) => layout.setProp('align', value)}
				>
					<option value="start">Start</option>
					<option value="center">Center</option>
					<option value="end">End</option>
				</select>
			</label>
			<label>
				Direction
				<select bind:value={() => layout.props.dir ?? 'ltr', (dir) => layout.setProp('dir', dir)}>
					<option value="auto">Automatic</option>
					<option value="ltr">Left to right</option>
					<option value="rtl">Right to left</option>
				</select>
			</label>
		</fieldset>
	</section>
</div>

<style>
	:global([data-page-pathname='vertical']) {
		img {
			width: 100%;
			height: 20rem;
			object-fit: cover;
			border-radius: 1rem;
		}

		span {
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

		:global(.ssc-slide[data-is-current='true']) span {
			background-color: var(--ssc-indigo-600);
			color: var(--ssc-white-rich);
		}

		.ssc-navigation {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 1rem;
			margin-block-start: 1.25rem;
		}

		:global(.ssc-root:has(.ssc-track[data-orientation='vertical'])) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 1rem;

			.ssc-navigation {
				flex-direction: column;
				margin-block-start: 0;
			}
		}

		:global(.ssc-track[data-orientation='vertical']) {
			height: clamp(20rem, 65svh, 36rem);

			img {
				height: 100%;
			}
		}

		:global(.ssc-track[data-transition='cards'][data-orientation='vertical']) {
			max-height: 22rem;
			margin-inline: auto;
			overflow: visible;

			& img {
				width: auto;
				height: 100%;
				aspect-ratio: 7 / 5;
			}
		}

		:global(.ssc-track[data-transition='cards'][data-orientation='horizontal']) {
			max-width: 22rem;
			margin-inline: auto;
			overflow: visible;

			& img {
				width: 100%;
				height: auto;
				aspect-ratio: 5 / 7;
			}
		}

		.preview :global(.ssc-slide) {
			position: relative;
		}
	}
</style>
