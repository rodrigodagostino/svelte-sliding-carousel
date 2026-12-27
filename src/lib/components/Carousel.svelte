<!--
@component
## <Carousel.Root>
Serves as the primary container. Coordinates the track, slides, navigation buttons and pagination, and handles dragging, wheel gestures and autoplay.

### Props
- `ref`: reference to the carousel element (HTMLDivElement). `[$bindable]` Default: `null`.
- `api`: bind to a `Carousel.API | null` for programmatic controls and live data. Wait for `api?.isReady` before calling `api.goTo(index)`. `[$bindable]` Default: `null`.
- `dir`: reading direction (`ltr`, `rtl` or `auto`). Default: inherited from the parent element.
- `loop`: set to `true` for continuous looping when there are enough slides to fill the track, or `rewind` to travel back across the track when navigating past either end. Default: `false`.
- `draggable`: enables dragging with a mouse, touch or pen. Pass an object to customize the following options. Default: `true`.
  - `startThreshold`: horizontal distance needed to start dragging (in pixels). Default: `4`.
  - `snapThreshold`: fraction of the distance to the next snap point needed to advance, before accounting for release velocity (0–1). Default: `0.5`.
  - `updateCurrentSlideIndex`: updates the current slide and pagination during the drag (`drag`) or on release (`release`). Default: `release`.
  - `maxOverdrag`: maximum distance the track can stretch past either end (in pixels). Set to `0` for a hard stop. Default: `120`.
  - `velocitySensitivity`: multiplier for release velocity. Set to `0` to snap based on distance alone. Default: `1`.
- `wheel`: enables wheel and trackpad navigation over the track. Pass an object to customize the following options. Default: `false`.
  - `axis`: dominant axis to accept (`x`, `y` or `both`). Default: `x`.
  - `threshold`: accumulated movement in normalized pixels needed to navigate. Default: `40`.
  - `releaseOnEdges`: allows native scrolling past either end of the track. Default: `true`.
  - `invert`: reverses the navigation direction. Default: `false`.
- `autoplay`: advances slides automatically. Use `bind:api` to provide pause and resume controls. Starts paused when the user prefers reduced motion. Pass an object to customize the following options. Default: `false`.
  - `mode`: `interval` (default) or `continuous` for marquee scrolling.
  - `speed`: continuous scrolling speed in pixels per second. Default: `40`.
  - `direction`: continuous scrolling direction (`forward` or `backward`). Default: `forward`.
  - `delay`: time between interval advances (in milliseconds). Default: `4000`.
  - `pauseOnHover`: pauses while the pointer is over the carousel. Default: `true`.
  - `pauseOnFocus`: pauses on keyboard focus until the user resumes autoplay. Default: `true`.
  - `pauseOnVisibilityChange`: pauses while the page is hidden. Default: `true`.
  - `stopOnLastSlide`: stops interval autoplay when it reaches the last slide. Default: `false`.
- `slidesPerView`: number of visible slides (positive integer). Use `auto` to let each slide define its own width. Default: `1`.
- `align`: where the current slide snaps within the viewport (`start`, `center` or `end`). Default: `start`.
- `gap`: separation between slides (in pixels). Default: `undefined` (no gap).
- `transition`: controls the animation when the track moves to a new position. Each omitted field uses its own default.
  - `type`: `slide` (default), `fade`, `coverflow` or `cards`. Fade and cards stack slides. Coverflow defaults to three centered slides.
  - `duration`: time the carousel takes to reach its destination (in milliseconds). Set to `0` to disable the animation. Default: `520`.
  - `easing`: rate at which the track moves over the duration. Accepts any CSS `transition-timing-function` value. Default: `cubic-bezier(0.32, 0.72, 0, 1)`.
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
	import { setCarouselRootState } from '$lib/states/carousel.svelte.js';
	import { createCarouselAPI } from '$lib/states/api.svelte.js';
	import type {
		CarouselRootProps,
		ChangeEvent,
		SnapEvent,
		NavigationOptions,
	} from '$lib/types/index.js';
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
	} from '$lib/utils/index.js';

	let {
		ref = $bindable(null),
		api = $bindable(null),
		dir,
		loop = false,
		draggable = true,
		wheel = false,
		autoplay = false,
		slidesPerView,
		align,
		gap,
		transition = undefined,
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

	const rootState = setCarouselRootState();
	// Set the initial layout before effects run, including during SSR.
	rootState.props = untrack(() => ({ transition }));
	rootState.isRTL = untrack(() => dir === 'rtl');

	let finalizeSnap = $state.raw<(() => void) | null>(null);
	const isAutoplayEnabled = $derived(!!autoplay);
	const controls = createCarouselAPI({
		get isAutoplayEnabled() {
			return isAutoplayEnabled;
		},
		state: rootState,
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
		rootState.ref = ref;
		api = controls.api;
		handleVisibilityChange();
		onmounted?.(null);
	});

	onDestroy(() => {
		pointerSession = endPointerSession(pointerSession);
		if (pointerMoveRafId !== null) cancelAnimationFrame(pointerMoveRafId);
		cancelDrag = undefined;
		finalizeSnap = null;
		rootState.ref = null;
		controls.destroy();
		if (api === controls.api) api = null;
		ondestroyed?.(null);
	});

	const type = $derived(transition?.type ?? 'slide');
	const stacked = $derived(type === 'fade' || type === 'cards');
	const _slidesPerView = $derived.by(() => {
		if (stacked) return 1;
		if (slidesPerView === 'auto') return 'auto';
		return Math.max(1, Math.floor(slidesPerView ?? (type === 'coverflow' ? 3 : 1)) || 1);
	});
	const _transition = $derived({
		type,
		duration: transition?.duration ?? 520,
		easing: transition?.easing ?? 'cubic-bezier(0.32, 0.72, 0, 1)',
	});

	const duration = $derived(rootState.transitionOverride?.duration ?? _transition.duration);
	const easing = $derived(rootState.transitionOverride?.easing ?? _transition.easing);

	$effect(() => {
		rootState.props = {
			ref,
			loop,
			draggable,
			wheel,
			autoplay: autoplay && {
				pauseOnHover: true,
				pauseOnFocus: true,
				pauseOnVisibilityChange: true,
				...(autoplay === true ? {} : autoplay),
			},
			slidesPerView: _slidesPerView,
			align: align ?? (type === 'coverflow' ? 'center' : 'start'),
			gap: stacked ? 0 : gap,
			transition: _transition,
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
			rootState.currentSlide !== currentSlide ||
			rootState.currentSlideIndex !== currentSlideIndex
		)
			untrack(() => handleSnapStart('programmatic'));
	});

	// The total can change without moving the current slide.
	$effect(() => {
		void rootState.slideCount;
		announcement = '';
	});

	$effect(() => {
		autoplayDeviceType = 'programmatic';
		if (autoplay) rootState.isStopped = false;
	});

	$effect(() => {
		if (!isAutoplayEnabled) {
			rootState.isAutoplayPausedUntilResume = false;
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
		if (!rootState.isLoopEnabled && rootState.committedIndex > rootState.lastIndex) {
			untrack(() => {
				rootState.goTo(rootState.lastIndex);
				handleSnapStart('programmatic');
			});
		}
	});

	// Start a finite backward run at its far end, only on initial measurement.
	const scrollStartIndex = $derived(
		rootState.continuousAutoplay?.direction === 'backward' ? rootState.lastIndex : 0
	);
	let scrollInitialized = false;
	$effect(() => {
		if (!rootState.continuousAutoplay) {
			rootState.scrollFraction = 0;
			scrollInitialized = false;
			return;
		}
		if (scrollInitialized || !rootState.isReady || rootState.pageCount < 2) return;
		scrollInitialized = true;
		if (scrollStartIndex && !rootState.isLoopEnabled && rootState.currentAbsoluteIndex === 0) {
			rootState.currentAbsoluteIndex = scrollStartIndex;
			untrack(() => handleSnapStart('autoplay'));
		}
	});

	const scrollVelocity = $derived.by(() => {
		if (!rootState.usesScrollPosition || !rootState.isReady || !rootState.isPlaying) return 0;
		const { speed = 40, direction } = rootState.continuousAutoplay!;
		const magnitude = Number.isFinite(speed) && speed > 0 ? speed : 40;
		return direction === 'backward' ? -magnitude : magnitude;
	});
	$effect(() => {
		if (!scrollVelocity) return;
		rootState.motionState = 'scrolling';
		const stop = startAutoScroll(scrollVelocity, (delta) => {
			rootState.advanceScroll(delta);
			if (currentSlideIndex === rootState.currentSlideIndex) return;
			autoplayDeviceType = 'autoplay';
			updateAnnouncement('autoplay');
			handleChange('autoplay');
		});
		return () => {
			stop();
			if (rootState.motionState === 'scrolling') rootState.motionState = 'idle';
		};
	});

	let autoplayState: typeof rootState.autoplayState = 'stopped';
	$effect(() => {
		const next = rootState.autoplayState;
		if (next === autoplayState || (autoplayState === 'stopped' && next === 'paused')) return;

		const wasPaused = autoplayState === 'paused';
		autoplayState = next;
		if (!rootState.track || !currentSlide) return;

		const event = {
			deviceType: autoplayDeviceType,
			root: ref!,
			track: rootState.track,
			currentSlide,
			currentSlideId: currentSlide.id,
			currentSlideIndex,
			previousSlide: rootState.previousSlide,
			previousSlideId,
			previousSlideIndex: rootState.previousSlideIndex,
		};
		untrack(() => {
			if (next === 'stopped') onautoplaystop?.(event);
			else if (next === 'paused') onautoplaypause?.(event);
			else if (wasPaused) onautoplayresume?.(event);
			else onautoplaystart?.(event);
		});
	});

	$effect(() => {
		const position = rootState.currentAbsoluteIndex;
		const { autoplay } = rootState.props;
		if (!rootState.isPlaying || typeof autoplay !== 'object' || autoplay.mode === 'continuous')
			return;

		const delay = autoplay.delay ?? 4000;
		rootState.autoplayTimer = { position, start: performance.now(), delay };
		const timeout = setTimeout(() => {
			if (rootState.currentAbsoluteIndex !== position) return;
			rootState.goToNext();
			handleSnapStart('autoplay');
			if (autoplay.stopOnLastSlide && rootState.currentSlideIndex === rootState.lastIndex)
				rootState.isStopped = true;
		}, delay);

		return () => {
			clearTimeout(timeout);
			rootState.autoplayTimer = null;
		};
	});

	// Restart the fallback when a new destination interrupts a transition.
	$effect(() => {
		void rootState.targetOffset;
		if (rootState.motionState !== 'snapping' || !rootState.trackInner) return;

		const duration =
			parseFloat(getComputedStyle(rootState.trackInner).transitionDuration) * 1000 || 0;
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
		if (!rootState.isDraggable || !rootState.track) return;
		return () => cancelDrag?.();
	});

	// Finish the current gesture before switching coordinate systems.
	$effect.pre(() => {
		void rootState.isRTL;
		void type;
		untrack(() => {
			cancelDrag?.();
			finalizeSnap?.();
		});
	});

	$effect(() => {
		const { track } = rootState;
		if (!wheel || !track || !rootState.isReady || rootState.pageCount < 2 || rootState.isDragging)
			return;

		const options = resolveWheelOptions(wheel);
		const { directionStep } = rootState;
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
			const distance = delta * (axis === 'x' ? directionStep : 1) * (options.invert ? -1 : 1);
			const forward = distance > 0;
			const canMove = forward ? rootState.canGoToNext : rootState.canGoToPrev;
			if (canMove || !options.releaseOnEdges) e.preventDefault();

			// A reversal resets the accumulated distance even when the page takes over at an edge.
			if (!shouldNavigate(distance, axis, e.timeStamp) || !canMove) return;
			if (forward) rootState.goToNext();
			else rootState.goToPrev();
			handleSnapStart('wheel');
		};

		track.addEventListener('wheel', handleWheel, { passive: false });
		return () => track.removeEventListener('wheel', handleWheel);
	});

	function handlePointerDown(e: PointerEvent) {
		const { track, trackInner } = rootState;
		if (
			!rootState.isDraggable ||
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

		const { pointerId, target, clientX: startX, clientY: startY } = e;
		// Leave text selection, native pickers and slider gestures to their controls.
		if (
			(target instanceof HTMLElement && target.isContentEditable) ||
			target.closest('textarea, select') ||
			(target instanceof HTMLInputElement &&
				!['button', 'submit', 'reset', 'image', 'checkbox', 'radio'].includes(target.type))
		)
			return;

		finalizeSnap = null;
		rootState.transitionOverride = undefined;
		autoplayDeviceType = 'pointer';
		target.setPointerCapture(pointerId);
		const { trackOffset, pageOffsets, isLoopEnabled, trackWidth, directionStep } = rootState;
		const options = resolveDragOptions(rootState.props.draggable);
		const pressedDuringScroll = rootState.usesScrollPosition;
		const position = readPosition(trackInner, directionStep, rootState.isStacked);
		const min = pageOffsets[0];
		const max = pageOffsets.at(-1)!;
		const origin = isLoopEnabled
			? position - trackOffset
			: removeResistance(position - trackOffset, min, max, options.maxOverdrag);
		const velocity = createVelocityTracker(e);
		rootState.trackPosition = position;
		rootState.motionState = 'drag-starting';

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
			previousSlide: rootState.previousSlide,
			previousSlideId,
			previousSlideIndex: rootState.previousSlideIndex,
		});

		function dragIndex(position: number, speed: number) {
			return getDragIndex(
				position,
				speed,
				pageOffsets,
				isLoopEnabled ? trackWidth : 0,
				rootState.isRewindEnabled ? rootState.committedIndex : undefined,
				options,
				origin
			);
		}

		function getDistance(e: PointerEvent) {
			return (startX - e.clientX) * directionStep;
		}

		let distance = 0;
		function handlePointerMove(e: PointerEvent) {
			if (!isActivePointer(e, pointerId) || !rootState.isDragging) return;
			distance = getDistance(e);
			velocity(e);
			if (rootState.motionState === 'drag-starting') {
				if (!distance || Math.abs(distance) < options.startThreshold) return;
				if (Math.abs(e.clientY - startY) > Math.abs(distance)) return handlePointerEnd();
				rootState.motionState = 'dragging';
			}
			if (pointerMoveRafId === null) pointerMoveRafId = requestAnimationFrame(updateDrag);
		}

		function updateDrag() {
			pointerMoveRafId = null;
			if (rootState.motionState !== 'dragging' || !currentSlide) return;

			const raw = origin + distance;
			rootState.trackPosition =
				trackOffset + (isLoopEnabled ? raw : applyResistance(raw, min, max, options.maxOverdrag));
			if (options.updateCurrentSlideIndex === 'drag') {
				rootState.previewDrag(dragIndex(raw, 0));
				handleChange('pointer');
			}

			ondrag?.({
				deviceType: 'pointer',
				root: ref!,
				track: track!,
				currentSlide,
				currentSlideId: currentSlide.id,
				currentSlideIndex,
				previousSlide: rootState.previousSlide,
				previousSlideId,
				previousSlideIndex: rootState.previousSlideIndex,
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

			const wasDragging = rootState.motionState === 'dragging';
			const isCanceled = e?.type !== 'pointerup' || !rootState.isDragging;
			if (rootState.isDragging) {
				if (wasDragging && !isCanceled) {
					rootState.pointerId = pointerId;
					rootState.goTo(dragIndex(origin + getDistance(e), velocity(e) * directionStep));
				} else if (!wasDragging && pressedDuringScroll && rootState.continuousAutoplay) {
					rootState.motionState = 'idle';
				} else {
					rootState.goTo(rootState.committedIndex);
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
				previousSlide: rootState.previousSlide,
				previousSlideId,
				previousSlideIndex: rootState.previousSlideIndex,
				isCanceled,
			});

			// Releasing exactly at a snap point leaves no transform to animate.
			if (wasDragging && rootState.motionState === 'idle') handleSnapEnd('pointer');
		}
	}

	function handleChange(deviceType: ChangeEvent['deviceType']) {
		const { currentSlide: slide, currentSlideIndex: index, track } = rootState;
		if (!slide) {
			rootState.previousSlide = null;
			previousSlideId = null;
			rootState.previousSlideIndex = null;
		}
		if (!slide || !currentSlide || currentSlideIndex === index) {
			currentSlide = slide;
			currentSlideIndex = index;
			return;
		}

		rootState.previousSlide = currentSlide;
		previousSlideId = currentSlide.id;
		rootState.previousSlideIndex = currentSlideIndex;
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
			previousSlide: rootState.previousSlide,
			previousSlideId,
			previousSlideIndex: rootState.previousSlideIndex,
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
		rootState.transitionOverride = options && resolveTransition(options);
		const shouldAnnounce = !!options && options.announce !== false;
		if (options) rootState.motionState = 'snapping';
		if (rootState.motionState === 'snapping')
			finalizeSnap = () => handleSnapEnd(deviceType, shouldAnnounce);
		else if (rootState.motionState === 'idle') updateAnnouncement(deviceType);
		handleChange(deviceType);
	}

	function handleTransitionEnd({ target, propertyName }: TransitionEvent) {
		const { trackInner, targetOffset, directionStep } = rootState;
		if (
			target !== trackInner ||
			!trackInner ||
			propertyName !== (rootState.isStacked ? '--ssc-stack-position' : 'transform')
		)
			return;
		// An interrupted transition may have queued its end event before the new move.
		if (Math.abs(readPosition(trackInner, directionStep, rootState.isStacked) - targetOffset) < 0.5)
			finalizeSnap?.();
	}

	function handleSnapEnd(deviceType: SnapEvent['deviceType'], shouldAnnounce = false) {
		rootState.transitionOverride = undefined;
		finalizeSnap = null;
		rootState.motionState = 'idle';
		if (!rootState.track || !currentSlide) return;
		updateAnnouncement(deviceType, shouldAnnounce);
		onsnap?.({
			deviceType,
			root: ref!,
			track: rootState.track,
			currentSlide,
			currentSlideId: currentSlide.id,
			currentSlideIndex,
			previousSlide: rootState.previousSlide,
			previousSlideId,
			previousSlideIndex: rootState.previousSlideIndex,
		});
	}

	function updateAnnouncement(deviceType: SnapEvent['deviceType'], shouldAnnounce = false) {
		// Drag previews and interrupted transitions can pass through several slides.
		const { currentSlideIndex, slides } = rootState;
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
		rootState.isVisible = document.visibilityState === 'visible';
	}

	function pauseAutoplay(e?: MouseEvent) {
		autoplayDeviceType = e ? getClickDeviceType(e) : 'programmatic';
		rootState.isAutoplayPausedUntilResume = true;
	}

	function resumeAutoplay(e?: MouseEvent) {
		autoplayDeviceType = e ? getClickDeviceType(e) : 'programmatic';
		rootState.isAutoplayPausedUntilResume = false;
		rootState.isStopped = false;
		// Explicitly resuming takes precedence until the next hover or focus.
		rootState.isHovered = false;
		rootState.isFocused = false;
		if (!rootState.canAutoplay) {
			rootState.goTo(scrollStartIndex);
			handleSnapStart(autoplayDeviceType);
		}
	}

	function handlePointerEnter() {
		autoplayDeviceType = 'pointer';
		rootState.isHovered = true;
	}

	function handlePointerLeave() {
		autoplayDeviceType = 'pointer';
		rootState.isHovered = false;
	}

	function handleFocusIn(e: FocusEvent) {
		const { target } = e;
		if (!(target instanceof Element)) return;

		const isKeyboardFocus = target.matches(':focus-visible');
		autoplayDeviceType = isKeyboardFocus ? 'keyboard' : 'pointer';
		rootState.isFocused = true;

		// Pointer focus precedes a click and must not reverse the control's action.
		const { autoplay } = rootState.props;
		if (isKeyboardFocus && typeof autoplay === 'object' && autoplay.pauseOnFocus)
			rootState.isAutoplayPausedUntilResume = true;

		// A partially visible slide can still have a control entirely outside the track.
		const { track, currentSlideIndex, slides } = rootState;
		if (!track || rootState.isDragging) return;
		if (target.closest('.ssc-track') !== track) return;

		const bounds = track.getBoundingClientRect();
		const control = target.getBoundingClientRect();
		if (control.right > bounds.left && control.left < bounds.right) return;

		const index = slides.findIndex((slide) => slide.contains(target));
		if (index < 0 || index === currentSlideIndex) return;
		let destination = Math.min(index, rootState.lastNavigableIndex);
		if (rootState.isLoopEnabled) {
			const isBefore = rootState.isRTL
				? control.left >= bounds.right
				: control.right <= bounds.left;
			if (isBefore && index > currentSlideIndex) destination -= slides.length;
			if (!isBefore && index < currentSlideIndex) destination += slides.length;
		}
		rootState.goTo(destination);
		handleSnapStart('keyboard');
	}

	function handleFocusOut(e: FocusEvent) {
		if (ref?.contains(e.relatedTarget as Node | null)) return;
		autoplayDeviceType = 'keyboard';
		rootState.isFocused = false;
	}
</script>

<svelte:document onvisibilitychange={handleVisibilityChange} />

<div
	bind:this={ref}
	class={classes}
	{dir}
	{role}
	aria-roledescription={roleDescription?.trim() || 'carousel'}
	aria-details={restProps['aria-details']?.trim() || undefined}
	{...getAccessibleTextAttributes(restProps, 'Slides')}
	style:--ssc-slides-per-view={_slidesPerView === 'auto' ? undefined : _slidesPerView}
	style:--ssc-gap={stacked ? '0px' : typeof gap === 'number' ? `${gap}px` : gap}
	style:--ssc-transition-duration="{duration}ms"
	style:--ssc-transition-easing={easing}
	data-motion-state={rootState.motionState}
	data-slides-per-view={_slidesPerView}
	data-transition={type}
	data-dir={rootState.isRTL ? 'rtl' : 'ltr'}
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
