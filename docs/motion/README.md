# Motion catalog: what to use, where, and how

A guide for anyone building a surface in this app. It answers one question: for this piece of UI, which
motion component should I reach for, and which should I leave alone.

The catalog is six inventories, one per library, each listing every component with what it is and where
it fits here:

- [React Bits](catalog/react-bits.md) - 221 components: micro-interactions, animations, surfaces, text, backgrounds
- [Animate UI](catalog/animate-ui.md) - 151: animated primitives for Radix, Base UI and React Aria, plus entrances
- [Aceternity UI](catalog/aceternity.md) - 134: marketing surfaces, cards, backgrounds, text
- [Cult UI](catalog/cult-ui.md) - 134: shadcn registry components and blocks
- [Magic UI](catalog/magic-ui.md) - 79: landing-page components
- [Motion Primitives](catalog/motion-primitives.md) - 34: the small toolkit this app already leans on

Names and one-line descriptions come from each library's own catalogue, fetched page by page. The
"where it fits here" column is ours. Nothing in the inventories is invented; if a component is not
listed, that library does not have it.

## The brief

The app should feel calm and animated: slow, soft, functional motion. Section entrances, a smooth
indicator on selection, numbers that roll. Nothing flashy, nothing that draws attention to itself
twice, and nothing at all when the person has asked for less motion.

Four rules decide every case below.

1. **Motion explains a change; it does not decorate a still thing.** An entrance says "this arrived".
   An indicator says "this is chosen now". A light that follows the pointer says nothing, which is why
   it is not behind text anywhere in this app.
2. **Never move or dim the thing being read.** Reading text, its contrast and its position are the
   product. A component that lifts the paper under the glyphs, even by 6%, is out (that is why
   Spotlight was removed from the reading preview).
3. **Reduced motion rests still, not slower.** `useMotionCapability()` answers `off` under
   `prefers-reduced-motion` and under the app's own e-ink and reduced-motion switches. Under `off`,
   every component in this catalog shows its final state with no animation and no frame loop.
4. **Every new `.tsx` goes through the motion gate.** Register the surface in
   `apps/web/src/motion/surfaces.ts` and `surface-notes.ts` with a purpose, a cue and a note, or the
   gate fails the build. No silent exemptions.

## Decision table

| The job | First choice | Second choice | Do not |
| --- | --- | --- | --- |
| Choosing one of 2-5 values in a settings row | React Bits `Rubber Segment` (Micro), or Motion Primitives `Animated Background` for the sliding pill | Animate UI `Radio Group` / `Tabs` | A new box per option: chrome is what makes a settings page heavy |
| A boolean setting | React Bits `Squish Switch`, `Spring Check` | Animate UI `Switch` | A plain checkbox with a colour transition |
| A number you set | React Bits `Scrub Field`, `Wake Slider` | HeroUI-style number input | A slider with no readout |
| A number that changes | Motion Primitives `Sliding Number` | React Bits `Counter` | A value that snaps |
| A section arriving on screen | Motion Primitives `Animated Group` | React Bits `Animated Content`, Animate UI `Effect` | A different entrance per element |
| The app opening | Animate UI `Blur`/`Effect` semantics, staggered (see below) | Motion Primitives `In View` | A full-screen spinner |
| Short help beside a control | React Bits `Warm Tooltip`, Motion Primitives `Morphing Popover` | A disclosure row | A permanent paragraph per control |
| A row with one primary action | React Bits `Swipe Row`, `Slide Commit` | Cult UI `Expandable` | A hover-only action |
| Save or sync state | React Bits `Status Mark` | Motion Primitives `Text Roll` | A toast for every save |
| A surface that should feel like glass | Aceternity `Liquid Glass`, React Bits `Glass Surface`, Cult UI `Distorted Glass` | A backdrop blur | Glass behind body text |
| A confirmation | React Bits `Slide Commit`, Animate UI `Alert Dialog` | Motion Primitives `Morphing Dialog` | A shake |

## The app-open sequence

`animate-ui.com` opens by bringing its own interface in rather than covering it: nothing is blocked
behind a spinner. The parts that make that work are its entrance primitives - `Blur` (brings elements
into focus), `Effect` (fade + blur + slide + zoom in one), `Fade`, `Slide`, `Zoom` - each of which
runs on load or on scroll into view, and their staggered `Animated Group` equivalent for lists.

The pattern to copy, in this app's own vocabulary:

1. The shell paints immediately with its final layout. No skeleton of a different shape, no overlay.
2. The page's heading and its first section arrive first, in one motion: opacity 0 to 1, blur 6px to
   0, translateY 8px to 0, over 420-520ms on an ease-out curve.
3. Following sections arrive with a 60-80ms stagger, and only the first screenful animates. Anything
   below the fold uses `In View` so it animates when it is actually seen.
4. Letters animate only in a heading that is the point of the screen (a greeting, an empty state),
   never in body copy, never in a control's label.
5. Under `off`, everything is simply present on the first frame.

Implemented with what is already in the repo: `BlurFade` (`@/components/magicui/blur-fade`) and
`TextEffect` (`@/components/motion-primitives/text-effect`), plus `motion` for the stagger. No new
dependency.

## Liquid glass

Glass is a surface effect, not a control effect: it belongs to the panels and headers that float over
content, never behind reading text. The three worth reading are Aceternity `Liquid Glass`, React Bits
`Glass Surface` and Cult UI `Distorted Glass` (fractal-noise displacement). All of them bend what is
behind them, which means the contrast under the panel is whatever happens to be behind it - so a glass
surface must sit over a known, opaque backdrop, and any text on it needs its own measured contrast.

The cheap version, which is what this app should use first, is `backdrop-filter: blur(18px)
saturate(1.2)` on the existing panel colour, with the border and shadow left alone. It reads as glass,
costs one property, and cannot move the layout.

## Adopting something new

1. Check it exists in the inventory, and open its page from the link there.
2. Check the dependency: most of these want `motion` (already here, `motion` ^15), some want `gsap`,
   `three` or `ogl`. A new dependency is a conversation, not a commit.
3. Vendor it into `apps/web/src/components/<library>/<Component>/`, re-expressed on `@/motion` where
   the library's own import differs, with a header comment naming the original component and what was
   kept or dropped.
4. Register the surface in `surfaces.ts` and `surface-notes.ts`.
5. Make it rest under `off`, then check it in light and dark, at 390 and 1280, in English and Arabic.
6. Write the row into `docs/motion/vendored/<lane>.json` - component name, library, path, source URL,
   and the sha256 of the file you put in the tree. Only that file, and only your own lane's. Then
   `npm run gen:vendored` and commit `index.json`.

## The vendored manifest

Fifty lanes vendoring at once will vendor the same component twice, and each PR looks fine on its own.
`docs/motion/vendored/<lane>.json` is one fragment per lane, a list of rows; `index.json` is generated
from every fragment by `scripts/gen-vendored-index.mjs` and is never edited by hand.

`npm run check:vendored` fails on three things and nothing else: the same component name in two
fragments, the same tree path in two fragments, or a row whose sha256 is not the file at that path.
`npm run gen:vendored` writes the index. The row's hash is the file in this tree, so it proves the path
still holds what was reviewed; a byte-identical vendoring also equals the upstream hash, a reformatted
copy does not, and `source` is what settles which it is.
