<!--
@component
## <Carousel.Icon>
Renders a decorative SVG icon used by the carousel navigation buttons. The icon is hidden from screen readers.

### Props
- `name`: name of the icon to display (`chevron` or `chevrons` followed by `-left`, `-right`, `-up` or `-down`).

### Usage
```svelte
	<Carousel.Icon name="chevron-right" />
```
-->

<script lang="ts">
	import type { CarouselIconProps as IconProps } from '#lib/types/props.js';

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
	{:else if name === 'chevron-up'}
		<path d="m18 15-6-6-6 6" />
	{:else if name === 'chevron-down'}
		<path d="m6 9 6 6 6-6" />
	{:else if name === 'chevrons-up'}
		<path d="m17 11-5-5-5 5" />
		<path d="m17 18-5-5-5 5" />
	{:else if name === 'chevrons-down'}
		<path d="m7 6 5 5 5-5" />
		<path d="m7 13 5 5 5-5" />
	{/if}
</svg>
