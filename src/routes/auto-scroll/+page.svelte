<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { wheel } from '#lib/modules/index.js';
	import AutoplayButton from '#lib/fixtures/AutoplayButton.svelte';
	import { defaultSlides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';
	import '../playground.css';

	const layout = getLayoutState();
	const modules = [wheel()];
	let api = $state.raw<Carousel.API | null>(null);

	const autoplay = $derived(layout.props.autoplay);
	const progress = $derived(api?.track.progress ?? 0);
	const options = $derived(
		typeof autoplay === 'object' && autoplay.mode === 'continuous' ? autoplay : null
	);
</script>

<svelte:head>
	<title>Auto scroll — Svelte Sliding Carousel</title>
</svelte:head>

<div class="playground">
	<div class="preview">
		<Carousel.Root {...layout.props} {modules} bind:api>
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
				aria-label="Carousel progress"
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
		</Carousel.Root>
		<p>
			Drag or use the arrows to snap to a photo. Scrolling resumes once the track settles and any
			pauses clear.
		</p>
	</div>
	<section>
		<h1>Auto scroll</h1>
		{#if options}
			<fieldset>
				<label>
					Speed <b>{options.speed ?? 40} px/s</b>
					<input
						type="range"
						min="10"
						max="300"
						step="10"
						aria-label="Speed"
						bind:value={
							() => options?.speed ?? 40,
							(speed) => layout.setProp('autoplay', { ...options, mode: 'continuous', speed })
						}
					/>
				</label>
				<label>
					Direction
					<select
						bind:value={
							() => options?.direction ?? 'forward',
							(direction) =>
								layout.setProp('autoplay', { ...options, mode: 'continuous', direction })
						}
					>
						<option value="forward">Forward</option>
						<option value="backward">Backward</option>
					</select>
				</label>
				<label>
					Pause on hover
					<input
						type="checkbox"
						bind:checked={
							() => options?.pauseOnHover ?? true,
							(pauseOnHover) =>
								layout.setProp('autoplay', { ...options, mode: 'continuous', pauseOnHover })
						}
					/>
				</label>
				<label>
					Loop
					<input
						type="checkbox"
						bind:checked={() => layout.props.loop === true, (loop) => layout.setProp('loop', loop)}
					/>
				</label>
			</fieldset>
		{/if}
	</section>
</div>

<style>
	:global([data-page-pathname='auto-scroll']) {
		img {
			width: 100%;
			aspect-ratio: 3 / 4;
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

			@media (forced-colors: active) {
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
