<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import TransitionControls from '../TransitionControls.svelte';
	import { flip } from './flip.js';
	import { wave } from './wave.js';
	import { zoom } from './zoom.js';
	import flipSource from './flip.ts?raw';
	import waveSource from './wave.ts?raw';
	import zoomSource from './zoom.ts?raw';
	import '#lib/styles.css';
	import '../playground.css';

	const transitions = { zoom, wave, flip };
	type CustomTransitionType = keyof typeof transitions;

	function getTransitionType(type?: string) {
		return type === 'wave' || type === 'flip' ? type : 'zoom';
	}

	const layout = getLayoutState({
		transition: (options) => transitions[getTransitionType(options?.type)](options),
	});
	const transition = $derived(layout.transition);
	const transitionType = $derived(getTransitionType(transition?.type));
	const previousOptions: Partial<Record<CustomTransitionType, typeof transition>> = {};
	const sliders = {
		zoom: [{ key: 'scale', label: 'Scale', min: 0.5, max: 1, step: 0.01, unit: '×', value: 0.8 }],
		wave: [
			{ key: 'offset', label: 'Wave height', min: 0, max: 25, step: 1, unit: '%', value: 18 },
			{ key: 'rotate', label: 'Tilt', min: 0, max: 12, step: 1, unit: '°', value: 8 },
		],
		flip: [
			{
				key: 'perspective',
				label: 'Perspective',
				min: 600,
				max: 2400,
				step: 50,
				unit: 'px',
				value: 1200,
			},
		],
	} as const;
	const descriptions = {
		zoom: 'Drag slowly to see the next photo grow and fade into view.',
		wave: 'Drag the row to lift each photo as it passes through the center.',
		flip: 'Drag halfway to turn the photo over and reveal the next one.',
	};
	const sources = { zoom: zoomSource, wave: waveSource, flip: flipSource };
	const source = $derived(
		sources[transitionType].replace(
			'#lib/transitions/index.js',
			'@rodrigodagostino/svelte-sliding-carousel/transitions'
		)
	);

	function setTransitionType(type: CustomTransitionType) {
		previousOptions[transitionType] = transition;
		const { duration, easing } = transition ?? {};
		layout.setProp('transition', { ...previousOptions[type], type, duration, easing });
	}
</script>

<svelte:head>
	<title>Custom transitions — Svelte Sliding Carousel</title>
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
		<h1>Custom transitions</h1>
		<fieldset>
			<label>
				Transition type
				<select bind:value={() => transitionType, setTransitionType}>
					<option value="zoom">Zoom</option>
					<option value="wave">Wave</option>
					<option value="flip">Flip</option>
				</select>
			</label>
			<TransitionControls {layout} sliders={sliders[transitionType]} />
		</fieldset>
	</section>
	<details>
		<summary>View {transitionType}.ts</summary>
		<pre><code>{source}</code></pre>
	</details>
</div>

<style>
	:global([data-page-pathname='custom-transitions']) {
		.preview :global(.ssc-track) {
			container-type: inline-size;
		}

		img {
			width: 100%;
			height: 64cqw;
			object-fit: cover;
			border-radius: 1rem;
		}

		:global(.ssc-track[data-transition='wave']) img {
			/* Leave room for the outer corners at maximum tilt. */
			width: 77%;
			height: 40cqw;
			margin: 12cqw auto;
		}

		.ssc-navigation {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 1rem;
			margin-block-start: 1.25rem;
		}

		details {
			grid-column: 1 / -1;
			min-width: 0;
		}

		summary {
			color: var(--ssc-indigo-600);
			cursor: pointer;
		}

		pre {
			margin-top: 1rem;
			padding: 1.25rem;
			background: var(--ssc-gray-900);
			color: var(--ssc-white-rich);
			border-radius: 0.25rem;
			tab-size: 2;
			white-space: pre-wrap;
			overflow-wrap: anywhere;
		}

		code {
			font:
				0.875rem/1.6 'JetBrains Mono',
				monospace;
			background: transparent;
		}
	}
</style>
