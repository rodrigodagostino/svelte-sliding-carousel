<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { DemoProps, getLayoutState } from './states.svelte.js';

	interface Props {
		layout: ReturnType<typeof getLayoutState>;
		sliders: readonly {
			key: Exclude<keyof NonNullable<DemoProps['transition']>, 'type' | 'easing' | 'duration'>;
			label: string;
			min: number;
			max: number;
			step: number;
			unit: string;
			value: number;
		}[];
		children?: Snippet;
	}

	let { layout, sliders, children }: Props = $props();
	const transition = $derived(layout.transition);
	const easings = ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'];
</script>

<label>
	Duration <b>{layout.props.transition.duration}ms</b>
	<input
		type="range"
		min="0"
		max="2000"
		step="10"
		aria-label="Duration"
		aria-valuetext={`${layout.props.transition.duration} milliseconds`}
		bind:value={
			() => layout.props.transition.duration,
			(duration) => layout.setProp('transition', { ...transition, duration })
		}
	/>
</label>
<label>
	Easing
	<select
		bind:value={
			() => transition?.easing ?? '',
			(easing) => layout.setProp('transition', { ...transition, easing: easing || undefined })
		}
	>
		<option value="">Default</option>
		{#each easings as easing (easing)}
			<option value={easing}>{easing}</option>
		{/each}
		{#if transition?.easing && !easings.includes(transition.easing)}
			<option value={transition.easing}>Custom</option>
		{/if}
	</select>
</label>
{#each sliders as { key, label, min, max, step, unit, value } (key)}
	{const display = $derived(`${transition?.[key] ?? value}${unit}`)}
	<label>
		{label}
		<b>{display}</b>
		<input
			type="range"
			{min}
			{max}
			{step}
			aria-label={label}
			aria-valuetext={display}
			bind:value={
				() => transition?.[key] ?? value,
				(next) => layout.setProp('transition', { ...transition, [key]: next })
			}
		/>
	</label>
{/each}
{@render children?.()}
<label>
	Direction
	<select bind:value={() => layout.props.dir ?? 'ltr', (dir) => layout.setProp('dir', dir)}>
		<option value="auto">Automatic</option>
		<option value="ltr">Left to right</option>
		<option value="rtl">Right to left</option>
	</select>
</label>
