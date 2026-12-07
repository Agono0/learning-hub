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
- **Untested:** nested overlays - a confirm dialog over the palette, or a menu inside a dialog. One
  filtered pane sampling another's filtered output has not been framed. The packed-versus-spread
  measurement (4 packed 21.5ms vs 4 spread 21.8ms) says spacing costs nothing, but it measured
  side-by-side panes, not stacked ones.

## The readers: verified chrome-only

`PdfReader` and `EpubReader` both mount `GlassPanel`, and the rule is no material under running text
or over the PDF canvas. Checked in the tree:

- `PdfReader.tsx:453` - the glass is the `role="toolbar"` control strip (`p-2`, above the page in a
  `flex-col` column). The page column is a plain `rounded border` div with no filter, and
  `DocTextSearch` is a plain `rounded border` panel.
- `EpubReader.tsx:242` - the same: the toolbar only. The chapter column is opaque, styled from the
  reader's own `colors.background`.

Both readers are in flow, so the toolbar never overlaps the canvas. No violation on main today.

## Order, if the owner says go

1. `Dialog` - same shape as the palette, already proven.
2. `Modal` at sm/md - after its own frames.
3. `Popover` - with a reduced bevel.

Leave `Sheet`, `AlertDialog`, `DropdownMenu` and `Tooltip` opaque unless he asks. Each has a one-line
reason, and the reasons are better than the conversion.
