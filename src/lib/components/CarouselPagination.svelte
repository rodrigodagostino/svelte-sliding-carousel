<!--
@component
## <Carousel.Pagination>
Shows a dot for each navigable page within `<Carousel.Root>`. Select a page with a pointer, the left and right arrow keys, Home or End.

### Props
- `ref`: reference to the pagination list (HTMLUListElement). `[$bindable]` Default: `null`.
- `maxDots`: maximum number of visible dots (positive integer). The current page stays visible.
- `aria-label`: accessible name of the pagination controls. Default: `Choose a slide`.
- `aria-labelledby`: IDs of elements providing the name. Takes precedence over `aria-label`.
- `aria-description`: supplementary plain-text description.
- `aria-describedby`: IDs of elements providing the description. Takes precedence over `aria-description`.

### Usage
```svelte
	<Carousel.Pagination maxDots={5} />
```
-->

<script lang="ts">
	import { tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import { getCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselPaginationProps } from '$lib/types/props.js';
	import {
		getAccessibleTextAttributes,
		dispatch,
		getClickDeviceType,
		getDotEdgeDepth,
		getDotRange,
	} from '$lib/utils/index.js';

	let {
		ref = $bindable(null),
		maxDots,
		...restProps
	}: CarouselPaginationProps & { class?: string } = $props();

	const rootState = getCarouselRootState();

	const classes = $derived(['ssc-pagination', restProps.class]);
	const pageCount = $derived(rootState.pageCount);
	const { start, end } = $derived(
		getDotRange(pageCount, rootState.currentSlideIndex, maxDots, rootState.direction)
	);
	const isCapped = $derived(end - start < pageCount);
	const items = $derived(rootState.slides.slice(start, end));
	let focusedId = $state<string | null>(null);
	const tabStopId = $derived(focusedId ?? rootState.currentSlide?.id);

	function handleClick(e: MouseEvent, target: number) {
		if (target === rootState.currentSlideIndex) return;
		rootState.goTo(target);
		dispatch(ref!, 'snapstart', { deviceType: getClickDeviceType(e) });
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

		const { currentSlideIndex, lastNavigableIndex, isRTL } = rootState;
		if (e.key === (isRTL ? 'ArrowRight' : 'ArrowLeft')) rootState.goToPrev();
		else if (e.key === (isRTL ? 'ArrowLeft' : 'ArrowRight')) rootState.goToNext();
		else if (e.key === 'Home') rootState.goTo(0);
		else if (e.key === 'End') rootState.goTo(lastNavigableIndex);
		else return;

		e.preventDefault();
		if (currentSlideIndex === rootState.currentSlideIndex) return;
		dispatch(ref!, 'snapstart', { deviceType: 'keyboard' });
		focusCurrentButton();
	}

	async function focusCurrentButton() {
		// A capped row may need to render the new dot while the old one transitions out.
		focusedId = null;
		await tick();
		if (document.activeElement !== document.body && !ref?.contains(document.activeElement)) return;
		ref?.querySelector<HTMLButtonElement>('button[aria-current]:not([inert])')?.focus();
	}

	// Resizing the track or removing slides can also remove the focused button.
	$effect(() => {
		if (focusedId === null || items.some(({ id }) => id === focusedId)) return;
		focusCurrentButton();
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
</script>

<ul
	bind:this={ref}
	class={classes}
	class:ssc-pagination--capped={isCapped}
	role={items.length > 2 ? 'toolbar' : 'group'}
	tabindex="-1"
	{...getAccessibleTextAttributes(restProps, 'Choose a slide')}
>
	{#each items as { id }, offset (id)}
		{@const index = start + offset}
		{@const isCurrent = index === rootState.currentSlideIndex}
		<li
			style:grid-column={isCapped ? offset + 1 : undefined}
			role="presentation"
			animate:flip={{ duration: dotDuration() }}
		>
			<button
				type="button"
				class="ssc-pagination__dot"
				data-is-current={isCurrent}
				data-edge-depth={getDotEdgeDepth(index, start, end, pageCount)}
				tabindex={id === tabStopId ? 0 : -1}
				aria-current={isCurrent ? 'true' : undefined}
				aria-disabled={isCurrent}
				aria-label="Go to slide {index + 1}"
				onclick={(e) => handleClick(e, index)}
				onkeydown={handleKeyDown}
				onfocus={() => (focusedId = id)}
				onblur={(e) => {
					if (!e.currentTarget.inert) focusedId = null;
				}}
				transition:scale={{ duration: dotDuration() }}
			></button>
		</li>
	{/each}
</ul>

<style>
	.ssc-pagination {
		display: flex;
		list-style-type: none;
		padding-inline-start: 0;
		margin-inline-start: 0;
	}

	/* Share slots with outgoing dots so interrupted transitions never widen the row. */
	.ssc-pagination--capped {
		display: grid;
		grid-auto-columns: max-content;
	}

	.ssc-pagination--capped > li {
		grid-row: 1;

		&:has(> :global(button[inert])) {
			pointer-events: none;
		}
	}

	.ssc-pagination__dot {
		min-width: 0.75rem;
		min-height: 0.75rem;
		padding: 0;
	}
</style>
