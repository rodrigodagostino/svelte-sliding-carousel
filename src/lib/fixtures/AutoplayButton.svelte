<script lang="ts">
	import type { Carousel } from '#lib/index.js';

	let { api }: { api: Carousel.API | null } = $props();
</script>

{#if api?.isAutoplayEnabled && api.pageCount > 1}
	{const paused = $derived(api.isAutoplayPausedUntilResume || api.autoplayState === 'stopped')}
	<button type="button" class="button" onclick={paused ? api.resumeAutoplay : api.pauseAutoplay}>
		{paused ? 'Resume autoplay' : 'Pause autoplay'}
	</button>
{/if}

<style>
	.button {
		margin-block-end: 1rem;
	}
</style>
