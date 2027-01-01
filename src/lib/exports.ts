export { default as Root } from '#lib/components/Carousel.svelte';
export { default as Track } from '#lib/components/CarouselTrack.svelte';
export { default as Slide } from '#lib/components/CarouselSlide.svelte';
export { default as ButtonFirst } from '#lib/components/CarouselButtonFirst.svelte';
export { default as ButtonPrev } from '#lib/components/CarouselButtonPrev.svelte';
export { default as ButtonNext } from '#lib/components/CarouselButtonNext.svelte';
export { default as ButtonLast } from '#lib/components/CarouselButtonLast.svelte';
export { default as Pagination } from '#lib/components/CarouselPagination.svelte';
export { default as PaginationDot } from '#lib/components/CarouselPaginationDot.svelte';
export { default as Icon } from '#lib/components/CarouselIcon.svelte';

export type {
	CarouselAPI as API,
	NavigationOptions,
	CarouselRootProps as RootProps,
	CarouselRootEvents as RootEvents,
	CarouselTrackProps as TrackProps,
	CarouselSlideProps as SlideProps,
	CarouselPaginationProps as PaginationProps,
	CarouselPaginationDotProps as PaginationDotProps,
	CarouselPaginationDotContext as PaginationDotContext,
	CarouselButtonProps as ButtonProps,
	CarouselIconProps as IconProps,
	CarouselTransition as Transition,
	CarouselModule as Module,
	CarouselModuleContext as ModuleContext,
	DragOptions,
} from '#lib/types/index.js';
