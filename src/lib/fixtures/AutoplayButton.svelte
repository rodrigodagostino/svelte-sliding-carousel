<script lang="ts">
	import type { Carousel } from '#lib/index.js';

	let { api }: { api: Carousel.API | null } = $props();
</script>

{#if api?.autoplay.isEnabled && api.pages.count > 1}
	{const paused = $derived(api.autoplay.isPausedUntilResume || api.autoplay.state === 'stopped')}
	<button type="button" class="button" onclick={paused ? api.autoplay.resume : api.autoplay.pause}>
		{paused ? 'Resume autoplay' : 'Pause autoplay'}
	</button>
{/if}

<style>
	.button {
		margin-block-end: 1rem;
	}
</style>
