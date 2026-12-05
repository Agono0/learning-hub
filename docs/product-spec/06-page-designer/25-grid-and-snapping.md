# 06.25 Page designer: grid, snapping and alignment

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/globals.css` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-2500 The grid a page is built on

- **Parent / sub-features:** child of DSG-100, children DSG-2500.1 (columns), DSG-2500.2 (rows), DSG-2500.3 (gutters)
- **What it does:** Every page sits on a column grid with a fixed gutter, so blocks placed by hand and blocks placed by snapping line up without the user counting pixels.
- **Rules and edge cases:**
  - 1. The grid has a column count per breakpoint: 4 on phone width, 8 on tablet, 12 on desktop.
  - 2. Gutters are a token value, not a per block number, so changing the token moves every gap consistently.
  - 3. A block's position is stored in grid units, not pixels, so a page reflows when the breakpoint changes.
  - 4. Row height is derived from the base spacing unit, with a block free to span any whole number of rows.
  - 5. The grid is a guide, not a cage: a block can be placed off grid and stays where it was put.
  - 6. An off grid block is marked in the block menu so a later reader knows the offset was deliberate.
  - 7. Grid settings are per page, and a page that changes its column count reports how many blocks will move.
- **Data:** column count per breakpoint, gutter token, block grid position.
- **API and events:** none.
- **UI:** a grid overlay toggle in the designer toolbar.
- **Repo placement:** designer canvas, layout model.
- **Dependencies:** DSG-100, DSG-200.
- **Acceptance:**
  - [ ] Grid position stored in units.
  - [ ] Gutter from a token.
  - [ ] Off grid placement allowed and marked.
  - [ ] Column change reports affected blocks.
- **Test plan:** unit (position serialisation), UI (overlay toggle), regression (change breakpoint and check reflow).
- **Sources:** our design.
- **Baseline:** `[~]` `widgets.tsx` and `globals.css` define widget layout; a column grid model is not confirmed.
- **Arabic and RTL:** The grid mirrors so column one is on the right in RTL; the overlay mirrors with it.

### DSG-2501 Snapping while dragging

- **Parent / sub-features:** child of DSG-2500, children DSG-2501.1 (targets), DSG-2501.2 (override), DSG-2501.3 (feedback)
- **What it does:** A dragged block snaps to grid columns, to other blocks' edges and to the page centre, with the snap shown before the drop so nothing moves by surprise.
- **Rules and edge cases:**
  - 1. Snap targets are: column edges, other blocks' edges, the page centre line, and equal spacing to a neighbour.
  - 2. The snap distance is 8 screen pixels at any zoom, so the feel does not change when zoomed out.
  - 3. Holding the override key disables snapping for the current drag only.
  - 4. The snap target is drawn as a line before the drop, and it disappears on release.
  - 5. Equal spacing snapping shows a small gap value so the user knows what was matched.
  - 6. A snap never changes a block's size, only its position.
  - 7. Keyboard movement (arrow keys) moves by one grid unit and by one pixel with the fine modifier, never snapping to neighbours.
- **Data:** snap distance constant, per drag override flag.
- **API and events:** none.
- **UI:** snap guide lines and gap labels during a drag.
- **Repo placement:** designer canvas drag layer.
- **Dependencies:** DSG-2500.
- **Acceptance:**
  - [ ] Four snap target kinds.
  - [ ] Snap distance constant in screen pixels.
  - [ ] Override for one drag only.
  - [ ] Keyboard movement never snaps.
- **Test plan:** UI (drag at three zoom levels), manual script (override key), a11y (keyboard move distances).
- **Sources:** our design.
- **Baseline:** `[ ]` no snapping.
- **Arabic and RTL:** Guides mirror; gap values use locale digits (DSG-1703).

### DSG-2502 Multi select and align

- **Parent / sub-features:** child of DSG-2500, children DSG-2502.1 (selection), DSG-2502.2 (align), DSG-2502.3 (distribute)
- **What it does:** Lets a user select several blocks and align or distribute them, which is the fastest fix for a page that looks almost right.
- **Rules and edge cases:**
  - 1. Selection works by marquee drag, by shift click and by selecting a container to take its children.
  - 2. Align offers left, right, top, bottom, horizontal centre and vertical centre, relative to the selection bounds.
  - 3. Distribute offers equal horizontal and equal vertical spacing, using the outer two blocks as anchors.
  - 4. Aligning fewer than two blocks is disabled, and distributing fewer than three blocks is disabled, with the reason on the control.
  - 5. Align and distribute are one undo step each, whatever the block count.
  - 6. Alignment respects RTL: "left" means the leading edge in the page direction, and the label says leading or trailing when the page is RTL.
  - 7. A block that is locked is skipped by align and distribute and the count of skipped blocks is reported.
- **Data:** selection set, alignment result.
- **API and events:** none.
- **UI:** a floating align toolbar on multi selection.
- **Repo placement:** designer canvas, toolbar.
- **Dependencies:** DSG-2500, DSG-2501.
- **Acceptance:**
  - [ ] Marquee, shift click and container selection.
  - [ ] Six align and two distribute actions.
  - [ ] One undo step per action.
  - [ ] Locked blocks skipped and counted.
- **Test plan:** UI (each action), unit (undo granularity), RTL check (leading and trailing labels).
- **Sources:** our design.
- **Baseline:** `[ ]` no multi select align.
- **Arabic and RTL:** Direction aware labels; the toolbar mirrors; every action produces the mirrored result of LTR.

### DSG-2503 Rulers, guides and measurement

- **Parent / sub-features:** child of DSG-2500, children DSG-2503.1 (rulers), DSG-2503.2 (guides), DSG-2503.3 (units)
- **What it does:** Gives a designer rulers, draggable guides and a measurement readout between two blocks, so spacing can be set exactly when snapping is not enough.
- **Rules and edge cases:**
  - 1. Rulers show grid units with a pixel readout on hover, and are hidden by default.
  - 2. Guides are dragged from a ruler, can be locked, and are stored per page per breakpoint.
  - 3. A guide is a guide only: nothing snaps to it unless the user enables guide snapping for that page.
  - 4. Measurement appears when two blocks are selected with the measure modifier and shows the gap and the edge offsets.
  - 5. The unit is the user's choice: grid units, pixels or the spacing token name; the default is grid units.
  - 6. Guides are not exported and never appear in print output.
  - 7. Deleting a breakpoint's guides is a single action with confirmation, and does not touch other breakpoints.
- **Data:** guides per page per breakpoint, unit preference.
- **API and events:** none.
- **UI:** rulers, guide layer, measurement overlay.
- **Repo placement:** designer canvas.
- **Dependencies:** DSG-2500.
- **Acceptance:**
  - [ ] Rulers hidden by default.
  - [ ] Guides per breakpoint.
  - [ ] Measurement readout between two blocks.
  - [ ] Guides never exported.
- **Test plan:** UI (draw a guide, measure two blocks), export test (no guides in output).
- **Sources:** our design.
- **Baseline:** `[ ]` no rulers or guides.
- **Arabic and RTL:** Rulers mirror their origin; the unit readout uses locale digits.

### DSG-2504 Resizing and constraints

- **Parent / sub-features:** child of DSG-2500, children DSG-2504.1 (handles), DSG-2504.2 (constraints), DSG-2504.3 (limits)
- **What it does:** Lets a block be resized with handles that respect the block's own constraints, so a chart never ends up three pixels tall.
- **Rules and edge cases:**
  - 1. Every widget type declares a minimum size in grid units; the resize stops there and the handle shows why.
  - 2. Aspect locked blocks resize from a corner only, and side handles are hidden.
  - 3. Resizing a container resizes its children proportionally only when the container is set to scale children; otherwise children keep their size.
  - 4. A block that would overflow its container on resize is allowed to overflow, with an overflow marker, rather than silently shrinking content.
  - 5. Resize snaps to grid units by default and to pixels with the fine modifier.
  - 6. A resize is one undo step regardless of how many pointer moves it took.
  - 7. Resizing is keyboard reachable: focus a handle and use arrow keys, with the current size announced.
- **Data:** per widget minimum size, container scaling flag.
- **API and events:** none.
- **UI:** resize handles, overflow marker.
- **Repo placement:** designer canvas, widget registry.
- **Dependencies:** DSG-2500, DSG-500.
- **Acceptance:**
  - [ ] Minimum sizes enforced with a reason.
  - [ ] Aspect lock hides side handles.
  - [ ] Overflow marked, not silently clipped.
  - [ ] Keyboard resize with announcement.
- **Test plan:** UI (resize each widget type to minimum), a11y (keyboard resize), unit (undo granularity).
- **Sources:** our design.
- **Baseline:** `[ ]` no resize constraints.
- **Arabic and RTL:** Handles mirror; the announced size uses locale digits.

### DSG-2505 Layouts that must not break at odd sizes

- **Parent / sub-features:** child of DSG-2500, children DSG-2505.1 (odd widths), DSG-2505.2 (zoom), DSG-2505.3 (fallback)
- **What it does:** Keeps the canvas usable at awkward widths and zoom levels, where most layout editors produce overlapping blocks and lost handles.
- **Rules and edge cases:**
  - 1. At widths where the column count changes, blocks keep their relative order and are packed, never overlapped.
  - 2. At zoom below 50 percent, handles are drawn at a minimum hit size so they stay clickable.
  - 3. At zoom above 200 percent, the canvas scrolls in both directions and never shrinks the content.
  - 4. A page narrower than 320 pixels shows a horizontal scroll instead of reflowing, because a designer needs the true layout.
  - 5. Packing on reflow preserves each block's row span and reduces column span only when it would overflow.
  - 6. Any block that cannot fit its minimum width is shown at minimum with an overflow marker.
  - 7. The canvas never hides a block without telling the user; a count of off canvas blocks appears in the toolbar.
- **Data:** none new.
- **API and events:** none.
- **UI:** canvas viewport handling.
- **Repo placement:** designer canvas.
- **Dependencies:** DSG-2500, DSG-900.
- **Acceptance:**
  - [ ] No overlap at breakpoint changes.
  - [ ] Handles clickable below 50 percent zoom.
  - [ ] Horizontal scroll under 320 pixels.
  - [ ] Off canvas blocks counted.
- **Test plan:** UI (resize the window across breakpoints), visual check at 25 and 300 percent zoom.
- **Sources:** our design.
- **Baseline:** `[ ]` no canvas zoom handling.
- **Arabic and RTL:** Scroll and packing mirror; the off canvas count uses locale digits.

### DSG-2506 Turning the grid off

- **Parent / sub-features:** child of DSG-2500, children DSG-2506.1 (free mode), DSG-2506.2 (warnings), DSG-2506.3 (return)
- **What it does:** Lets a page leave the grid entirely for an editorial layout, while saying what that costs and making it easy to come back.
- **Rules and edge cases:**
  - 1. A page can be set to free layout, where blocks keep absolute positions and the grid is a visual guide only.
  - 2. Switching to free layout keeps every block's current position exactly.
  - 3. Switching back to grid layout snaps blocks to the nearest column and lists how many moved.
  - 4. Free layout pages show a marker in the page header and in the designer toolbar.
  - 5. Free layout is not available for pages used as a template for generated pages, where predictability matters, and the reason is shown.
  - 6. Responsive packing still applies to free layout pages at smaller breakpoints, using order rather than position.
  - 7. Switching layout mode is one undo step and is recorded in page history (DSG-2200).
- **Data:** layout mode per page.
- **API and events:** none.
- **UI:** a layout mode control in page settings.
- **Repo placement:** page settings, canvas.
- **Dependencies:** DSG-2500, DSG-2200.
- **Acceptance:**
  - [ ] Free layout preserves positions.
  - [ ] Return to grid lists moved blocks.
  - [ ] Refused for template source pages with a reason.
  - [ ] Mode change in page history.
- **Test plan:** UI (switch modes both ways), unit (undo), integration (history entry).
- **Sources:** our design.
- **Baseline:** `[ ]` no layout mode switch.
- **Arabic and RTL:** The mode control and marker are translated; positions mirror with the page direction.
