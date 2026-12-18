type ChangedAnnouncementContext = {
	/** The input that triggered navigation. */
	deviceType: 'pointer' | 'keyboard';
	/** The slide where navigation settled. */
	activeSlide: HTMLLIElement;
	/** The zero-based index of the active slide. */
	activeSlideIndex: number;
	/** The total number of slides. */
	slideCount: number;
};

export interface CarouselAnnouncements {
	/** Announced when user navigation settles on a different slide. */
	changed: (context: ChangedAnnouncementContext) => string;
}
