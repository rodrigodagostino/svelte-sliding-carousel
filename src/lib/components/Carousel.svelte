<!--
@component
## <Carousel.Root>
Serves as the primary container. Coordinates the track, slides, navigation buttons and pagination, and handles dragging, wheel gestures and autoplay.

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
	import { setCarouselState } from '#lib/states/carousel.svelte.js';
	import { createCarouselAPI } from '#lib/states/api.svelte.js';
	import type {
		CarouselRootProps,
		ChangeEvent,
		SnapEvent,
		NavigationOptions,
	} from '#lib/types/index.js';
	import {
		getAccessibleTextAttributes,
		announce,
		applyResistance,
		createVelocityTracker,
		createWheelTracker,
		endPointerSession,
		getClickDeviceType,
		getDragIndex,
		getWheelDelta,
		hasNativeWheelTarget,
		isActivePointer,
		readPosition,
		removeResistance,
		resolveDragOptions,
		resolveWheelOptions,
		startAutoScroll,
		startPointerSession,
	} from '#lib/utils/index.js';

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
		announcements = announce,
		role = 'group',
		'aria-roledescription': roleDescription,
		children,
		onmounted,
		ondragstart,
		ondrag,
		onrelease,
		onchange,
		onsnap,
		onautoplaystart,
		onautoplaypause,
		onautoplayresume,
		onautoplaystop,
		ondestroyed,
		...restProps
	}: CarouselRootProps & { class?: string } = $props();

	const carousel = setCarouselState();
	// Set the initial layout before effects run, including during SSR.
	carousel.root.props = untrack(() => ({ slidesPerView, orientation, transition }));
	carousel.root.isRTL = untrack(() => dir === 'rtl');

	let finalizeSnap = $state.raw<(() => void) | null>(null);
	const isAutoplayEnabled = $derived(!!autoplay);
	const controls = createCarouselAPI({
		state: carousel,
		startSnap: (options) => handleSnapStart('programmatic', options),
		pause: pauseAutoplay,
		resume: resumeAutoplay,
	});
	let pointerSession: AbortController | null = null;
	let pointerMoveRafId: number | null = null;
	let cancelDrag: (() => void) | undefined;
	let currentSlide: HTMLLIElement | null = null;
	let currentSlideIndex = 0;
	let settledSlideIndex = 0;
	let previousSlideId: string | null = null;
	let autoplayDeviceType: ChangeEvent['deviceType'] = 'programmatic';
	let announcement = $state('');

	onMount(() => {
		carousel.root.element = ref;
		api = controls.api;
		handleVisibilityChange();
		onmounted?.(null);
		if (!ref) return;
		const observer = new IntersectionObserver(([entry]) => {
			carousel.root.isInView = entry.isIntersecting;
		});
		observer.observe(ref);
		return () => observer.disconnect();
	});

	onDestroy(() => {
		pointerSession = endPointerSession(pointerSession);
		if (pointerMoveRafId !== null) cancelAnimationFrame(pointerMoveRafId);
		cancelDrag = undefined;
		finalizeSnap = null;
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
			onmounted,
			ondragstart,
			ondrag,
			onrelease,
			onchange,
			onsnap,
			onautoplaystart,
			onautoplaypause,
			onautoplayresume,
			onautoplaystop,
			ondestroyed,
		};
	});

	const classes = $derived(['ssc-root', restProps.class]);

	// Slide registration and removal can also change the current slide index.
	$effect(() => {
		if (
			carousel.slides.current.element !== currentSlide ||
			carousel.slides.current.index !== currentSlideIndex
		)
			untrack(() => handleSnapStart('programmatic'));
	});

	// The total can change without moving the current slide.
	$effect(() => {
		void carousel.slides.count;
		announcement = '';
	});

	$effect(() => {
		autoplayDeviceType = 'programmatic';
		if (autoplay) carousel.autoplay.isStopped = false;
	});

	$effect(() => {
		if (!isAutoplayEnabled) {
			carousel.autoplay.isPausedUntilResume = false;
			return;
		}

		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
		function handleMotionChange() {
			if (reducedMotion.matches) pauseAutoplay();
		}

		handleMotionChange();
		reducedMotion.addEventListener('change', handleMotionChange);
		return () => reducedMotion.removeEventListener('change', handleMotionChange);
	});

	$effect(() => {
		if (
			!carousel.navigation.isLoopEnabled &&
			carousel.slides.committedIndex > carousel.navigation.lastIndex
		) {
			untrack(() => {
				carousel.navigation.goTo(carousel.navigation.lastIndex);
				handleSnapStart('programmatic');
			});
		}
	});

	// Start a finite backward run at its far end, only on initial measurement.
	const scrollStartIndex = $derived(
		carousel.autoplay.continuous?.direction === 'backward' ? carousel.navigation.lastIndex : 0
	);
	let scrollInitialized = false;
	$effect(() => {
		if (!carousel.autoplay.continuous) {
			carousel.autoplay.scrollFraction = 0;
			scrollInitialized = false;
			return;
		}
		if (scrollInitialized || !carousel.root.isReady || carousel.pages.count < 2) return;
		scrollInitialized = true;
		if (
			scrollStartIndex &&
			!carousel.navigation.isLoopEnabled &&
			carousel.slides.currentAbsoluteIndex === 0
		) {
			carousel.slides.currentAbsoluteIndex = scrollStartIndex;
			untrack(() => handleSnapStart('autoplay'));
		}
	});

	const scrollVelocity = $derived.by(() => {
		if (
			!carousel.autoplay.usesScrollPosition ||
			!carousel.root.isReady ||
			!carousel.autoplay.isPlaying
		)
			return 0;
		const { speed = 40, direction } = carousel.autoplay.continuous!;
		const magnitude = Number.isFinite(speed) && speed > 0 ? speed : 40;
		return direction === 'backward' ? -magnitude : magnitude;
	});
	$effect(() => {
		if (!scrollVelocity) return;
		carousel.motion.state = 'scrolling';
		const stop = startAutoScroll(scrollVelocity, (delta) => {
			carousel.autoplay.advanceScroll(delta);
			if (currentSlideIndex === carousel.slides.current.index) return;
			autoplayDeviceType = 'autoplay';
			updateAnnouncement('autoplay');
			handleChange('autoplay');
		});
		return () => {
			stop();
			if (carousel.motion.state === 'scrolling') carousel.motion.state = 'idle';
		};
	});

	let autoplayState: typeof carousel.autoplay.state = 'stopped';
	$effect(() => {
		const next = carousel.autoplay.state;
		if (next === autoplayState || (autoplayState === 'stopped' && next === 'paused')) return;

		const wasPaused = autoplayState === 'paused';
		autoplayState = next;
		if (!carousel.track.element || !currentSlide) return;

		const event = {
			deviceType: autoplayDeviceType,
			root: ref!,
			track: carousel.track.element,
			currentSlide,
			currentSlideId: currentSlide.id,
			currentSlideIndex,
			previousSlide: carousel.slides.previous.element,
			previousSlideId,
			previousSlideIndex: carousel.slides.previous.index,
		};
		untrack(() => {
			if (next === 'stopped') onautoplaystop?.(event);
			else if (next === 'paused') onautoplaypause?.(event);
			else if (wasPaused) onautoplayresume?.(event);
			else onautoplaystart?.(event);
		});
	});

	$effect(() => {
		const position = carousel.slides.currentAbsoluteIndex;
		const { autoplay } = carousel.root.props;
		if (
			!carousel.autoplay.isPlaying ||
			typeof autoplay !== 'object' ||
			autoplay.mode === 'continuous'
		)
			return;

		const delay = carousel.autoplay.delay!;
		carousel.autoplay.timer = { position, start: performance.now(), delay };
		const timeout = setTimeout(() => {
			if (carousel.slides.currentAbsoluteIndex !== position) return;
			carousel.navigation.goToNext();
			handleSnapStart('autoplay');
			if (
				autoplay.stopOnLastSlide &&
				carousel.slides.current.index === carousel.navigation.lastIndex
			)
				carousel.autoplay.isStopped = true;
		}, delay);

		return () => {
			clearTimeout(timeout);
			carousel.autoplay.timer = null;
		};
	});

	// Restart the fallback when a new destination interrupts a transition.
	$effect(() => {
		void carousel.track.targetOffset;
		if (carousel.motion.state !== 'snapping' || !carousel.track.innerElement) return;

		const duration =
			parseFloat(getComputedStyle(carousel.track.innerElement).transitionDuration) * 1000 || 0;
		const finish = finalizeSnap;
		const timeout = setTimeout(
			() => {
				if (finish === finalizeSnap) finish?.();
			},
			duration ? duration + 50 : 0
		);

		return () => clearTimeout(timeout);
	});

	$effect(() => {
		if (!carousel.motion.isDraggable || !carousel.track.element) return;
		return () => cancelDrag?.();
	});

	// Finish the current gesture before switching coordinate systems.
	$effect.pre(() => {
		void carousel.root.isRTL;
		void orientation;
		void transitionType;
		untrack(() => {
			cancelDrag?.();
			finalizeSnap?.();
		});
	});

	$effect(() => {
		const track = carousel.track.element;
		if (
			!wheel ||
			!track ||
			!carousel.root.isReady ||
			carousel.pages.count < 2 ||
			carousel.motion.isDragging
		)
			return;

		const options = resolveWheelOptions(wheel, carousel.root.isVertical ? 'y' : 'x');
		const isRTL = carousel.root.isRTL;
		const shouldNavigate = createWheelTracker(options.threshold);

		const handleWheel = (e: WheelEvent) => {
			if (e.defaultPrevented || e.ctrlKey || e.metaKey || !(e.target instanceof Element)) return;

			const movement = getWheelDelta(e, options.axis, track);
			if (
				!movement ||
				e.target.closest('.ssc-root') !== ref ||
				hasNativeWheelTarget(e.target, track, movement.axis)
			)
				return;

			const { axis, delta } = movement;
			const distance = delta * (axis === 'x' && isRTL ? -1 : 1) * (options.invert ? -1 : 1);
			const forward = distance > 0;
			const canMove = forward ? carousel.navigation.canGoToNext : carousel.navigation.canGoToPrev;
			if (canMove || !options.releaseOnEdges) e.preventDefault();

			// A reversal resets the accumulated distance even when the page takes over at an edge.
			if (!shouldNavigate(distance, axis, e.timeStamp) || !canMove) return;
			if (forward) carousel.navigation.goToNext();
			else carousel.navigation.goToPrev();
			handleSnapStart('wheel');
		};

		track.addEventListener('wheel', handleWheel, { passive: false });
		return () => track.removeEventListener('wheel', handleWheel);
	});

	function handlePointerDown(e: PointerEvent) {
		const track = carousel.track.element;
		const trackInner = carousel.track.innerElement;
		if (
			!carousel.motion.isDraggable ||
			!track ||
			!trackInner ||
			!currentSlide ||
			cancelDrag ||
			!e.isPrimary ||
			e.button !== 0 ||
			e.defaultPrevented
		)
			return;

		if (
			!(e.target instanceof Element) ||
			e.target.closest('.ssc-root') !== ref ||
			e.target.closest('.ssc-track') !== track
		)
			return;

		const { pointerId, target } = e;
		// Leave text selection, native pickers and slider gestures to their controls.
		if (
			(target instanceof HTMLElement && target.isContentEditable) ||
			target.closest('textarea, select') ||
			(target instanceof HTMLInputElement &&
				!['button', 'submit', 'reset', 'image', 'checkbox', 'radio'].includes(target.type))
		)
			return;

		finalizeSnap = null;
		carousel.motion.transitionOverride = undefined;
		autoplayDeviceType = 'pointer';
		target.setPointerCapture(pointerId);
		const trackOffset = carousel.track.cycleOffset;
		const pageOffsets = carousel.pages.offsets;
		const isLoopEnabled = carousel.navigation.isLoopEnabled;
		const trackSize = carousel.track.size;
		const directionStep = carousel.track.directionStep;
		const isVertical = carousel.root.isVertical;
		const options = resolveDragOptions(carousel.root.props.draggable);
		const pressedDuringScroll = carousel.autoplay.usesScrollPosition;
		const position = readPosition(trackInner, carousel.track.positionOptions);
		const min = pageOffsets[0];
		const max = pageOffsets.at(-1)!;
		const origin = isLoopEnabled
			? position - trackOffset
			: removeResistance(position - trackOffset, min, max, options.maxOverdrag);
		const coordinate = isVertical ? 'clientY' : 'clientX';
		const crossCoordinate = isVertical ? 'clientX' : 'clientY';
		const start = e[coordinate];
		const crossStart = e[crossCoordinate];
		const velocity = createVelocityTracker(e, coordinate);
		carousel.track.measuredPosition = position;
		carousel.motion.state = 'drag-starting';

		pointerSession = startPointerSession(pointerSession);
		const { signal } = pointerSession;
		const handleBlur = () => handlePointerEnd();
		cancelDrag = handleBlur;
		track.addEventListener('pointermove', handlePointerMove, { signal });
		track.addEventListener('pointerup', handlePointerEnd, { signal });
		track.addEventListener('pointercancel', handlePointerEnd, { signal });
		track.addEventListener('lostpointercapture', handlePointerEnd, { signal });
		window.addEventListener('blur', handleBlur, { signal });

		ondragstart?.({
			deviceType: 'pointer',
			root: ref!,
			track,
			currentSlide,
			currentSlideId: currentSlide.id,
			currentSlideIndex,
			previousSlide: carousel.slides.previous.element,
			previousSlideId,
			previousSlideIndex: carousel.slides.previous.index,
		});

		function dragIndex(position: number, speed: number) {
			return getDragIndex(
				position,
				speed,
				pageOffsets,
				isLoopEnabled ? trackSize : 0,
				carousel.navigation.isRewindEnabled ? carousel.slides.committedIndex : undefined,
				options,
				origin
			);
		}

		function getDistance(e: PointerEvent) {
			return (start - e[coordinate]) * directionStep;
		}

		let distance = 0;
		function handlePointerMove(e: PointerEvent) {
			if (!isActivePointer(e, pointerId) || !carousel.motion.isDragging) return;
			distance = getDistance(e);
			velocity(e);
			if (carousel.motion.state === 'drag-starting') {
				if (!distance || Math.abs(distance) < options.startThreshold) return;
				if (Math.abs(e[crossCoordinate] - crossStart) > Math.abs(distance))
					return handlePointerEnd();
				carousel.motion.state = 'dragging';
			}
			if (pointerMoveRafId === null) pointerMoveRafId = requestAnimationFrame(updateDrag);
		}

		function updateDrag() {
			pointerMoveRafId = null;
			if (carousel.motion.state !== 'dragging' || !currentSlide) return;

			const raw = origin + distance;
			carousel.track.measuredPosition =
				trackOffset + (isLoopEnabled ? raw : applyResistance(raw, min, max, options.maxOverdrag));
			if (options.updateCurrentSlideIndex === 'drag') {
				carousel.navigation.previewDrag(dragIndex(raw, 0));
				handleChange('pointer');
			}

			ondrag?.({
				deviceType: 'pointer',
				root: ref!,
				track: track!,
				currentSlide,
				currentSlideId: currentSlide.id,
				currentSlideIndex,
				previousSlide: carousel.slides.previous.element,
				previousSlideId,
				previousSlideIndex: carousel.slides.previous.index,
			});
		}

		function handlePointerEnd(e?: PointerEvent) {
			if (e && !isActivePointer(e, pointerId)) return;
			pointerSession = endPointerSession(pointerSession);
			cancelDrag = undefined;
			if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
			if (pointerMoveRafId !== null) {
				cancelAnimationFrame(pointerMoveRafId);
				updateDrag();
			}

			const wasDragging = carousel.motion.state === 'dragging';
			const isCanceled = e?.type !== 'pointerup' || !carousel.motion.isDragging;
			if (carousel.motion.isDragging) {
				if (wasDragging && !isCanceled) {
					carousel.motion.pointerId = pointerId;
					carousel.navigation.goTo(dragIndex(origin + getDistance(e), velocity(e) * directionStep));
				} else if (!wasDragging && pressedDuringScroll && carousel.autoplay.continuous) {
					carousel.motion.state = 'idle';
				} else {
					carousel.navigation.goTo(carousel.slides.committedIndex);
				}
				handleSnapStart('pointer');
			}

			if (!currentSlide) return;
			onrelease?.({
				deviceType: 'pointer',
				root: ref!,
				track: track!,
				currentSlide,
				currentSlideId: currentSlide.id,
				currentSlideIndex,
				previousSlide: carousel.slides.previous.element,
				previousSlideId,
				previousSlideIndex: carousel.slides.previous.index,
				isCanceled,
			});

			// Releasing exactly at a snap point leaves no transform to animate.
			if (wasDragging && carousel.motion.state === 'idle') handleSnapEnd('pointer');
		}
	}

	function handleChange(deviceType: ChangeEvent['deviceType']) {
		const slide = carousel.slides.current.element;
		const index = carousel.slides.current.index;
		const track = carousel.track.element;
		if (!slide) {
			carousel.slides.previousElement = null;
			previousSlideId = null;
			carousel.slides.previousIndex = null;
		}
		if (!slide || !currentSlide || currentSlideIndex === index) {
			currentSlide = slide;
			currentSlideIndex = index;
			return;
		}

		carousel.slides.previousElement = currentSlide;
		previousSlideId = currentSlide.id;
		carousel.slides.previousIndex = currentSlideIndex;
		currentSlide = slide;
		currentSlideIndex = index;
		if (!track) return;

		onchange?.({
			deviceType,
			root: ref!,
			track,
			currentSlide,
			currentSlideId: currentSlide.id,
			currentSlideIndex,
			previousSlide: carousel.slides.previous.element,
			previousSlideId,
			previousSlideIndex: carousel.slides.previous.index,
		});
	}

	function resolveTransition({ animate, duration, easing }: NavigationOptions) {
		if (animate === false) duration = 0;
		else if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 0)
			duration = undefined;
		if (typeof easing !== 'string' || !CSS.supports('transition-timing-function', easing))
			easing = undefined;
		return { duration, easing };
	}

	function handleSnapStart(deviceType: SnapEvent['deviceType'], options?: NavigationOptions) {
		autoplayDeviceType = deviceType;
		// Only explicit API calls carry options. Layout corrections share their device type.
		carousel.motion.transitionOverride = options && resolveTransition(options);
		const shouldAnnounce = !!options && options.announce !== false;
		if (options) carousel.motion.state = 'snapping';
		if (carousel.motion.state === 'snapping')
			finalizeSnap = () => handleSnapEnd(deviceType, shouldAnnounce);
		else if (carousel.motion.state === 'idle') updateAnnouncement(deviceType);
		handleChange(deviceType);
	}

	function handleTransitionEnd({ target, propertyName }: TransitionEvent) {
		const trackInner = carousel.track.innerElement;
		const targetOffset = carousel.track.targetOffset;
		if (
			target !== trackInner ||
			!trackInner ||
			propertyName !== (carousel.motion.isStacked ? '--ssc-stack-position' : 'transform')
		)
			return;
		// An interrupted transition may have queued its end event before the new move.
		if (Math.abs(readPosition(trackInner, carousel.track.positionOptions) - targetOffset) < 0.5)
			finalizeSnap?.();
	}

	function handleSnapEnd(deviceType: SnapEvent['deviceType'], shouldAnnounce = false) {
		carousel.motion.transitionOverride = undefined;
		finalizeSnap = null;
		carousel.motion.state = 'idle';
		if (!carousel.track.element || !currentSlide) return;
		updateAnnouncement(deviceType, shouldAnnounce);
		onsnap?.({
			deviceType,
			root: ref!,
			track: carousel.track.element,
			currentSlide,
			currentSlideId: currentSlide.id,
			currentSlideIndex,
			previousSlide: carousel.slides.previous.element,
			previousSlideId,
			previousSlideIndex: carousel.slides.previous.index,
		});
	}

	function updateAnnouncement(deviceType: SnapEvent['deviceType'], shouldAnnounce = false) {
		// Drag previews and interrupted transitions can pass through several slides.
		const currentSlideIndex = carousel.slides.current.index;
		const slides = carousel.slides.elements;
		const hasChanged = currentSlideIndex !== settledSlideIndex;
		settledSlideIndex = currentSlideIndex;

		if (deviceType === 'autoplay' || (deviceType === 'programmatic' && !shouldAnnounce))
			announcement = '';
		else if (hasChanged) {
			announcement = announcements.changed({
				deviceType,
				currentSlide: slides[currentSlideIndex],
				currentSlideIndex,
				slideCount: slides.length,
			});
		}
	}

	function handleVisibilityChange() {
		autoplayDeviceType = 'programmatic';
		carousel.root.isDocumentInView = document.visibilityState === 'visible';
	}

	function pauseAutoplay(e?: MouseEvent) {
		autoplayDeviceType = e ? getClickDeviceType(e) : 'programmatic';
		carousel.autoplay.isPausedUntilResume = true;
	}

	function resumeAutoplay(e?: MouseEvent) {
		autoplayDeviceType = e ? getClickDeviceType(e) : 'programmatic';
		carousel.autoplay.isPausedUntilResume = false;
		carousel.autoplay.isStopped = false;
		// Explicitly resuming takes precedence until the next hover or focus.
		carousel.autoplay.ignoreHover = carousel.root.isHovered;
		carousel.autoplay.ignoreFocus = carousel.root.isFocused;
		if (!carousel.autoplay.canPlay) {
			carousel.navigation.goTo(scrollStartIndex);
			handleSnapStart(autoplayDeviceType);
		}
	}

	function handlePointerEnter() {
		autoplayDeviceType = 'pointer';
		carousel.autoplay.ignoreHover = false;
		carousel.root.isHovered = true;
	}

	function handlePointerLeave() {
		autoplayDeviceType = 'pointer';
		carousel.root.isHovered = false;
	}

	function handleFocusIn(e: FocusEvent) {
		const { target } = e;
		if (!(target instanceof Element)) return;

		const isKeyboardFocus = target.matches(':focus-visible');
		autoplayDeviceType = isKeyboardFocus ? 'keyboard' : 'pointer';
		carousel.autoplay.ignoreFocus = false;
		carousel.root.isFocused = true;

		// Pointer focus precedes a click and must not reverse the control's action.
		const { autoplay } = carousel.root.props;
		if (isKeyboardFocus && typeof autoplay === 'object' && autoplay.pauseOnFocus)
			carousel.autoplay.isPausedUntilResume = true;

		// A partially visible slide can still have a control entirely outside the track.
		const track = carousel.track.element;
		const currentSlideIndex = carousel.slides.current.index;
		const slides = carousel.slides.elements;
		const isVertical = carousel.root.isVertical;
		if (!track || carousel.motion.isDragging) return;
		if (target.closest('.ssc-track') !== track) return;

		const bounds = track.getBoundingClientRect();
		const control = target.getBoundingClientRect();
		const before = isVertical ? control.bottom <= bounds.top : control.right <= bounds.left;
		const after = isVertical ? control.top >= bounds.bottom : control.left >= bounds.right;
		if (!before && !after) return;

		const index = slides.findIndex((slide) => slide.contains(target));
		if (index < 0 || index === currentSlideIndex) return;
		let destination = Math.min(index, carousel.navigation.lastNavigableIndex);
		if (carousel.navigation.isLoopEnabled) {
			const isBefore = carousel.track.directionStep === 1 ? before : after;
			if (isBefore && index > currentSlideIndex) destination -= slides.length;
			if (!isBefore && index < currentSlideIndex) destination += slides.length;
		}
		carousel.navigation.goTo(destination);
		handleSnapStart('keyboard');
	}

	function handleFocusOut(e: FocusEvent) {
		if (ref?.contains(e.relatedTarget as Node | null)) return;
		autoplayDeviceType = 'keyboard';
		carousel.root.isFocused = false;
	}
</script>

<svelte:document onvisibilitychange={handleVisibilityChange} />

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
	onpointerdown={handlePointerDown}
	onsnapstart={({ target, detail }) => {
		if (!(target instanceof Element) || target.closest('.ssc-root') !== ref) return;
		handleSnapStart(detail.deviceType);
	}}
	ontransitionend={handleTransitionEnd}
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
	onfocusin={handleFocusIn}
	onfocusout={handleFocusOut}
>
	{@render children?.()}
	<div class="ssc-announcement" role="status" aria-live="polite" aria-atomic="true">
		{announcement}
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
