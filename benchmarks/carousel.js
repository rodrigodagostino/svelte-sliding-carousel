import { flushSync, mount } from 'svelte';
import Fixture from '../src/lib/fixtures/Carousel.svelte';
import { autoScroll } from '../src/lib/modules/index.ts';
import * as transitions from '../src/lib/transitions/index.ts';

export function setup({ count, transition, motion }) {
	const options = {
		loop: true,
		transition: transitions[transition](),
		modules: motion === 'scroll' ? [autoScroll({ speed: 240, pauseOnHover: false })] : [],
	};
	const fixture = mount(Fixture, { target: document.body, props: { options } });
	fixture.replace(Array.from({ length: count }, (_, index) => `slide-${index}`));
	flushSync();
	return fixture.getAPI();
}
