import type { CarouselState } from '#lib/states/carousel.svelte.js';
import { readPosition } from '#lib/utils/index.js';

export function setupTrack(carousel: CarouselState) {
	const gap = $derived(carousel.root.props.gap);
	$effect(() => {
		void gap;
		const slides = carousel.slides.elements;
		const isStacked = carousel.motion.isStacked;
		const isVertical = carousel.root.isVertical;
		if (!carousel.track.innerElement) return;
		const track = carousel.track.innerElement;
		let observing = true;

		function measure() {
			if (!observing) return;

			carousel.slides.measuredElements = slides;
			const { columnGap, rowGap, direction } = getComputedStyle(track);
			const isRTL = direction === 'rtl';
			const gap = isStacked ? 0 : parseFloat(isVertical ? rowGap : columnGap) || 0;
			const size = isVertical ? 'offsetHeight' : 'offsetWidth';
			const sizeInView = track[size];
			// A stack occupies one grid cell but still has one logical viewport per page.
			const sizes = slides.map((slide) => (isStacked ? sizeInView : slide[size]));
			const offsets = slides.map((slide, index) => {
				if (isStacked) return index * sizeInView;
				if (isVertical) return slide.offsetTop;
				return isRTL ? sizeInView - slide.offsetLeft - sizes[index] : slide.offsetLeft;
			});
			const last = slides.length - 1;
			carousel.root.isRTL = isRTL;
			carousel.track.sizeInView = sizeInView;
			carousel.slides.sizes = sizes;
			carousel.slides.offsets = offsets;
			carousel.track.gap = gap;
			carousel.track.size = last < 0 ? 0 : offsets[last] + sizes[last] - offsets[0] + gap;
		}

		const resizeObserver = new ResizeObserver(measure);
		resizeObserver.observe(track);
		for (const slide of slides) resizeObserver.observe(slide);

		// An inherited direction change can reverse the layout without resizing it.
		const directionObserver = new MutationObserver(measure);
		for (let node: HTMLElement | null = track; node; node = node.parentElement)
			directionObserver.observe(node, { attributeFilter: ['dir'] });

		return () => {
			observing = false;
			carousel.slides.measuredElements = null;
			resizeObserver.disconnect();
			directionObserver.disconnect();
		};
	});

	function setInactive(slide: HTMLLIElement, inactive: boolean) {
		const root = carousel.root.element;
		if (inactive && root && slide.contains(document.activeElement)) {
			// Keep focus in the carousel without making the root a permanent click target.
			root.tabIndex = -1;
			root.focus({ preventScroll: true });
			root.addEventListener('blur', () => root.removeAttribute('tabindex'), { once: true });
		}
		slide.inert = inactive;
	}

	$effect(() => {
		const track = carousel.track.element;
		if (!track) return;

		const slides = carousel.slides.elements;
		// All stacked items intersect the viewport. Only the current page is interactive.
		if (carousel.motion.isStacked) {
			const current = carousel.slides.current.index;
			slides.forEach((slide, index) => setInactive(slide, index !== current));
			carousel.slides.indexesInView = Object.freeze(slides.length ? [current] : []);
			return;
		}

		// A neighboring slide can touch the track edge without being visible.
		const threshold = 0.01;
		const elementsInView = new WeakSet<HTMLLIElement>();
		let observing = true;
		const observer = new IntersectionObserver(
			(entries) => {
				if (!observing) return;
				for (const entry of entries) {
					const slide = entry.target as HTMLLIElement;
					const isOffscreen = entry.intersectionRatio < threshold;
					setInactive(slide, isOffscreen);
					if (isOffscreen) elementsInView.delete(slide);
					else elementsInView.add(slide);
				}
				carousel.slides.indexesInView = Object.freeze(
					slides.flatMap((slide, index) => (elementsInView.has(slide) ? [index] : []))
				);
			},
			{ root: track, threshold }
		);
		for (const slide of slides) observer.observe(slide);

		return () => {
			observing = false;
			carousel.slides.indexesInView = Object.freeze([]);
			observer.disconnect();
		};
	});

	$effect(() => {
		if (carousel.motion.isDragging || carousel.autoplay.usesScrollPosition) return;

		const target = carousel.track.targetOffset;
		// During a CSS transition the rendered transform can be between page offsets.
		if (!carousel.motion.isTransitioning || !carousel.track.innerElement) {
			carousel.track.measuredPosition = target;
			return;
		}

		const track = carousel.track.innerElement;
		let frame = requestAnimationFrame(function sync() {
			const position = readPosition(track, carousel.track.positionOptions);
			if (Math.abs(position - target) < 0.5) {
				carousel.track.measuredPosition = target;
				return;
			}
			carousel.track.measuredPosition = position;
			frame = requestAnimationFrame(sync);
		});

		return () => cancelAnimationFrame(frame);
	});
}
