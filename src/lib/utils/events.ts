export function dispatch(target: HTMLElement, name: string, detail: object) {
	const event = new CustomEvent(name, { bubbles: true, detail });
	target.dispatchEvent(event);
}

export function startPointerSession(pointerSession: AbortController | null) {
	pointerSession?.abort();
	return new AbortController();
}

export function endPointerSession(pointerSession: AbortController | null) {
	pointerSession?.abort();
	return null;
}

export function isActivePointer(e: PointerEvent, pointerId: PointerEvent['pointerId'] | null) {
	return e.pointerId === pointerId;
}

export function getClickDeviceType(event: Pick<MouseEvent, 'detail' | 'isTrusted'>) {
	if (event.detail > 0) return 'pointer';
	// Keyboard activation and scripted clicks both have a click count of zero.
	return event.isTrusted ? 'keyboard' : 'programmatic';
}
