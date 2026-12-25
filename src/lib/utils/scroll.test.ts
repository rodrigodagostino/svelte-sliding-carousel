import { expect, it, vi } from 'vitest';
import { getScrollOffset, getScrollPosition, startAutoScroll } from './scroll.js';

const track = {
	committedIndex: 0,
	pageOffsets: [-20, 80, 240],
	isLoopEnabled: true,
	trackWidth: 340,
};

it('measures fractional progress across the seam in either direction', () => {
	const last = { ...track, committedIndex: 2 };
	expect(getScrollOffset(track, -0.25)).toBe(-20);
	expect(getScrollOffset(last, 0.5)).toBe(40);
	expect(getScrollPosition(track, -100)).toEqual({ index: 2, fraction: -0.125 });
	expect(getScrollPosition(last, 340 * 100 + 105)).toEqual({ index: 0, fraction: 0.25 });
});

it('clamps overshoot on a finite track and skips zero-width gaps', () => {
	const finite = { ...track, isLoopEnabled: false, pageOffsets: [0, 0, 100] };
	expect(getScrollPosition(finite, -1)).toEqual({ index: 0, fraction: 0 });
	expect(getScrollPosition(finite, 25)).toEqual({ index: 1, fraction: 0.25 });
	expect(getScrollPosition(finite, 110)).toEqual({ index: 2, fraction: 0 });
});

it('uses elapsed time, caps catch-up and cancels the pending frame', ({ onTestFinished }) => {
	const frames: FrameRequestCallback[] = [];
	const cancel = vi.fn();
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
	vi.stubGlobal('cancelAnimationFrame', cancel);
	onTestFinished(() => {
		vi.unstubAllGlobals();
	});

	const distances: number[] = [];
	const stop = startAutoScroll(-40, (delta) => distances.push(delta));
	frames[0](1000);
	frames[1](1025);
	frames[2](1075);
	frames[3](5000);
	stop();
	expect(distances).toEqual([-1, -2, -4]);
	expect(cancel).toHaveBeenCalledWith(5);
});
