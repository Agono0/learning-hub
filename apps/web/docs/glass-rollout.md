# Rollout inventory: which surfaces take the material, and which must not

An inventory, not a plan. Nothing here has been rolled out; the owner picked the material and a
broad visual change across the app is his call. This exists so the next person does not convert
`panel-elevated` in one line and put the material on tooltips and menus.

## The card surface is already one file

`ui/Panel.tsx` renders `GlassPanel` (`as={Tag}`, radius 18) and **34 files** use it. **64 files**
reference `GlassPanel` or `GlassLayer` in total, because the dashboards, studios and page-level
panels call the material directly.

| area | files |
| --- | --- |
| focus, designer, dashboard | 9 each |
| reading | 5 |
| pages/designer, forms | 4 each |
| admin studios (roles, audit, vault health, step-up, sessions, session region, quarantine, integrity, runtime panel) | 9 |
| shared ui (`Panel`, `StatCard`, `Bento`, `PdfReader`, `EpubReader`) | 5 |
| shell and page views (`AppShell`, `AccessOverviewView`, `CommandPalette`) | 3 |
| settings, planner, capture | 1 each |

So a change to the card's material is one file, not sixty-four. That is the useful part of this
document.

## Overlays that carry text

| overlay | files | surface today | on the material | verdict |
| --- | --- | --- | --- | --- |
| `CommandPalette` | 1 | was `bg-white` / `dark:bg-(--hub-panel)` | yes (tint 0.22, frost 6) | the proven case |
| `ui/Sheet.tsx` | 37 | `bg-white` / `dark:bg-(--hub-panel)`, max-w-lg | no | **stays opaque** - owner's instruction, and it is the MoreSheet's component |
| `ui/Modal.tsx` | 18 | sizes sm to xl (max-w-4xl), holds forms | no | convertible at sm/md; the largest blast radius in the app and it holds forms, so it needs its own frames first |
| `components/ui/dialog.tsx` | 4 | `panel-elevated`, max-w-lg | no | best first candidate: the palette's shape |
| `alert-dialog.tsx` | 3 | `panel-elevated`, max-w-lg | no | **stays opaque** - destructive confirmations; a translucent pane while someone decides to delete something is the wrong trade |
| `dropdown-menu.tsx` | 2 | `panel-elevated`, items 32-36px | no | **not as-is** - the bevel band is most of a 36px-tall menu; needs bevel 4-6 or nothing |
| `popover.tsx` | 2 | `panel-elevated`, p-4 | no | plausible; same small-surface caveat if it is short |
| `tooltip.tsx` | 4 | `panel-elevated`, text-xs | no | **stays opaque** - about 28px tall, read at a glance, must not be translucent |

## The shared-class trap

`dialog`, `alert-dialog`, `dropdown-menu`, `popover` and `tooltip` all paint `panel-elevated` from a
single definition (`app/globals.css`, "the raised/interactive tile"). Changing that one class
converts five components at once - which is exactly why it must not be done: it would put the
material on tooltips and menus, where it is wrong for the reasons in the table above. Each of those
needs its own surface.

## The size rule

The displacement band is 17-30 map px along each edge, roughly 14 CSS px. On a 36px-tall menu or a
28px tooltip the band is the whole element, so those surfaces have no interior left to be neutral.
Small overlays need a smaller `bevelDepth` (4-6) or no material. This is a size limit, not a taste
call, and it is why the frost rule does not rescue them: frost fixes legibility behind text, and it
does nothing about a rim that fills the element.

## Cost, as risk rather than time

- **No risk, already done:** the 34 files on `ui/Panel.tsx` and the areas that go through it.
- **One shared class, all-or-nothing:** the five `panel-elevated` overlays (see above).
- **Layout change, not a class swap:** `Sheet` and `Modal` paint the element that also carries the
  padding, the scroll container and the focus trap. `GlassPanel` is a layer behind the call site's
  element, so these become a wrapper plus a positioned surface, and the scroll container has to stay
  outside the material. That structural work is why `Sheet` is 37 files of blast radius rather than
  one.
- **Measured, and it changes the order:** stacked overlays. See below.

## The readers: verified chrome-only

`PdfReader` and `EpubReader` both mount `GlassPanel`, and the rule is no material under running text
or over the PDF canvas. Checked in the tree:

- `PdfReader.tsx:453` - the glass is the `role="toolbar"` control strip (`p-2`, above the page in a
  `flex-col` column). The page column is a plain `rounded border` div with no filter, and
  `DocTextSearch` is a plain `rounded border` panel.
- `EpubReader.tsx:242` - the same: the toolbar only. The chapter column is opaque, styled from the
  reader's own `colors.background`.

Both readers are in flow, so the toolbar never overlaps the canvas. No violation on main today.

## Stacked overlays: the scrim is what breaks it

Framed on the real `/access` page at 390 with the palette open, dark and light
(`render-preview/glass-nested-entry.tsx`, `?shape=a` a real `Dialog` over the palette, `?shape=b` a
glass dialog over the palette):

| | dialog body luminance | body text | contrast |
| --- | --- | --- | --- |
| light, `.panel-elevated` dialog (today) | 0.395 | 0.012 | 7.2:1 |
| light, glass dialog | 0.178 | 0.012 | **3.7:1 - fails** |
| dark, `.panel-elevated` dialog (today) | 0.022 | 0.904 | 13.3:1 |
| dark, glass dialog | 0.106 | 0.904 | 6.1:1 |

The cause is not the second filter, it is the **scrim**. A dialog paints `bg-black/55` under itself,
which flattens the page before the glass ever samples it: the pane has nothing left with an edge to
bend, so the material can only add its white tint on top of an already-dimmed backdrop. In light mode
that reads as a grey slab where today's dialog is white, and the body text drops below 4.5:1. In dark
mode it is a milky grey card rather than glass.

So the rule that comes out of this, and it is the useful one for every overlay in this document:

> **A surface that paints its own scrim stays opaque.** Glass under a scrim has nothing to refract,
> and its tint only washes the pane. The material works on surfaces that sit over live content with
> no dimming layer between them - which is exactly why the command palette is the case that works.

That also explains the menu-inside-dialog frame (`?shape=c`): both surfaces are `.panel-elevated`, and
two panes at the same elevation with the same fill and no rim read as one continuous slab - the menu's
edge is visible only as a hairline. Converting either one alone does not fix that; they would need to
differ in elevation, not in material.

One measurement worth recording: the palette renders at `z-[60]` (`CommandPalette.tsx:213`, present
since `a314b6fcc`) while `Dialog`, `Sheet`, `Modal`, `Popover` and `AlertDialog` all paint at `z-50`.
A dialog raised while the palette is open therefore paints *under* it. Most palette actions call
`setOpen(false)` before doing anything, so this may not be reachable in practice - it is recorded as a
stacking fact, not a defect, and it is why the frames above raise the dialog layer to shoot it.

## Order, if the owner says go

1. `Popover` - the only text-carrying overlay with no scrim of its own, so it keeps the backdrop the
   material needs. Reduced bevel if it is short.
2. Nothing else, on the evidence so far.

`Dialog` was the first candidate before it was framed and it is now the clearest no: converting it
costs 3.5 points of light-mode contrast to gain a tint that reads as grey. `Modal` and `AlertDialog`
paint the same scrim and inherit the same verdict. `Sheet`, `DropdownMenu` and `Tooltip` stay opaque
for the size reasons above, and `Sheet` also by the owner's instruction.

If someone wants the material inside a modal later, the shape to try is not "glass dialog" but "no
scrim, glass panel": let the page stay visible and let the pane do the separating. That is a design
change, not a class change, and it is the owner's call.
