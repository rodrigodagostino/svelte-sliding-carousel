<script lang="ts">
	import { getAllContexts, untrack } from 'svelte';
	import {
		type CarouselPaginationState,
		getCarouselPaginationState,
		setCarouselPaginationState,
	} from '$lib/states/pagination.svelte.js';

	const { state }: { state?: CarouselPaginationState } = $props();

	untrack(() => {
		if (state) setCarouselPaginationState(state);
	});

	export const context = getAllContexts();
	export const pagination = getCarouselPaginationState();
</script>
