import { untrack } from 'svelte';
import type { MotionLifecycle } from '#lib/core/motion/lifecycle.svelte.js';
import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { AutoScrollModule, AutoScrollOptions, ModuleOptions } from '#lib/types/index.js';
import { getScrollOffset, getScrollPosition, startAutoScroll } from '#lib/utils/index.js';
import { Playback, PlaybackState } from './playback.svelte.js';

export class ScrollState extends PlaybackState<AutoScrollOptions> {
	get startIndex() {
		return this.getOptions().direction === 'backward' ? this.carousel.navigation.lastIndex : 0;
	}

	get canPlay() {
		const { navigation, pages, slides, track } = this.carousel;
		if (navigation.isLoopEnabled) return true;
		const position = pages.offsets[slides.committedIndex] + this.scrollOffset;
		return this.getOptions().direction === 'backward'
			? position > track.minScroll
			: position < track.maxScroll;
	}

	private scrollTrack = $derived.by(() => ({
		committedIndex: this.carousel.slides.committedIndex,
		pageOffsets: this.carousel.pages.offsets,
		isLoopEnabled: this.carousel.navigation.isLoopEnabled,
		trackSize: this.carousel.track.size,
	}));
	// A signed fraction preserves the paused position through a resize.
	scrollFraction = $state(0);
	scrollOffset = $derived(
		this.scrollFraction ? getScrollOffset(this.scrollTrack, this.scrollFraction) : 0
	);

	advanceScroll(delta: number) {
		const { index, fraction } = getScrollPosition(this.scrollTrack, this.scrollOffset + delta);
		if (index !== this.carousel.slides.committedIndex)
			this.carousel.motion.direction = delta > 0 ? 'forward' : 'backward';
		this.carousel.slides.currentAbsoluteIndex = index;
		this.scrollFraction = fraction;
	}
}

class AutoScroll extends Playback<AutoScrollOptions> implements AutoScrollModule {
	readonly kind = 'autoScroll';
	readonly mode = 'continuous';

	get direction() {
		return this.options.direction ?? 'forward';
	}

	get speed() {
		const { speed = 40 } = this.options;
		return Number.isFinite(speed) && speed > 0 ? speed : 40;
	}

	protected start(carousel: CarouselState, lifecycle: MotionLifecycle) {
		const scroll = new ScrollState(carousel, () => this.options);
		const { motion, root, slides, navigation } = carousel;

		let initialized = false;
		$effect(() => {
			motion.scroll = scroll;
			return () => {
				motion.scroll = null;
			};
		});

		// Start a finite backward run at its far end, only on initial measurement.
		$effect(() => {
			if (initialized || !root.isReady || carousel.pages.count < 2) return;
			initialized = true;
			if (scroll.startIndex && !navigation.isLoopEnabled && slides.currentAbsoluteIndex === 0) {
				slides.currentAbsoluteIndex = scroll.startIndex;
				untrack(() => lifecycle.startSnap('autoplay'));
			}
		});

		const velocity = $derived.by(() => {
			if (!motion.usesScrollPosition || !root.isReady || scroll.state !== 'playing') return 0;
			return this.direction === 'backward' ? -this.speed : this.speed;
		});

		$effect(() => {
			if (!velocity) return;
			motion.state = 'scrolling';
			const stop = startAutoScroll(velocity, (delta) => {
				scroll.advanceScroll(delta);
				lifecycle.handleScroll();
			});

			return () => {
				stop();
				if (motion.state === 'scrolling') motion.state = 'idle';
			};
		});

		return scroll;
	}
}

export function autoScroll(options: ModuleOptions<AutoScrollOptions> = {}): AutoScrollModule {
	return new AutoScroll(options);
}
