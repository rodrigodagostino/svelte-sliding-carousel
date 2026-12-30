<script lang="ts">
	import { tick } from 'svelte';
	import { Carousel } from '#lib/index.js';
	import { autoplay } from '#lib/modules/index.js';
	import AutoplayButton from '#lib/fixtures/AutoplayButton.svelte';
	import { defaultSlides as slides } from '../fixtures.js';
	import { getLayoutState } from '../states.svelte.js';
	import '#lib/styles.css';

	const layoutState = getLayoutState();
	const playback = autoplay();
	let api = $state.raw<Carousel.API | null>(null);
	let thumbnails: HTMLUListElement;
	let focusedIndex = $state<number | null>(null);

	async function handleKeyDown(event: KeyboardEvent) {
		if (
			!api ||
			event.defaultPrevented ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey
		)
			return;

		let moved: boolean;
		if (event.key === (api.root.isRTL ? 'ArrowRight' : 'ArrowLeft'))
			moved = api.navigation.goToPrev();
		else if (event.key === (api.root.isRTL ? 'ArrowLeft' : 'ArrowRight'))
			moved = api.navigation.goToNext();
		else if (event.key === 'Home') moved = api.navigation.goToFirst();
		else if (event.key === 'End') moved = api.navigation.goToLast();
		else return;

		event.preventDefault();
		if (!moved) return;
		await tick();
		thumbnails.querySelector<HTMLButtonElement>('button[aria-current]')?.focus();
	}

	$effect(() => {
		if (!api?.root.isReady) return;
		// Recalculate offsets when the reading direction changes.
		void api.root.isRTL;
		const strip = thumbnails;
		const current = strip.children[api.slides.current.index];
		if (!(current instanceof HTMLElement)) return;

		// Scroll only the strip, so autoplay never moves the surrounding page.
		const observer = new ResizeObserver(() => {
			const start = current.offsetLeft;
			const end = start + current.offsetWidth - strip.clientWidth;
			// Always retarget an in-flight scroll, even if the new item is already visible.
			strip.scrollTo({ left: Math.min(start, Math.max(strip.scrollLeft, end)) });
		});
		observer.observe(strip);
		observer.observe(current);
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	<title>With thumbnails — Svelte Sliding Carousel</title>
</svelte:head>

<Carousel.Root {...layoutState.props} modules={[playback]} bind:api>
	<AutoplayButton {api} {playback} />
	<Carousel.Track>
		{#each slides as { id, imgSrc, alt }, index (id)}
			<Carousel.Slide {id} {index}>
				<img class="slide-image" src={imgSrc} {alt} />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<div class="ssc-navigation">
		<ul
			bind:this={thumbnails}
			class="ssc-pagination-thumbnails"
			role={slides.length > 2 ? 'toolbar' : 'group'}
			tabindex="-1"
			aria-label="Choose a slide"
		>
			{#each slides as { id, imgSrc }, index (id)}
				{const isCurrent = $derived(index === api?.slides.current.index)}
				<li role="presentation">
					<button
						type="button"
						class="ssc-pagination-thumbnail"
						data-is-current={isCurrent}
						tabindex={index === (focusedIndex ?? api?.slides.current.index) ? 0 : -1}
						aria-current={isCurrent ? 'true' : undefined}
						aria-disabled={!api?.navigation.canGoTo(index)}
						aria-label="Go to slide {index + 1}"
						onclick={() => api?.navigation.goTo(index)}
						onkeydown={handleKeyDown}
						onfocus={() => (focusedIndex = index)}
						onblur={() => (focusedIndex = null)}
					>
						<img src={imgSrc} alt="" />
					</button>
				</li>
			{/each}
		</ul>
		<Carousel.ButtonFirst />
		<Carousel.ButtonPrev />
		<Carousel.ButtonNext />
		<Carousel.ButtonLast />
	</div>
</Carousel.Root>

<style>
	:global([data-page-pathname='with-thumbnails']) {
		:global(.ssc-root) {
			width: 100%;
			max-width: 50rem;
			margin-inline: auto;
		}

		.slide-image {
			width: 100%;
			aspect-ratio: 16 / 9;
			object-fit: cover;
		}

		.ssc-navigation {
			display: flex;
			flex-wrap: wrap;
			justify-content: center;
			align-items: center;
			gap: 0.5rem;
			margin-top: 1rem;
		}

		.ssc-pagination-thumbnails {
			display: flex;
			list-style-type: none;
			min-width: 0;
			position: relative;
			overflow-x: auto;

			gap: 0.5rem;
			justify-content: flex-start;
			justify-content: safe center;
			--border-radius: 0.625rem;
			--outline-width: 0.125rem;
			--outline-offset: 0.125rem;
			--outline-space: calc(var(--outline-width) + var(--outline-offset));
			padding: var(--outline-space);
			margin: calc(-1 * var(--outline-space));
			border-radius: calc(var(--border-radius) + var(--outline-space));
			outline-offset: calc(-1 * var(--outline-width));
			scroll-snap-type: x mandatory;

			& > li {
				flex: none;
			}

			@media (prefers-reduced-motion: no-preference) {
				scroll-behavior: smooth;
			}

			&:focus-visible {
				outline: 0.125rem solid var(--ssc-gray-800);
			}
		}

		.ssc-pagination-thumbnail {
			display: block;
			width: 5rem;
			aspect-ratio: 1;
			padding: 0;
			border: none;
			background: transparent;
			border-radius: var(--border-radius);
			outline: var(--outline-width) solid transparent;
			outline-offset: 0.125rem;
			scroll-margin-inline: 1rem;
			scroll-snap-align: start;
			position: relative;
			overflow: hidden;
			cursor: pointer;

			&:focus-visible {
				outline: var(--outline-width) solid var(--ssc-gray-800);
			}

			&::after {
				content: '';
				position: absolute;
				inset: 0;
				border-radius: 0.625rem;
				transition: box-shadow 240ms;
				z-index: 1;
			}

			&[data-is-current='true']::after {
				box-shadow: inset 0 0 0 3px var(--ssc-indigo-500);
			}

			& img {
				display: block;
				width: 100%;
				height: 100%;
				object-fit: cover;
				border-radius: 0.375rem;
			}
		}

		@media (min-width: 24rem) {
			.ssc-navigation {
				flex-wrap: nowrap;
				justify-content: space-between;
			}

			.ssc-pagination-thumbnails {
				margin-inline-end: 1rem;
			}

			:global(.ssc-button-first) {
				margin-inline-start: auto;
			}
		}
	}
</style>
