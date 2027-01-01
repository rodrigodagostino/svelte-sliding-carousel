import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { TransitionContext, TransitionLoopContext } from '#lib/types/index.js';
import { getSlidePosition } from '#lib/utils/index.js';

export function createSlidePosition(carousel: CarouselState, getIndex: () => number) {
	const { root, track, slides, motion, navigation } = carousel;
	const index = $derived(getIndex());

	const measurements = $derived({
		index,
		slideCount: slides.count,
		maxSlideSize: slides.maxSize,
		slideSize: slides.sizes[index] ?? 0,
		slideOffset: slides.offsets[index] ?? 0,
		trackSize: track.size,
		trackSizeInView: track.sizeInView,
		trackGap: track.gap,
		trackAlign: track.align,
		isVertical: root.isVertical,
		isRTL: root.isRTL,
		directionStep: track.directionStep,
		isLoopEnabled: navigation.isLoopEnabled,
	});

	// Recycling runs before the slide's translated position is known.
	const loopContext: TransitionLoopContext = $derived(
		Object.freeze({
			...measurements,
			get renderedPage() {
				return carousel.pages.rendered;
			},
			get trackPosition() {
				return track.renderedPosition;
			},
			get trackDisplayPosition() {
				return track.displayPosition;
			},
		})
	);

	const loopOffset = $derived.by(() => {
		if (motion.isStacked) return 0;

		const trackSize = track.size;
		if (!trackSize) return 0;

		const getLoopOffset = motion.definition?.getLoopOffset;
		if (getLoopOffset && navigation.isLoopEnabled) return getLoopOffset(loopContext);

		const offset = slides.offsets[index] ?? 0;
		return Math.ceil((track.windowStart - offset) / trackSize - 1e-6) * trackSize;
	});

	// Keep live positions lazy so CSS endpoint effects don't update on every frame.
	const context: TransitionContext = $derived(
		Object.freeze({
			...measurements,
			get renderedPage() {
				return carousel.pages.rendered;
			},
			get trackPosition() {
				return track.renderedPosition;
			},
			get trackDisplayPosition() {
				return track.displayPosition;
			},
			get position() {
				return getSlidePosition(carousel, index, loopOffset, track.renderedPosition);
			},
			get displayPosition() {
				return getSlidePosition(carousel, index, loopOffset, track.displayPosition);
			},
			get loopOffset() {
				return loopOffset;
			},
		})
	);

	const slideStyles = $derived(motion.definition?.getSlideStyles?.(context));
	const styleTranslate = $derived.by(() => {
		if (!loopOffset) return;
		return root.isVertical ? `0 ${loopOffset}px` : `${loopOffset * track.directionStep}px`;
	});
	const styleTransform = $derived(slideStyles?.transform);
	const styleTransformOrigin = $derived(slideStyles?.transformOrigin);
	const styleOpacity = $derived(slideStyles?.opacity);
	const styleZIndex = $derived(slideStyles?.zIndex);
	const styleFilter = $derived(slideStyles?.filter);
	const styleClipPath = $derived(slideStyles?.clipPath);
	const styleBorderRadius = $derived(slideStyles?.borderRadius);
	const styleBoxShadow = $derived(slideStyles?.boxShadow);
	const styleBackfaceVisibility = $derived(slideStyles?.backfaceVisibility);
	const customProperties = $derived.by(() => {
		let properties: Record<string, string> | undefined;
		for (const name in slideStyles) {
			if (!name.startsWith('--') || name === '--ssc-gap' || name === '--ssc-slides-per-view')
				continue;
			const value = slideStyles[name as `--${string}`];
			if (value !== undefined) (properties ??= {})[name] = String(value);
		}
		return properties;
	});

	return {
		get translate() {
			return styleTranslate;
		},
		get transform() {
			return styleTransform;
		},
		get transformOrigin() {
			return styleTransformOrigin;
		},
		get opacity() {
			return styleOpacity;
		},
		get zIndex() {
			return styleZIndex;
		},
		get filter() {
			return styleFilter;
		},
		get clipPath() {
			return styleClipPath;
		},
		get borderRadius() {
			return styleBorderRadius;
		},
		get boxShadow() {
			return styleBoxShadow;
		},
		get backfaceVisibility() {
			return styleBackfaceVisibility;
		},
		get customProperties() {
			return customProperties;
		},
	};
}
