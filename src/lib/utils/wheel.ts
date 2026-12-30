import type { WheelOptions } from '../types/modules.js';

export function resolveWheelOptions(
	wheel: boolean | WheelOptions = true,
	defaultAxis: Axis = 'x'
): Required<WheelOptions> {
	const options = typeof wheel === 'object' ? wheel : {};
	const { threshold = 40 } = options;
	return {
		axis: options.axis ?? defaultAxis,
		threshold: Number.isFinite(threshold) ? Math.max(0, threshold) : 40,
		releaseOnEdges: options.releaseOnEdges ?? true,
		invert: options.invert ?? false,
	};
}

type Axis = 'x' | 'y';
type Sample = Pick<WheelEvent, 'deltaMode' | 'deltaX' | 'deltaY' | 'shiftKey'>;

export function getWheelDelta(
	{ deltaMode, deltaX, deltaY, shiftKey }: Sample,
	axis: WheelOptions['axis'],
	track: Pick<HTMLElement, 'clientWidth' | 'clientHeight'>
) {
	// Some browsers already translate Shift + wheel into horizontal movement.
	const horizontal = (shiftKey && !deltaX) || Math.abs(deltaX) > Math.abs(deltaY);
	const dominant: Axis = horizontal ? 'x' : 'y';
	if (axis !== 'both' && axis !== dominant) return;

	const delta = horizontal ? deltaX || deltaY : deltaY;
	if (!delta) return;
	// Approximate a line as 16px and a page as one track viewport.
	let unit = 1;
	if (deltaMode === 1) unit = 16;
	if (deltaMode === 2) unit = horizontal ? track.clientWidth : track.clientHeight;
	return { axis: dominant, delta: delta * unit };
}

export function hasNativeWheelTarget(target: Element, track: HTMLElement, axis: Axis) {
	if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))
		return true;

	// Leave nested scrolling regions in control for the entire gesture, even at their edges.
	const horizontal = axis === 'x';
	for (let node: Element | null = target; node && node !== track; node = node.parentElement) {
		if (horizontal ? node.scrollWidth <= node.clientWidth : node.scrollHeight <= node.clientHeight)
			continue;
		const style = getComputedStyle(node);
		const overflow = horizontal ? style.overflowX : style.overflowY;
		if (overflow === 'auto' || overflow === 'scroll') return true;
	}
	return false;
}

const GESTURE_GAP = 150; // ms

export function createWheelTracker(threshold: number) {
	let lastTime = 0;
	let lastAxis: Axis | undefined;
	let lastDelta = 0;
	let distance = 0;
	let navigated = false;
	let slowing = false;

	return (delta: number, axis: Axis, time: number) => {
		const magnitude = Math.abs(delta);
		const previous = Math.abs(lastDelta);
		// A fresh push can arrive before the previous swipe's momentum has stopped.
		const accelerating = navigated && slowing && magnitude >= Math.max(8, previous * 2);
		if (
			time - lastTime >= GESTURE_GAP ||
			axis !== lastAxis ||
			delta * lastDelta < 0 ||
			accelerating
		) {
			distance = 0;
			navigated = false;
			slowing = false;
		} else if (magnitude < previous) slowing = true;

		lastTime = time;
		lastAxis = axis;
		lastDelta = delta;
		if (navigated) return false;
		distance += magnitude;
		if (distance < threshold) return false;
		navigated = true;
		return true;
	};
}
