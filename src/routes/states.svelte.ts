import { createContext } from 'svelte';
import { autoplay, autoScroll, wheel } from '#lib/modules/index.js';
import type { CarouselRootProps } from '#lib/types/index.js';

export const moduleNames = ['autoplay', 'autoScroll', 'wheel'] as const;
export type ModuleName = (typeof moduleNames)[number];

const [getLayoutContext, setLayoutState] = createContext<{
	readonly props: CarouselRootProps;
	setProp<K extends keyof CarouselRootProps>(key: K, value: CarouselRootProps[K]): void;
	readonly enabledModules: readonly ModuleName[];
	setModuleEnabled(name: ModuleName, enabled: boolean): void;
}>();

export { setLayoutState };

export function getLayoutState(
	overrides: {
		autoplay?: ReturnType<typeof autoplay>;
		autoScroll?: ReturnType<typeof autoScroll>;
		wheel?: ReturnType<typeof wheel>;
	} = {}
) {
	const layout = getLayoutContext();
	const instances = {
		autoplay: overrides.autoplay ?? autoplay(),
		autoScroll: overrides.autoScroll ?? autoScroll(),
		wheel: overrides.wheel ?? wheel(),
	};
	const modules = $derived(layout.enabledModules.map((name) => instances[name]));
	const props = $derived({ ...layout.props, modules });

	return {
		get props() {
			return props;
		},
		get playback() {
			return layout.enabledModules.includes('autoScroll')
				? instances.autoScroll
				: instances.autoplay;
		},
		isModuleEnabled: (name: ModuleName) => layout.enabledModules.includes(name),
		setModuleEnabled: layout.setModuleEnabled,
		setProp: layout.setProp,
	};
}
