export function getDotRange(
	pageCount: number,
	currentSlideIndex: number,
	maxDots = pageCount,
	direction: 'forward' | 'backward' = 'forward'
) {
	const limit = Number.isFinite(maxDots) ? Math.max(1, Math.floor(maxDots)) : pageCount;
	if (limit >= pageCount) return { start: 0, end: pageCount };

	// For even limits, use the middle dot in the direction of travel.
	const middle = (limit - 1) / 2;
	const before = direction === 'forward' ? Math.ceil(middle) : Math.floor(middle);
	const start = Math.max(0, Math.min(currentSlideIndex - before, pageCount - limit));
	return { start, end: start + limit };
}

/** One-based distance to the nearest hidden page. The range end is exclusive. */
export function getDotEdgeDepth(index: number, start: number, end: number, pageCount: number) {
	const fromStart = start > 0 ? index - start + 1 : Infinity;
	const fromEnd = end < pageCount ? end - index : Infinity;
	const depth = Math.min(fromStart, fromEnd);
	return depth === Infinity ? undefined : depth;
}
