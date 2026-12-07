# Settings > Study: the reading-typography studio, rebuilt

The section used to be six rows of label + select + hint under a number field. It filled more than a
screen on a phone, said the same thing twice in every row, and showed nothing about what the six
choices do to text. It is now one specimen card — the app's own reading text, at the reader's own
typeface and size — with the six choices as compact segmented rows underneath, and one hint line
that appears only under the control a person is on.

Built from `origin/main` 3a434fc7, shot with `apps/web/render-preview/settings-study-shell.html`
(`settings-study-shell-entry.tsx`, which mounts the real `/settings` page inside the real `AppShell`,
so `AppearanceApplier` is the thing that paints the sample).

```bash
cd apps/web
node render-preview/build.mjs settings-study-shell
# then the shooter used for these frames, in the order below
```

## Where each library component is used, and the job it does

| Library            | Component                        | File                                             | What it does on this page                                                                      |
| ------------------ | -------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Magic UI           | `BlurFade`                       | `src/components/magicui/blur-fade.tsx`           | The specimen card arrives once, fading up 6px out of a 4px blur, instead of appearing.          |
| React Bits         | `SplitText` (GSAP under it)      | `src/components/reactbits/SplitText/SplitText.tsx` | The sample heading rises word by word once, so the eye lands on where the sample starts.       |
| Motion Primitives  | `TextEffect`                     | `src/components/motion-primitives/text-effect.tsx` | The "Live preview" eyebrow fades in word by word once.                                          |
| Motion Primitives  | `SlidingNumber` (adapted)        | `src/components/motion-primitives/sliding-number.tsx` | The text-size percentage rolls from one step to the next, so a changed value reads as a change. |
| React Bits         | `StarBorder` (masked ring)       | `globals.css` `.lh-star-border`                  | One light travels round the chosen segment only, so the choice in a row is visible.             |
| Motion (framer)    | `layoutId` pill, `AnimatePresence` | `src/components/ui/toggle-group.tsx`, the studio | The chosen pill morphs between choices; the hint line crossfades; the sample settles once per change. |
| Aceternity UI      | `LiquidGlass` via `GlassPanel`   | `src/components/ui/glass-panel.tsx`              | The section's own surface, unchanged from before this PR.                                        |

`SlidingNumber` is the only component vendored by this change. It is the library's file with three
documented substitutions: `react-use-measure` is replaced by a `1em` digit box (the package is not a
dependency here), the spring is expressed with `@/motion`'s `duration.micro` / `ease.move` instead of
the source's hard-coded spring, and the digits are `aria-hidden` with the value announced once.

Deliberately **not** used: a pointer-following spotlight on the sample. The motion catalog's second
rule is that nothing moves or dims the text a person is reading, and the sample is that text.

## What the frames show

`node scripts/…` figures below are the section's own box height in CSS pixels, measured in the page.

| Frame                        | Section height, before | After  |
| ---------------------------- | ---------------------- | ------ |
| 1440 light, English          | 728.5                  | 612.0  |
| 1440 light, Arabic           | 736.2                  | 655.3  |
| 390 light, English           | 1354.0                 | 804.0  |
| 390 light, Arabic            | 1263.7                 | 777.3  |

The Arabic column grew from 599.4 to 655.3 when the default line length moved off "Full width"
(below); it is taller because a bounded column wraps the same Arabic copy onto more lines, which is
the cost of the setting this section exists to offer.

At 390 the section now fits inside an 844px viewport with its header and the "New cards per day"
row; before, the specimen alone was 1110px and no control was reachable without scrolling past it.

## The default line length

This section shipped with `study.reading-measure` defaulting to `full` (`packages/core/src/settings/registry.ts`),
and the resolver's own fallback agreed. That is the wrong default for a reading surface: the row exists
to shorten a line, and a surface that opens on the longest line it can draw opens on the setting a
reader is most likely to change. The default is now `normal` (68ch) in both places, and
`packages/core/tests/settings-reading-typography.test.ts` fails if it goes back to `full` or to `none`.

What that means in the frames: the sample is 692.2px of a 1020px column at 1440 instead of the full
width, and the ring in the line-length row sits on "Normal". At 390 the column is 262px, narrower than
every measure this row offers, so the row is inert there by construction; the 1440 frames are where
the control shows its work.

The preview is not a second styling path. It renders `ReadingTextSample`, the same
`article.lh-reading-text` the reader draws, and `globals.css` paints that class from the
`--lh-reading-*` properties `AppearanceApplier` writes on `<html>`. What that means in numbers, read
back from the computed style of the sample in the `?state=changed` frame (leading loose, measure
narrow, justified, letter spacing wide, paragraph spacing loose, hyphenation on):

| Property        | Default frame  | `?state=changed` frame |
| --------------- | -------------- | ---------------------- |
| `line-height`   | 24px           | 29.6px                 |
| `letter-spacing`| normal         | 0.32px                 |
| `max-inline-size` | 692.2px (68ch) | 590.4px (58ch)       |
| `text-align`    | start          | justify                |
| `hyphens`       | manual         | auto                   |
| paragraph gap   | 16px           | 25.6px                 |

The typeface is the app's own: `IBM Plex Sans Arabic` on the Arabic frames (the bundled face, not a
fallback), the body stack on the English ones. Size is the app's `appearance.font-scale`, which the
stepper on the card writes: at `?size=xlarge` the sample measures `font-size: 20.8px` (16 × 1.3),
and at the default 16px.

## The frames

`docs/renders/settings-study/` holds ten: `01`-`07` are the section at 1440 and 390, light and dark,
English and Arabic; `08` is `?state=changed` (all six off their defaults, so the sample is visibly
narrow, justified, looser and hyphenated); `09` is `?size=xlarge` (the sample at 20.8px); `10` is a
control under focus, which is the only time the hint line is drawn. Every frame reports `sideways=0`,
and the only console error is the harness's own missing favicon.

## What was not verified

- **No Next runtime.** The frames are the settings page mounted in `AppShell` through the render
  harness, not a served route. The build cannot run on this box (`docs/BUILD-MEMORY-CEILING.md`).
- **English typeface.** The harness loads the app's Tailwind output and the Arabic face, but the
  English body face arrives through `next/font` at build time, so the English frames fall back to the
  system UI stack. The Arabic frames carry the real face.
- **No coarse pointer.** The 44px touch target guard (`[@media(pointer:coarse)]`) is in the markup
  for the size stepper's two buttons; the frames are shot with a mouse, so they show the 24px box.
- **Reduced motion** was not shot. Every animated element here is `MotionConfig`-bound at the
  Providers root, and `SlidingNumber` rests at its final value under it.
