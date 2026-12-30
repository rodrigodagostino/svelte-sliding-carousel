<!--
@component
## <Carousel.Root>
Serves as the primary container. Coordinates the track, slides, navigation buttons and pagination, and handles dragging, wheel gestures, autoplay and optional modules.

### Props
- `ref`: reference to the carousel element (HTMLDivElement). `[$bindable]` Default: `null`.
- `api`: bind to a `Carousel.API | null` for programmatic controls and live data. Wait for `api?.root.isReady` before calling `api.navigation.goTo(index)`. `[$bindable]` Default: `null`.
- `loop`: set to `true` for continuous looping when there are enough slides to fill the track, or `rewind` to travel back across the track when navigating past either end. Default: `false`.
- `slidesPerView`: number of visible slides (positive integer). Use `auto` to let each slide define its own size. Default: `1`.
- `align`: where the current slide snaps within the viewport (`start`, `center` or `end`). Default: `start`.
- `gap`: separation between slides (in pixels). Default: `undefined` (no gap).
- `orientation`: slide layout and movement axis (`horizontal` or `vertical`). Set a CSS height on vertical tracks. Default: `horizontal`.
- `dir`: reading direction (`ltr`, `rtl` or `auto`). Default: inherited from the parent element.
- `transition`: controls the animation when the track moves to a new position. Each omitted field uses its own default.
  - `type`: `slide` (default), `fade`, `coverflow` or `cards`. Fade and cards stack slides. Coverflow defaults to three centered slides.
  - `duration`: time the carousel takes to reach its destination (in milliseconds). Set to `0` to disable the animation. Default: `520`.
  - `easing`: rate at which the track moves over the duration. Accepts any CSS `transition-timing-function` value. Default: `cubic-bezier(0.32, 0.72, 0, 1)`.
- `draggable`: enables dragging with a mouse, touch or pen. Pass an object to customize the following options. Default: `true`.
  - `startThreshold`: distance along the carousel axis needed to start dragging (in pixels). Default: `4`.
  - `snapThreshold`: fraction of the distance to the next snap point needed to advance, before accounting for release velocity (0–1). Default: `0.5`.
  - `updateCurrentSlideIndex`: updates the current slide and pagination during the drag (`drag`) or on release (`release`). Default: `release`.
  - `maxOverdrag`: maximum distance the track can stretch past either end (in pixels). Set to `0` for a hard stop. Default: `120`.
  - `velocitySensitivity`: multiplier for release velocity. Set to `0` to snap based on distance alone. Default: `1`.
- `autoplay`: advances slides automatically. Use `bind:api` to provide pause and resume controls. Starts paused when the user prefers reduced motion. Pass an object to customize the following options. Default: `false`.
  - `mode`: `interval` (default) or `continuous` for marquee scrolling.
  - `speed`: continuous scrolling speed in pixels per second. Default: `40`.
  - `direction`: continuous scrolling direction (`forward` or `backward`). Default: `forward`.
  - `delay`: time between interval advances (in milliseconds). Default: `4000`.
  - `pauseOnHover`: pauses while the pointer is over the carousel. Default: `true`.
  - `pauseOnFocus`: pauses on keyboard focus until the user resumes autoplay. Default: `true`.
  - `pauseOnVisibilityChange`: pauses while the page is hidden. Default: `true`.
  - `stopOnLastSlide`: stops interval autoplay when it reaches the last slide. Default: `false`.
- `wheel`: enables wheel and trackpad navigation over the track. Pass an object to customize the following options. Default: `false`.
  - `axis`: dominant axis to accept (`x`, `y` or `both`). Defaults to the carousel axis.
  - `threshold`: accumulated movement in normalized pixels needed to navigate. Default: `40`.
  - `releaseOnEdges`: allows native scrolling past either end of the track. Default: `true`.
  - `invert`: reverses the navigation direction. Default: `false`.
- `modules`: custom modules. Default: none.
- `announcements`: provides a `changed` function that returns the screen reader announcement when manual or explicit API navigation settles on a different slide. Default: the built-in slide announcement.
- `role`: use `region` to make the carousel a landmark. Default: `group`.
- `aria-label`: accessible name of the carousel. Default: `Slides`.
- `aria-labelledby`: IDs of elements providing the name. Takes precedence over `aria-label`.
- `aria-description`: supplementary plain-text description.
- `aria-describedby`: IDs of elements providing the description. Takes precedence over `aria-description`.
- `aria-details`: IDs of elements with extended or structured information.
- `aria-roledescription`: localized description of the carousel’s role. Default: `carousel`.
- `children`: content to be rendered inside the carousel. Default: no content.

### Events
- `onmounted`: the carousel is mounted.
- `ondragstart`: a pointer presses the draggable track, before reaching the drag threshold.
- `ondrag`: the pointer moves the track after reaching the drag threshold.
- `onrelease`: the pointer releases the track or the interaction is canceled.
- `onchange`: the current slide index changes, including previews and reversals during a drag.
- `onsnap`: the track settles, even when it snaps back to the same slide.
- `onautoplaystart`: autoplay starts.
- `onautoplaypause`: autoplay pauses.
- `onautoplayresume`: autoplay resumes after a pause.
- `onautoplaystop`: autoplay stops.
- `ondestroyed`: the carousel is destroyed.

### Usage
```svelte
	<Carousel.Root aria-label="Photo gallery" onchange={handleChange} onsnap={handleSnap}>
		<Carousel.Track>
			{#each slides as { id, imgSrc, alt }, index (id)}
				<Carousel.Slide id="slide-{id}" {index}>
					<img src={imgSrc} {alt} />
				</Carousel.Slide>
			{/each}
		</Carousel.Track>
		<div class="ssc-navigation">
			<Carousel.ButtonPrev />
			<Carousel.Pagination />
			<Carousel.ButtonNext />
		</div>
	</Carousel.Root>
```
-->

<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { createMotionLifecycle } from '#lib/core/motion/lifecycle.svelte.js';
	import { createAutoplay } from '#lib/core/motion/autoplay.svelte.js';
	import { setupModules } from '#lib/core/modules.svelte.js';
	import { createPointer } from '#lib/core/interactions/pointer.svelte.js';
	import { createFocusHandlers } from '#lib/core/interactions/focus.js';
	import { setupWheel } from '#lib/core/interactions/wheel.svelte.js';
	import { setCarouselState } from '#lib/states/carousel.svelte.js';
	import { createCarouselAPI } from '#lib/states/api.svelte.js';
	import type { CarouselRootProps } from '#lib/types/index.js';
	import { getAccessibleTextAttributes } from '#lib/utils/index.js';

	let {
		ref = $bindable(null),
		api = $bindable(null),
		loop = false,
		slidesPerView,
		align,
		gap,
		orientation = 'horizontal',
		dir,
		transition = undefined,
		draggable = true,
		autoplay = false,
		wheel = false,
		modules = [],
		role = 'group',
		'aria-roledescription': roleDescription,
		children,
		onmounted,
		ondestroyed,
		...restProps
	}: CarouselRootProps & { class?: string } = $props();

	const carousel = setCarouselState();
	// Set the initial layout before effects run, including during SSR.
	carousel.root.props = untrack(() => ({ slidesPerView, orientation, transition }));
	carousel.root.isRTL = untrack(() => dir === 'rtl');

	onMount(() => {
		carousel.root.element = ref;
		api = controls.api;
		playback.handleVisibilityChange();
		onmounted?.(null);
		if (!ref) return;
		const observer = new IntersectionObserver(([entry]) => {
			carousel.root.isInView = entry.isIntersecting;
		});
		observer.observe(ref);
		return () => observer.disconnect();
	});

	onDestroy(() => {
		destroyModules();
		pointer.destroy();
		lifecycle.interruptSnap();
		carousel.root.element = null;
		controls.destroy();
		if (api === controls.api) api = null;
		ondestroyed?.(null);
	});

	const transitionType = $derived(transition?.type ?? 'slide');
	const isStacked = $derived(transitionType === 'fade' || transitionType === 'cards');
	const _slidesPerView = $derived.by(() => {
		if (isStacked) return 1;
		if (slidesPerView === 'auto') return 'auto';
		return Math.max(1, Math.floor(slidesPerView ?? (transitionType === 'coverflow' ? 3 : 1)) || 1);
	});
	const _transition = $derived({
		type: transitionType,
		duration: transition?.duration ?? 520,
		easing: transition?.easing ?? 'cubic-bezier(0.32, 0.72, 0, 1)',
	});

	const duration = $derived(carousel.motion.transitionOverride?.duration ?? _transition.duration);
	const easing = $derived(carousel.motion.transitionOverride?.easing ?? _transition.easing);

	$effect(() => {
		carousel.root.props = {
			ref,
			loop,
			slidesPerView: _slidesPerView,
			align: align ?? (transitionType === 'coverflow' ? 'center' : 'start'),
			gap: isStacked ? 0 : gap,
			orientation,
			transition: _transition,
			draggable,
			autoplay: autoplay && {
				pauseOnHover: true,
				pauseOnFocus: true,
				pauseOnVisibilityChange: true,
				...(autoplay === true ? {} : autoplay),
			},
			wheel,
		};
	});

	const lifecycle = createMotionLifecycle(carousel, () => restProps);
	const playback = createAutoplay(carousel, lifecycle, () => autoplay);
	const pointer = createPointer(carousel, lifecycle);
	const focus = createFocusHandlers(carousel, lifecycle);
	setupWheel(carousel, lifecycle);

	const controls = createCarouselAPI({
		state: carousel,
		startSnap: (options) => lifecycle.startSnap('programmatic', options),
		pause: playback.pause,
		resume: playback.resume,
	});
	const destroyModules = setupModules(() => modules, controls.api);

	const classes = $derived(['ssc-root', restProps.class]);

	// Finish the current gesture before switching coordinate systems.
	$effect.pre(() => {
		void carousel.root.isRTL;
		void orientation;
		void transitionType;
		untrack(() => {
			pointer.cancel();
			lifecycle.finishSnap();
		});
	});
</script>

<svelte:document onvisibilitychange={playback.handleVisibilityChange} />

<div
	bind:this={ref}
	class={classes}
	style:--ssc-slides-per-view={_slidesPerView === 'auto' ? undefined : _slidesPerView}
	style:--ssc-gap={isStacked ? '0px' : typeof gap === 'number' ? `${gap}px` : gap}
	style:--ssc-transition-duration="{duration}ms"
	style:--ssc-transition-easing={easing}
	data-motion-state={carousel.motion.state}
	data-slides-per-view={_slidesPerView}
	data-orientation={orientation}
	data-dir={carousel.root.isRTL ? 'rtl' : 'ltr'}
	data-transition={transitionType}
	{dir}
	{role}
	aria-roledescription={roleDescription?.trim() || 'carousel'}
	aria-details={restProps['aria-details']?.trim() || undefined}
	{...getAccessibleTextAttributes(restProps, 'Slides')}
	onpointerdown={pointer.handlePointerDown}
	onsnapstart={({ target, detail }) => {
		if (!(target instanceof Element) || target.closest('.ssc-root') !== ref) return;
		lifecycle.startSnap(detail.deviceType);
	}}
	ontransitionend={lifecycle.handleTransitionEnd}
	onpointerenter={playback.handlePointerEnter}
	onpointerleave={playback.handlePointerLeave}
	onfocusin={focus.handleFocusIn}
	onfocusout={focus.handleFocusOut}
>
	{@render children?.()}
	<div class="ssc-announcement" role="status" aria-live="polite" aria-atomic="true">
		{lifecycle.announcement}
	</div>
</div>

<style>
	.ssc-root,
	.ssc-root :global(*) {
		box-sizing: border-box;
	}

	.ssc-root {
		position: relative;
	}

	/* A nested carousel with no gap must not inherit the outer slide spacing. */
	:global(.ssc-root) .ssc-root {
		--ssc-gap: initial;
	}

	.ssc-announcement {
		position: absolute;
		top: 0;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
