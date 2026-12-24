type Event = {
	/** The input or action that triggered the event. */
	deviceType: 'pointer' | 'keyboard' | 'wheel' | 'autoplay' | 'programmatic';
	/** The carousel root element. */
	root: HTMLDivElement;
	/** The track element. */
	track: HTMLDivElement;
	/** The current slide, including previews when `updateCurrentSlideIndex` is `'drag'`. */
	currentSlide: HTMLLIElement;
	/** The id of the current slide. */
	currentSlideId: string;
	/** The zero-based index of the current slide. */
	currentSlideIndex: number;
	/** The previous slide, or `null` before the first change. */
	previousSlide: HTMLLIElement | null;
	/** The id of the previous slide, or `null` before the first change. */
	previousSlideId: string | null;
	/** The zero-based index of the previous slide, or `null` before the first change. */
	previousSlideIndex: number | null;
};

type PointerFields = {
	/** The device type that triggered the drag interaction. */
	deviceType: 'pointer';
};

type CancelFields = {
	/** Whether the drag interaction was canceled. */
	isCanceled: boolean;
};

export type MountedEvent = null;
export type DragStartEvent = Event & PointerFields;
export type DragEvent = Event & PointerFields;
export type ReleaseEvent = Event & PointerFields & CancelFields;
export type ChangeEvent = Event;
export type SnapEvent = Event;
export type AutoplayStartEvent = Event;
export type AutoplayPauseEvent = Event;
export type AutoplayResumeEvent = Event;
export type AutoplayStopEvent = Event;
export type DestroyedEvent = null;

export interface CarouselRootEvents {
	/** Fired when the component is mounted. */
	onmounted: MountedEvent;
	/** Fired when a pointer presses the draggable track, before the drag threshold. */
	ondragstart: DragStartEvent;
	/** Fired when the pointer moves the track after reaching the horizontal drag threshold (fires once per animation frame). */
	ondrag: DragEvent;
	/** Fired when the pointer releases the track or the interaction is canceled. */
	onrelease: ReleaseEvent;
	/** Fired whenever the current slide index changes, including drag previews and reversals. */
	onchange: ChangeEvent;
	/** Fired when the track settles, including a snap back to the same slide. */
	onsnap: SnapEvent;
	/** Fired when autoplay starts advancing slides. */
	onautoplaystart: AutoplayStartEvent;
	/** Fired when autoplay pauses. */
	onautoplaypause: AutoplayPauseEvent;
	/** Fired when autoplay resumes after a pause. */
	onautoplayresume: AutoplayResumeEvent;
	/** Fired when autoplay is disabled or can no longer advance. */
	onautoplaystop: AutoplayStopEvent;
	/** Fired when the component is destroyed. */
	ondestroyed: DestroyedEvent;
}
