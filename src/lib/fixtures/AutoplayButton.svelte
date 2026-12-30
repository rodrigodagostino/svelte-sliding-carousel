<script lang="ts">
	import type { Carousel } from '#lib/index.js';
	import type { PlaybackModule } from '#lib/modules/index.js';

	let { api, playback }: { api: Carousel.API | null; playback: PlaybackModule } = $props();
</script>

{#if api && playback.isEnabled && api.pages.count > 1}
	{const paused = $derived(playback.isPausedUntilResume || playback.state === 'stopped')}
	<button type="button" class="button" onclick={playback.toggle}>
		{paused ? 'Resume autoplay' : 'Pause autoplay'}
	</button>
{/if}

<style>
	.button {
		margin-block-end: 1rem;
	}
</style>
