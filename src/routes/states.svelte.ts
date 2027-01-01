import { createContext } from 'svelte';
import { autoplay, autoScroll, wheel } from '#lib/modules/index.js';
import * as transitions from '#lib/transitions/index.js';
import type {
	CarouselRootProps,
	CarouselTransition,
	CardsOptions,
	CoverflowOptions,
} from '#lib/types/index.js';

// The demo controls edit JSON. Build the instance only when passing props to the root.
export type DemoProps = Omit<CarouselRootProps, 'transition'> & {
	transition?: CardsOptions & CoverflowOptions & { type?: CarouselTransition['type'] };
};

export const moduleNames = ['autoplay', 'autoScroll', 'wheel'] as const;
export type ModuleName = (typeof moduleNames)[number];

const [getLayoutContext, setLayoutState] = createContext<{
	readonly props: DemoProps;
	setProp<K extends keyof DemoProps>(key: K, value: DemoProps[K]): void;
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
	const transition = $derived.by(() => {
		const options = layout.props.transition;
		const factory = transitions[options?.type ?? 'slide'] ?? transitions.slide;
		return factory(options);
	});
	const props = $derived({ ...layout.props, transition, modules });

	return {
		get transition() {
			return layout.props.transition;
		},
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
