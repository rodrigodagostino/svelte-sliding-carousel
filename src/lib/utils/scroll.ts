interface ScrollTrack {
	readonly committedIndex: number;
	readonly pageOffsets: readonly number[];
	readonly isLoopEnabled: boolean;
	readonly trackWidth: number;
}

function pageDistance(track: ScrollTrack, index: number, step: number) {
	const offsets = track.pageOffsets;
	if (offsets[index] === undefined) return 0;
	const adjacent = offsets[index + step];
	if (adjacent !== undefined) return (adjacent - offsets[index]) * step;
	// The last page and the first page of the next cycle straddle the seam.
	return track.isLoopEnabled ? track.trackWidth + offsets[0] - offsets.at(-1)! : 0;
}

export function getScrollOffset(track: ScrollTrack, fraction: number) {
	return fraction * pageDistance(track, track.committedIndex, Math.sign(fraction));
}

export function getScrollPosition(track: ScrollTrack, distance: number) {
	let index = track.committedIndex;
	// Discard complete revolutions and visit only the pages crossed in this frame.
	if (track.isLoopEnabled) distance %= track.trackWidth;
	const step = Math.sign(distance);
	const count = track.pageOffsets.length;
	for (let i = 0; distance && i < count; i++) {
		const next = index + step;
		if (!track.isLoopEnabled && (next < 0 || next >= count)) break;
		const span = pageDistance(track, index, step);
		if (Math.abs(distance) < span) return { index, fraction: distance / span };
		distance -= step * span;
		index = (next + count) % count;
	}
	return { index, fraction: 0 };
}

export function startAutoScroll(velocity: number, advance: (delta: number) => void) {
	let previous: number | undefined;
	let frame = requestAnimationFrame(animate);
	function animate(now: number) {
		frame = requestAnimationFrame(animate);
		if (previous !== undefined) {
			// Limit catch-up after a suspended tab or a stalled frame.
			const elapsed = Math.min(now - previous, 100);
			advance(velocity * (elapsed / 1000));
		}
		previous = now;
	}
	return () => cancelAnimationFrame(frame);
}
