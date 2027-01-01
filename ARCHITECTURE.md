# How the carousel works

[Carousel.Root](src/lib/components/Carousel.svelte) creates one [carousel state](src/lib/states/carousel.svelte.ts) per instance and shares it with descendants through Svelte context. It binds input handlers, exposes the [reactive API](src/lib/states/api.svelte.ts) and renders the live region. The component exports live in [exports.ts](src/lib/exports.ts) and optional factories in [modules/index.ts](src/lib/modules/index.ts). Modules under `src/lib/core` are private.

## Follow a move

1. [Slides](src/lib/components/CarouselSlide.svelte) register their elements and indices. [Track observers](src/lib/core/positioning/track.svelte.ts) measure the ordered slides, detect inherited direction changes and keep offscreen slides inert. The state derives reachable page offsets from those measurements.
2. Buttons and pagination navigate and dispatch a bubbling `snapstart` event. Each root handles only its own controls. [Wheel input](src/lib/modules/wheel.svelte.ts), [focus changes](src/lib/core/interactions/focus.ts) and API commands call the same [motion lifecycle](src/lib/core/motion/lifecycle.svelte.ts) directly.
3. [Pointer input](src/lib/core/interactions/pointer.svelte.ts) interrupts a pending snap at the rendered position. A drag can preview a new slide while retaining the committed target. Release flushes any pending frame before choosing a destination. Cancellation restores the committed selection.
4. [Slide events](src/lib/core/motion/events.ts) record the previous element and index before invoking the latest callback. A preview can emit `onchange` more than once. The lifecycle announces eligible changes only after settling and ignores stale transition ends. A timer covers missing transition events, including zero-duration moves.
5. [Autoplay](src/lib/modules/autoplay.svelte.ts) schedules interval moves through the same lifecycle. [Continuous playback](src/lib/modules/auto-scroll.svelte.ts) advances a fraction between pages each frame and reports slide changes silently.

## Transitions

The root uses [slide](src/lib/transitions/slide.ts) by default. The [transition factories](src/lib/transitions/index.ts) supply timing, layout defaults and a [private definition](src/lib/core/transitions.ts) for positioning. Each optional factory imports its own CSS so bundlers can drop unused effects. Keep those imports out of core.

Fade and cards share [stack layout](src/lib/transitions/stack.css) and animate a logical position on the inner list. Fade uses the destination to animate only the two endpoints in CSS. Cards follow the rendered position to exchange stacking order during a move. Coverflow uses the moving track and recycles the farthest slide in a loop.

## Optional modules

The [module host](src/lib/core/modules.svelte.ts) keeps one effect root per installed instance. It removes old instances before setting up replacements and preserves instances across array changes. Custom modules receive only the public API. A private weak map lets built-in modules access motion state and event dispatch without importing the factories into core.

Both playback modes use [shared playback controls](src/lib/modules/playback.svelte.ts). Each installation owns its pause conditions, effects and callbacks. Interval timing and progress live in autoplay. Auto scroll supplies a fractional offset to motion state so dragging and navigation can take over at the displayed position. Hover, focus and document visibility remain available without playback.

## Position and cleanup

The track target describes the committed page. The rendered position follows the measured transform during a snap. [Slide positioning](src/lib/core/positioning/slide.svelte.ts) derives loop shifts, transforms, opacity and stacking order from these values. Keep layout reads in the track observers so individual slides can reuse measurements.

Effects clean up the timers, observers and listeners they create. The root also disposes the pointer session, clears pending snap completion and disconnects retained API methods on destruction.

## Verification

Run `pnpm run check`, `pnpm run lint` and `pnpm run test:unit --run`. The [lifecycle tests](src/lib/core/motion/lifecycle.svelte.test.ts) cover callback order, cancellation and teardown. Run `pnpm exec playwright test` for desktop and mobile Chromium against the production build.

### Motion benchmarks

Run `pnpm run bench` with Playwright Chromium installed. The [runner](benchmarks/run.js) builds the existing text-only carousel fixture in memory and prints CSV for 10, 50, 100 and 500 slides. It measures pointer dragging, a four-page snap and continuous scrolling for each transition, using desktop and Pixel 5 emulation. Both use mouse input for the drag. Pass one slide count, transition or motion to narrow the run, for example `pnpm run bench coverflow` or `pnpm run bench 500`.

Each duration is the average milliseconds per animation frame after warm-up. Chromium's total task time includes scripting, style recalculation and layout. Missed frames are estimates from animation frame intervals assuming 60 Hz. Compare repeated runs on the same idle machine. Device emulation changes the viewport and pixel density without simulating phone hardware.
