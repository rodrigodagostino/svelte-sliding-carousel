import { expect, it, vi } from 'vitest';
import {
	dispatch,
	endPointerSession,
	getClickDeviceType,
	isActivePointer,
	startPointerSession,
} from './events.js';

it('distinguishes pointer, keyboard and scripted clicks', () => {
	expect(getClickDeviceType({ detail: 1, isTrusted: true })).toBe('pointer');
	expect(getClickDeviceType({ detail: 0, isTrusted: true })).toBe('keyboard');
	expect(getClickDeviceType({ detail: 0, isTrusted: false })).toBe('programmatic');
});

it('bubbles the navigation event and its input details to the parent', () => {
	const parent = document.createElement('div');
	const button = document.createElement('button');
	parent.append(button);
	const listener = vi.fn();
	parent.addEventListener('snapstart', listener);

	dispatch(button, 'snapstart', { deviceType: 'keyboard' });

	expect(listener).toHaveBeenCalledExactlyOnceWith(
		expect.objectContaining({ target: button, detail: { deviceType: 'keyboard' } })
	);
});

it('removes listeners when a pointer session is replaced or ended', () => {
	const target = new EventTarget();
	const previous = vi.fn();
	const current = vi.fn();
	const first = startPointerSession(null);
	target.addEventListener('pointerup', previous, { signal: first.signal });
	const second = startPointerSession(first);
	target.addEventListener('pointerup', current, { signal: second.signal });

	target.dispatchEvent(new PointerEvent('pointerup'));
	expect(previous).not.toHaveBeenCalled();
	expect(current).toHaveBeenCalledOnce();

	expect(endPointerSession(second)).toBeNull();
	target.dispatchEvent(new PointerEvent('pointerup'));
	expect(current).toHaveBeenCalledOnce();
	expect(endPointerSession(null)).toBeNull();
});

it('accepts only the pointer captured for the current drag', () => {
	const event = new PointerEvent('pointermove', { pointerId: 3 });
	expect(isActivePointer(event, 3)).toBe(true);
	expect(isActivePointer(event, 8)).toBe(false);
	expect(isActivePointer(event, null)).toBe(false);
});
