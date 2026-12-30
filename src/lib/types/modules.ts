import type { CarouselAPI, PlaybackEvent } from './index.js';

export interface CarouselModuleContext {
	readonly api: CarouselAPI;
}

export interface CarouselModule {
	/** Identifies a feature. Only one instance of each kind can run on a root. */
	readonly kind: string;
	/** Called on installation. Return a cleanup function for removal or destruction. */
	setup(context: CarouselModuleContext): void | (() => void);
}

export type ModuleOptions<T> = T | (() => T);

export interface WheelOptions {
	/** Dominant wheel axis to accept. Defaults to the carousel axis. */
	axis?: 'x' | 'y' | 'both';
	/** Accumulated movement in normalized pixels needed to navigate. Default: `40`. */
	threshold?: number;
	/** Allows native scrolling past either end of the track. Default: `true`. */
	releaseOnEdges?: boolean;
	/** Reverses the navigation direction. Default: `false`. */
	invert?: boolean;
}

export interface PlaybackOptions {
	/** Pause while hovered. Default: true. */
	pauseOnHover?: boolean;
	/** Keyboard focus pauses playback until explicitly resumed. Default: true. */
	pauseOnFocus?: boolean;
	/** Pause while the document is hidden. Default: true. */
	pauseOnVisibilityChange?: boolean;
	onstart?: (event: PlaybackEvent) => void;
	onpause?: (event: PlaybackEvent) => void;
	onresume?: (event: PlaybackEvent) => void;
	onstop?: (event: PlaybackEvent) => void;
}

export interface AutoplayOptions extends PlaybackOptions {
	/** Milliseconds between advances. Default: 4000. */
	delay?: number;
	/** Stop at the last page even when looping or rewinding. Default: false. */
	stopOnLastSlide?: boolean;
}

export interface AutoScrollOptions extends PlaybackOptions {
	/** Positive speed in pixels per second. Default: 40. */
	speed?: number;
	/** Direction along the carousel axis. Default: forward. */
	direction?: 'forward' | 'backward';
}

export interface PlaybackModule extends CarouselModule {
	readonly state: 'stopped' | 'playing' | 'paused';
	/** Whether this instance is installed, even when paused or stopped. */
	readonly isEnabled: boolean;
	readonly isPausedUntilResume: boolean;
	/** Pass the click event to preserve pointer or keyboard attribution. */
	pause(event?: MouseEvent): void;
	resume(event?: MouseEvent): void;
	toggle(event?: MouseEvent): void;
}

export interface AutoplayModule extends PlaybackModule {
	readonly kind: 'autoplay';
	readonly mode: 'interval';
	readonly delay: number;
	/** Elapsed fraction of this interval, zero while paused or stopped. */
	readonly delayProgress: number;
}

export interface AutoScrollModule extends PlaybackModule {
	readonly kind: 'autoScroll';
	readonly mode: 'continuous';
	readonly speed: number;
	readonly direction: 'forward' | 'backward';
}
