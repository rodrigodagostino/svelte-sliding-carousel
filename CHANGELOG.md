# CHANGELOG

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.18.0] (2027-01-02)

### Features

- Expose a public API for custom carousel transitions.
- Add focus transition with consistent slide spacing.

### Fixed

- [BREAKING] Make every slide reachable with start alignment.
- Synchronize track motion with slide transforms.

### Docs

- Showcase zoom, wave and flip on a custom transitions page.
- Support automatic slide sizing in transitions demo.

## [0.17.1] (2027-01-01)

### Performance

- Reduce offscreen slide styling during transitions.
- Track slide visibility incrementally.

### Tests

- Add carousel motion performance benchmarks.

## [0.17.0] (2027-01-01)

### Features

- [BREAKING] Extract transitions into optional factories.
- Support customizable cards and coverflow transitions.

## [0.16.0] (2026-12-30)

### Features

- Support custom carousel modules and live installation.
- [BREAKING] Replace `wheel` prop with optional module.
- [BREAKING] Move playback controls and callbacks into `autoplay` and `autoScroll` modules.

### Fixed

- Improve wheel gesture responsiveness.

## [0.15.1] (2026-12-29)

### Refactored

- Move motion, autoplay and input handling out of `Carousel.Root`.
- Extract track observers and slide positioning.
- Share `CarouselState` across internal modules and tests.

### Style

- Separate guard clauses and cleanup callbacks with blank lines.

### Tests

- Cover drag callback order, cancellation and teardown.
- Consolidate carousel tests and strengthen pointer and reduced motion coverage.

### Docs

- Explain carousel state, motion and cleanup.

## [0.15.0] (2026-12-28)

### Added

- Expose live carousel measurements, interaction state, slide lookup and playback controls.

### Refactored

- [BREAKING] Group carousel API into reactive namespaces and rename in-view selector.
- Mirror public API namespaces in shared carousel state.

## [0.14.0] (2026-12-27)

### Chores

- Migrate to SvelteKit v3.

### Docs

- Polish **“Vertical”** and **“Transitions”** demo pages.
- Reorder menu links in demo pages layout.

## [0.13.0] (2026-12-27)

### Features

- [BREAKING] Support vertical orientation.

### Docs

- Polish **“Transitions”** demo page.
- Add missing option in Direction select in **“Right-to-left (RTL)”** demo page.

## [0.12.0] (2026-12-27)

### Features

- Add fade, coverflow and cards transitions.

## [0.11.1] (2026-12-25)

### Features

- Support continuous autoplay with configurable speed and direction.

### Refactored

- [BREAKING] Separate track, page and autoplay delay progress.

## [0.11.0] (2026-12-24)

### Features

- Support opt-in wheel and trackpad navigation through `wheel` prop.

## [0.10.2] (2026-12-23)

### Features

- Expose slide visibility state.
- Expose reactive autoplay progress through carousel API.
- Support customizable ARIA labels and descriptions across components.
- [BREAKING] Extract `PaginationDot` and support customizable dots through snippet.

### Refactored

- [BREAKING] Remove pagination modes and recreate them through carousel API.

### Docs

- Update current index during drag in **“Centered slides”** demo page.

## [0.10.1] (2026-12-22)

### Refactored

- [BREAKING] Rename carousel root state and API fields for clarity.

## [0.10.0] (2026-12-21)

### Features

- [BREAKING] Expose programmatic carousel controls and reactive state.

### Refactored

- [BREAKING] Replace autoplayControl with carousel API.

### Fixed

- Preserve slide order when keyed slides change.

### Docs

- Add programmatic controls playground.
- Document carousel API.

## [0.9.0] (2026-12-20)

### Docs

- Add inline documentation for components.
- Refine prop and event type documentation.
- Expand README with API reference and usage examples.

## [0.8.0] (2026-12-20)

### Tests

- Add unit tests.
- Add E2E tests.

### Chores

- Set up testing environment.

## [0.7.0] (2026-12-17)

### Features

- Add RTL support.
- Allow customization of screen reader announcements.

### Fixed

- Improve navigation button accessibility and prevent unintended form submissions.
- Add accessible names and roles to carousel and slides.
- Prevent keyboard focus on offscreen slides.
- Add autoplay controls and respect keyboard focus and reduced motion.
- Announce settled manual slide changes to screen readers.
- Improve keyboard navigation and focus management for carousel pagination.
- Increase pagination dot target sizes and contrast for accessibility.
- Prevent track transitions from skipping when capped pagination dots shift.

### Styled

- Nest CSS selectors where possible.

### Docs

- Add descriptive alt text to demo photos.

## [0.6.0] (2026-12-16)

### Features

- Add event callbacks to `Root` and expose `Carousel.RootEvents`.

## [0.5.3] (2026-12-16)

### Features

- Limit amount of dots in `Pagination` through `maxDots` prop.
- Support custom `Pagination` counter separator.

### Refactored

- [BREAKING] Rename `.ssc-pagination__page` CSS class to `.ssc-pagination__dot`.

### Fixed

- Animate `Pagination` progress using `translate3d` instead of `scaleX`.

### Docs

- Improve **“With progress”** demo page appearance.

## [0.5.2] (2026-12-15)

### Features

- Add animated progress bar mode to `Pagination`.
- Add counter mode to `Pagination`.
- Add thumbnail mode to `Pagination`.

### Fixed

- Set correct icon in `ButtonFirst` component.
- Apply `box-sizing: border-box` to `Root` and descendants.

## [0.5.1] (2026-12-15)

### Features

- Add `ButtonFirst` and `ButtonLast` navigation components.
- Extract icons into `Icon` component and expose it.

### Fixed

- Expose missing component props.

## [0.5.0] (2026-12-15)

### Features

- Add pointer dragging with velocity-based snapping and elastic edge resistance.
- Expose configurable drag thresholds, edge resistance, and velocity sensitivity.
- Allow active slide and pagination updates during drag.

### Refactored

- Add proper transition defaults.
- [BREAKING] Remove `gap` CSS styles from `Carousel.Pagination`.
- [BREAKING] Remove button positioning styles from base stylesheet.

### Fixed

- Prevent slide transforms from affecting loop positioning.
- Preserve interactive content clicks and suppress accidental clicks after drag.

### Docs

- Increase transition duration in **“Centered slides”** demo page.
- Initialize demo page props before first render.
- Add **“Draggable”** demo page.
- Add **“Interactive content”** demo page.
- Add interactive custom controls and standardize navigation across demo pages.

## [0.4.1] (2026-11-24)

### Features

- Add `align` to control where active slide snaps.

### Fixed

- Prevent track transition on initial load when `align` is not `start`.

### Docs

- Prevent style overrides between demo pages.
- Rename `slides-per-view` routes.

## [0.4.0] (2026-11-24)

### Features

- Add `slidesPerView`.
- Add `'auto'` as option to `slidesPerView`.

### Docs

- Add more default slides to fixtures.

## [0.3.0] (2026-11-23)

### Features

- Add `autoplay`.

## [0.2.2] (2026-11-23)

### Features

- Add `gap` between slides.
- Allow slide `transition` customization.

## [0.2.1] (2026-11-23)

### Features

- Add `rewind` to loop.

### Docs

- Add **“With loop and rewind”** demo page.
- Change version number position in layout menu.

### Chores

- Add license.

## [0.2.0] (2026-11-23)

### Features

- Add opt-in infinite loop.

### Docs

- Add menu and controls to demo pages layout.
- Add **“With loop”** demo page.

## [0.1.0] (2026-08-29)

### Features

- Add carousel base structure and functionality.
- Add base styles.
- Expose components and base styles.

### Docs

- Add **“Basic”** demo page.
- Add base project info to README.

[unreleased]: https://github.com/rodrigodagostino/svelte-draggable-drawer/compare/v0.18.0...HEAD
[0.18.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.17.1...v0.18.0
[0.17.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.17.0...v0.17.1
[0.17.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.15.1...v0.16.0
[0.15.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.15.0...v0.15.1
[0.15.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.10.2...v0.11.0
[0.10.2]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.5.3...v0.6.0
[0.5.3]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.5.2...v0.5.3
[0.5.2]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.2.2...v0.3.0
[0.2.2]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/rodrigodagostino/svelte-sortable-list/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/rodrigodagostino/svelte-draggable-drawer/releases/tag/v0.1.0
