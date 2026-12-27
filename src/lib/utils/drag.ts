import type { DragOptions } from '../types/props.js';

export function readPosition(track: HTMLElement, directionStep: number, stacked = false) {
	const style = getComputedStyle(track);
	if (stacked) return parseFloat(style.getPropertyValue('--ssc-stack-position')) || 0;
	const { transform } = style;
	return transform === 'none' ? 0 : -new DOMMatrixReadOnly(transform).m41 * directionStep;
}

const defaults: Required<DragOptions> = {
	startThreshold: 4,
	snapThreshold: 0.5,
	updateCurrentSlideIndex: 'release',
	maxOverdrag: 120,
	velocitySensitivity: 1,
};

export function resolveDragOptions(draggable: boolean | DragOptions = true) {
	const options = typeof draggable === 'object' ? draggable : {};
	function value(key: Exclude<keyof DragOptions, 'updateCurrentSlideIndex'>) {
		const number = options[key];
		return number !== undefined && Number.isFinite(number) ? Math.max(0, number) : defaults[key];
	}
	return {
		updateCurrentSlideIndex: options.updateCurrentSlideIndex ?? defaults.updateCurrentSlideIndex,
		startThreshold: value('startThreshold'),
		snapThreshold: Math.min(1, value('snapThreshold')),
		maxOverdrag: value('maxOverdrag'),
		velocitySensitivity: value('velocitySensitivity'),
	};
}

const FLICK_SPEED = 0.6; // px/ms
const VELOCITY_WINDOW = 80; // ms

export function applyResistance(
	position: number,
	min: number,
	max: number,
	maxOverdrag = defaults.maxOverdrag
) {
	const edge = Math.max(min, Math.min(max, position));
	if (!maxOverdrag) return edge;
	const excess = position - edge;
	return edge + (excess * maxOverdrag) / (Math.abs(excess) + maxOverdrag);
}

// Undo the rubber band when grabbing a track that’s still bouncing back.
export function removeResistance(
	position: number,
	min: number,
	max: number,
	maxOverdrag = defaults.maxOverdrag
) {
	const edge = Math.max(min, Math.min(max, position));
	if (!maxOverdrag) return edge;
	const excess = position - edge;
	if (Math.abs(excess) >= maxOverdrag) return position;
	return edge + (excess * maxOverdrag) / (maxOverdrag - Math.abs(excess));
}

type Sample = Pick<PointerEvent, 'clientX' | 'timeStamp'>;

export function createVelocityTracker(start: Sample) {
	const samples = [start];
	return (event: Sample) => {
		samples.push(event);
		while (event.timeStamp - samples[0].timeStamp > VELOCITY_WINDOW) samples.shift();
		const first = samples[0];
		const elapsed = event.timeStamp - first.timeStamp;
		return elapsed ? (first.clientX - event.clientX) / elapsed : 0;
	};
}

export function getDragIndex(
	position: number,
	velocity: number,
	offsets: number[],
	loopWidth: number,
	rewindFrom?: number,
	options = defaults,
	origin = position
) {
	const last = offsets.length - 1;
	if (last < 1) return 0;

	const { snapThreshold, velocitySensitivity } = options;
	// A full-speed flick removes 96% of the distance required in its direction.
	// Leave a margin so releasing exactly on a snap point never skips it.
	function shouldAdvance(distance: number, span: number, speed: number) {
		if (distance === 0) return false;
		const flick = Math.max(-1, Math.min(1, (speed * velocitySensitivity) / FLICK_SPEED));
		const shift = 0.96 * flick * (flick < 0 ? 1 - snapThreshold : snapThreshold);
		return distance >= span * (snapThreshold - shift);
	}

	// Use the unresisted drag distance to qualify swipes away from either end.
	if (!loopWidth && position <= offsets[0]) {
		return rewindFrom === 0 &&
			shouldAdvance(offsets[0] - position, offsets[1] - offsets[0], -velocity)
			? last
			: 0;
	}
	if (!loopWidth && position >= offsets[last]) {
		return rewindFrom === last &&
			shouldAdvance(position - offsets[last], offsets[last] - offsets[last - 1], velocity)
			? 0
			: last;
	}

	// Keep the cycle in the returned index so a drag across the seam snaps locally.
	const cycle = loopWidth ? Math.floor((position - offsets[0]) / loopWidth) : 0;
	const local = position - cycle * loopWidth;
	const next = offsets.findIndex((offset) => offset > local);
	const lower = next === -1 ? last : next - 1;
	const upperOffset = next === -1 ? offsets[0] + loopWidth : offsets[next];
	const index = cycle * offsets.length + lower;
	const span = upperOffset - offsets[lower];
	// Measure from the starting side. Keep midpoint ties on the higher index by default.
	if (position < origin && snapThreshold !== 0.5) {
		return shouldAdvance(upperOffset - local, span, -velocity) ? index : index + 1;
	}
	return shouldAdvance(local - offsets[lower], span, velocity) ? index + 1 : index;
}
