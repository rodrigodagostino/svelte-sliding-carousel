<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState, type DemoTransitionType } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const transition = $derived(layout.transition);
	const transitionType = $derived(layout.builtInTransitionType);
	const previousOptions: Partial<Record<DemoTransitionType, typeof transition>> = {};
	const easings = ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'];
	const sliders = {
		slide: [],
		fade: [],
		coverflow: [
			{ key: 'rotate', label: 'Rotation', min: 0, max: 90, step: 1, unit: '°', value: 45 },
			{ key: 'depth', label: 'Depth', min: 0, max: 400, step: 10, unit: 'px', value: 140 },
			{ key: 'stretch', label: 'Stretch', min: 0, max: 50, step: 1, unit: '%', value: 18 },
			{
				key: 'perspective',
				label: 'Perspective',
				min: 400,
				max: 2400,
				step: 50,
				unit: 'px',
				value: 1200,
			},
		],
		cards: [
			{ key: 'rotate', label: 'Rotation', min: 0, max: 15, step: 1, unit: '°', value: 2 },
			{ key: 'offset', label: 'Offset', min: 0, max: 20, step: 1, unit: '%', value: 6 },
			{ key: 'spread', label: 'Spread', min: 0, max: 50, step: 1, unit: '%', value: 28 },
			{
				key: 'spreadRotate',
				label: 'Spread rotation',
				min: 0,
				max: 30,
				step: 1,
				unit: '°',
				value: 6,
			},
			{ key: 'scale', label: 'Scale', min: 0.5, max: 1, step: 0.01, unit: '×', value: 0.84 },
			{
				key: 'scaleStep',
				label: 'Scale step',
				min: 0,
				max: 0.15,
				step: 0.005,
				unit: '×',
				value: 0.055,
			},
			{ key: 'limit', label: 'Stack limit', min: 1, max: 6, step: 1, unit: '', value: 3 },
		],
	} as const;
	const descriptions = {
		slide: 'The whole row moves together. Change the number of slides in view to compare layouts.',
		fade: 'Choose a distant dot to crossfade directly between two photos.',
		coverflow: 'Drag slowly to see the cards turn toward you as they reach the center.',
		cards: 'Drag slowly to see how far the cards spread as they trade places.',
	};

	function setTransitionType(type: DemoTransitionType) {
		previousOptions[transitionType] = transition;
		const { duration, easing } = transition ?? {};
		layout.setProp('transition', { ...previousOptions[type], type, duration, easing });
	}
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
				<select bind:value={() => transitionType, setTransitionType}>
					<option value="slide">Slide</option>
					<option value="fade">Fade</option>
					<option value="coverflow">Coverflow</option>
					<option value="cards">Cards</option>
				</select>
			</label>
			<label>
				Duration <b>{layout.props.transition.duration}ms</b>
				<input
					type="range"
					min="0"
					max="2000"
					step="10"
					aria-label="Duration"
					aria-valuetext={`${layout.props.transition.duration} milliseconds`}
					bind:value={
						() => layout.props.transition.duration,
						(duration) => layout.setProp('transition', { ...transition, duration })
					}
				/>
			</label>
			<label>
				Easing
				<select
					bind:value={
						() => transition?.easing ?? '',
						(easing) => layout.setProp('transition', { ...transition, easing: easing || undefined })
					}
				>
					<option value="">Default</option>
					{#each easings as easing (easing)}
						<option value={easing}>{easing}</option>
					{/each}
					{#if transition?.easing && !easings.includes(transition.easing)}
						<option value={transition.easing}>Custom</option>
					{/if}
				</select>
			</label>
			{#each sliders[transitionType] as { key, label, min, max, step, unit, value } (key)}
				{const display = $derived(`${transition?.[key] ?? value}${unit}`)}
				<label>
					{label}
					<b>{display}</b>
					<input
						type="range"
						{min}
						{max}
						{step}
						aria-label={label}
						aria-valuetext={display}
						bind:value={
							() => transition?.[key] ?? value,
							(next) => layout.setProp('transition', { ...transition, [key]: next })
						}
					/>
				</label>
			{/each}
			{#if transitionType === 'slide' || transitionType === 'coverflow'}
				<label>
					Slides per view
					<select
						bind:value={
							() => layout.props.slidesPerView, (value) => layout.setProp('slidesPerView', value)
						}
					>
						<option value={1}>1</option>
						<option value={2}>2</option>
						<option value={3}>3</option>
						<option value={4}>4</option>
						<option value={5}>5</option>
					</select>
				</label>
			{/if}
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
