import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import type { CarouselAPI, CarouselModule, CarouselModuleContext } from '#lib/types/index.js';
import type { CarouselState } from '#lib/states/carousel.svelte.js';
import type { MotionLifecycle } from './motion/lifecycle.svelte.js';

// Only built-in modules need to coordinate with private motion state.
const internals = new WeakMap<
	CarouselModuleContext,
	{ carousel: CarouselState; lifecycle: MotionLifecycle }
>();

export function getModuleInternals(context: CarouselModuleContext) {
	return internals.get(context)!;
}

export function setupModules(
	getModules: () => readonly CarouselModule[],
	api: CarouselAPI,
	carousel: CarouselState,
	lifecycle: MotionLifecycle
) {
	const context = Object.freeze({ api });
	internals.set(context, { carousel, lifecycle });
	const installed = new SvelteMap<string, { module: CarouselModule; dispose: () => void }>();

	$effect(() => {
		const selected = new SvelteMap<string, CarouselModule>();
		for (const module of getModules()) {
			const { kind } = module;
			const key = kind === 'autoScroll' ? 'autoplay' : kind;
			if (selected.has(key)) {
				// eslint-disable-next-line svelte/no-inspect -- Svelte removes this warning in production across bundlers.
				$inspect(kind).with((_, name) => {
					console.warn(`Carousel.Root ignored conflicting module "${name}".`);
				});
				continue;
			}
			selected.set(key, module);
		}

		// Keep each instance's effects alive across unrelated prop and module changes.
		untrack(() => {
			for (const [key, { module, dispose }] of installed) {
				if (selected.get(key) === module) continue;
				dispose();
				installed.delete(key);
			}
			for (const [key, module] of selected) {
				if (installed.has(key)) continue;
				const dispose = $effect.root(() => module.setup(context));
				installed.set(key, { module, dispose });
			}
		});
	});

	return () => {
		for (const { dispose } of installed.values()) dispose();
		internals.delete(context);
	};
}
