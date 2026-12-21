<script lang="ts">
	import { Carousel } from '$lib/index.js';

	let { options }: { options: Carousel.RootProps } = $props();
	let api = $state.raw<Carousel.API | null>(null);
	let items = $state(['a', 'b', 'c', 'd', 'e']);
	let mounted = $state(true);

	export function getAPI() {
		return api;
	}
	export function replace(next: string[]) {
		items = next;
	}
	export function hide() {
		mounted = false;
	}
</script>

{#if mounted}
	<Carousel.Root {...options} bind:api>
		<Carousel.Track>
			{#each items as id, index (id)}
				<Carousel.Slide {id} {index}>{id}</Carousel.Slide>
			{/each}
		</Carousel.Track>
	</Carousel.Root>
{/if}

<style>
	:global(.ssc-root[data-slides-per-view='auto']) :global(.ssc-slide) {
		width: 120px;
	}
</style>
