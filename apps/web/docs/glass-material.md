# The glass material: where it is visible, and where it is not

A short note for whoever touches this next, because the most expensive mistake here is looking for a
refraction in a place the layout cannot produce one.

## What the material actually does

`GlassPanel` paints Aceternity's Liquid Glass (`components/ui/liquid-glass.tsx`, vendored unmodified)
as a layer behind the call site's own element. The surface samples the page behind it through an SVG
displacement map and bends it inside a band of `bevelDepth` px along each edge. Measured on the map
itself: the interior centre half is 100% neutral, the band is 17-30 map px, and the peak bend is the
full range. Nothing in the middle of a card is displaced, by design.

On top of that, `.glass-surface::after` draws the rim (a conic sweep anchored to `--glass-light`,
bright on the lit arc, dark opposite, chromatic fringe on the lit arc only) and `GlassPanel` mounts
`.glass-sheen`, a reflection that follows the pointer, the scroll and a press.

## Where the bend is visible

- **On a capsule, and only on a capsule.** The bend lives in a band `bevelDepth` deep inside the
  edge, and the library's demo pairs `bevelDepth 37` with `radius = height/2`. Measured on the bench
  (`render-preview/glass-refract-entry.tsx`, their component over hard-edged bars, one input changed
  per row): at radius 62 on a 342x124 pane the body bends hard and both ends form lens lobes; at
  radius 16, `bevelDepth` 6, 10, 14, 20 and 28 all leave the body dead straight and only fringe the
  two ends. **There is no bevel ratio that bends a 16px-radius card.** Ancestor `isolation: isolate`
  and `contain: paint` change nothing; a real blur in front of the displacement removes the bend
  entirely, while ours is 0.5px and sits after it. So the material is a pill-shape material - pills,
  circles, capsules - and a rounded card at 16-24px reads as tint, fringe and shadow.
- **Over content with an edge.** Text, a table row, a card boundary, an image edge passing under a
  card's rim. The command palette over `/access` is the canonical example: it is the one surface in
  the app that is always over content.
- **Where a card crosses another card.** Two panes with a gap smaller than the rim band.

## Where it is not

- **A card in normal flow over the ambient mesh.** The mesh is blurred radial gradients; it has no
  edge to bend. Every card on `/access`, `/pages/designer` and the areas fixtures reads as tint plus
  rim, and that is the correct result for that background - not a defect. If a frame of those pages
  looks like a tinted box, the material is working and the layout is showing it nothing.
- **The inside of a card.** Its own text and chips are painted above the surface; the displacement
  map never sees them.


## Legibility on a text-heavy overlay: frost, not opacity

A pane carrying text needs the backdrop unreadable, and the parameter that does it is **frost**, not
tint. Their demo's 0.4 is right over imagery, where it is invisible; over a page of text the page's
own words stay legible through the pane and collide with the pane's words.

Measured on the command palette over `/access`, the pane's glyphs hidden so the backdrop could be
sampled, 358x491.5 at CSS 16,101, device scale 2:

| frost | light worst-case label contrast | light edge energy through the pane | dark worst case |
| --- | --- | --- | --- |
| 0.4 (their demo) | 3.58:1 | 0.0066 | 5.32:1 |
| 4 | 4.32:1 | 0.0015 | 6.01:1 |
| **8 (ours)** | **4.61:1** | **0.0012** | **6.19:1** |
| 12 | 4.70:1 | 0.0011 | 6.24:1 |

Edge energy is the mean absolute horizontal luminance gradient across the pane: it is the page's text
still being readable through it. Eight is the smallest frost that both stops the two text layers
colliding and clears the 4.5:1 floor; twelve buys 0.0001 of edge energy and 0.09:1 of contrast.

The tint then only has to hold the floor. At frost 8 the light body's worst case is 4.43:1 at the
library's tint 0.12 and 4.61:1 at 0.14, so the tint is **0.14** - a floor decision, not a taste one,
and it goes no higher: every point of white tint also lifts the backdrop under light text in dark
mode, where the same pane measures 5.3:1 and does not need the help.

The command palette was `bg-white` / `dark:bg-(--hub-panel)` before this - an opaque panel - so this
is a real visual change on every route that opens with Cmd-K, not a new surface being added.

## The cost rule

A `backdrop-filter` pane re-runs its displacement map whenever **anything animating overlaps it**,
whether or not the backdrop changed. Measured on one pane at 390: 0.0 ms at rest, 10.9 ms while a
pointer crosses it. That is why the sheen is driven by interaction rather than a clock - a reflection
on a timer makes every pane pay every frame. `will-change`, `contain: paint` and layer promotion all
made no difference; there is no CSS way to keep the filter cached under an overlapping animation.

## Where glass is not allowed

- The MoreSheet stays opaque (owner's instruction).
- No material under running text or over the PDF canvas.
- `.panel` sites that are not cards stay flat: dividers, form field wrappers, table rows, list
  separators.
