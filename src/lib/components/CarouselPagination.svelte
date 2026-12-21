<!--
@component
## <Carousel.Pagination>
Shows the current position within `<Carousel.Root>`. Dots and thumbnails also let users navigate with a pointer, the left and right arrow keys, Home or End.

### Props
- `ref`: reference to the pagination element (HTMLUListElement for dots and thumbnails, HTMLDivElement for progress and counter). `[$bindable]` Default: `null`.
- `mode`: displays page buttons (`dots`), slide buttons (`thumbnails`), a page progress bar (`progress`) or a slide counter (`counter`). Default: `dots`.
- `maxDots`: maximum number of visible dots (positive integer). The active page stays visible. Only available in `dots` mode. Default: all pages.
- `thumbnail`: snippet rendered inside each thumbnail button. Receives the zero-based slide index and whether the slide is active. Only available in `thumbnails` mode. Default: the slide number.
- `separator`: text between the current slide number and the total. Only available in `counter` mode. Default: `/` with a space on either side.

### Usage
```svelte
	<Carousel.Pagination mode="thumbnails">
		{#snippet thumbnail(index, isActive)}
			<img src={slides[index].imgSrc} alt="" class:active={isActive} />
		{/snippet}
	</Carousel.Pagination>
```
-->

<script lang="ts">
	import { tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselPaginationProps } from '$lib/types/props.js';
	import { dispatch, getClickDeviceType, getDotEdgeDepth, getDotRange } from '$lib/utils/index.js';

	let {
		ref = $bindable(null),
		mode = 'dots',
		maxDots,
		thumbnail,
		separator = '/',
		...restProps
	}: CarouselPaginationProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-pagination', restProps.class]);
	const slideCount = $derived(rootState.slides.length);
	const pageCount = $derived(slideCount ? rootState.lastNavigableIndex + 1 : 0);
	const currentPage = $derived(Math.min(rootState.activeIndex + 1, pageCount));
	const isThumbnails = $derived(mode === 'thumbnails');
	const { start, end } = $derived(
		isThumbnails
			? { start: 0, end: slideCount }
			: getDotRange(pageCount, rootState.activeIndex, maxDots, rootState.navigationDirection)
	);
	const isCapped = $derived(mode === 'dots' && end - start < pageCount);
	const items = $derived(rootState.slides.slice(start, end));
	let focusedId = $state<string | null>(null);
	const tabStopId = $derived(focusedId ?? rootState.slides[rootState.activeIndex]?.id);

	function handleClick(e: MouseEvent, target: number) {
		if (target === rootState.activeIndex) return;
		rootState.goTo(target);
		dispatch(ref!, 'snapstart', { deviceType: getClickDeviceType(e) });
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

		const { activeIndex, lastNavigableIndex, isRTL } = rootState;
		if (e.key === (isRTL ? 'ArrowRight' : 'ArrowLeft')) rootState.goToPrev();
		else if (e.key === (isRTL ? 'ArrowLeft' : 'ArrowRight')) rootState.goToNext();
		else if (e.key === 'Home') rootState.goTo(0);
		else if (e.key === 'End') rootState.goTo(lastNavigableIndex);
		else return;

		e.preventDefault();
		if (activeIndex === rootState.activeIndex) return;
		dispatch(ref!, 'snapstart', { deviceType: 'keyboard' });
		focusActiveButton();
	}

	async function focusActiveButton() {
		// A capped row may need to render the new dot while the old one transitions out.
		focusedId = null;
		await tick();
		if (document.activeElement !== document.body && !ref?.contains(document.activeElement)) return;
		ref?.querySelector<HTMLButtonElement>('button[aria-current]:not([inert])')?.focus();
	}

	// Resizing the track or removing slides can also remove the focused button.
	$effect(() => {
		if (focusedId === null || items.some(({ id }) => id === focusedId)) return;
		focusActiveButton();
	});

	function dotDuration() {
		if (
			!isCapped ||
			rootState.motionState === 'idle' ||
			matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			return 0;
		}

		// Keep short rows responsive when several pages pass during one track transition.
		return Math.max(
			0,
			Math.min(
				rootState.transitionOverride?.duration ?? rootState.props.transition?.duration ?? 0,
				240
			)
		);
	}

	$effect(() => {
		if (!isThumbnails || !ref || !slideCount) return;
		void rootState.isRTL;
		const strip = ref;
		const active = strip.children[rootState.activeIndex];
		if (!(active instanceof HTMLElement)) return;

		// Scroll only the strip, so autoplay never moves the surrounding page.
		const observer = new ResizeObserver(() => {
			const start = active.offsetLeft;
			const end = start + active.offsetWidth - strip.clientWidth;
			// Always retarget an in-flight scroll, even if the new item is already visible.
			strip.scrollTo({ left: Math.min(start, Math.max(strip.scrollLeft, end)) });
		});
		observer.observe(strip);
		observer.observe(active);
		return () => observer.disconnect();
	});
</script>

{#if mode === 'dots' || isThumbnails}
	<ul
		bind:this={ref}
		class={classes}
		class:ssc-pagination--capped={isCapped}
		data-mode={mode}
		role={items.length > 2 ? 'toolbar' : 'group'}
		tabindex="-1"
		aria-label="Choose a slide"
	>
		{#each items as { id }, offset (id)}
			{@const index = start + offset}
			{@const target = Math.min(index, rootState.lastNavigableIndex)}
			{@const isActive = index === rootState.activeIndex}
			<li
				style:grid-column={isCapped ? offset + 1 : undefined}
				role="presentation"
				animate:flip={{ duration: dotDuration() }}
			>
				<button
					type="button"
					class={isThumbnails ? 'ssc-pagination__thumbnail' : 'ssc-pagination__dot'}
					data-is-active={isActive}
					data-edge-depth={isThumbnails ? undefined : getDotEdgeDepth(index, start, end, pageCount)}
					tabindex={id === tabStopId ? 0 : -1}
					aria-current={isActive ? 'true' : undefined}
					aria-disabled={target === rootState.activeIndex}
					aria-label="Go to slide {index + 1}"
					onclick={(e) => handleClick(e, target)}
					onkeydown={handleKeyDown}
					onfocus={() => (focusedId = id)}
					onblur={(e) => {
						if (!e.currentTarget.inert) focusedId = null;
					}}
					transition:scale={{ duration: dotDuration() }}
				>
					{#if isThumbnails}
						{#if thumbnail}
							{@render thumbnail(index, isActive)}
						{:else}
							{index + 1}
						{/if}
					{/if}
				</button>
			</li>
		{/each}
	</ul>
{:else if mode === 'counter' && slideCount}
	<div bind:this={ref} class={classes} data-mode={mode} role="group" aria-label="Slide counter">
		{rootState.activeIndex + 1}
		{separator}
		{slideCount}
	</div>
{:else if pageCount}
	<div
		bind:this={ref}
		class={classes}
		data-mode={mode}
		role="progressbar"
		aria-label="Carousel progress"
		aria-valuemin="0"
		aria-valuenow={currentPage}
		aria-valuemax={pageCount}
		aria-valuetext="Page {currentPage} of {pageCount}"
	>
		<div
			class="ssc-pagination__fill"
			style:scale={rootState.isRTL ? '-1 1' : undefined}
			style:transform="translate3d({(currentPage / pageCount - 1) * 100}%, 0, 0)"
		></div>
	</div>
{/if}

<style>
	.ssc-pagination[data-mode='dots'],
	.ssc-pagination[data-mode='thumbnails'] {
		display: flex;
		list-style-type: none;
		padding-inline-start: 0;
		margin-inline-start: 0;
	}

	/* Share slots with outgoing dots so interrupted transitions never widen the row. */
	.ssc-pagination--capped[data-mode='dots'] {
		display: grid;
		grid-auto-columns: max-content;
	}

	.ssc-pagination--capped > li {
		grid-row: 1;

		&:has(> :global(button[inert])) {
			pointer-events: none;
		}
	}

	.ssc-pagination[data-mode='thumbnails'] {
		min-width: 0;
		position: relative;
		overflow-x: auto;

		& > li {
			flex: none;
		}
	}

	.ssc-pagination[data-mode='progress'] {
		width: 100%;
		min-width: 0;
		height: 0.5rem;
		overflow: hidden;
	}

	.ssc-pagination__fill {
		width: 100%;
		height: 100%;
		background-color: currentColor;
	}

	@media (prefers-reduced-motion: no-preference) {
		.ssc-pagination[data-mode='thumbnails'] {
			scroll-behavior: smooth;
		}

		.ssc-pagination__fill {
			transition: transform var(--ssc-transition-duration) var(--ssc-transition-easing);
		}
	}

	.ssc-pagination__dot {
		min-width: 0.75rem;
		min-height: 0.75rem;
		padding: 0;
	}
</style>
