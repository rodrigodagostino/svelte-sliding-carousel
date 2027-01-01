<div align="center">

![Logo](https://raw.githubusercontent.com/rodrigodagostino/svelte-sliding-carousel/master/static/favicon.svg?raw=true)

# Svelte Sliding Carousel

A comprehensive package for creating accessible, sliding carousels in Svelte applications.

[![NPM Version](https://img.shields.io/npm/v/@rodrigodagostino/svelte-sliding-carousel)](https://www.npmjs.com/package/@rodrigodagostino/svelte-sliding-carousel) [![Latest release](https://img.shields.io/github/release/rodrigodagostino/svelte-sliding-carousel.svg)](https://github.com/rodrigodagostino/svelte-sliding-carousel/releases/latest) [![License](https://img.shields.io/github/license/rodrigodagostino/svelte-sliding-carousel.svg)](LICENSE.md) [![Netlify Status](https://api.netlify.com/api/v1/badges/0062eb00-7ea7-4886-82a4-576bf477e919/deploy-status)](https://app.netlify.com/projects/svelte-sliding-carousel/deploys)

</div>

---

## Live demos

- [Netlify](https://svelte-sliding-carousel.netlify.app)
- [Cloudflare](https://svelte-sliding-carousel.pages.dev/)

---

## Table of contents

- [Features](#features)
- [Limitations](#limitations)
- [Get started](#get-started)
  - [Install it](#install-it)
  - [Import it](#import-it)
  - [Use it](#use-it)
- [Accessibility](#accessibility)
  - [Accessible names and descriptions](#accessible-names-and-descriptions)
  - [Keyboard navigation](#keyboard-navigation)
  - [Screen reader announcements customization](#screen-reader-announcements-customization)
- [Components](#components)
  - [`<Carousel.Root>` props](#carouselroot-props)
  - [`<Carousel.Root>` events](#carouselroot-events)
  - [`<Carousel.Track>` props](#carouseltrack-props)
  - [`<Carousel.Slide>` props](#carouselslide-props)
  - [Navigation button props](#navigation-button-props)
  - [`<Carousel.Pagination>` props](#carouselpagination-props)
  - [`<Carousel.PaginationDot>` props](#carouselpaginationdot-props)
  - [`<Carousel.Icon>` props](#carouselicon-props)
- [Loop and rewind](#loop-and-rewind)
- [Multiple slides per view](#multiple-slides-per-view)
- [Pagination](#pagination)
- [Vertical carousels](#vertical-carousels)
- [Transitions](#transitions)
- [Dragging](#dragging)
- [Modules](#modules)
  - [Custom modules](#custom-modules)
- [Autoplay](#autoplay)
  - [Auto scroll](#auto-scroll)
- [Wheel gestures](#wheel-gestures)
- [Programmatic controls](#programmatic-controls)
  - [Methods](#methods)
  - [Navigation options](#navigation-options)
  - [Reactive data](#reactive-data)
- [Types](#types)
- [Styles](#styles)
  - [Importing default styles](#importing-default-styles)
  - [Selectors](#selectors)
  - [Custom properties](#custom-properties)
  - [CSS frameworks](#css-frameworks)

---

## Features

- **[Transitions](#transitions)** with slide, fade, coverflow, focus, cards and [custom effects](#custom-transitions).
- **Navigation** with a mouse, touch, pen or keyboard.
- **Programmatic controls** with per-move transitions, reactive slide data and track measurements.
- **[Horizontal and vertical layouts](#vertical-carousels)** with one or more slides per view, variable sizes, adjustable gaps and start, center or end alignment.
- **Continuous looping** without cloning slides, or rewind between the two ends of the track.
- **Dragging** with configurable thresholds, edge resistance and velocity-based snapping.
- **[Optional modules](#modules)** for autoplay, auto scroll, wheel gestures and custom behavior.
- **Wheel gestures** for trackpads and mouse wheels, with configurable axes and momentum filtering.
- **Pagination** with keyboard-accessible dots and an optional limit on visible dots.
- **Autoplay** with timed advances or continuous marquee scrolling and customizable playback controls.
- **Accessibility** with keyboard navigation, customizable screen reader announcements and support for reduced motion.
- **Interactive content** such as links, buttons and form controls inside slides.
- **Right-to-left support** for slide order, gestures, navigation icons and keyboard controls.
- **TypeScript definitions**, optional default styles and no runtime dependencies beyond Svelte.

---

## Limitations

- Slide, focus and coverflow loops need enough extra slides to cover the viewport while slides move from one end to the other. For a short list, use [rewind](#loop-and-rewind).

---

## Get started

### Install it

```bash
pnpm add @rodrigodagostino/svelte-sliding-carousel
```

```bash
npm install @rodrigodagostino/svelte-sliding-carousel
```

```bash
yarn add @rodrigodagostino/svelte-sliding-carousel
```

### Import it

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
</script>
```

### Use it

[Live demo](https://svelte-sliding-carousel.netlify.app/)

Place the slides directly inside the track. Give each slide a unique HTML `id` and pass its zero-based `index` from the `{#each}` block. Place the controls alongside the track so they stay in view as the slides move.

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
	import '@rodrigodagostino/svelte-sliding-carousel/styles.css';

	const slides = [
		{ id: 'salta', title: 'Salta' },
		{ id: 'cordoba', title: 'Córdoba' },
		{ id: 'mendoza', title: 'Mendoza' },
		{ id: 'ushuaia', title: 'Ushuaia' },
		{ id: 'bariloche', title: 'Bariloche' },
	];
</script>

<Carousel.Root aria-label="Destinations in Argentina" gap={16}>
	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>
				<h2>{title}</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<div class="ssc-navigation">
		<Carousel.ButtonPrev />
		<Carousel.Pagination />
		<Carousel.ButtonNext />
	</div>
</Carousel.Root>

<style>
	h2 {
		margin: 0;
		padding: 4rem 1rem;
		text-align: center;
		background-color: #e0e7ff;
		color: #312e81;
	}

	.navigation {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
	}
</style>
```

The stylesheet gives the buttons and dots their default appearance. You control the layout of the navigation and the content of each slide. The examples below reuse `Carousel` and `slides` from this example.

---

## Accessibility

Give the carousel a name that describes its content. Use `aria-label` or point `aria-labelledby` to a visible heading. The default role is `group`. Use `role="region"` when the carousel warrants its own landmark.

Only the current slide carries `aria-current="true"`, even when several slides are visible. Pagination marks the current dot with `aria-current="true"`.

### Accessible names and descriptions

`Root`, `Slide`, the four navigation buttons, `Pagination` and `PaginationDot` accept the same four text attributes. Use `Pagination` to label the whole group and [`PaginationDot`](#pagination) to name or describe each button.

| Prop               | Purpose                                                                             |
| ------------------ | ----------------------------------------------------------------------------------- |
| `aria-label`       | Give the component a name when there is no visible label.                           |
| `aria-labelledby`  | Reference the elements that name the component. Takes precedence over `aria-label`. |
| `aria-description` | Add a short plain-text description.                                                 |
| `aria-describedby` | Reference existing descriptive text. Takes precedence over `aria-description`.      |

Use space-separated element IDs for references. For longer, structured information, `Root` and `Slide` also accept `aria-details`. Blank values are ignored. These attributes leave [slide change announcements](#screen-reader-announcements-customization) unchanged.

```svelte
<h2 id="gallery-title">Destinations in Argentina</h2>
<p id="gallery-help">Use the arrow keys to browse destinations.</p>

<Carousel.Root aria-labelledby="gallery-title">
	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide
				{id}
				{index}
				aria-labelledby="{id}-title"
				aria-description="{index + 1} of {slides.length}"
			>
				<h3 id="{id}-title">{title}</h3>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.Pagination aria-label="Choose a destination" aria-describedby="gallery-help" />
</Carousel.Root>
```

### Keyboard navigation

1. Press `Tab` or `Shift + Tab` to move between navigation buttons, pagination and interactive content in visible slides.
2. Press `Enter` or `Space` to activate a button.
3. With focus on a dot, use the following keys to change the slide and move focus in a horizontal carousel.

   | Key           | Left-to-right  | Right-to-left  |
   | ------------- | -------------- | -------------- |
   | `Left Arrow`  | Previous       | Next           |
   | `Right Arrow` | Next           | Previous       |
   | `Home`        | First position | First position |
   | `End`         | Last position  | Last position  |

In a vertical carousel, use `Up Arrow` for the previous slide and `Down Arrow` for the next slide in either reading direction. `Home` and `End` work the same way.

Pagination dots share a single tab stop. At the ends of the track, unavailable navigation buttons stay focusable and expose `aria-disabled="true"`. Offscreen slides become inert so their controls drop out of the tab order.

> [!TIP]
> Include navigation buttons or interactive pagination even when dragging is enabled. A counter or progress bar alone gives keyboard users no way to change slides.

[Interactive content demo](https://svelte-sliding-carousel.netlify.app/interactive-content) · [RTL demo](https://svelte-sliding-carousel.netlify.app/rtl)

### Screen reader announcements customization

By default, the carousel announces a message like “Slide 3 of 5” when pointer, keyboard, wheel or explicit API navigation settles on a different slide. Drag previews, autoplay, layout adjustments and API moves with `announce: false` stay silent.

Use `announcements.changed` to return a custom message. It receives `deviceType` (`'pointer'`, `'keyboard'`, `'wheel'` or `'programmatic'`), `currentSlide`, `currentSlideIndex` and `slideCount`. Add one to the index when announcing the slide number.

**Example in Spanish**

```svelte
<Carousel.Root
	aria-label="Destinos en Argentina"
	aria-roledescription="carrusel"
	announcements={{
		changed: ({ currentSlideIndex, slideCount }) =>
			`Diapositiva ${currentSlideIndex + 1} de ${slideCount}`,
	}}
>
	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide
				{id}
				{index}
				aria-label="{index + 1} de {slides.length}"
				aria-roledescription="diapositiva"
			>
				<h2>{title}</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.ButtonPrev aria-label="Anterior" />
	<Carousel.Pagination aria-label="Elegí un destino">
		{#snippet dot({ index })}
			<Carousel.PaginationDot aria-label="Ir a {slides[index].title}" />
		{/snippet}
	</Carousel.Pagination>
	<Carousel.ButtonNext aria-label="Siguiente" />
</Carousel.Root>
```

---

## Components

The package follows the [Compound Component Pattern](https://www.smashingmagazine.com/2021/08/compound-components-react/). Import `Carousel` once and compose the parts you need. Each root manages its own slides and controls.

| Component                  | Description                                                   |
| -------------------------- | ------------------------------------------------------------- |
| `<Carousel.Root>`          | Coordinates layout, navigation, gestures, modules and events. |
| `<Carousel.Track>`         | Provides the viewport and moves the list of slides inside it. |
| `<Carousel.Slide>`         | Renders an individual slide as a list item.                   |
| `<Carousel.ButtonFirst>`   | Moves to the first position.                                  |
| `<Carousel.ButtonPrev>`    | Moves one position backward.                                  |
| `<Carousel.ButtonNext>`    | Moves one position forward.                                   |
| `<Carousel.ButtonLast>`    | Moves to the last navigable position.                         |
| `<Carousel.Pagination>`    | Displays one dot per navigable page.                          |
| `<Carousel.PaginationDot>` | Renders a page button inside the `dot` snippet.               |
| `<Carousel.Icon>`          | Renders one of the decorative SVG icons used by the buttons.  |

### `<Carousel.Root>` props

| Prop                   | Type                                           | Default          | Possible values                          | Description                                                                           |
| ---------------------- | ---------------------------------------------- | ---------------- | ---------------------------------------- | ------------------------------------------------------------------------------------- |
| `api` `[$bindable]`    | `Carousel.API \| null \| undefined`            | `null`           | Bind to a variable initialized to `null` | [Programmatic controls and live data](#programmatic-controls).                        |
| `ref` `[$bindable]`    | `HTMLDivElement \| null \| undefined`          | `null`           | Element or `null`                        | Reference to the root element.                                                        |
| `orientation`          | `string \| undefined`                          | `'horizontal'`   | `'horizontal'` \| `'vertical'`           | [Slide layout and movement axis](#vertical-carousels).                                |
| `dir`                  | `string \| undefined`                          | Inherited        | `'ltr'` \| `'rtl'` \| `'auto'`           | Reading direction. Set it explicitly for RTL during server rendering.                 |
| `slidesPerView`        | `number \| 'auto' \| undefined`                | `1`              | Positive integer or `'auto'`             | Number of visible slides or [automatic sizing](#multiple-slides-per-view).            |
| `align`                | `string \| undefined`                          | `'start'`        | `'start'` \| `'center'` \| `'end'`       | Where the current slide snaps within the viewport.                                    |
| `gap`                  | `number \| undefined`                          | `undefined`      | Number ≥ `0`                             | Space between slides in pixels. Defaults to no gap.                                   |
| `loop`                 | `boolean \| 'rewind' \| undefined`             | `false`          | `true` \| `false` \| `'rewind'`          | Controls [navigation past either end](#loop-and-rewind).                              |
| `draggable`            | `boolean \| Carousel.DragOptions \| undefined` | `true`           | Boolean or [options](#dragging)          | Enables or configures pointer dragging.                                               |
| `modules`              | `readonly Carousel.Module[] \| undefined`      | `[]`             | Array of [modules](#modules)             | Installs optional features on this root.                                              |
| `transition`           | `Carousel.Transition \| undefined`             | `slide()`        | [Transition factories](#transitions)     | Sets the visual effect, duration and CSS easing.                                      |
| `role`                 | `string \| undefined`                          | `'group'`        | `'group'` \| `'region'`                  | Accessible role of the carousel.                                                      |
| `aria-label`           | `string \| undefined`                          | `'Slides'`       | Text                                     | Accessible name of the carousel.                                                      |
| `aria-labelledby`      | `string \| undefined`                          | `undefined`      | Element IDs                              | References the accessible name. Takes precedence over `aria-label`.                   |
| `aria-description`     | `string \| undefined`                          | `undefined`      | Text                                     | Supplementary plain-text description.                                                 |
| `aria-describedby`     | `string \| undefined`                          | `undefined`      | Element IDs                              | References descriptive text. Takes precedence over `aria-description`.                |
| `aria-details`         | `string \| undefined`                          | `undefined`      | Element IDs                              | References extended or structured information.                                        |
| `aria-roledescription` | `string \| undefined`                          | `'carousel'`     | Text                                     | Localized role description.                                                           |
| `announcements`        | `object \| undefined`                          | Built-in message | Object with a `changed` function         | [Customizes screen reader announcements](#screen-reader-announcements-customization). |
| `children`             | `Snippet \| undefined`                         | `undefined`      | Snippet                                  | Track, controls and other carousel content.                                           |

### `<Carousel.Root>` events

Pass callbacks directly to `<Carousel.Root>`. Each callback receives a single argument. Use `onchange` to follow the current slide index and `onsnap` to react once the track has settled.

| Event         | Type                                 | Trigger                                                                                           | Returns                                                              |
| ------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `onmounted`   | `Carousel.RootEvents['onmounted']`   | The component mounts.                                                                             | `null`                                                               |
| `ondragstart` | `Carousel.RootEvents['ondragstart']` | A pointer presses the draggable track, before crossing the threshold.                             | Slide details with `deviceType: 'pointer'`                           |
| `ondrag`      | `Carousel.RootEvents['ondrag']`      | The pointer moves the track after crossing the threshold. Updates are grouped by animation frame. | Slide details with `deviceType: 'pointer'`                           |
| `onrelease`   | `Carousel.RootEvents['onrelease']`   | The pointer is released or the interaction is canceled.                                           | Slide details with `deviceType: 'pointer'` and `isCanceled: boolean` |
| `onchange`    | `Carousel.RootEvents['onchange']`    | The current slide index changes, including drag previews and reversals.                           | Slide details                                                        |
| `onsnap`      | `Carousel.RootEvents['onsnap']`      | The track settles, including a snap back to the same slide.                                       | Slide details                                                        |
| `ondestroyed` | `Carousel.RootEvents['ondestroyed']` | The component is destroyed.                                                                       | `null`                                                               |

**Slide details**

| Property             | Type                                                                 | Description                                                               |
| -------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `deviceType`         | `'pointer' \| 'keyboard' \| 'wheel' \| 'autoplay' \| 'programmatic'` | What triggered the event. Drag and release events always use `'pointer'`. |
| `root`               | `HTMLDivElement`                                                     | Carousel root.                                                            |
| `track`              | `HTMLDivElement`                                                     | Outer track element.                                                      |
| `currentSlide`       | `HTMLLIElement`                                                      | Current slide element.                                                    |
| `currentSlideId`     | `string`                                                             | ID of the current slide.                                                  |
| `currentSlideIndex`  | `number`                                                             | Zero-based index of the current slide.                                    |
| `previousSlide`      | `HTMLLIElement \| null`                                              | Slide before the latest index change.                                     |
| `previousSlideId`    | `string \| null`                                                     | ID of the previous slide.                                                 |
| `previousSlideIndex` | `number \| null`                                                     | Zero-based index of the previous slide.                                   |

The previous slide fields start at `null`. With `updateCurrentSlideIndex: 'drag'`, the previous slide can be a preview that the track passed over during the gesture.

> [!NOTE]
> A press followed by a release below the drag threshold can fire `ondragstart` and `onrelease` without `ondrag`. Moving the track and snapping back can fire `onsnap` without `onchange`.

### `<Carousel.Track>` props

| Prop                | Type                                  | Default     | Possible values   | Description                                 |
| ------------------- | ------------------------------------- | ----------- | ----------------- | ------------------------------------------- |
| `ref` `[$bindable]` | `HTMLDivElement \| null \| undefined` | `null`      | Element or `null` | Reference to the viewport around the list.  |
| `children`          | `Snippet \| undefined`                | `undefined` | Snippet           | Slides to render inside the track’s `<ul>`. |

### `<Carousel.Slide>` props

| Prop                   | Type                                 | Default        | Possible values   | Description                                                                                              |
| ---------------------- | ------------------------------------ | -------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| `ref` `[$bindable]`    | `HTMLLIElement \| null \| undefined` | `null`         | Element or `null` | Reference to the slide element.                                                                          |
| `id`                   | `string`                             | Required       | Unique string     | HTML ID of the slide. Use a different ID for each slide, including those in other carousels on the page. |
| `index`                | `number`                             | Required       | Integer ≥ `0`     | Zero-based position in the track.                                                                        |
| `aria-label`           | `string \| undefined`                | Slide position | Text              | Accessible name, e.g. `'3 of 5'`.                                                                        |
| `aria-labelledby`      | `string \| undefined`                | `undefined`    | Element IDs       | References the accessible name. Takes precedence over `aria-label`.                                      |
| `aria-description`     | `string \| undefined`                | `undefined`    | Text              | Supplementary plain-text description.                                                                    |
| `aria-describedby`     | `string \| undefined`                | `undefined`    | Element IDs       | References descriptive text. Takes precedence over `aria-description`.                                   |
| `aria-details`         | `string \| undefined`                | `undefined`    | Element IDs       | References extended or structured information.                                                           |
| `aria-roledescription` | `string \| undefined`                | `'slide'`      | Text              | Localized role description.                                                                              |
| `children`             | `Snippet \| undefined`               | `undefined`    | Snippet           | Content of the slide.                                                                                    |

### Navigation button props

`<Carousel.ButtonFirst>`, `<Carousel.ButtonPrev>`, `<Carousel.ButtonNext>` and `<Carousel.ButtonLast>` share these props. They accept native button attributes and set `type="button"` and `aria-disabled` automatically.

| Prop                | Type                                     | Default               | Possible values   | Description                                                                                                    |
| ------------------- | ---------------------------------------- | --------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------- |
| `ref` `[$bindable]` | `HTMLButtonElement \| null \| undefined` | `null`                | Element or `null` | Reference to the button.                                                                                       |
| `children`          | `Snippet \| undefined`                   | Chevron icon          | Snippet           | Replaces the icon. Icons follow orientation and reading direction.                                             |
| `aria-label`        | `string \| undefined`                    | Depends on the button | Text              | The built-in icons come with labels such as `'Go to next slide'`. Supply a label for custom icon-only buttons. |
| `aria-labelledby`   | `string \| undefined`                    | `undefined`           | Element IDs       | References the accessible name. Takes precedence over `aria-label`.                                            |
| `aria-description`  | `string \| undefined`                    | `undefined`           | Text              | Supplementary plain-text description.                                                                          |
| `aria-describedby`  | `string \| undefined`                    | `undefined`           | Element IDs       | References descriptive text. Takes precedence over `aria-description`.                                         |
| `disabled`          | `boolean \| undefined`                   | `undefined`           | `true` \| `false` | Disables the native button and removes it from the tab order.                                                  |
| `onclick`           | `MouseEventHandler`                      | `undefined`           | Function          | Runs before navigation. Call `event.preventDefault()` to cancel the move.                                      |

```svelte
<Carousel.ButtonFirst>First</Carousel.ButtonFirst>
<Carousel.ButtonPrev>Previous</Carousel.ButtonPrev>
<Carousel.ButtonNext>Next</Carousel.ButtonNext>
<Carousel.ButtonLast>Last</Carousel.ButtonLast>
```

### `<Carousel.Pagination>` props

| Prop                | Type                                                    | Default            | Possible values   | Description                                                            |
| ------------------- | ------------------------------------------------------- | ------------------ | ----------------- | ---------------------------------------------------------------------- |
| `ref` `[$bindable]` | `HTMLUListElement \| null \| undefined`                 | `null`             | Element or `null` | Reference to the dot list.                                             |
| `maxDots`           | `number \| undefined`                                   | All pages          | Positive integer  | Limits visible dots while keeping the current page in view.            |
| `dot`               | `Snippet<[Carousel.PaginationDotContext]> \| undefined` | Built-in dot       | Snippet           | [Customize each visible page button](#pagination).                     |
| `aria-label`        | `string \| undefined`                                   | `'Choose a slide'` | Text              | Accessible name of the pagination controls.                            |
| `aria-labelledby`   | `string \| undefined`                                   | `undefined`        | Element IDs       | References the accessible name. Takes precedence over `aria-label`.    |
| `aria-description`  | `string \| undefined`                                   | `undefined`        | Text              | Supplementary plain-text description.                                  |
| `aria-describedby`  | `string \| undefined`                                   | `undefined`        | Element IDs       | References descriptive text. Takes precedence over `aria-description`. |

### `<Carousel.PaginationDot>` props

Render one `<Carousel.PaginationDot>` inside the [`dot` snippet](#pagination). It gets its page automatically. Pagination manages the tab stop, `aria-current` and `aria-disabled`. The button stays focusable on the current page and ignores activation there.

| Prop                | Type                                     | Default           | Description                                                               |
| ------------------- | ---------------------------------------- | ----------------- | ------------------------------------------------------------------------- |
| `ref` `[$bindable]` | `HTMLButtonElement \| null \| undefined` | `null`            | Reference to the dot button.                                              |
| `aria-label`        | `string \| undefined`                    | `'Go to slide N'` | Accessible name. Include any visible button text in the name.             |
| `aria-labelledby`   | `string \| undefined`                    | `undefined`       | References the accessible name. Takes precedence over `aria-label`.       |
| `aria-description`  | `string \| undefined`                    | `undefined`       | Supplementary plain-text description.                                     |
| `aria-describedby`  | `string \| undefined`                    | `undefined`       | References descriptive text. Takes precedence over `aria-description`.    |
| `children`          | `Snippet \| undefined`                   | Empty             | Replaces the default dot with text or other non-interactive content.      |
| `onclick`           | `MouseEventHandler`                      | `undefined`       | Runs before navigation. Call `event.preventDefault()` to cancel the move. |

### `<Carousel.Icon>` props

| Prop   | Type     | Default  | Possible values                                                         | Description                                                                     |
| ------ | -------- | -------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `name` | `string` | Required | `chevron` or `chevrons` followed by `-left`, `-right`, `-up` or `-down` | Icon to display. The SVG uses `currentColor` and is hidden from screen readers. |

---

## Loop and rewind

[Loop demo](https://svelte-sliding-carousel.netlify.app/loop) · [Rewind demo](https://svelte-sliding-carousel.netlify.app/loop-and-rewind)

| Prop            | Moving forward from the last position           | Moving backward from the first position      |
| --------------- | ----------------------------------------------- | -------------------------------------------- |
| `loop={false}`  | Stops at the end.                               | Stops at the beginning.                      |
| `loop`          | Continues forward to the first slide.           | Continues backward to the last slide.        |
| `loop="rewind"` | Travels back across the track to the beginning. | Travels forward across the track to the end. |

Continuous looping repositions the existing slides. For slide, focus and coverflow with equally sized slides and no gap, allow at least two more slides than are visible. For example, use at least five slides for `slidesPerView={3}`. With variable sizes, the available space outside the viewport must accommodate two of the largest slide slots, including their gaps.

If there isn’t enough room, the track stops at its ends. Use `loop="rewind"` for predictable wrapping with as few as two navigable positions.

---

## Multiple slides per view

[Equal widths](https://svelte-sliding-carousel.netlify.app/multiple-slides-per-view) · [Automatic widths](https://svelte-sliding-carousel.netlify.app/multiple-slides-per-view-auto-width) · [Centered slides](https://svelte-sliding-carousel.netlify.app/centered-slides)

Use `slidesPerView={3}` to divide the available width or height equally among three slides after subtracting the gaps. Each press of **Next** advances one position.

```svelte
<Carousel.Root aria-label="Destinations" slidesPerView={3} gap={12}>
	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>
				<h2>{title}</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.ButtonPrev />
	<Carousel.ButtonNext />
	<Carousel.Pagination />
</Carousel.Root>
```

Each slide has its own **page**, the position where that slide snaps to the chosen alignment. This holds even when all slides fit in view. With five slides, three per view, start alignment and looping off, you can reach all five pages.

| Page | Visible slides              | Current slide |
| ---- | --------------------------- | ------------- |
| 1    | Salta, Córdoba, Mendoza     | Salta         |
| 2    | Córdoba, Mendoza, Ushuaia   | Córdoba       |
| 3    | Mendoza, Ushuaia, Bariloche | Mendoza       |
| 4    | Ushuaia, Bariloche          | Ushuaia       |
| 5    | Bariloche                   | Bariloche     |

With `align="start"`, the last slide snaps to the start of the viewport, leaving empty space after it. At that point, `slides.current.index` is `4` and `track.progress` is `1`.

For variable widths, set `slidesPerView="auto"` and give each slide or its content a width. The track measures the slides again when their sizes change.

```svelte
<Carousel.Root aria-label="Destinations" slidesPerView="auto" align="center" gap={16}>
	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>
				<h2 style:width={index % 2 ? '12rem' : '16rem'}>{title}</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.ButtonPrev />
	<Carousel.ButtonNext />
</Carousel.Root>
```

---

## Pagination

Place `<Carousel.Pagination />` inside `<Carousel.Root>` to show one dot per [page](#multiple-slides-per-view). Set `maxDots` to limit the row. The current page stays visible and the default theme shrinks dots near hidden pages. [Try the maximum dots demo](https://svelte-sliding-carousel.netlify.app/maximum-dots).

```svelte
<Carousel.Pagination maxDots={3} />
```

Use the `dot` snippet to customize each button while keeping keyboard navigation, focus management and animations. Pagination calls the snippet once per visible page. The zero-based `index` stays relative to the full set of pages even when `maxDots` shifts the visible range.

```svelte
<Carousel.Pagination maxDots={3} aria-label="Choose a destination">
	{#snippet dot({ index, pageCount })}
		<Carousel.PaginationDot
			aria-label="Go to {slides[index].title}"
			aria-description="Page {index + 1} of {pageCount}"
		/>
	{/snippet}
</Carousel.Pagination>
```

The snippet also receives `id` (the corresponding slide’s HTML ID), `isCurrent` and `slideCount`. `pageCount` equals `slideCount` even when `maxDots` limits the number of visible dots.

To show page numbers, put the number inside `PaginationDot`. Style the current button with `[aria-current]`.

```svelte
<Carousel.Pagination>
	{#snippet dot({ index })}
		<Carousel.PaginationDot aria-label="Go to page {index + 1}">
			{index + 1}
		</Carousel.PaginationDot>
	{/snippet}
</Carousel.Pagination>
```

For independent controls and indicators, use [`bind:api`](#programmatic-controls) on the root. These demos use the public API directly.

| Demo                                                                      | How it works                                                                                                                         | Source                                                       |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| [Thumbnails](https://svelte-sliding-carousel.netlify.app/with-thumbnails) | Call `api.navigation.goTo(index)` and highlight `api.slides.current.index`. The strip scrolls to keep the current thumbnail visible. | [Thumbnail buttons](src/routes/with-thumbnails/+page.svelte) |
| [Progress](https://svelte-sliding-carousel.netlify.app/with-progress)     | Use `api.track.progress` for continuous movement or `api.pages.progress` for discrete page steps.                                    | [Progress bar](src/routes/with-progress/+page.svelte)        |
| [Counter](https://svelte-sliding-carousel.netlify.app/with-counter)       | Display `api.slides.current.index + 1` and `api.slides.count` with a custom separator.                                               | [Slide counter](src/routes/with-counter/+page.svelte)        |

---

## Vertical carousels

Set `orientation="vertical"` on the root and give the track a definite CSS height. The height can be responsive. [Explore the vertical demo](src/routes/vertical/+page.svelte).

```svelte
<Carousel.Root orientation="vertical" slidesPerView={3} gap={12}>
	<Carousel.Track class="vertical-track">
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>{title}</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.ButtonPrev />
	<Carousel.ButtonNext />
</Carousel.Root>

<style>
	:global(.vertical-track) {
		height: min(30rem, 60svh);
	}
</style>
```

Slides run from top to bottom even in RTL. Drag up to advance. `align="start"` aligns the current slide at the top and `align="end"` at the bottom. Use `slidesPerView="auto"` to let each slide or its content determine its height. Built-in pagination arranges the dots vertically.

> [!NOTE]
> A draggable vertical track captures vertical swipes, including at the ends. Leave space beside the track for page scrolling or set `draggable={false}` and provide navigation controls.

---

## Transitions

Sliding is built in. To change the timing or choose another effect, import a factory from `/transitions` and pass its result to `<Carousel.Root>`. Each optional effect includes its own styles. [Explore the transitions demo](src/routes/transitions/+page.svelte).

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
	import { fade } from '@rodrigodagostino/svelte-sliding-carousel/transitions';
</script>

<Carousel.Root transition={fade({ duration: 400, easing: 'ease-in-out' })}>
	<Carousel.Track>
		{#each slides as { id, imgSrc, alt }, index (id)}
			<Carousel.Slide {id} {index}>
				<img src={imgSrc} {alt} />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.ButtonPrev />
	<Carousel.ButtonNext />
</Carousel.Root>
```

All factories accept `duration` in milliseconds (default `520`) and a CSS `easing` function (default `cubic-bezier(0.32, 0.72, 0, 1)`). A duration of `0`, reduced motion or `animate: false` on a [programmatic move](#navigation-options) skips the snap animation.

| Factory       | Behavior                                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `slide()`     | Moves slides along the carousel axis. Defaults to one slide aligned at the start.                                                                                        |
| `focus()`     | Keeps the aligned slide at full size and scales its neighbors down, preserving gaps even with variable widths. Defaults to `slidesPerView={3}` and `align="start"`.      |
| `coverflow()` | Rotates neighboring slides away from the center and adds depth. Defaults to `slidesPerView={3}` and `align="center"`. You can override both, including with auto sizing. |
| `fade()`      | Crossfades in place. A direct jump fades between the two selected slides.                                                                                                |
| `cards()`     | Fans previous and next cards out on either side of the current slide.                                                                                                    |

For a row of cards with a larger first card, import `focus` from `@rodrigodagostino/svelte-sliding-carousel/transitions` and set the spacing with the root's `gap`.

```svelte
<Carousel.Root transition={focus({ scale: 0.85 })} slidesPerView={4} gap={32}>
	<Carousel.Track>
		{#each slides as { id, imgSrc, alt }, index (id)}
			<Carousel.Slide {id} {index}>
				<img src={imgSrc} {alt} />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
</Carousel.Root>
```

Focus uses the original slide sizes for navigation. Smaller neighbors can reveal part of another card. Short loops may increase the neighbor scale to keep the viewport filled. For variable widths, set `slidesPerView="auto"` and give each slide or its content a width. Try **Auto** in the transitions demo.

Fade and cards share a single grid cell sized to the tallest slide in horizontal carousels and to the track height in vertical carousels. They ignore `slidesPerView`, `align` and `gap`. Only the current slide is interactive and counts as visible, even when the next card peeks out. Each page spans one logical viewport for dragging, `api.track.progress`, offsets and track measurements. These two effects can loop with as few as two slides.

### Effect options

| Factory     | Option         | Default | Description                                                               |
| ----------- | -------------- | ------- | ------------------------------------------------------------------------- |
| `focus`     | `scale`        | `0.85`  | Neighbor scale from 0 to 1. The aligned slide stays at full size.         |
| `coverflow` | `rotate`       | `45`    | Maximum rotation in degrees.                                              |
| `coverflow` | `depth`        | `140`   | Distance in pixels each successive slide recedes.                         |
| `coverflow` | `stretch`      | `18`    | Inward shift per slide as a percentage of its size.                       |
| `coverflow` | `perspective`  | `1200`  | Perspective distance in pixels. Smaller values exaggerate depth.          |
| `cards`     | `rotate`       | `2`     | Rotation in degrees per card at rest.                                     |
| `cards`     | `offset`       | `6`     | First neighbor’s resting offset as a percentage of the slide size.        |
| `cards`     | `spread`       | `28`    | Each front card’s midpoint offset as a percentage of the slide size.      |
| `cards`     | `spreadRotate` | `6`     | Each front card’s rotation in degrees at the midpoint.                    |
| `cards`     | `scale`        | `0.84`  | Scale of the front card.                                                  |
| `cards`     | `scaleStep`    | `0.055` | Scale reduction per card behind the front card.                           |
| `cards`     | `limit`        | `3`     | Distance in pages where cards become transparent. Use a positive integer. |

### Custom transitions

Use `createTransition(type, options, definition)` from `/transitions` to build a `Carousel.Transition`. Pass it directly to the root.

The [Custom transitions demo](https://svelte-sliding-carousel.netlify.app/custom-transitions) shows the source for three effects built with this API. [Zoom](src/routes/custom-transitions/zoom.ts) scales and fades stacked photos, [Wave](src/routes/custom-transitions/wave.ts) lifts and tilts photos on a moving track, and [Flip](src/routes/custom-transitions/flip.ts) swaps faces halfway through a 3D turn.

```ts
// zoom.ts
import {
	createTransition,
	type TransitionOptions,
} from '@rodrigodagostino/svelte-sliding-carousel/transitions';

export function zoom(options: TransitionOptions & { scale?: number } = {}) {
	const { scale = 0.8 } = options;
	return createTransition('zoom', options, {
		isStacked: true,
		getSlideStyles({ position }) {
			const distance = Math.min(Math.abs(position), 1);
			return {
				transform: `scale(${1 - distance * (1 - scale)})`,
				opacity: 1 - distance,
			};
		},
	});
}
```

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
	import { zoom } from './zoom.js';
</script>

<Carousel.Root transition={zoom({ scale: 0.6, duration: 600 })}>
	<Carousel.Track>
		{#each slides as { id, imgSrc, alt }, index (id)}
			<Carousel.Slide {id} {index}>
				<img src={imgSrc} {alt} />
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
</Carousel.Root>
```

Choose a unique name. It appears in `api.motion.transition` and on the root and track as `data-transition`. The options supply the same `duration` and `easing` as the built-ins. The carousel handles gestures, interruption, per-move timing and reduced motion.

All fields of `TransitionDefinition` are optional. Use `slidesPerView` and `align` to set defaults for a moving track, or `isStacked: true` to use the single-cell layout of fade and cards. Set `perspective` to a CSS length such as `'1200px'` for 3D effects.

`getSlideStyles(context)` returns a `TransitionSlideStyles` object. Omit a property to clear its previous value, or return `undefined` to clear the entire effect. Keep the callback pure. It can run before measurement and on every frame.

| Properties                                                                        | Values                                 |
| --------------------------------------------------------------------------------- | -------------------------------------- |
| `transform`, `transformOrigin`, `filter`, `clipPath`, `borderRadius`, `boxShadow` | CSS strings                            |
| `opacity`, `zIndex`                                                               | Numbers                                |
| `backfaceVisibility`                                                              | `'visible'` or `'hidden'`              |
| CSS custom properties such as `--image-offset`                                    | Strings with units or unitless numbers |

Use a custom property to move an image independently of its slide. The image inherits the value from its slide. The carousel reserves `--ssc-gap` and `--ssc-slides-per-view` for layout.

```ts
const parallax = createTransition(
	'parallax',
	{},
	{
		getSlideStyles({ position, directionStep }) {
			return { '--image-offset': `${position * directionStep * -15}%` };
		},
	}
);
```

```css
.ssc-track[data-transition='parallax'] > .ssc-track__inner > .ssc-slide > img {
	transform: translateX(var(--image-offset, 0%));
}
```

The read-only `TransitionContext` provides the following values.

| Property                                | Meaning                                                                                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`                              | Live signed distance from alignment. Zero is aligned, negative precedes the alignment point and positive follows it.                              |
| `displayPosition`                       | Uses the destination during a snap and follows the pointer during a drag. Use this for CSS interpolation.                                         |
| `index`, `slideCount`                   | Zero-based slide index and number of registered slides.                                                                                           |
| `slideSize`, `slideOffset`              | Size and logical start before loop translation, in pixels. Both are zero before measurement.                                                      |
| `maxSlideSize`                          | Largest measured slide size in pixels.                                                                                                            |
| `renderedPage`                          | Fractional zero-based `index` and interpolated slide `offset` and `size` in pixels between snap points. The index and offset include loop cycles. |
| `trackSize`, `trackSizeInView`          | Full sequence including the trailing gap and visible viewport size, in pixels.                                                                    |
| `trackGap`, `trackAlign`                | Measured gap in pixels and resolved alignment (`start`, `center` or `end`).                                                                       |
| `trackPosition`, `trackDisplayPosition` | Live and CSS track offsets in pixels, including complete loop cycles.                                                                             |
| `loopOffset`                            | Logical translation in pixels applied by the carousel. Zero for stacks.                                                                           |
| `isLoopEnabled`, `isVertical`, `isRTL`  | Resolved loop, orientation and reading direction flags.                                                                                           |
| `directionStep`                         | Multiply a logical translation by this value to mirror horizontal RTL movement. It is `-1` for horizontal RTL and `1` otherwise.                  |

For a moving track, both normalized positions measure from the viewport alignment point to the corresponding edge or center of the slide, accounting for loop translation. One unit is that slide's size plus the gap. With unequal sizes, adjacent slides can be more or less than one unit apart. Stacks use one unit per page, wrap to the nearest copy in a loop and clamp at finite ends.

Most effects only need `position`. For a crossfade between distant endpoints, use `displayPosition` and [fade's CSS](src/lib/transitions/fade.css). Scope styles to `.ssc-track[data-transition="your-name"] > .ssc-track__inner > .ssc-slide`. Apply CSS transitions only while the track has `data-motion-state="snapping"` and `prefers-reduced-motion: no-preference`, using `--ssc-transition-duration` and `--ssc-transition-easing`.

For effects that bring distant slides into view, [coverflow](src/lib/transitions/coverflow.ts) shows how to override recycling with `getLoopOffset(context)`. This runs only for a moving track with looping enabled. Return a multiple of `trackSize` in pixels. Its `TransitionLoopContext` excludes `loopOffset`, `position` and `displayPosition`, which depend on the result.

---

## Dragging

[Live demo](https://svelte-sliding-carousel.netlify.app/draggable)

Dragging is enabled by default. Set `draggable={false}` to keep the buttons and pagination available while disabling drag gestures. Pass an object to customize individual options.

| Option                    | Type     | Default     | Possible values         | Description                                                                                          |
| ------------------------- | -------- | ----------- | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| `startThreshold`          | `number` | `4`         | Number ≥ `0`            | Movement along the carousel axis in pixels before dragging starts.                                   |
| `snapThreshold`           | `number` | `0.5`       | `0` to `1`              | Fraction of the distance to the adjacent position needed to advance, before accounting for velocity. |
| `updateCurrentSlideIndex` | `string` | `'release'` | `'drag'` \| `'release'` | Updates the current slide and pagination during the gesture or on release.                           |
| `maxOverdrag`             | `number` | `120`       | Number ≥ `0`            | Maximum stretch past an edge in pixels. Set to `0` for a hard stop.                                  |
| `velocitySensitivity`     | `number` | `1`         | Number ≥ `0`            | Multiplier for release velocity. Set to `0` to use distance alone.                                   |

For example, preview the current slide as the pointer moves and advance after covering a quarter of the distance, regardless of release speed.

```svelte
<Carousel.Root
	aria-label="Destinations"
	draggable={{ updateCurrentSlideIndex: 'drag', snapThreshold: 0.25, velocitySensitivity: 0 }}
>
	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>
				<h2>{title}</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.Pagination />
</Carousel.Root>
```

You can put links and buttons inside a slide. A click activates the control, while a drag suppresses the click that would follow it. Text inputs, sliders, select menus and editable content keep their native gestures.

---

## Modules

Import only the features you use from `@rodrigodagostino/svelte-sliding-carousel/modules`. Pass their instances to `Carousel.Root`. Dragging, keyboard access and slide transitions work without modules.

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
	import { autoplay, wheel } from '@rodrigodagostino/svelte-sliding-carousel/modules';

	let delay = $state(5000);
	let enabled = $state(true);
	const playback = autoplay(() => ({ delay }));
	const gestures = wheel({ axis: 'both' });
	const modules = $derived(enabled ? [playback, gestures] : [gestures]);
</script>

<Carousel.Root {modules} loop>
	<!-- Playback control and track -->
</Carousel.Root>
```

All three factories accept an options object or a function returning one. Use a function for live settings. In this example changing `delay` restarts the interval and leaves wheel gestures alone. Changing `enabled` installs or removes playback without remounting the carousel.

For fixed options you can write `modules={[wheel()]}` inline. Reusing an instance preserves its state across array updates and reordering. Replacing an instance cleans up the old one and starts fresh. Create a separate playback instance per root. If kinds repeat, the first wins. `autoplay()` and `autoScroll()` also compete for one playback slot. Development builds warn about conflicts.

### Custom modules

Give a module a unique `kind` and a synchronous `setup({ api })` function. It runs in the browser after mounting and receives the same reactive API as `bind:api`. Measurements can arrive later. Use `$effect` to follow changes and check `api.root.isReady` before navigating.

This example keeps a tab title in sync with the current page. Save it as `pageTitle.svelte.ts` and pass `modules={[pageTitle()]}` to the root.

```ts
import type { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';

export function pageTitle(): Carousel.Module {
	return {
		kind: 'pageTitle',
		setup({ api }) {
			const original = document.title;
			$effect(() => {
				if (api.root.isReady)
					document.title = `${original} (${api.pages.current}/${api.pages.count})`;
			});

			return () => {
				document.title = original;
			};
		},
	};
}
```

The root disposes effects created during setup and runs the returned cleanup when the instance leaves the array or the root is destroyed. Return cleanup for resources such as timers and event listeners. You can expose your own methods and reactive getters on the module instance.

---

## Autoplay

[Live demo](https://svelte-sliding-carousel.netlify.app/autoplay)

Install `autoplay()` to advance every four seconds. Use [auto scroll](#auto-scroll) for continuous movement. Without looping or rewind, autoplay stops when there is nowhere left to advance.

| Option                    | Type      | Default | Possible values   | Description                                                           |
| ------------------------- | --------- | ------- | ----------------- | --------------------------------------------------------------------- |
| `delay`                   | `number`  | `4000`  | Milliseconds      | Time between advances in interval mode.                               |
| `pauseOnHover`            | `boolean` | `true`  | `true` \| `false` | Pauses while the pointer is over the carousel.                        |
| `pauseOnFocus`            | `boolean` | `true`  | `true` \| `false` | Keyboard focus pauses autoplay until the user explicitly resumes it.  |
| `pauseOnVisibilityChange` | `boolean` | `true`  | `true` \| `false` | Pauses while the page is hidden.                                      |
| `stopOnLastSlide`         | `boolean` | `false` | `true` \| `false` | Stops interval autoplay at the last position even when it could wrap. |

Both playback factories accept `pauseOnHover`, `pauseOnFocus`, `pauseOnVisibilityChange` and four optional callbacks. `onstart` fires when playback first runs, `onpause` when it pauses, `onresume` when it continues and `onstop` when active playback stops or is removed. Each receives a `PlaybackEvent` with the same [slide details](#carouselroot-events) as `onchange`.

| Instance member                   | Behavior                                                                                                         |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pause(event?)`, `resume(event?)` | Pause until explicitly resumed, or resume from the current position.                                             |
| `toggle(event?)`                  | Resume stopped or explicitly paused playback. Otherwise pause until resumed.                                     |
| `state`                           | `'playing'`, `'paused'` or `'stopped'`. Includes temporary pauses.                                               |
| `isEnabled`                       | Whether the instance is installed. Detached controls do nothing and state is `'stopped'`.                        |
| `isPausedUntilResume`             | Whether the user must resume playback after pausing, keyboard focus or a reduced motion preference.              |
| `mode`                            | `'interval'` for autoplay and `'continuous'` for auto scroll.                                                    |
| `delay`, `delayProgress`          | Interval only. Delay in milliseconds and elapsed fraction from 0 to 1. Progress is zero while paused or stopped. |
| `speed`, `direction`              | Auto scroll only. Effective speed in pixels per second and direction along the track.                            |

> [!IMPORTANT]
> Provide a pause and resume button before the track so keyboard users can reach it before the slides. When the user prefers reduced motion, autoplay starts paused and the track moves without a sliding animation.

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
	import { autoplay } from '@rodrigodagostino/svelte-sliding-carousel/modules';

	const playback = autoplay({ delay: 6000 });
	const slides = [
		{ id: 'kyoto', title: 'Kyoto' },
		{ id: 'seoul', title: 'Seoul' },
		{ id: 'taipei', title: 'Taipei' },
	];
</script>

<Carousel.Root aria-label="Destinations" loop="rewind" modules={[playback]}>
	{#if playback.isEnabled && slides.length > 1}
		{@const paused = playback.isPausedUntilResume || playback.state === 'stopped'}
		<button type="button" onclick={playback.toggle}>
			{paused ? 'Resume autoplay' : 'Pause autoplay'}
		</button>
		<progress aria-label="Time elapsed before the next page" value={playback.delayProgress}
		></progress>
	{/if}

	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>
				<h2>{title}</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.ButtonPrev />
	<Carousel.ButtonNext />
</Carousel.Root>
```

In interval mode, `playback.delayProgress` updates each animation frame while playing. With the six-second delay above, it reads `0.5` after three seconds. Changing pages, changing the delay or resuming playback starts a fresh interval. Use `api.pages.progress` for the current page’s position in the carousel.

Use `playback.isPausedUntilResume` to keep the button labeled **Pause** during temporary pauses from hovering, dragging or hiding the page. Show **Resume** when playback stops at the last position. Resuming at the end of a non-looping track starts again at the first slide.

Passing the methods directly to `onclick` forwards the `MouseEvent` and preserves pointer or keyboard attribution in autoplay callbacks. Calling a method without an event uses `'programmatic'`.

### Auto scroll

[Live demo](https://svelte-sliding-carousel.netlify.app/auto-scroll)

For a marquee, install `autoScroll()` and use the same playback controls as above. Set `speed` to a positive number of pixels per second (default 40). Invalid speeds fall back to 40. Set `direction` to `'forward'` (default) or `'backward'`.

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
	import { autoScroll } from '@rodrigodagostino/svelte-sliding-carousel/modules';

	const playback = autoScroll({ speed: 40, direction: 'forward' });
</script>

<Carousel.Root aria-label="Destinations" loop modules={[playback]}>
	<!-- Playback control and track -->
</Carousel.Root>
```

The track moves at a constant speed across slides of different sizes. Pausing holds the exact position between slides. Dragging, wheel gestures and navigation controls still snap to a page. Scrolling resumes after the snap when no pause is active.

Use `loop={true}` with [enough slides](#loop-and-rewind) for seamless wrapping. With looping off, rewind, or too few slides to loop, scrolling stops at the boundary. Backward playback on a finite track starts at the last reachable page. Resuming at a boundary restarts at the opposite end.

As each page reaches its alignment point, the current slide and pagination update. Automatic changes fire `onchange` with `deviceType: 'autoplay'` and stay silent for screen readers. Continuous scrolling does not fire `onsnap`. Use `api.track.progress` to follow the track between pages, including while paused.

---

## Wheel gestures

[Live demo](https://svelte-sliding-carousel.netlify.app/wheel-gestures)

Install `wheel()` on `<Carousel.Root>` to navigate along the carousel axis. Horizontal carousels accept horizontal trackpad swipes or Shift + mouse wheel. Vertical carousels accept vertical swipes or mouse wheel scrolling. Wheel navigation is off by default and works independently of `draggable`.

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';
	import { wheel } from '@rodrigodagostino/svelte-sliding-carousel/modules';
</script>

<Carousel.Root aria-label="Destinations" modules={[wheel()]}>
	<Carousel.Track>
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>
				<h2>{title}</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<Carousel.ButtonPrev />
	<Carousel.ButtonNext />
</Carousel.Root>
```

Pass an object such as `wheel({ axis: 'both', threshold: 60 })` to accept input on both axes. For diagonal gestures, the larger movement determines the axis.

| Option           | Type      | Default | Possible values            | Description                                                                      |
| ---------------- | --------- | ------- | -------------------------- | -------------------------------------------------------------------------------- |
| `axis`           | `string`  | Auto    | `'x'` \| `'y'` \| `'both'` | Accepts horizontal, vertical or either direction of scrolling.                   |
| `threshold`      | `number`  | `40`    | Number ≥ `0`               | Accumulated movement in normalized pixels before navigating.                     |
| `releaseOnEdges` | `boolean` | `true`  | `true` \| `false`          | Allows native scrolling when the carousel cannot move farther in that direction. |
| `invert`         | `boolean` | `false` | `true` \| `false`          | Reverses navigation on the accepted axes.                                        |

Each swipe moves one snap point. Repeated, equal-sized wheel clicks can advance again as soon as they reach the threshold, even during a snap. The carousel filters trailing momentum and reports `deviceType: 'wheel'` in `onchange`, `onsnap` and announcements. In RTL, horizontal navigation reverses and scrolling down still advances. Zoom gestures, editable controls and nested scrolling regions keep their native behavior.

> [!WARNING]
> With looping or rewind, the carousel can keep advancing in either direction. Accepting vertical gestures in these modes can prevent visitors from scrolling the page while the pointer is over the track.

---

## Programmatic controls

Use `bind:api` to navigate from outside the carousel and read live state. Each root owns a separate `Carousel.API`. The optional `bind:ref` still gives you its HTML element.

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';

	let api = $state.raw<Carousel.API | null>(null);
	const slides = ['spring', 'summer', 'autumn', 'winter'];
</script>

<Carousel.Root bind:api aria-label="Seasons">
	<Carousel.Track>
		{#each slides as season, index (season)}
			<Carousel.Slide id={season} {index}>{season}</Carousel.Slide>
		{/each}
	</Carousel.Track>
</Carousel.Root>

<button
	type="button"
	disabled={!api?.navigation.canGoToPrev}
	onclick={() => api?.navigation.goToPrev()}
>
	Previous
</button>
<button
	type="button"
	disabled={!api?.root.isReady || api.motion.isDragging}
	onclick={() => api?.navigation.goTo(2, { duration: 300 })}
>
	Show autumn
</button>
<button
	type="button"
	disabled={!api?.navigation.canGoToNext}
	onclick={() => api?.navigation.goToNext()}
>
	Next
</button>

{#if api?.root.isReady}
	<p>Page {api.pages.current} of {api.pages.count}</p>
{/if}
```

The binding starts at `null` and returns to `null` on destruction. The API is available in `onmounted`, but slide measurements arrive later. Wait for `root.isReady` before requesting an initial position. For example, to start on the third slide without animating or announcing the initial jump, add this to the script above.

```ts
let initialized = false;
$effect(() => {
	if (!api?.root.isReady || initialized) return;
	initialized = true;
	api.navigation.goTo(2, { animate: false, announce: false });
});
```

### Methods

| Method                                                            | Behavior                                                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `navigation.goTo(index, options?)`                                | Move to a zero-based slide index.                                                                            |
| `navigation.goToFirst(options?)`, `navigation.goToLast(options?)` | Move to the first or last reachable position.                                                                |
| `navigation.goToPrev(options?)`, `navigation.goToNext(options?)`  | Move one position using the same loop, rewind and direction rules as the navigation buttons.                 |
| `slides.get(index)`                                               | Return the registered element at a zero-based index, or null. Never wraps or clamps.                         |
| `slides.getById(id)`                                              | Return the registered element with this HTML ID, or null.                                                    |
| `navigation.canGoTo(index)`                                       | Check whether goTo would accept this index without moving.                                                   |
| `navigation.goToId(id, options?)`                                 | Move to a registered slide by HTML ID using the same options and clamping as goTo. Unknown IDs return false. |

Navigation returns `true` immediately when a move is accepted. It returns `false` for an unchanged destination, a blocked direction, an invalid index, a press or drag in progress, or an unready or destroyed carousel. A new move can interrupt a transition. Use `onchange` for the index change and `onsnap` for the final settled destination, including instant moves. Both receive `deviceType: 'programmatic'` for API navigation.

Pass a safe integer to `navigation.goTo`. In continuous loop mode, indices wrap. With five slides, `navigation.goTo(-1)` selects the last slide and `navigation.goTo(5)` selects the first. In all other modes, including rewind and loop fallback, indices clamp to the first or last slide. With five slides, `navigation.goTo(4)` selects the last slide for every alignment and `slidesPerView` setting.

### Navigation options

Each property of `Carousel.NavigationOptions` applies to one move. Omitted or invalid transition values fall back to the root settings. Reduced motion takes precedence.

| Option     | Behavior                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| `animate`  | Set to `false` for an instant jump, regardless of duration.                                                 |
| `duration` | Nonnegative duration in milliseconds. Zero skips animation.                                                 |
| `easing`   | CSS transition timing function, such as `'ease-out'`.                                                       |
| `announce` | Defaults to `true`. Set to `false` for silent navigation, for example when synchronizing a second carousel. |

### Reactive data

Read these properties in markup or `$derived` expressions to follow changes. Each namespace is a stable, frozen object. You can destructure namespaces from the bound API. Destructuring individual values captures a snapshot. All properties are read-only. Arrays are frozen and the HTML elements they contain are live.

| Property                                              | Meaning                                                                                                                     |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `root.element`                                        | The carousel root element, or null after teardown.                                                                          |
| `root.isReady`                                        | The track has a positive size and measurements for its current slides.                                                      |
| `root.isRTL`                                          | Whether the track’s reading direction is right-to-left.                                                                     |
| `root.orientation`                                    | The carousel axis.                                                                                                          |
| `root.isInView`                                       | Whether the root intersects the browser viewport. Updates asynchronously.                                                   |
| `root.isDocumentInView`                               | Whether the browser reports the document as visible.                                                                        |
| `root.isHovered`                                      | Whether the pointer is over the root.                                                                                       |
| `root.isFocused`                                      | Whether the root or a descendant has focus.                                                                                 |
| `track.element`                                       | The outer track viewport, or null when unmounted.                                                                           |
| `track.size`                                          | Length of the full slide sequence in CSS pixels, including the trailing gap.                                                |
| `track.sizeInView`                                    | Width or height of the visible part of the track in CSS pixels.                                                             |
| `track.position`                                      | Rendered position in CSS pixels along the logical axis. Includes overdrag and wraps at the first alignment point in a loop. |
| `track.progress`                                      | Track position (0–1), logical for stacked slides. Updates during movement and wraps once per loop.                          |
| `track.minScroll`                                     | First reachable page offset in CSS pixels.                                                                                  |
| `track.maxScroll`                                     | Last reachable page offset in CSS pixels.                                                                                   |
| `track.gap`                                           | Measured gap in CSS pixels. Zero for stacked slides.                                                                        |
| `track.align`                                         | Resolved slide alignment.                                                                                                   |
| `slides.elements`                                     | All registered slide elements in index order.                                                                               |
| `slides.elementsInView`                               | Frozen array of slides in view, in slide order.                                                                             |
| `slides.count`                                        | Number of registered slides, including those outside the visible track.                                                     |
| `slides.countInView`                                  | Number of slides in view.                                                                                                   |
| `slides.sizes`                                        | Width or height of each slide in CSS pixels, in slide index order. Empty until ready.                                       |
| `slides.offsets`                                      | Offset from the top or inline start in CSS pixels, in slide index order. Empty until ready.                                 |
| `slides.indexesInView`                                | Slides at least 1% visible, or just the current slide for stacked effects. Updates asynchronously.                          |
| `slides.current.element`                              | The current slide element, or `null` when there are no slides.                                                              |
| `slides.current.index`                                | Zero-based index of the current slide, including drag previews when enabled.                                                |
| `slides.current.id`, `slides.previous.id`             | HTML ID, or `null` when unavailable.                                                                                        |
| `slides.current.size`, `slides.previous.size`         | Live size in CSS pixels.                                                                                                    |
| `slides.current.offset`, `slides.previous.offset`     | Live offset in CSS pixels.                                                                                                  |
| `slides.current.isInView`, `slides.previous.isInView` | Whether the element is in view.                                                                                             |
| `slides.previous.element`                             | Slide element before the latest index change. Starts at `null` and resets to `null` when all slides are removed.            |
| `slides.previous.index`                               | Zero-based index of the previous slide, or `null` before the first change.                                                  |
| `pages.current`                                       | One-based page number, or zero until the carousel is ready.                                                                 |
| `pages.previous`                                      | Previous one-based page number, or null before the first change.                                                            |
| `pages.count`                                         | One page per slide, or zero until the carousel is ready.                                                                    |
| `pages.offsets`                                       | Track offset of each reachable page in CSS pixels, in page order. Empty until ready.                                        |
| `pages.progress`                                      | `pages.current` divided by `pages.count`, or zero until ready.                                                              |
| `pages.isFirst`                                       | Whether the first page is selected.                                                                                         |
| `pages.isLast`                                        | Whether the last page is selected.                                                                                          |
| `motion.state`                                        | Current motion phase, either `'idle'`, `'drag-starting'`, `'dragging'`, `'snapping'` or `'scrolling'`.                      |
| `motion.direction`                                    | Direction of the most recent slide index change, either `'forward'` (initial value) or `'backward'`.                        |
| `motion.transition`                                   | The selected transition type.                                                                                               |
| `motion.isDraggable`                                  | Whether the measured layout and configuration allow dragging.                                                               |
| `motion.isDragging`                                   | Whether a drag is in progress, including the initial press before the drag threshold.                                       |
| `motion.isTransitioning`                              | Whether a snap is in progress, including instant moves until they settle.                                                   |
| `motion.isScrolling`                                  | Whether continuous autoplay is moving the track.                                                                            |
| `navigation.loop`                                     | Effective behavior after measurement. Returns `true` for continuous looping, `'rewind'` for rewind or `false` otherwise.    |
| `navigation.canGoToFirst`                             | Whether a move to the first page is currently available.                                                                    |
| `navigation.canGoToPrev`                              | Whether the carousel can move to the previous page.                                                                         |
| `navigation.canGoToNext`                              | Whether the carousel can move to the next page.                                                                             |
| `navigation.canGoToLast`                              | Whether a move to the last page is currently available.                                                                     |

The previous index records the selection before the change. Measurements follow the element across reordering and resizing. A removed element has zero size and offset and is no longer in view.

Sizes and offsets follow the carousel axis. Horizontal carousels measure widths and vertical carousels measure heights.

Use `api.track.progress` to follow the track during dragging, transitions and continuous autoplay. It measures pixels traveled from the first alignment point, accounting for slide sizes, gaps and alignment. On a finite track it runs from `0` to `1` and stays within those bounds during overdrag. In a continuous loop, one full track length counts as a cycle and the value wraps at the first page. With no distance to travel, it returns `0`.

For a page-based indicator, use `api.pages.progress`. On the first of five equally spaced pages it reads `0.2` while `api.track.progress` reads `0`.

---

## Types

Import `Carousel` to access the components and their TypeScript definitions.

| Type                            | Description                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `Carousel.API`                  | [Methods and live data](#programmatic-controls) exposed by `bind:api`.                                 |
| `Carousel.NavigationOptions`    | [Per-move options](#navigation-options) for navigation methods.                                        |
| `Carousel.Transition`           | Value returned by a [transition factory](#transitions).                                                |
| `Carousel.Module`               | [Custom module](#custom-modules) with a kind and setup function.                                       |
| `Carousel.ModuleContext`        | Public context passed to module setup.                                                                 |
| `Carousel.RootProps`            | [Root props and callbacks](#carouselroot-props).                                                       |
| `Carousel.RootEvents`           | [Event payloads](#carouselroot-events) indexed by callback name, e.g. `Carousel.RootEvents['onsnap']`. |
| `Carousel.TrackProps`           | [Track props](#carouseltrack-props).                                                                   |
| `Carousel.SlideProps`           | [Slide props](#carouselslide-props).                                                                   |
| `Carousel.ButtonProps`          | [Props shared by the four navigation buttons](#navigation-button-props).                               |
| `Carousel.PaginationProps`      | [Pagination props](#carouselpagination-props).                                                         |
| `Carousel.PaginationDotProps`   | [Pagination dot props](#carouselpaginationdot-props).                                                  |
| `Carousel.PaginationDotContext` | [Values passed to the `dot` snippet](#pagination).                                                     |
| `Carousel.IconProps`            | [Icon props](#carouselicon-props).                                                                     |
| `Carousel.DragOptions`          | [Options](#dragging) accepted by `draggable`.                                                          |

Import `TransitionOptions`, `FocusOptions`, `CoverflowOptions`, `CardsOptions`, `TransitionType`, `TransitionDefinition`, `TransitionContext`, `TransitionLoopContext` and `TransitionSlideStyles` from `@rodrigodagostino/svelte-sliding-carousel/transitions`.

Import `WheelOptions`, `AutoplayOptions`, `AutoScrollOptions`, `PlaybackOptions`, `PlaybackEvent`, `PlaybackModule`, `AutoplayModule` and `AutoScrollModule` from `@rodrigodagostino/svelte-sliding-carousel/modules`.

**Example**

Use `Carousel.RootEvents['onsnap']` for the callback argument and `Carousel.RootProps['onsnap']` for the callback itself.

```svelte
<script lang="ts">
	import { Carousel } from '@rodrigodagostino/svelte-sliding-carousel';

	const draggable: Carousel.DragOptions = { maxOverdrag: 0 };

	function handleSnap(event: Carousel.RootEvents['onsnap']) {
		console.log(event.currentSlideId, event.deviceType);
	}

	const options: Carousel.RootProps = {
		draggable,
		onsnap: handleSnap,
	};
</script>

<Carousel.Root {...options} aria-label="Seasons">
	<Carousel.Track>
		<Carousel.Slide id="summer" index={0}>Summer</Carousel.Slide>
		<Carousel.Slide id="winter" index={1}>Winter</Carousel.Slide>
	</Carousel.Track>
	<Carousel.ButtonPrev>Previous</Carousel.ButtonPrev>
	<Carousel.ButtonNext>Next</Carousel.ButtonNext>
</Carousel.Root>
```

---

## Styles

### Importing default styles

The components include the sliding layout. The other transition factories import their layout and motion styles automatically. Import the optional stylesheet once to add the demo theme, including navigation buttons, pagination and focus outlines.

```svelte
<script>
	import '@rodrigodagostino/svelte-sliding-carousel/styles.css';
</script>
```

When writing your own theme, give the dots a visible shape and distinguish the current page. The navigation wrapper in the [starter example](#use-it) belongs to the example, so you can place the buttons and pagination anywhere inside the root.

### Selectors

> [!IMPORTANT]
> The track uses `transform` on `.ssc-track__inner` to move the list and `translate` on `.ssc-slide` to position slides during looping. Effects can also set [visual styles and custom properties](#custom-transitions) on each slide. Put custom transforms and transitions on a child inside the slide to avoid interfering with movement.

| Selector                                       | Description                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `.ssc-root`                                    | Carousel container.                                                                         |
| `.ssc-root[data-transition="slide"]`           | Active transition type. Also accepts custom effect names.                                   |
| `.ssc-root[data-motion-state="idle"]`          | Track at rest.                                                                              |
| `.ssc-root[data-motion-state="drag-starting"]` | Pointer down, waiting for the drag threshold.                                               |
| `.ssc-root[data-motion-state="dragging"]`      | Pointer moving the track.                                                                   |
| `.ssc-root[data-motion-state="scrolling"]`     | Continuous autoplay is moving the track.                                                    |
| `.ssc-root[data-motion-state="snapping"]`      | Track settling into position.                                                               |
| `.ssc-root[data-slides-per-view="auto"]`       | Carousel with variable-sized slides. A numeric setting appears as the corresponding number. |
| `.ssc-root[data-orientation="vertical"]`       | Vertical carousel. The default is `horizontal`.                                             |
| `.ssc-root[data-dir="rtl"]`                    | Carousel with a resolved right-to-left direction. The other value is `ltr`.                 |
| `.ssc-track`                                   | Viewport. Shares the root’s `data-orientation`, `data-transition` and `data-motion-state`.  |
| `.ssc-track[data-draggable="true"]`            | Track with dragging enabled and more than one snap point.                                   |
| `.ssc-track__inner`                            | Moving list of slides.                                                                      |
| `.ssc-slide`                                   | Individual slide.                                                                           |
| `.ssc-slide[data-slide-id="salta"]`            | Slide with the ID `salta`.                                                                  |
| `.ssc-slide[data-slide-index="0"]`             | First slide.                                                                                |
| `.ssc-slide--fixed`                            | Slide sized by a numeric slides-per-view setting.                                           |
| `.ssc-slide[data-is-current="true"]`           | Current slide. Also carries `aria-current="true"`.                                          |
| `.ssc-slide[data-is-in-view="true"]`           | Visible slide as reported by `slides.indexesInView`.                                        |
| `.ssc-slide[inert]`                            | Offscreen or inactive stacked slide.                                                        |
| `.ssc-button-first`                            | First button.                                                                               |
| `.ssc-button-prev`                             | Previous button.                                                                            |
| `.ssc-button-next`                             | Next button.                                                                                |
| `.ssc-button-last`                             | Last button.                                                                                |
| `.ssc-button-next[aria-disabled="true"]`       | Unavailable Next button. The same attribute applies to all navigation buttons.              |
| `.ssc-pagination`                              | Dot list.                                                                                   |
| `.ssc-pagination--vertical`                    | Vertical list of dots.                                                                      |
| `.ssc-pagination--capped`                      | Dot list with some pages hidden by `maxDots`.                                               |
| `.ssc-pagination-dot`                          | Individual dot button. The default theme draws a dot with `::before` for empty buttons.     |
| `.ssc-pagination-dot[data-edge-depth="1"]`     | Dot next to a hidden page. The depth increases with distance from the closest hidden page.  |
| `.ssc-pagination [data-is-current="true"]`     | Current dot. Also carries `aria-current="true"`.                                            |
| `.ssc-icon-chevron-left`                       | Left chevron. The class follows the pattern `.ssc-icon-{name}` for all eight icons.         |
| `.ssc-announcement`                            | Visually hidden live region for screen reader announcements.                                |

> [!TIP]
> Combine selectors to target a specific interaction. For example, highlight the current title while dragging with `updateCurrentSlideIndex: 'drag'`. Put this rule in a global stylesheet.
>
> ```css
> .ssc-root[data-motion-state='dragging'] .ssc-slide[data-is-current='true'] h2 {
> 	text-decoration: underline;
> }
> ```

### Custom properties

The root sets the following CSS custom properties from its props. Use the props to configure the carousel and read the properties in your own styles.

| Custom property             | Description                                                           |
| --------------------------- | --------------------------------------------------------------------- |
| `--ssc-slides-per-view`     | Number of equally sized slides in the viewport. Omitted for `'auto'`. |
| `--ssc-gap`                 | Space between slides in pixels. Omitted when `gap` is unset.          |
| `--ssc-transition-duration` | Duration of the track animation. Defaults to `520ms`.                 |
| `--ssc-transition-easing`   | CSS timing function. Defaults to `cubic-bezier(0.32, 0.72, 0, 1)`.    |

The optional theme also defines color and shadow variables in [styles.css](src/lib/styles.css). Override them on a single carousel to change its appearance. In a Svelte component, use `:global(...)` to reach elements rendered by child components.

```svelte
<style>
	:global(.ssc-root.destinations) {
		--ssc-indigo-500: #6d28d9;
		--ssc-indigo-300: #c4b5fd;
	}

	:global(.ssc-root.destinations .ssc-pagination) {
		--dot-size: 2rem;
	}
</style>
```

Apply `class="destinations"` to `<Carousel.Root>` to scope these overrides.

### CSS frameworks

Pass a `class` to the root, track, slides, pagination, dots or navigation buttons. The following example uses Tailwind CSS classes and text buttons without the optional theme.

```svelte
<Carousel.Root class="mx-auto max-w-xl" aria-label="Destinations" gap={16}>
	<Carousel.Track class="rounded-xl">
		{#each slides as { id, title }, index (id)}
			<Carousel.Slide {id} {index}>
				<h2 class="bg-indigo-100 px-4 py-16 text-center text-xl font-bold text-indigo-950">
					{title}
				</h2>
			</Carousel.Slide>
		{/each}
	</Carousel.Track>
	<div class="mt-4 flex items-center justify-between">
		<Carousel.ButtonPrev class="rounded border px-3 py-2 aria-disabled:opacity-50">
			Previous
		</Carousel.ButtonPrev>
		<Carousel.Pagination
			class="flex gap-2 [&_button]:rounded-full [&_button]:bg-indigo-200 [&_button[aria-current]]:bg-indigo-600"
		/>
		<Carousel.ButtonNext class="rounded border px-3 py-2 aria-disabled:opacity-50">
			Next
		</Carousel.ButtonNext>
	</div>
</Carousel.Root>
```
