import { describe, expect, it, vi } from 'vitest';
import { setCarouselState } from './carousel.svelte.js';
import type { CarouselRootProps } from '../types/props.js';

// Keep the reactive state independent of a mounted component tree.
vi.mock('svelte', () => ({ setContext: (_key: symbol, state: unknown) => state }));

function createState(props: CarouselRootProps = {}) {
	const state = setCarouselState();
	state.root.props = props;
	state.track.sizeInView = 100;
	state.slides.offsets = [0, 100, 200, 300];
	state.slides.sizes = [100, 100, 100, 100];
	state.slides.offsets.forEach((_, index) =>
		state.slides.indices.set(document.createElement('li'), index)
	);
	state.track.size = 400;
	return state;
}

describe('page offsets', () => {
	it('limits start-aligned navigation to the remaining scroll distance', () => {
		const state = createState({ draggable: true });
		state.track.sizeInView = 250;
		expect(state.pages.offsets).toEqual([0, 100, 150]);
		expect(state.slides.count).toBe(4);
		expect(state.pages.count).toBe(3);
		expect(state.pages.progress).toBeCloseTo(1 / 3);
		expect(state.navigation.lastNavigableIndex).toBe(2);
		expect(state.motion.isDraggable).toBe(true);

		state.track.sizeInView = 400;
		expect(state.pages.offsets).toEqual([0]);
		expect(state.pages.count).toBe(1);
		expect(state.track.progress).toBe(0);
		expect(state.pages.progress).toBe(1);
		expect(state.motion.isDraggable).toBe(false);
		expect(state.navigation.canGoToNext).toBe(false);
	});

	it('avoids an extra snap point for a one-pixel rounding difference', () => {
		const state = createState();
		state.track.sizeInView = 199;
		expect(state.pages.offsets).toEqual([0, 100, 200]);
	});

	it('aligns each slide using its own measured width', () => {
		const state = createState({ align: 'center' });
		state.track.sizeInView = 200;
		state.slides.sizes = [80, 120, 150, 50];
		state.slides.offsets = [0, 80, 200, 350];
		expect(state.pages.offsets).toEqual([-60, 40, 175, 275]);
		state.root.props.align = 'end';
		expect(state.pages.offsets).toEqual([-120, 0, 150, 200]);
	});
});

describe('track progress', () => {
	it('uses the actual alignment points and clamps overdrag at both ends', () => {
		const state = createState({ align: 'center' });
		state.track.sizeInView = 200;
		state.slides.sizes = [80, 120, 150, 50];
		state.slides.offsets = [0, 80, 200, 350];
		expect(state.track.progress).toBe(0);
		state.motion.state = 'dragging';
		state.track.measuredPosition = -70;
		expect(state.track.progress).toBe(0);
		state.track.measuredPosition = 40;
		expect(state.track.progress).toBeCloseTo(100 / 335);
		expect(state.pages.progress).toBe(0.25);
		state.track.measuredPosition = 300;
		expect(state.track.progress).toBe(1);
	});

	it('wraps a full track width in either direction, including the trailing gap', () => {
		const state = createState({ loop: true });
		state.track.size = 420;
		state.motion.state = 'dragging';
		for (const position of [315, -105, 1155]) {
			state.track.measuredPosition = position;
			expect(state.track.progress).toBeCloseTo(0.75);
		}
		state.track.measuredPosition = 420;
		expect(state.track.progress).toBe(0);
	});
});

describe('navigation', () => {
	it('ignores navigation beyond either end by default', () => {
		const state = createState();
		state.navigation.goToPrev();
		expect(state.slides.current.index).toBe(0);
		expect(state.motion.state).toBe('idle');
		state.navigation.goTo(3);
		state.navigation.goToNext();
		expect(state.slides.current.index).toBe(3);
		expect(state.motion.state).toBe('snapping');
	});

	it('rewinds between the first and last reachable positions without changing the track offset', () => {
		const state = createState({ loop: 'rewind' });
		state.track.sizeInView = 200;
		state.navigation.goToPrev();
		expect(state.slides.current.index).toBe(2);
		expect(state.track.cycleOffset).toBe(0);
		expect(state.track.targetOffset).toBe(200);
		state.navigation.goToNext();
		expect(state.track.cycleOffset).toBe(0);
		expect(state.track.targetOffset).toBe(0);
	});

	it('only loops when there is room to recycle the widest slide on both sides', () => {
		const state = createState({ loop: true });
		state.slides.sizes = [150, 50, 100, 100];
		state.slides.offsets = [0, 150, 200, 300];
		expect(state.navigation.isLoopEnabled).toBe(true);
		state.track.sizeInView = 150;
		expect(state.navigation.isLoopEnabled).toBe(false);
		expect(state.navigation.canGoToPrev).toBe(false);
	});

	it('keeps the snap target and direction local when crossing the loop seam', () => {
		const state = createState({ loop: true });
		state.navigation.goToPrev();
		expect(state.slides.current.index).toBe(3);
		expect(state.track.cycleOffset).toBe(-state.track.size);
		expect(state.track.targetOffset).toBe(-100);
		expect(state.motion.direction).toBe('backward');
		state.navigation.goToNext();
		expect(state.slides.current.index).toBe(0);
		expect(state.track.cycleOffset).toBe(0);
		expect(state.track.targetOffset).toBe(0);
		expect(state.motion.direction).toBe('forward');
	});

	it('previews a wrapped drag without moving the committed target', () => {
		const state = createState({ loop: true });
		state.motion.state = 'dragging';
		state.track.measuredPosition = -80;
		state.navigation.previewDrag(-1);
		expect(state.slides.current.index).toBe(3);
		expect(state.slides.current.element).toBe(state.slides.elements[3]);
		expect(state.track.progress).toBeCloseTo(0.8);
		expect(state.pages.progress).toBe(1);
		expect(state.slides.committedIndex).toBe(0);
		expect(state.track.cycleOffset).toBe(0);
		expect(state.track.targetOffset).toBe(0);

		state.navigation.goTo(0);
		expect(state.slides.current.index).toBe(0);
		expect(state.motion.direction).toBe('forward');
		expect(state.motion.state).toBe('snapping');
	});

	it('returns to idle when released exactly on the snap point', () => {
		const state = createState();
		state.motion.state = 'dragging';
		state.track.measuredPosition = 100;
		state.navigation.goTo(1);
		expect(state.slides.current.index).toBe(1);
		expect(state.motion.state).toBe('idle');
	});
});

describe('autoplay', () => {
	it('pauses during a drag preview and stops only after committing the final slide', () => {
		const state = createState({ autoplay: true });
		expect(state.autoplay.state).toBe('playing');
		state.motion.state = 'drag-starting';
		expect(state.autoplay.state).toBe('paused');
		state.motion.state = 'dragging';
		state.navigation.previewDrag(3);
		expect(state.autoplay.state).toBe('paused');
		state.navigation.goTo(3);
		expect(state.autoplay.state).toBe('stopped');
	});

	it('resumes only after all enabled pause conditions clear', () => {
		const state = createState({
			autoplay: { pauseOnHover: true, pauseOnFocus: false, pauseOnVisibilityChange: true },
		});
		state.root.isFocused = true;
		expect(state.autoplay.isPlaying).toBe(true);
		state.root.isHovered = true;
		expect(state.autoplay.state).toBe('paused');
		state.root.isDocumentInView = false;
		state.root.isHovered = false;
		expect(state.autoplay.state).toBe('paused');
		state.autoplay.isPausedUntilResume = true;
		state.root.isDocumentInView = true;
		expect(state.autoplay.state).toBe('paused');
		state.autoplay.isPausedUntilResume = false;
		expect(state.autoplay.isPlaying).toBe(true);
	});

	it('stops when all slides fit even with rewind enabled', () => {
		const state = createState({ autoplay: true, loop: 'rewind' });
		state.navigation.goTo(3);
		expect(state.autoplay.isPlaying).toBe(true);
		state.track.sizeInView = 400;
		expect(state.autoplay.state).toBe('stopped');
	});
});

describe('continuous autoplay', () => {
	it('preserves fractional progress through resizing and takes over from the current position', () => {
		const state = createState({ autoplay: { mode: 'continuous' } });
		state.autoplay.advanceScroll(45);
		expect(state.track.displayPosition).toBe(45);
		expect(state.track.progress).toBeCloseTo(45 / 300);
		expect(state.slides.current.index).toBe(0);
		state.autoplay.isPausedUntilResume = true;
		expect(state.autoplay.state).toBe('paused');
		state.slides.offsets = [0, 200, 400, 600];
		expect(state.track.displayPosition).toBe(90);
		expect(state.track.progress).toBeCloseTo(90 / 600);
		state.navigation.goToNext();
		expect(state.motion.state).toBe('snapping');
		expect(state.track.measuredPosition).toBe(90);
		expect(state.track.displayPosition).toBe(200);
	});

	it('wraps both ways with uneven widths, center alignment and gaps', () => {
		const state = createState({ autoplay: { mode: 'continuous' }, loop: true, align: 'center' });
		state.slides.sizes = [100, 80, 120, 60];
		state.slides.offsets = [0, 110, 200, 330];
		expect(state.pages.offsets).toEqual([0, 100, 210, 310]);
		state.autoplay.advanceScroll(-95);
		expect(state.slides.current.index).toBe(3);
		expect(state.motion.direction).toBe('backward');
		expect(state.track.displayPosition).toBeCloseTo(305);
		expect(state.track.progress).toBeCloseTo(305 / 400);
		state.autoplay.advanceScroll(400000 + 105);
		expect(state.slides.current.index).toBe(0);
		expect(state.motion.direction).toBe('forward');
		expect(state.track.displayPosition).toBeCloseTo(10);
		expect(state.track.progress).toBeCloseTo(10 / 400);
		state.autoplay.advanceScroll(220);
		expect(state.pages.current).toBe(3);
		expect(state.track.displayPosition).toBeCloseTo(230);
	});

	it('stops at the actual boundary in either direction with insufficient loop space', () => {
		const state = createState({ autoplay: { mode: 'continuous' }, loop: true });
		state.track.sizeInView = 250;
		state.autoplay.advanceScroll(149);
		expect(state.autoplay.isPlaying).toBe(true);
		state.autoplay.advanceScroll(5);
		expect(state.track.displayPosition).toBe(150);
		expect(state.autoplay.state).toBe('stopped');
		state.root.props.autoplay = { mode: 'continuous', direction: 'backward' };
		expect(state.autoplay.isPlaying).toBe(true);
		state.autoplay.advanceScroll(-151);
		expect(state.track.displayPosition).toBe(0);
		expect(state.autoplay.state).toBe('stopped');
	});
});
