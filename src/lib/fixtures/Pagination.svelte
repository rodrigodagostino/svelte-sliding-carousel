<script lang="ts">
	import { Carousel } from '#lib/index.js';
	import { slide } from '#lib/transitions/index.js';
	import '#lib/styles.css';

	let {
		onclick,
		slides = ['Salta', 'Mendoza', 'Córdoba', 'Ushuaia', 'Bariloche', 'Rosario'],
	}: { onclick?: Carousel.PaginationDotProps['onclick']; slides?: string[] } = $props();
</script>

<Carousel.Root slidesPerView={2} transition={slide({ duration: 0 })}>
	<Carousel.Track>
		{#each slides as title, index (title)}
			<Carousel.Slide id="slide-{title}" {index}>{title}</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.Pagination maxDots={3} aria-label="Destinos">
		{#snippet dot({ id, index, isCurrent, pageCount, slideCount })}
			<Carousel.PaginationDot
				{onclick}
				class="destination"
				aria-label="Ver {slides[index]}"
				aria-description="Página {index + 1} de {pageCount}, {slideCount} destinos"
				aria-controls={id}
				data-active={isCurrent}
			>
				{index + 1}
			</Carousel.PaginationDot>
		{/snippet}
	</Carousel.Pagination>
</Carousel.Root>
