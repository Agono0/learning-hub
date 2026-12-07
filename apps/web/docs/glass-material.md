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
