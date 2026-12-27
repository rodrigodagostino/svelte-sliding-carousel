// In a loop, place each slide on the nearer side of the current page.
export function getStackPosition(index: number, page: number, count: number, loop: boolean) {
	if (!loop || !count) return index - Math.max(0, Math.min(count - 1, page));
	const offset = index - page;
	return offset - Math.round(offset / count) * count;
}

export function getCardStyles(position: number, direction: number, isVertical: boolean) {
	const depth = Math.min(3, Math.abs(position));
	const side = Math.sign(position) * direction;
	// Separate the two front cards as they trade places in the stack.
	const spread = depth < 1 ? Math.sin(Math.PI * depth) ** 2 : 0;
	const rest = depth <= 1 ? depth * 6 : 6 + (depth - 1) * 4;
	const offset = (rest + (28 - rest) * spread) * side;
	const rotation = (depth * 2 + spread * 5) * side;
	const scale = 0.88 - depth * 0.055;
	return {
		transform: `translate${isVertical ? 'Y' : 'X'}(${offset}%) rotate(${rotation}deg) scale(${scale})`,
		opacity: Math.min(1, 3 - depth),
		zIndex: Math.round((3 - depth) * 100),
	};
}

export function getCoverflowTransform(position: number, isVertical: boolean) {
	const angle = Math.max(-1, Math.min(1, position)) * -45;
	const offset = -position * 18;
	const depth = -Math.abs(position) * 140;
	return isVertical
		? `translate3d(0, ${offset}%, ${depth}px) rotateX(${-angle}deg)`
		: `translate3d(${offset}%, 0, ${depth}px) rotateY(${angle}deg)`;
}
