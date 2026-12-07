# Motion Primitives

Motion components for React on `motion` and Tailwind. Small, composable, and close to what this app already uses.

Source: <https://motion-primitives.com> - the component list is the repo tree (`app/docs/*`), and each line is that page's own description.

## Controls (7)

| Component | What it is | Where it fits here |
| --- | --- | --- |
| [Animated Background](https://motion-primitives.com/docs/animated-background) | Slides a background pill into view behind the selected item, on hover or click. This is the segmented-control indicator effect. | app chrome: the sliding pill behind the chosen segment |
| [Morphing Popover](https://motion-primitives.com/docs/morphing-popover) | A small button that morphs open into a panel in place, without a modal. | short help that opens in place of a permanent hint line |
| [Disclosure](https://motion-primitives.com/docs/disclosure) | Toggle the visibility of content, collapsed or expanded, with a height transition. | rows that open in place |
| [Toolbar Dynamic](https://motion-primitives.com/docs/toolbar-dynamic) | A toolbar that starts small and widens to offer more tools. | in-app controls |
| [Toolbar Expandable](https://motion-primitives.com/docs/toolbar-expandable) | A toolbar that grows and shrinks in height as content needs it. | in-app controls |
| [Accordion](https://motion-primitives.com/docs/accordion) | Collapsible panels with headings, height-animated. | in-app controls |
| [Dock](https://motion-primitives.com/docs/dock) | A dock of items for primary navigation or actions. | in-app controls |

## Numbers (2)

| Component | What it is | Where it fits here |
| --- | --- | --- |
| [Sliding Number](https://motion-primitives.com/docs/sliding-number) | Digits slide to the new value instead of snapping. | values that change: counts, streaks, totals |
| [Animated Number](https://motion-primitives.com/docs/animated-number) | A number that animates to its new value, optionally when it scrolls into view. | values that change |

## Entrances (5)

| Component | What it is | Where it fits here |
| --- | --- | --- |
| [In View](https://motion-primitives.com/docs/in-view) | Runs an entrance when the element first scrolls into view. | entrances below the fold, so nothing animates unseen |
| [Animated Group](https://motion-primitives.com/docs/animated-group) | Staggers an entrance across its children, with presets and custom variants. | section entrances: one slow stagger per section |
| [Transition Panel](https://motion-primitives.com/docs/transition-panel) | Switches between pieces of content with enter and exit animations. | swapping content without a route change |
| [Progressive Blur](https://motion-primitives.com/docs/progressive-blur) | A gradient blur that hides the ends of a scrolling area. | the ends of scrolling lists |
| [Scroll Progress](https://motion-primitives.com/docs/scroll-progress) | A progress indicator tied to scroll position. | long pages and readers |

## Surfaces (9)

| Component | What it is | Where it fits here |
| --- | --- | --- |
| [Border Trail](https://motion-primitives.com/docs/border-trail) | An animated highlight that travels the edges of its parent container. | surfaces and app chrome |
| [Glow Effect](https://motion-primitives.com/docs/glow-effect) | A configurable glow with animation modes, colours and blur. | surfaces and app chrome |
| [Spotlight](https://motion-primitives.com/docs/spotlight) | A light that follows the pointer across a surface. | surfaces; measured to cost reading contrast, so not behind text |
| [Tilt](https://motion-primitives.com/docs/tilt) | A surface that tilts toward the pointer. | surfaces and app chrome |
| [Magnetic](https://motion-primitives.com/docs/magnetic) | An element that eases toward the pointer and springs back. | surfaces and app chrome |
| [Image Comparison](https://motion-primitives.com/docs/image-comparison) | A draggable divider that compares two images. | surfaces and app chrome |
| [Infinite Slider](https://motion-primitives.com/docs/infinite-slider) | A continuous marquee of items. | surfaces and app chrome |
| [Carousel](https://motion-primitives.com/docs/carousel) | A draggable carousel with snapping. | surfaces and app chrome |
| [Cursor](https://motion-primitives.com/docs/cursor) | A custom cursor, page-wide or scoped to a parent. | surfaces and app chrome |

## Dialogs (2)

| Component | What it is | Where it fits here |
| --- | --- | --- |
| [Dialog](https://motion-primitives.com/docs/dialog) | An animated modal dialog. | dialogs and confirms |
| [Morphing Dialog](https://motion-primitives.com/docs/morphing-dialog) | A dialog that grows out of the element that opened it. | dialogs and confirms |

## Navigation (1)

| Component | What it is | Where it fits here |
| --- | --- | --- |
| [Navigation](https://motion-primitives.com/docs/navigation) | Navigation whose active state slides between items. | navigation |

## Text (8)

| Component | What it is | Where it fits here |
| --- | --- | --- |
| [Text Effect](https://motion-primitives.com/docs/text-effect) | Words or characters revealed on a preset, used here for headings. | headings and short labels only |
| [Text Shimmer](https://motion-primitives.com/docs/text-shimmer) | A sheen that passes across text. | headings and short labels only |
| [Text Shimmer Wave](https://motion-primitives.com/docs/text-shimmer-wave) | A sheen with a wave across the letters. | headings and short labels only |
| [Text Roll](https://motion-primitives.com/docs/text-roll) | Text rolls vertically to the next value. | headings and short labels only |
| [Text Loop](https://motion-primitives.com/docs/text-loop) | Cycles through a list of phrases. | headings and short labels only |
| [Text Morph](https://motion-primitives.com/docs/text-morph) | Morphs one string into another. | headings and short labels only |
| [Text Scramble](https://motion-primitives.com/docs/text-scramble) | Characters scramble before settling. | headings and short labels only |
| [Spinning Text](https://motion-primitives.com/docs/spinning-text) | Text arranged and rotating around a circle. | headings and short labels only |
