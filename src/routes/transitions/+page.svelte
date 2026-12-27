<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const transition = $derived(layout.props.transition);
	const transitionType = $derived(transition?.type ?? 'slide');
	const descriptions = {
		slide: 'The whole row moves together. Change the number of slides in view to compare layouts.',
		fade: 'Choose a distant dot to crossfade directly between two photos.',
		coverflow: 'Drag slowly to see the cards turn toward you as they reach the center.',
		cards: 'Swipe in either direction to bring a neighboring card to the front.',
	};
</script>

<svelte:head>
	<title>Transitions — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props} aria-label="Photo gallery">
			<Carousel.Track>
				{#each defaultSlides as { id, imgSrc, alt }, index (id)}
					<Carousel.Slide {id} {index}>
						<img src={imgSrc} {alt} />
					</Carousel.Slide>
				{/each}
			</Carousel.Track>
			<div class="ssc-navigation">
				<Carousel.ButtonPrev />
				<Carousel.Pagination maxDots={5} />
				<Carousel.ButtonNext />
			</div>
		</Carousel.Root>
		<p>{descriptions[transitionType]}</p>
	</div>
	<section>
		<h1>Transitions</h1>
		<fieldset>
			<label>
				Transition type
				<select
					bind:value={
						() => transitionType, (type) => layout.setProp('transition', { ...transition, type })
					}
				>
					<option value="slide">Slide</option>
					<option value="fade">Fade</option>
					<option value="coverflow">Coverflow</option>
					<option value="cards">Cards</option>
				</select>
			</label>
			<label>
				Duration <b>{transition?.duration ?? 520}ms</b>
				<input
					type="range"
					min="0"
					max="2000"
					step="50"
					aria-label="Duration"
					bind:value={
						() => transition?.duration ?? 520,
						(duration) => layout.setProp('transition', { ...transition, duration })
					}
				/>
			</label>
			<label>
				Slides per view
				<select
					disabled={transitionType === 'cards' || transitionType === 'fade'}
					bind:value={
						() =>
							transitionType === 'cards' || transitionType === 'fade'
								? 1
								: layout.props.slidesPerView,
						(value) => layout.setProp('slidesPerView', value)
					}
				>
					<option value={1}>1</option>
					<option value={2}>2</option>
					<option value={3}>3</option>
					<option value={4}>4</option>
					<option value={5}>5</option>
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
	:global([data-page-pathname='transitions']) {
		img {
			width: 100%;
			height: 64cqw;
			object-fit: cover;
			border-radius: 1rem;
		}

		.preview :global(.ssc-track) {
			container-type: inline-size;
		}

		:global(.ssc-track[data-transition='cards']) {
			max-width: 22rem;
			margin-inline: auto;
			overflow: visible;

			& img {
				width: 100%;
				height: auto;
				aspect-ratio: 5 / 7;
			}
		}

		.ssc-navigation {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 1rem;
			margin-block-start: 1.25rem;
		}
	}
</style>
