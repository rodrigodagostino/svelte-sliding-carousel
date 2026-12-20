import { expect, it } from 'vitest';
import { readPosition } from './drag.js';

it('reads the horizontal track translation in the direction of travel', ({ onTestFinished }) => {
	const track = document.createElement('div');
	document.body.append(track);
	onTestFinished(() => track.remove());

	expect(readPosition(track, 1)).toBe(0);
	track.style.transform = 'translateX(-125.5px)';
	expect(readPosition(track, 1)).toBe(125.5);
	track.style.transform = 'translate3d(80px, 20px, 1px)';
	expect(readPosition(track, -1)).toBe(80);
});
