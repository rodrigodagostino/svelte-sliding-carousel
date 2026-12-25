import { describe, expect, it, vi } from 'vitest';
import { setCarouselRootState } from './carousel.svelte.js';
import type { CarouselRootProps } from '../types/props.js';

// Keep the reactive state independent of a mounted component tree.
vi.mock('svelte', () => ({ setContext: (_key: symbol, state: unknown) => state }));

function createState(props: CarouselRootProps = {}) {
	const state = setCarouselRootState();
	state.props = props;
	state.visibleTrackWidth = 100;
	state.slideOffsets = [0, 100, 200, 300];
	state.slideWidths = [100, 100, 100, 100];
	state.slideOffsets.forEach((_, index) =>
		state.slideIndices.set(document.createElement('li'), index)
	);
	state.trackWidth = 400;
	return state;
}

describe('page offsets', () => {
	it('limits start-aligned navigation to the remaining scroll distance', () => {
		const state = createState({ draggable: true });
		state.visibleTrackWidth = 250;
		expect(state.pageOffsets).toEqual([0, 100, 150]);
		expect(state.slideCount).toBe(4);
		expect(state.pageCount).toBe(3);
		expect(state.pageProgress).toBeCloseTo(1 / 3);
		expect(state.lastNavigableIndex).toBe(2);
		expect(state.isDraggable).toBe(true);

		state.visibleTrackWidth = 400;
		expect(state.pageOffsets).toEqual([0]);
		expect(state.pageCount).toBe(1);
		expect(state.progress).toBe(0);
		expect(state.pageProgress).toBe(1);
		expect(state.isDraggable).toBe(false);
		expect(state.canGoToNext).toBe(false);
	});

	it('avoids an extra snap point for a one-pixel rounding difference', () => {
		const state = createState();
		state.visibleTrackWidth = 199;
		expect(state.pageOffsets).toEqual([0, 100, 200]);
	});

	it('aligns each slide using its own measured width', () => {
		const state = createState({ align: 'center' });
		state.visibleTrackWidth = 200;
		state.slideWidths = [80, 120, 150, 50];
		state.slideOffsets = [0, 80, 200, 350];
		expect(state.pageOffsets).toEqual([-60, 40, 175, 275]);
		state.props.align = 'end';
		expect(state.pageOffsets).toEqual([-120, 0, 150, 200]);
	});
});

describe('track progress', () => {
	it('uses the actual alignment points and clamps overdrag at both ends', () => {
		const state = createState({ align: 'center' });
		state.visibleTrackWidth = 200;
		state.slideWidths = [80, 120, 150, 50];
		state.slideOffsets = [0, 80, 200, 350];
		expect(state.progress).toBe(0);
		state.motionState = 'dragging';
		state.trackPosition = -70;
		expect(state.progress).toBe(0);
		state.trackPosition = 40;
		expect(state.progress).toBeCloseTo(100 / 335);
		expect(state.pageProgress).toBe(0.25);
		state.trackPosition = 300;
		expect(state.progress).toBe(1);
	});

	it('wraps a full track width in either direction, including the trailing gap', () => {
		const state = createState({ loop: true });
		state.trackWidth = 420;
		state.motionState = 'dragging';
		for (const position of [315, -105, 1155]) {
			state.trackPosition = position;
			expect(state.progress).toBeCloseTo(0.75);
		}
		state.trackPosition = 420;
		expect(state.progress).toBe(0);
	});
});

describe('navigation', () => {
	it('ignores navigation beyond either end by default', () => {
		const state = createState();
		state.goToPrev();
		expect(state.currentSlideIndex).toBe(0);
		expect(state.motionState).toBe('idle');
		state.goTo(3);
		state.goToNext();
		expect(state.currentSlideIndex).toBe(3);
		expect(state.motionState).toBe('snapping');
	});

	it('rewinds between the first and last reachable positions without changing the track offset', () => {
		const state = createState({ loop: 'rewind' });
		state.visibleTrackWidth = 200;
		state.goToPrev();
		expect(state.currentSlideIndex).toBe(2);
		expect(state.trackOffset).toBe(0);
		expect(state.targetOffset).toBe(200);
		state.goToNext();
		expect(state.trackOffset).toBe(0);
		expect(state.targetOffset).toBe(0);
	});

	it('only loops when there is room to recycle the widest slide on both sides', () => {
		const state = createState({ loop: true });
		state.slideWidths = [150, 50, 100, 100];
		state.slideOffsets = [0, 150, 200, 300];
		expect(state.isLoopEnabled).toBe(true);
		state.visibleTrackWidth = 150;
		expect(state.isLoopEnabled).toBe(false);
		expect(state.canGoToPrev).toBe(false);
	});

	it('keeps the snap target and direction local when crossing the loop seam', () => {
		const state = createState({ loop: true });
		state.goToPrev();
		expect(state.currentSlideIndex).toBe(3);
		expect(state.trackOffset).toBe(-state.trackWidth);
		expect(state.targetOffset).toBe(-100);
		expect(state.direction).toBe('backward');
		state.goToNext();
		expect(state.currentSlideIndex).toBe(0);
		expect(state.trackOffset).toBe(0);
		expect(state.targetOffset).toBe(0);
		expect(state.direction).toBe('forward');
	});

	it('previews a wrapped drag without moving the committed target', () => {
		const state = createState({ loop: true });
		state.motionState = 'dragging';
		state.trackPosition = -80;
		state.previewDrag(-1);
		expect(state.currentSlideIndex).toBe(3);
		expect(state.currentSlide).toBe(state.slides[3]);
		expect(state.progress).toBeCloseTo(0.8);
		expect(state.pageProgress).toBe(1);
		expect(state.committedIndex).toBe(0);
		expect(state.trackOffset).toBe(0);
		expect(state.targetOffset).toBe(0);

		state.goTo(0);
		expect(state.currentSlideIndex).toBe(0);
		expect(state.direction).toBe('forward');
		expect(state.motionState).toBe('snapping');
	});

	it('returns to idle when released exactly on the snap point', () => {
		const state = createState();
		state.motionState = 'dragging';
		state.trackPosition = 100;
		state.goTo(1);
		expect(state.currentSlideIndex).toBe(1);
		expect(state.motionState).toBe('idle');
	});
});

describe('autoplay', () => {
	it('pauses during a drag preview and stops only after committing the final slide', () => {
		const state = createState({ autoplay: true });
		expect(state.autoplayState).toBe('playing');
		state.motionState = 'drag-starting';
		expect(state.autoplayState).toBe('paused');
		state.motionState = 'dragging';
		state.previewDrag(3);
		expect(state.autoplayState).toBe('paused');
		state.goTo(3);
		expect(state.autoplayState).toBe('stopped');
	});

	it('resumes only after all enabled pause conditions clear', () => {
		const state = createState({
			autoplay: { pauseOnHover: true, pauseOnFocus: false, pauseOnVisibilityChange: true },
		});
		state.isFocused = true;
		expect(state.isPlaying).toBe(true);
		state.isHovered = true;
		expect(state.autoplayState).toBe('paused');
		state.isVisible = false;
		state.isHovered = false;
		expect(state.autoplayState).toBe('paused');
		state.isAutoplayPausedUntilResume = true;
		state.isVisible = true;
		expect(state.autoplayState).toBe('paused');
		state.isAutoplayPausedUntilResume = false;
		expect(state.isPlaying).toBe(true);
	});

	it('stops when all slides fit even with rewind enabled', () => {
		const state = createState({ autoplay: true, loop: 'rewind' });
		state.goTo(3);
		expect(state.isPlaying).toBe(true);
		state.visibleTrackWidth = 400;
		expect(state.autoplayState).toBe('stopped');
	});
});
