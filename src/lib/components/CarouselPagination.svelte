<!--
@component
## <Carousel.Pagination>
Shows a dot for each navigable page within `<Carousel.Root>`. Select a page with a pointer, the arrow keys along the carousel axis, Home or End.

### Props
- `ref`: reference to the pagination list (HTMLUListElement). `[$bindable]` Default: `null`.
- `maxDots`: maximum number of visible dots (positive integer). The current page stays visible.
- `dot`: optional snippet that renders a `<Carousel.PaginationDot>` for each visible page.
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
	import CarouselPaginationDot from './CarouselPaginationDot.svelte';
	import {
		createPaginationPages,
		getCarouselState,
		setCarouselPaginationState,
	} from '#lib/states/index.js';
	import type { CarouselPaginationProps } from '#lib/types/props.js';
	import {
		getAccessibleTextAttributes,
		dispatch,
		getClickDeviceType,
		getDotEdgeDepth,
		getDotRange,
	} from '#lib/utils/index.js';

	let {
		ref = $bindable(null),
		maxDots,
		dot,
		...restProps
	}: CarouselPaginationProps & { class?: string } = $props();

	const { root, slides, pages, motion, navigation } = getCarouselState();

	const isVertical = $derived(root.isVertical);
	const pageCount = $derived(pages.count);
	const { start, end } = $derived(
		getDotRange(pageCount, slides.current.index, maxDots, motion.direction)
	);
	const isCapped = $derived(end - start < pageCount);
	const classes = $derived([
		'ssc-pagination',
		{ 'ssc-pagination--capped': isCapped, 'ssc-pagination--vertical': isVertical },
		restProps.class,
	]);
	const items = $derived(slides.elements.slice(start, end));
	const { registerPage, getPage } = createPaginationPages();
	let focusedId = $state<string | null>(null);
	const tabStopId = $derived(focusedId ?? slides.current.element?.id);

	setCarouselPaginationState({
		getPage,
		get tabStopId() {
			return tabStopId;
		},
		setFocusedId(id) {
			focusedId = id;
		},
		getEdgeDepth: (index) => getDotEdgeDepth(index, start, end, pageCount),
		dotDuration,
		handleClick,
		handleKeyDown,
	});

	function handleClick(e: MouseEvent, target: number) {
		navigation.goTo(target);
		dispatch(ref!, 'snapstart', { deviceType: getClickDeviceType(e) });
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

		const currentSlideIndex = slides.current.index;
		const lastNavigableIndex = navigation.lastNavigableIndex;
		const isRTL = root.isRTL;
		if (e.key === (isVertical ? 'ArrowUp' : isRTL ? 'ArrowRight' : 'ArrowLeft'))
			navigation.goToPrev();
		else if (e.key === (isVertical ? 'ArrowDown' : isRTL ? 'ArrowLeft' : 'ArrowRight'))
			navigation.goToNext();
		else if (e.key === 'Home') navigation.goTo(0);
		else if (e.key === 'End') navigation.goTo(lastNavigableIndex);
		else return;

		e.preventDefault();
		if (currentSlideIndex === slides.current.index) return;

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
			motion.state === 'idle' ||
			matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			return 0;
		}

		// Keep short rows responsive when several pages pass during one track transition.
		return Math.max(
			0,
			Math.min(motion.transitionOverride?.duration ?? root.props.transition?.duration ?? 0, 240)
		);
	}
</script>

<ul
	bind:this={ref}
	class={classes}
	aria-orientation={isVertical && items.length > 2 ? 'vertical' : undefined}
	role={items.length > 2 ? 'toolbar' : 'group'}
	tabindex="-1"
	{...getAccessibleTextAttributes(restProps, 'Choose a slide')}
>
	{#each items as { id }, offset (id)}
		{const index = $derived(start + offset)}
		{const isCurrent = $derived(index === slides.current.index)}
		{const page = $derived({ id, index, isCurrent, pageCount, slideCount: slides.count })}
		<li
			{@attach (item) => registerPage(item, () => page)}
			style:grid-column={isCapped ? (isVertical ? 1 : offset + 1) : undefined}
			style:grid-row={isCapped ? (isVertical ? offset + 1 : 1) : undefined}
			role="presentation"
			animate:flip={{ duration: dotDuration() }}
		>
			{#if dot}
				{@render dot(page)}
			{:else}
				<CarouselPaginationDot />
			{/if}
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

	.ssc-pagination--vertical {
		flex-direction: column;
	}

	/* Share slots with outgoing dots so interrupted transitions never expand the list. */
	.ssc-pagination--capped {
		display: grid;
		grid-auto-columns: max-content;
		grid-auto-rows: max-content;
	}

	.ssc-pagination--capped > li {
		&:has(> :global(button[inert])) {
			pointer-events: none;
		}
	}
</style>
