import type { CarouselRootProps as RootProps } from '#lib/types/index.js';
import { resolveDragOptions } from '#lib/utils/index.ts';

export const defaultAutoplay = {
	delay: 4000,
	pauseOnHover: true,
	pauseOnFocus: true,
	pauseOnVisibilityChange: true,
	stopOnLastSlide: false,
};

export const defaultRootProps: RootProps = {
	loop: false,
	slidesPerView: 1,
	gap: 0,
	align: 'start',
	orientation: 'horizontal',
	dir: 'auto',
	transition: {
		duration: 520,
		easing: 'cubic-bezier(0.2, 1, 0.1, 1)',
	},
	draggable: resolveDragOptions(),
	autoplay: false,
	wheel: false,
};

export const defaultSlides = [
	{
		id: 'slide-1',
		imgSrc:
			'https://images.pexels.com/photos/31473508/pexels-photo-31473508.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A tabby cat in profile against a dark blue background',
	},
	{
		id: 'slide-2',
		imgSrc:
			'https://images.pexels.com/photos/7349943/pexels-photo-7349943.jpeg?auto=compress&cs=tinysrgb&w=1280&dpr=1',
		alt: 'A striped kitten looking straight up',
	},
	{
		id: 'slide-3',
		imgSrc:
			'https://images.pexels.com/photos/7000918/pexels-photo-7000918.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A close-up of a brown tabby with blue-green eyes',
	},
	{
		id: 'slide-4',
		imgSrc:
			'https://images.pexels.com/photos/2959714/pexels-photo-2959714.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A cat sitting on a wooden floor, seen from above',
	},
	{
		id: 'slide-5',
		imgSrc:
			'https://images.pexels.com/photos/2247894/pexels-photo-2247894.png?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A silver tabby with pale green eyes',
	},
	{
		id: 'slide-6',
		imgSrc:
			'https://images.pexels.com/photos/14278500/pexels-photo-14278500.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A dark gray cat in profile against diagonal bands of sunlight',
	},
	{
		id: 'slide-7',
		imgSrc:
			'https://images.pexels.com/photos/15036890/pexels-photo-15036890.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A brown tabby perched on a black leather chair, looking up',
	},
	{
		id: 'slide-8',
		imgSrc:
			'https://images.pexels.com/photos/16264424/pexels-photo-16264424.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A tabby lying on a gray blanket with one paw stretched out',
	},
	{
		id: 'slide-9',
		imgSrc:
			'https://images.pexels.com/photos/2300679/pexels-photo-2300679.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A sunlit gray tabby lying on its side and gazing upward',
	},
	{
		id: 'slide-10',
		imgSrc:
			'https://images.pexels.com/photos/29093279/pexels-photo-29093279.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A tabby kitten facing the camera with its front paws outstretched',
	},
	{
		id: 'slide-11',
		imgSrc:
			'https://images.pexels.com/photos/38183514/pexels-photo-38183514.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A gray tabby looking straight ahead with wide green eyes',
	},
	{
		id: 'slide-12',
		imgSrc:
			'https://images.pexels.com/photos/16152087/pexels-photo-16152087.jpeg?auto=compress&cs=tinysrgb&h=1280&dpr=1',
		alt: 'A brown tabby in profile with sunlit whiskers against a red and blue background',
	},
];
