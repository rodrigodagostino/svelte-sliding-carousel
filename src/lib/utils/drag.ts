const MAX_OVERDRAG = 120;
const FLICK_SPEED = 0.6; // px/ms
const VELOCITY_WINDOW = 80; // ms

export function applyResistance(position: number, min: number, max: number) {
	const edge = Math.max(min, Math.min(max, position));
	const excess = position - edge;
	return edge + (excess * MAX_OVERDRAG) / (Math.abs(excess) + MAX_OVERDRAG);
}

// Undo the rubber band when grabbing a track that's still bouncing back.
export function removeResistance(position: number, min: number, max: number) {
	const edge = Math.max(min, Math.min(max, position));
	const excess = position - edge;
	if (Math.abs(excess) >= MAX_OVERDRAG) return position;
	return edge + (excess * MAX_OVERDRAG) / (MAX_OVERDRAG - Math.abs(excess));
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

// A slow drag snaps at the midpoint. A flick shifts that threshold toward the
// starting edge, leaving a small margin to avoid skipping a just-reached slide.
function shouldAdvance(distance: number, span: number, velocity: number) {
	const speed = Math.max(-1, Math.min(1, velocity / FLICK_SPEED));
	return distance >= span * (0.5 - 0.48 * speed);
}

export function getDragIndex(
	position: number,
	velocity: number,
	offsets: number[],
	loopWidth: number,
	rewindFrom?: number
) {
	const last = offsets.length - 1;
	if (last < 1) return 0;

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
	const advance = shouldAdvance(local - offsets[lower], upperOffset - offsets[lower], velocity);
	return cycle * offsets.length + lower + (advance ? 1 : 0);
}
