import { fromStore, readable } from 'svelte/store';
import type { MotionLifecycle } from '#lib/core/motion/lifecycle.svelte.js';
import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { AutoplayModule, AutoplayOptions, ModuleOptions } from '#lib/types/index.js';
import { Playback, PlaybackState } from './playback.svelte.js';

// Share one animation frame loop, and only run it while progress has reactive readers.
function createClock() {
	return fromStore(
		readable(0, (set) => {
			function tick() {
				set(performance.now());
				frame = requestAnimationFrame(tick);
			}
			let frame: number;
			tick();
			return () => cancelAnimationFrame(frame);
		})
	);
}

let clock: ReturnType<typeof createClock> | undefined;

class Autoplay extends Playback<AutoplayOptions> implements AutoplayModule {
	readonly kind = 'autoplay';
	readonly mode = 'interval';
	private timer = $state.raw<{ position: number; start: number; delay: number } | null>(null);

	get delay() {
		return this.options.delay ?? 4000;
	}

	get delayProgress() {
		const timer = this.timer;
		if (
			this.state !== 'playing' ||
			!timer ||
			timer.position !== this.current?.carousel.slides.currentAbsoluteIndex ||
			!(timer.delay > 0)
		)
			return 0;

		clock ??= createClock();
		return Math.max(0, Math.min(1, (clock.current - timer.start) / timer.delay));
	}

	protected start(carousel: CarouselState, lifecycle: MotionLifecycle) {
		const playback = new PlaybackState(carousel, () => this.options);
		const delay = $derived(this.delay);
		$effect(() => {
			if (!this.options.stopOnLastSlide) playback.isStopped = false;
		});

		$effect(() => {
			if (playback.state !== 'playing') return;
			const position = carousel.slides.currentAbsoluteIndex;
			this.timer = { position, start: performance.now(), delay };
			const timeout = setTimeout(() => {
				if (carousel.slides.currentAbsoluteIndex !== position) return;
				carousel.navigation.goToNext();
				lifecycle.startSnap('autoplay');
				if (
					this.options.stopOnLastSlide &&
					carousel.slides.current.index === carousel.navigation.lastIndex
				)
					playback.isStopped = true;
			}, delay);

			return () => {
				clearTimeout(timeout);
				this.timer = null;
			};
		});

		return playback;
	}
}

export function autoplay(options: ModuleOptions<AutoplayOptions> = {}): AutoplayModule {
	return new Autoplay(options);
}
