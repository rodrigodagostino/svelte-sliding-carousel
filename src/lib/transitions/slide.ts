import { createTransition } from '#lib/core/transitions.js';
import type { TransitionOptions } from '#lib/types/index.js';

export function slide(options: TransitionOptions = {}) {
	return createTransition('slide', options, {});
}
