import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { CarouselRootProps, ChangeEvent } from '#lib/types/index.js';

type DeviceType = ChangeEvent['deviceType'];
type AutoplayCallback =
	'onautoplaystart' | 'onautoplaypause' | 'onautoplayresume' | 'onautoplaystop';

export function createSlideEvents(carousel: CarouselState, getProps: () => CarouselRootProps) {
	// Preserve the last reported selection across drag previews and keyed reorders.
	let currentSlide: HTMLLIElement | null = null;
	let currentSlideIndex = 0;
	let previousSlideId: string | null = null;

	function getEvent<T extends DeviceType>(deviceType: T, track = carousel.track.element) {
		const root = carousel.root.element;
		if (!root || !track || !currentSlide) return null;

		return {
			deviceType,
			root,
			track,
			currentSlide,
			currentSlideId: currentSlide.id,
			currentSlideIndex,
			previousSlide: carousel.slides.previous.element,
			previousSlideId,
			previousSlideIndex: carousel.slides.previous.index,
		};
	}

	function handleChange(deviceType: DeviceType) {
		const slide = carousel.slides.current.element;
		const index = carousel.slides.current.index;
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
		emit('onchange', deviceType);
	}

	function emit(name: 'onchange' | 'onsnap' | AutoplayCallback, deviceType: DeviceType) {
		const callback = getProps()[name];
		if (!callback) return;

		const event = getEvent(deviceType);
		if (event) callback(event);
	}

	function emitDrag(name: 'ondragstart' | 'ondrag', track: HTMLDivElement) {
		const callback = getProps()[name];
		if (!callback) return;

		const event = getEvent('pointer', track);
		if (event) callback(event);
	}

	function emitRelease(track: HTMLDivElement, isCanceled: boolean) {
		const { onrelease } = getProps();
		if (!onrelease) return;

		const event = getEvent('pointer', track);
		if (event) onrelease({ ...event, isCanceled });
	}

	return {
		get currentSlide() {
			return currentSlide;
		},
		get currentSlideIndex() {
			return currentSlideIndex;
		},
		handleChange,
		emit,
		emitDrag,
		emitRelease,
	};
}
