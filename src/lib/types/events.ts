type Event = {
	/** What triggered the event. */
	deviceType: 'pointer' | 'keyboard' | 'autoplay' | 'programmatic';
	/** The carousel root element. */
	root: HTMLDivElement;
	/** The track element. */
	track: HTMLDivElement;
	/** The active slide, including previews when `updateActiveIndex` is `'drag'`. */
	activeSlide: HTMLLIElement;
	/** The id of the active slide. */
	activeSlideId: string;
	/** The zero-based index of the active slide. */
	activeSlideIndex: number;
	/** The previously active slide, or `null` before the first change. */
	previousSlide: HTMLLIElement | null;
	/** The id of the previously active slide, or `null` before the first change. */
	previousSlideId: string | null;
	/** The zero-based index of the previously active slide, or `null` before the first change. */
	previousSlideIndex: number | null;
};

type PointerFields = { deviceType: 'pointer' };

export type MountedEvent = null;
export type DragStartEvent = Event & PointerFields;
export type DragEvent = Event & PointerFields;
export type ReleaseEvent = Event & PointerFields & { isCanceled: boolean };
export type ChangeEvent = Event;
export type SnapEvent = Event;
export type AutoplayStartEvent = Event;
export type AutoplayPauseEvent = Event;
export type AutoplayResumeEvent = Event;
export type AutoplayStopEvent = Event;
export type DestroyedEvent = null;

export interface CarouselRootEvents {
	/** Fired when the carousel is mounted. */
	onmounted: MountedEvent;
	/** Fired when a pointer presses the draggable track, before the drag threshold. */
	ondragstart: DragStartEvent;
	/** Fired as the pointer moves the track after reaching the horizontal drag threshold. */
	ondrag: DragEvent;
	/** Fired when the pointer releases the track or the interaction is canceled. */
	onrelease: ReleaseEvent;
	/** Fired whenever the active index changes, including drag previews and reversals. */
	onchange: ChangeEvent;
	/** Fired when the track settles, including a snap back to the same slide. */
	onsnap: SnapEvent;
	/** Fired when autoplay starts advancing slides. */
	onautoplaystart: AutoplayStartEvent;
	/** Fired when autoplay pauses. */
	onautoplaypause: AutoplayPauseEvent;
	/** Fired when autoplay resumes after a pause. */
	onautoplayresume: AutoplayResumeEvent;
	/** Fired when autoplay is disabled or reaches the end. */
	onautoplaystop: AutoplayStopEvent;
	/** Fired when the carousel is destroyed. */
	ondestroyed: DestroyedEvent;
}
