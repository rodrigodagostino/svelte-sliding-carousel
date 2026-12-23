<script lang="ts">
	import { Carousel } from '$lib/index.js';
	import type { AccessibleTextProps } from '$lib/types/props.js';

	let { text, details }: { text: AccessibleTextProps; details?: string } = $props();
</script>

<h2 id="title">Destinos</h2>
<p id="help">Elegí un destino.</p>
<p id="details">Información de viaje</p>

<Carousel.Root {...text} aria-details={details}>
	<Carousel.Track>
		<Carousel.Slide id="a" index={0} {...text} aria-details={details}>Mendoza</Carousel.Slide>
		<Carousel.Slide id="b" index={1}>Salta</Carousel.Slide>
	</Carousel.Track>
	<Carousel.Pagination {...text} />
	<Carousel.ButtonFirst {...text} />
	<Carousel.ButtonPrev {...text} />
	<Carousel.ButtonNext {...text} />
	<Carousel.ButtonLast {...text}>Último</Carousel.ButtonLast>
</Carousel.Root>
