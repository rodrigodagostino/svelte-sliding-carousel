import { createContext } from 'svelte';
import { autoplay, autoScroll, wheel } from '#lib/modules/index.js';
import { slide, fade, coverflow, focus, cards } from '#lib/transitions/index.js';
import type {
	CarouselRootProps,
	CarouselTransition,
	CardsOptions,
	CoverflowOptions,
} from '#lib/types/index.js';

const transitions = { slide, fade, coverflow, focus, cards };
export type DemoTransitionType = keyof typeof transitions;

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
		transition?: (options: DemoProps['transition']) => CarouselTransition;
	} = {}
) {
	const layout = getLayoutContext();
	const instances = {
		autoplay: overrides.autoplay ?? autoplay(),
		autoScroll: overrides.autoScroll ?? autoScroll(),
		wheel: overrides.wheel ?? wheel(),
	};
	const modules = $derived(layout.enabledModules.map((name) => instances[name]));
	const builtInTransitionType = $derived.by(() => {
		const type = layout.props.transition?.type ?? 'slide';
		return Object.hasOwn(transitions, type) ? (type as DemoTransitionType) : 'slide';
	});
	const transition = $derived(
		(overrides.transition ?? transitions[builtInTransitionType])(layout.props.transition)
	);
	const props = $derived({ ...layout.props, transition, modules });

	return {
		get builtInTransitionType() {
			return builtInTransitionType;
		},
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
