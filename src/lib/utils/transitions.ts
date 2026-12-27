// In a loop, place each slide on the nearer side of the current page.
export function getStackPosition(index: number, page: number, count: number, loop: boolean) {
	if (!loop || !count) return index - Math.max(0, Math.min(count - 1, page));
	const offset = index - page;
	return offset - Math.round(offset / count) * count;
}

export function getCardStyles(position: number, direction: number) {
	const depth = Math.min(3, Math.abs(position));
	const side = Math.sign(position) * direction;
	// Separate the two front cards as they trade places in the stack.
	const spread = depth < 1 ? Math.sin(Math.PI * depth) ** 2 : 0;
	const rest = depth <= 1 ? depth * 6 : 6 + (depth - 1) * 4;
	const x = (rest + (28 - rest) * spread) * side;
	const rotation = (depth * 2 + spread * 5) * side;
	const scale = 0.88 - depth * 0.055;
	return {
		transform: `translateX(${x}%) rotate(${rotation}deg) scale(${scale})`,
		opacity: Math.min(1, 3 - depth),
		zIndex: Math.round((3 - depth) * 100),
	};
}

export function getCoverflowTransform(position: number) {
	const angle = Math.max(-1, Math.min(1, position)) * -45;
	return `translate3d(${-position * 18}%, 0, ${-Math.abs(position) * 140}px) rotateY(${angle}deg)`;
}
