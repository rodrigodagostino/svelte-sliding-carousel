<script lang="ts">
	import type { CarouselIconProps as IconProps } from '$lib/types/props.js';

	let { name }: IconProps = $props();
</script>

<!-- Thank you, Lucide :) -->
<!-- https://lucide.dev -->
<svg
	class="ssc-icon-{name}"
	xmlns="http://www.w3.org/2000/svg"
	width="24"
	height="24"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if name === 'chevron-left'}
		<path d="m15 18-6-6 6-6" />
	{:else if name === 'chevron-right'}
		<path d="m9 18 6-6-6-6" />
	{:else if name === 'chevrons-left'}
		<path d="m11 17-5-5 5-5" />
		<path d="m18 17-5-5 5-5" />
	{:else if name === 'chevrons-right'}
		<path d="m6 17 5-5-5-5" />
		<path d="m13 17 5-5-5-5" />
	{/if}
</svg>
