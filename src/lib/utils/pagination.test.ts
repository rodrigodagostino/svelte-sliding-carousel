import { describe, expect, it } from 'vitest';
import { getDotEdgeDepth, getDotRange } from './pagination.js';

describe('getDotRange', () => {
	it('includes every page when the limit is absent, non-finite or large enough', () => {
		expect(getDotRange(0, 0, 5)).toEqual({ start: 0, end: 0 });
		expect(getDotRange(3, 2, 5)).toEqual({ start: 0, end: 3 });
		expect(getDotRange(8, 6)).toEqual({ start: 0, end: 8 });
		expect(getDotRange(8, 6, NaN)).toEqual({ start: 0, end: 8 });
		expect(getDotRange(8, 6, Infinity)).toEqual({ start: 0, end: 8 });
	});

	it('rounds finite limits down to at least one dot', () => {
		expect(getDotRange(10, 5, 3.9)).toEqual({ start: 4, end: 7 });
		expect(getDotRange(10, 5, 0)).toEqual({ start: 5, end: 6 });
		expect(getDotRange(10, 5, -2)).toEqual({ start: 5, end: 6 });
	});

	it('keeps a full window at both ends', () => {
		expect(getDotRange(10, 0, 5)).toEqual({ start: 0, end: 5 });
		expect(getDotRange(10, 9, 5)).toEqual({ start: 5, end: 10 });
		expect(getDotRange(10, 1, 4, 'forward')).toEqual({ start: 0, end: 4 });
		expect(getDotRange(10, 8, 4, 'backward')).toEqual({ start: 6, end: 10 });
	});

	it('centers the current dot for odd limits in both directions', () => {
		expect(getDotRange(10, 5, 1)).toEqual({ start: 5, end: 6 });
		expect(getDotRange(10, 5, 5)).toEqual({ start: 3, end: 8 });
		expect(getDotRange(10, 5, 5, 'backward')).toEqual({ start: 3, end: 8 });
	});

	it('favors the middle dot in the direction of travel for even limits', () => {
		expect(getDotRange(10, 5, 2, 'forward')).toEqual({ start: 4, end: 6 });
		expect(getDotRange(10, 5, 2, 'backward')).toEqual({ start: 5, end: 7 });
		expect(getDotRange(10, 5, 4, 'forward')).toEqual({ start: 3, end: 7 });
		expect(getDotRange(10, 5, 4, 'backward')).toEqual({ start: 4, end: 8 });
	});

	it('keeps an even window in place when reversing one step', () => {
		expect(getDotRange(12, 6, 6, 'forward')).toEqual(getDotRange(12, 5, 6, 'backward'));
	});
});

describe('getDotEdgeDepth', () => {
	it.each([
		{ start: 0, depths: [5, 4, 3, 2, 1] },
		{ start: 3, depths: [1, 2, 3, 2, 1] },
		{ start: 5, depths: [1, 2, 3, 4, 5] },
		{ start: 3, depths: [1, 2, 2, 1] },
		{ start: 5, depths: [1] },
	])('counts from the nearest hidden page for $depths starting at $start', ({ start, depths }) => {
		const end = start + depths.length;
		expect(depths.map((_, i) => getDotEdgeDepth(start + i, start, end, 10))).toEqual(depths);
	});

	it('returns no depth when all dots are visible', () => {
		expect(getDotEdgeDepth(0, 0, 5, 5)).toBeUndefined();
		expect(getDotEdgeDepth(4, 0, 5, 5)).toBeUndefined();
	});
});
