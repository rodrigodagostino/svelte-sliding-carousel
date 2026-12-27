import { describe, expect, it } from 'vitest';
import {
	applyResistance,
	createVelocityTracker,
	getDragIndex,
	removeResistance,
	resolveDragOptions,
} from './drag.js';

describe('resolveDragOptions', () => {
	const defaults = {
		startThreshold: 4,
		snapThreshold: 0.5,
		updateCurrentSlideIndex: 'release',
		maxOverdrag: 120,
		velocitySensitivity: 1,
	};

	it('fills in defaults for boolean and partial options', () => {
		expect(resolveDragOptions()).toEqual(defaults);
		expect(resolveDragOptions(false)).toEqual(defaults);
		expect(resolveDragOptions({ updateCurrentSlideIndex: 'drag', startThreshold: 0 })).toEqual({
			...defaults,
			updateCurrentSlideIndex: 'drag',
			startThreshold: 0,
		});
	});

	it('bounds thresholds and replaces non-finite values with defaults', () => {
		expect(
			resolveDragOptions({
				startThreshold: 10,
				snapThreshold: 2,
				maxOverdrag: -5,
				velocitySensitivity: NaN,
			})
		).toEqual({ ...defaults, startThreshold: 10, snapThreshold: 1, maxOverdrag: 0 });
		expect(
			resolveDragOptions({
				startThreshold: -1,
				snapThreshold: -0.1,
				maxOverdrag: Infinity,
				velocitySensitivity: 0,
			})
		).toEqual({ ...defaults, startThreshold: 0, snapThreshold: 0, velocitySensitivity: 0 });
	});
});

describe('drag resistance', () => {
	it.each([
		[-220, -160],
		[240, 240],
		[520, 460],
	])('preserves the track position when re-grabbing a drag at %i', (position, displayed) => {
		expect(applyResistance(position, -100, 400)).toBe(displayed);
		expect(removeResistance(displayed, -100, 400)).toBe(position);
	});

	it('approaches the configured overdrag limit without reaching it', () => {
		expect(applyResistance(-40, 0, 400, 40)).toBe(-20);
		expect(removeResistance(-20, 0, 400, 40)).toBe(-40);
		expect(applyResistance(-2000, 0, 400, 40)).toBeGreaterThan(-40);
		expect(applyResistance(2000, 0, 400, 40)).toBeLessThan(440);
	});

	it('leaves positions at or beyond the resistance limit intact when re-grabbing', () => {
		expect(removeResistance(-40, 0, 400, 40)).toBe(-40);
		expect(removeResistance(450, 0, 400, 40)).toBe(450);
	});

	it.each([
		[-100, 0],
		[200, 200],
		[500, 400],
	])('clamps %i when overdrag is disabled', (position, expected) => {
		expect(applyResistance(position, 0, 400, 0)).toBe(expected);
		expect(removeResistance(position, 0, 400, 0)).toBe(expected);
	});
});

describe('createVelocityTracker', () => {
	it('measures signed pixels per millisecond over the most recent 80 ms', () => {
		const velocity = createVelocityTracker({ clientY: 0, clientX: 200, timeStamp: 0 }, 'clientX');
		expect(velocity({ clientY: 0, clientX: 160, timeStamp: 40 })).toBe(1);
		expect(velocity({ clientY: 0, clientX: 180, timeStamp: 80 })).toBe(0.25);
		expect(velocity({ clientY: 0, clientX: 190, timeStamp: 100 })).toBe(-0.5);
		expect(velocity({ clientY: 0, clientX: 190, timeStamp: 181 })).toBe(0);
	});

	it('measures vertical velocity independently of horizontal movement', () => {
		const velocity = createVelocityTracker({ clientX: 0, clientY: 100, timeStamp: 0 }, 'clientY');
		expect(velocity({ clientX: 40, clientY: 80, timeStamp: 40 })).toBe(0.5);
	});

	it('reports zero when no time has elapsed', () => {
		const velocity = createVelocityTracker({ clientY: 0, clientX: 200, timeStamp: 0 }, 'clientX');
		expect(velocity({ clientY: 0, clientX: 160, timeStamp: 0 })).toBe(0);
	});
});

describe('getDragIndex', () => {
	it('stays at zero without a second snap point', () => {
		expect(getDragIndex(400, 1, [], 0)).toBe(0);
		expect(getDragIndex(-400, -1, [0], 400)).toBe(0);
	});

	it('uses local midpoints on uneven slides and breaks ties toward the higher index', () => {
		const offsets = [-100, 200, 600, 760];
		expect(getDragIndex(679, 0, offsets, 0)).toBe(2);
		expect(getDragIndex(680, 0, offsets, 0)).toBe(3);
		expect(getDragIndex(900, 1, offsets, 0)).toBe(3);
		expect(getDragIndex(-300, -1, offsets, 0)).toBe(0);
	});

	it('allows short flicks in either direction but never skips a reached snap point', () => {
		const offsets = [0, 800, 1600];
		expect(getDragIndex(40, 0, offsets, 0)).toBe(0);
		expect(getDragIndex(40, 1, offsets, 0)).toBe(1);
		expect(getDragIndex(760, -1, offsets, 0)).toBe(0);
		expect(getDragIndex(800, 1, offsets, 0)).toBe(1);
	});

	it('allows slower flicks with increased sensitivity', () => {
		const offsets = [0, 400, 800];
		const options = resolveDragOptions({ velocitySensitivity: 2 });
		expect(getDragIndex(40, 0.3, offsets, 0)).toBe(0);
		expect(getDragIndex(40, 0.3, offsets, 0, undefined, options)).toBe(1);
	});

	it('preserves the absolute cycle across the loop seam in either direction', () => {
		const offsets = [-100, 200, 600];
		expect(getDragIndex(-350, 0, offsets, 1000)).toBe(-1);
		expect(getDragIndex(-130, -1, offsets, 1000)).toBe(-1);
		expect(getDragIndex(850, 0, offsets, 1000)).toBe(3);
		expect(getDragIndex(2200, 0, offsets, 1000)).toBe(7);
	});

	it('requires a qualifying outward swipe from an edge to rewind', () => {
		const offsets = [0, 400, 800];
		expect(getDragIndex(-60, 0, offsets, 0, 0)).toBe(0);
		expect(getDragIndex(-60, -1, offsets, 0, 0)).toBe(2);
		expect(getDragIndex(1100, 0, offsets, 0, 2)).toBe(0);
		expect(getDragIndex(1100, 1, offsets, 0, 1)).toBe(2);
	});

	describe('with a distance-only quarter-slide threshold', () => {
		const offsets = [0, 400, 600];
		const options = resolveDragOptions({ snapThreshold: 0.25, velocitySensitivity: 0 });

		it('measures from the starting side and ignores velocity', () => {
			expect(getDragIndex(99, 1, offsets, 0, undefined, options, 0)).toBe(0);
			expect(getDragIndex(100, 0, offsets, 0, undefined, options, 0)).toBe(1);
			expect(getDragIndex(550, 0, offsets, 0, undefined, options, 600)).toBe(1);
			expect(getDragIndex(551, -1, offsets, 0, undefined, options, 600)).toBe(2);
		});

		it('uses the seam width for loops and the adjacent slide spacing for rewind', () => {
			expect(getDragIndex(-100, 0, offsets, 1200, undefined, options, 0)).toBe(0);
			expect(getDragIndex(-150, 0, offsets, 1200, undefined, options, 0)).toBe(-1);
			expect(getDragIndex(-100, 0, offsets, 0, 0, options, 0)).toBe(2);
			expect(getDragIndex(650, 0, offsets, 0, 2, options, 600)).toBe(0);
		});
	});
});
