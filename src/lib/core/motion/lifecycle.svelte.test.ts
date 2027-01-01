import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Carousel } from '#lib/index.js';
import { slide } from '#lib/transitions/index.js';
import Fixture from '#lib/fixtures/Carousel.svelte';

async function startDrag() {
	const events: string[] = [];
	function record(name: string, event: Carousel.RootEvents['onchange']) {
		events.push(`${name} ${event.deviceType} ${event.previousSlideId} -> ${event.currentSlideId}`);
	}

	const screen = await render(Fixture, {
		options: {
			transition: slide({ duration: 0 }),
			draggable: { updateCurrentSlideIndex: 'drag', velocitySensitivity: 0 },
			ondragstart: (event) => record('start', event),
			onchange: (event) => record('change', event),
			ondrag: (event) => record('drag', event),
			onrelease: (event) => record(event.isCanceled ? 'cancel' : 'release', event),
			onsnap: (event) => record('snap', event),
		},
	});
	const api = screen.component.getAPI()!;
	await vi.waitFor(() => expect(api.root.isReady).toBe(true));
	const track = api.track.element!;
	// Synthetic pointers have no native capture. Dispatch directly on the track.
	track.setPointerCapture = () => {};
	function send(type: string, fraction: number, pointerId = 1) {
		track.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				pointerId,
				isPrimary: pointerId === 1,
				clientX: api.track.sizeInView * fraction,
			})
		);
	}
	send('pointerdown', 0.9);
	send('pointermove', 0.2);
	return { api, events, send, screen };
}

it('flushes a pending preview before release and settles once', async () => {
	const { events, send } = await startDrag();
	send('pointerup', 0.2);
	await vi.waitFor(() =>
		expect(events).toEqual([
			'start pointer null -> a',
			'change pointer a -> b',
			'drag pointer a -> b',
			'release pointer a -> b',
			'snap pointer a -> b',
		])
	);
});

it('ignores movement and release from a second pointer during a drag', async () => {
	const { api, events, send } = await startDrag();
	send('pointerdown', 0.5, 2);
	send('pointermove', 0.9, 2);
	send('pointerup', 0.9, 2);
	await new Promise(requestAnimationFrame);
	expect(api.motion.state).toBe('dragging');
	expect(api.slides.current.id).toBe('b');

	send('pointerup', 0.2);
	await vi.waitFor(() => expect(events).toContain('snap pointer a -> b'));
});

it('restores the committed slide before reporting cancellation and ignores a late release', async () => {
	const { events, send } = await startDrag();
	window.dispatchEvent(new Event('blur'));
	send('pointerup', 0.2);
	await vi.waitFor(() =>
		expect(events).toEqual([
			'start pointer null -> a',
			'change pointer a -> b',
			'drag pointer a -> b',
			'change pointer b -> a',
			'cancel pointer b -> a',
			'snap pointer b -> a',
		])
	);
});

it('discards pending drag work when the root is destroyed', async () => {
	const { events, screen, send } = await startDrag();
	await screen.unmount();
	window.dispatchEvent(new Event('blur'));
	send('pointerup', 0.2);
	await new Promise(requestAnimationFrame);
	expect(events).toEqual(['start pointer null -> a']);
});

it('uses the latest callback when the parent disables dragging during a gesture', async () => {
	const { events, screen, send } = await startDrag();
	const onrelease = vi.fn();
	await screen.rerender({
		options: { draggable: false, onrelease, transition: slide({ duration: 0 }) },
	});
	send('pointerup', 0.2);
	expect(onrelease).toHaveBeenCalledExactlyOnceWith(
		expect.objectContaining({ deviceType: 'pointer', currentSlideId: 'a', isCanceled: true })
	);
	expect(events).not.toContain('cancel pointer b -> a');
});
