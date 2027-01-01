import { expect, it } from 'vitest';
import { readPosition } from './drag.js';

it('reads the track translation in the direction of travel', ({ onTestFinished }) => {
	const track = document.createElement('div');
	document.body.append(track);
	onTestFinished(() => track.remove());

	const horizontal = { directionStep: 1, isVertical: false, transitionProperty: 'transform' };
	expect(readPosition(track, horizontal)).toBe(0);
	track.style.transform = 'translateX(-125.5px)';
	expect(readPosition(track, horizontal)).toBe(125.5);
	track.style.transform = 'translate3d(80px, 20px, 1px)';
	expect(readPosition(track, { ...horizontal, directionStep: -1 })).toBe(80);
	expect(readPosition(track, { ...horizontal, isVertical: true })).toBe(-20);
});
