<script lang="ts">
	import { setCarouselRootState } from '$lib/states/carousel.svelte.js';
	import type { CarouselRootProps } from '$lib/types/index.js';

	let {
		ref = $bindable(null),
		loop = false,
		draggable = true,
		autoplay = false,
		slidesPerView = 1,
		align = 'start',
		gap,
		transition = undefined,
		children,
		...restProps
	}: CarouselRootProps & { class?: string } = $props();

	const rootState = setCarouselRootState();

	const _slidesPerView = $derived(
		slidesPerView === 'auto' ? 'auto' : Math.max(1, Math.floor(slidesPerView) || 1)
	);
	const _transition = $derived({
		duration: transition?.duration ?? 520,
		easing: transition?.easing ?? 'cubic-bezier(0.32, 0.72, 0, 1)',
	});

	$effect(() => {
		rootState.props = {
			ref,
			loop,
			draggable,
			autoplay: autoplay && {
				delay: 4000,
				pauseOnHover: true,
				pauseOnFocus: true,
				pauseOnVisibilityChange: true,
				stopOnLastSlide: false,
				...(autoplay === true ? {} : autoplay),
			},
			slidesPerView: _slidesPerView,
			align,
			gap,
			transition: _transition,
		};
	});

	$effect(() => {
		if (autoplay) rootState.isStopped = false;
	});

	$effect(() => {
		if (!rootState.isLooping && rootState.committedIndex > rootState.lastIndex)
			rootState.goTo(rootState.lastIndex);
	});

	$effect(() => {
		const position = rootState.activeAbsoluteIndex;
		const { autoplay } = rootState.props;
		if (!rootState.isPlaying || typeof autoplay !== 'object') return;

		const timeout = setTimeout(() => {
			if (rootState.activeAbsoluteIndex !== position) return;
			rootState.goToNext();
			if (autoplay.stopOnLastSlide && rootState.activeIndex === rootState.lastIndex)
				rootState.isStopped = true;
		}, autoplay.delay);

		return () => clearTimeout(timeout);
	});

	function handleVisibilityChange() {
		rootState.isVisible = document.visibilityState === 'visible';
	}

	function handlePointerEnter() {
		rootState.isHovered = true;
	}

	function handlePointerLeave() {
		rootState.isHovered = false;
	}

	function handleFocusIn() {
		rootState.isFocused = true;
	}

	function handleFocusOut(event: FocusEvent) {
		if (!ref?.contains(event.relatedTarget as Node | null)) rootState.isFocused = false;
	}

	const classes = $derived(['ssc-root', restProps.class]);
</script>

<svelte:document onvisibilitychange={handleVisibilityChange} />

<div
	bind:this={ref}
	class={classes}
	style:--ssc-slides-per-view={_slidesPerView === 'auto' ? undefined : _slidesPerView}
	style:--ssc-gap={typeof gap === 'number' ? `${gap}px` : gap}
	style:--ssc-transition-duration={typeof _transition?.duration === 'number'
		? `${_transition.duration}ms`
		: undefined}
	style:--ssc-transition-easing={_transition?.easing}
	data-motion-state={rootState.motionState}
	data-slides-per-view={_slidesPerView}
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
	onfocusin={handleFocusIn}
	onfocusout={handleFocusOut}
>
	{@render children?.()}
</div>

<style>
	.ssc-root,
	.ssc-root :global(*) {
		box-sizing: border-box;
	}

	.ssc-root {
		position: relative;
	}
</style>
