type ChangedAnnouncementContext = {
	/** The input that triggered navigation. */
	deviceType: 'pointer' | 'keyboard' | 'wheel' | 'programmatic';
	/** The slide where navigation settled. */
	currentSlide: HTMLLIElement;
	/** The zero-based index of the current slide. */
	currentSlideIndex: number;
	/** The total number of slides. */
	slideCount: number;
};

export interface CarouselAnnouncements {
	/** Announced when manual or explicit API navigation settles on a different slide. */
	changed: (context: ChangedAnnouncementContext) => string;
}
