<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { resolveDragOptions } from '#lib/utils/index.js';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const slides = defaultSlides.slice(0, 5);
	const presets = [
		{
			name: 'Default',
			options: resolveDragOptions(),
			tip: 'Drag slowly past halfway, then try a short, fast flick.',
		},
		{
			name: 'Quick flicks',
			options: resolveDragOptions({
				startThreshold: 1,
				snapThreshold: 0.25,
				velocitySensitivity: 3,
				updateCurrentSlideIndex: 'drag',
			}),
			tip: 'Flick gently to advance. Drag slowly and watch the dots change before you let go.',
		},
		{
			name: 'Distance only',
			options: resolveDragOptions({
				velocitySensitivity: 0,
				snapThreshold: 0.65,
				updateCurrentSlideIndex: 'drag',
			}),
			tip: 'Try a fast flick, then drag 65% of the way across. Only distance counts.',
		},
		{
			name: 'Hard stops',
			options: resolveDragOptions({ maxOverdrag: 0 }),
			tip: 'Pull the first slide to the right. The track stops at the edge.',
		},
		{
			name: 'Elastic edges',
			options: resolveDragOptions({ maxOverdrag: 360 }),
			tip: 'Pull the first slide to the right and let go to see it spring back.',
		},
	];

	const sliders = [
		{ key: 'startThreshold', label: 'Start threshold', max: 48, step: 1, unit: 'px' },
		{ key: 'snapThreshold', label: 'Snap threshold', max: 1, step: 0.05, unit: '%' },
		{ key: 'maxOverdrag', label: 'Edge stretch', max: 400, step: 10, unit: 'px' },
		{ key: 'velocitySensitivity', label: 'Velocity sensitivity', max: 4, step: 0.1, unit: '×' },
	] as const;

	const enabled = $derived(layout.props.draggable !== false);
	let previous = $state(resolveDragOptions());
	const options = $derived(enabled ? resolveDragOptions(layout.props.draggable) : previous);
	const preset = $derived(
		presets.find(
			({ options: values }) =>
				values.updateCurrentSlideIndex === options.updateCurrentSlideIndex &&
				sliders.every(({ key }) => values[key] === options[key])
		)
	);

	function toggleDrag() {
		if (enabled) previous = options;
		layout.setProp('draggable', enabled ? false : previous);
	}
</script>

<svelte:head>
	<title>Draggable — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props}>
			<Carousel.Track>
				{#each slides as { id, imgSrc, alt }, index (id)}
					<Carousel.Slide {id} {index}>
						<img src={imgSrc} {alt} draggable="false" />
					</Carousel.Slide>
				{/each}
			</Carousel.Track>
			<Carousel.ButtonPrev />
			<Carousel.ButtonNext />
			<Carousel.Pagination />
		</Carousel.Root>
		<p aria-live="polite">
			{#if !enabled}
				Dragging is off. Try the arrows or pagination dots.
			{:else if layout.props.loop === true}
				Drag across the last slide to loop. Turn off looping to test edge stretch.
			{:else}
				{preset?.tip ??
					'Try a slow drag and a quick flick. Pull past either end to test edge stretch.'}
			{/if}
		</p>
	</div>

	<section>
		<header>
			<h1>Draggable</h1>
			<label><input type="checkbox" checked={enabled} onchange={toggleDrag} /> Enabled</label>
		</header>
		<fieldset disabled={!enabled}>
			<label>
				Preset
				<select
					value={preset?.name ?? ''}
					onchange={(event) => {
						const selected = presets.find(({ name }) => name === event.currentTarget.value);
						if (selected) layout.setProp('draggable', selected.options);
					}}
				>
					<option value="" disabled>Custom</option>
					{#each presets as { name } (name)}
						<option>{name}</option>
					{/each}
				</select>
			</label>
			{#each sliders as { key, label, max, step, unit } (key)}
				{const display = $derived(
					`${unit === '%' ? Math.round(options[key] * 100) : options[key]}${unit}`
				)}
				<label>
					{label}
					<b>{display}</b>
					<input
						type="range"
						name={key}
						min="0"
						{max}
						{step}
						value={options[key]}
						aria-label={label}
						aria-valuetext={display}
						oninput={(event) =>
							layout.setProp('draggable', { ...options, [key]: event.currentTarget.valueAsNumber })}
					/>
				</label>
			{/each}
			<label>
				Current slide
				<select
					value={options.updateCurrentSlideIndex}
					onchange={(event) =>
						layout.setProp('draggable', {
							...options,
							updateCurrentSlideIndex: event.currentTarget.value === 'drag' ? 'drag' : 'release',
						})}
				>
					<option value="release">On release</option>
					<option value="drag">While dragging</option>
				</select>
			</label>
		</fieldset>
	</section>
</div>

<style>
	:global([data-page-pathname='draggable']) {
		.preview :global(.ssc-root)::after {
			content: attr(data-motion-state);
			position: absolute;
			top: 1rem;
			left: 1rem;
			padding: 0.375rem 0.75rem;
			border-radius: 0.375rem;
			font:
				0.875rem 'JetBrains Mono',
				monospace;
			color: white;
			background: rgb(0 0 0 / 65%);
			pointer-events: none;
		}

		img {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		:global(.ssc-pagination) {
			justify-content: center;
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
