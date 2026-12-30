import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import type { CarouselAPI, CarouselModule } from '#lib/types/index.js';

export function setupModules(getModules: () => readonly CarouselModule[], api: CarouselAPI) {
	const context = Object.freeze({ api });
	const installed = new SvelteMap<string, { module: CarouselModule; dispose: () => void }>();

	$effect(() => {
		const selected = new SvelteMap<string, CarouselModule>();
		for (const module of getModules()) {
			const { kind } = module;
			if (selected.has(kind)) {
				// eslint-disable-next-line svelte/no-inspect -- Svelte removes this warning in production across bundlers.
				$inspect(kind).with((_, name) => {
					console.warn(`Carousel.Root ignored conflicting module "${name}".`);
				});
				continue;
			}
			selected.set(kind, module);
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
	};
}
