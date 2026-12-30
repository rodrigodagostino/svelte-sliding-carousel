import { describe, expect, it } from 'vitest';
import { createWheelTracker, getWheelDelta, resolveWheelOptions } from './wheel.js';

describe('resolveWheelOptions', () => {
	it('fills in defaults and bounds the threshold', () => {
		expect(resolveWheelOptions(true)).toEqual({
			axis: 'x',
			threshold: 40,
			releaseOnEdges: true,
			invert: false,
		});
		expect(resolveWheelOptions({ axis: 'both', threshold: -1, releaseOnEdges: false })).toEqual({
			axis: 'both',
			threshold: 0,
			releaseOnEdges: false,
			invert: false,
		});
		expect(resolveWheelOptions({ threshold: Infinity }).threshold).toBe(40);
	});
});

describe('getWheelDelta', () => {
	const track = { clientWidth: 320, clientHeight: 180 };
	const sample = { deltaMode: 0, deltaX: 6, deltaY: -12, shiftKey: false };

	it('uses the dominant axis and leaves vertical and diagonal ties to the page by default', () => {
		expect(getWheelDelta(sample, 'x', track)).toBeUndefined();
		expect(getWheelDelta({ ...sample, deltaX: 12 }, 'x', track)).toBeUndefined();
		expect(getWheelDelta({ ...sample, deltaY: 1 }, 'y', track)).toBeUndefined();
		expect(getWheelDelta(sample, 'both', track)).toEqual({ axis: 'y', delta: -12 });
		expect(getWheelDelta({ ...sample, deltaX: 0, deltaY: 0 }, 'both', track)).toBeUndefined();
	});

	it('handles Shift + wheel before and after browser axis translation', () => {
		const shifted = { ...sample, shiftKey: true };
		expect(getWheelDelta({ ...shifted, deltaX: 0 }, 'x', track)).toEqual({ axis: 'x', delta: -12 });
		expect(getWheelDelta({ ...shifted, deltaY: 0 }, 'x', track)).toEqual({ axis: 'x', delta: 6 });
	});

	it('converts line and page units into pixels', () => {
		expect(getWheelDelta({ ...sample, deltaMode: 1 }, 'y', track)?.delta).toBe(-192);
		const page = { ...sample, deltaMode: 2, deltaX: 0, deltaY: -1 };
		expect(getWheelDelta(page, 'y', track)?.delta).toBe(-180);
		expect(getWheelDelta({ ...page, shiftKey: true }, 'x', track)?.delta).toBe(-320);
	});
});

describe('createWheelTracker', () => {
	it('counts successive wheel steps without waiting for inactivity', () => {
		const move = createWheelTracker(40);
		expect([0, 55, 100, 135].map((time) => move(100, 'y', time))).toEqual([true, true, true, true]);
	});

	it('accumulates each group of smaller wheel steps up to the configured threshold', () => {
		const move = createWheelTracker(120);
		expect([0, 60, 120, 180].map((time) => move(-60, 'x', time))).toEqual([
			false,
			true,
			false,
			true,
		]);
	});

	it('keeps tiny repeated trackpad deltas in one gesture even at zero threshold', () => {
		const move = createWheelTracker(0);
		expect(move(2, 'x', 0)).toBe(true);
		expect(move(2, 'x', 10)).toBe(false);
	});

	it('filters a plateau and repeated values in the tail of a swipe', () => {
		const move = createWheelTracker(40);
		const deltas = [10, 30, 60, 60, 45, 45, 15, 5];
		expect(deltas.filter((delta, index) => move(delta, 'x', index * 10))).toEqual([30]);
	});

	it('accumulates a swipe once and filters momentum even across a long tail', () => {
		const move = createWheelTracker(40);
		const deltas = [3, 8, 14, 22, 35, 34, 21, 12, 7, 4, 2, 1];
		expect(deltas.filter((delta, index) => move(delta, 'x', index * 30))).toEqual([22]);
		expect(move(40, 'x', 480)).toBe(true);
	});

	it('starts fresh on reversal, an axis change or inactivity', () => {
		const move = createWheelTracker(40);
		expect(move(35, 'x', 0)).toBe(false);
		expect(move(-20, 'x', 10)).toBe(false);
		expect(move(-20, 'y', 20)).toBe(false);
		expect(move(-20, 'y', 200)).toBe(false);
		expect(move(-20, 'y', 210)).toBe(true);
		expect(move(40, 'y', 220)).toBe(true);
	});

	it('recognizes a second push while the first is slowing down', () => {
		const move = createWheelTracker(40);
		const deltas = [50, 80, 32, 7, 2, 4, 19, 23];
		expect(deltas.filter((delta, index) => move(delta, 'x', index * 10))).toEqual([50, 23]);
	});
});
