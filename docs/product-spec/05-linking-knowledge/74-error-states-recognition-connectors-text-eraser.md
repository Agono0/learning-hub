# 05.74 Error and state detail for shape recognition, connectors, text on shapes and eraser and lasso

Per state and per error detail that deepens KNW-143, KNW-144, KNW-145 and KNW-146. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-02-canvas.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-143, 144, 145 and 146 give the main rules; tolerance, limit and refusal states are not written out.

### KNW-900 [ ] Recognition rules

- **Parent / sub-features:** deepens KNW-143. Children .1 rules, .2 states, .3 errors.
- **What it does:** Recognition is offered as a suggestion chip and never applied automatically, per KNW-143 rule 1.
- **Rules and edge cases:**
  1. Recognition is offered as a suggestion chip and never applied automatically, per KNW-143 rule 1.
  2. A closed stroke with four dominant corners becomes a rectangle and a smooth closed stroke an ellipse within 12 percent of stroke size, per rule 2.
  3. A stroke matching no shape keeps its form and shows no chip, per rule 3.
  4. Recognition runs locally under 150 ms for 500 points, per rule 5.
  5. The chip disappears after 5 seconds or on the next action.
  6. Recognition supports rectangle, ellipse, triangle, line and arrow.
  7. An open stroke close to straight offers a line.
  8. The tolerance is a labeled proposal.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/recognize.ts` (new).
- **Dependencies:** KNW-143
- **Acceptance:**
  - [ ] Never automatic.
  - [ ] No match no chip.
  - [ ] Under 150 ms.
- **Test plan:** recognition tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-901 [ ] Recognition conversion limits

- **Parent / sub-features:** deepens KNW-143. Children .1 rules, .2 states, .3 errors.
- **What it does:** Converting keeps color and width and the original stroke stays in undo history, per KNW-143 rule 4.
- **Rules and edge cases:**
  1. Converting keeps color and width and the original stroke stays in undo history, per KNW-143 rule 4.
  2. A converted shape returns to the stroke through undo only, per rule 6.
  3. Recognition is disabled over 2,000 nodes and the tool says so, per rule 7.
  4. Conversion is one undo entry.
  5. A conversion on a read only board is refused with the locked notice.
  6. A network call is never made.
  7. A stroke edited after the chip appears removes the chip.
  8. Recognition off setting is per device.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/RecognizeChip.tsx` (new).
- **Dependencies:** KNW-143
- **Acceptance:**
  - [ ] Undo restores stroke.
  - [ ] Disabled over 2,000.
  - [ ] No network.
- **Test plan:** conversion tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-902 [ ] Connector binding rules

- **Parent / sub-features:** deepens KNW-144. Children .1 rules, .2 states, .3 errors.
- **What it does:** Dropping an endpoint on a shape binds to the nearest side and survives resize, per KNW-144 rule 1.
- **Rules and edge cases:**
  1. Dropping an endpoint on a shape binds to the nearest side and survives resize, per KNW-144 rule 1.
  2. One bound and one free end is allowed, per rule 2.
  3. Deleting a bound shape deletes its connectors in one transaction and undo restores both, per rule 4.
  4. A second connector between the same shapes is allowed and offset, per rule 5.
  5. A connector bound to a shape in a locked frame follows the shape and cannot be edited.
  6. A self connector on one shape is drawn as a loop.
  7. A bound end whose shape moves keeps its side.
  8. Binding snaps within 12 pixels.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/connector.ts` (new).
- **Dependencies:** KNW-144
- **Acceptance:**
  - [ ] Binding survives resize.
  - [ ] Delete removes connectors.
  - [ ] Offset duplicates.
- **Test plan:** binding tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-903 [ ] Connector routing and labels

- **Parent / sub-features:** deepens KNW-144. Children .1 rules, .2 states, .3 errors.
- **What it does:** Elbow routing uses at most two bends and an 8 pixel margin, per KNW-144 rule 3.
- **Rules and edge cases:**
  1. Elbow routing uses at most two bends and an 8 pixel margin, per KNW-144 rule 3.
  2. A frame claims a connector only when it contains both endpoints, per rule 6.
  3. Labels edit inline and sit at the midpoint with a fixed inset and never overlap the arrowhead, per rule 7.
  4. When no route within two bends exists a straight line is drawn with a notice.
  5. A very short connector hides its label and shows it on hover.
  6. Routing is deterministic for the same geometry.
  7. A label over 80 characters is truncated with a tooltip.
  8. Routing recomputes on shape move within one frame.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/elbow-route.ts` (new).
- **Dependencies:** KNW-144
- **Acceptance:**
  - [ ] Two bends at most.
  - [ ] Label clear of arrowhead.
  - [ ] Fallback straight line.
- **Test plan:** routing tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-904 [ ] Shape text rules

- **Parent / sub-features:** deepens KNW-145. Children .1 rules, .2 states, .3 errors.
- **What it does:** Text wraps to the inner width minus an 8 pixel inset and the shape grows unless the size is locked, per KNW-145 rule 1.
- **Rules and edge cases:**
  1. Text wraps to the inner width minus an 8 pixel inset and the shape grows unless the size is locked, per KNW-145 rule 1.
  2. A locked shape that overflows shows an overflow marker and stays scrollable on edit, per rule 2.
  3. A rotation over 45 degrees draws the text upright with a marker, per rule 5.
  4. Font size has five steps from 12 to 48 and a free value from 8 to 96, per rule 6.
  5. Alignment is left, center or right and defaults to board direction, per rule 4.
  6. A font size out of range is clamped with the field in error.
  7. Text length is limited to 5,000 characters per object.
  8. Empty text on a shape is removed with no marker.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/shape-text.ts` (new).
- **Dependencies:** KNW-145
- **Acceptance:**
  - [ ] Overflow marker shown.
  - [ ] Upright over 45 degrees.
  - [ ] Size clamped.
- **Test plan:** text tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-905 [ ] Free text rules

- **Parent / sub-features:** deepens KNW-145. Children .1 rules, .2 states, .3 errors.
- **What it does:** Free text has a fixed width with a fit to text action and never reflows on zoom, per KNW-145 rule 3.
- **Rules and edge cases:**
  1. Free text has a fixed width with a fit to text action and never reflows on zoom, per KNW-145 rule 3.
  2. There is no rich text toolbar and formatting uses inline markdown shortcuts, per rule 7.
  3. A free text object under 20 pixels wide is widened to 20.
  4. An empty free text is removed after editing.
  5. Links in free text follow the link node confirm rules.
  6. Fit to text is one undo entry.
  7. Free text in RTL aligns right by default.
  8. Arabic text keeps diacritics at large zoom.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/FreeText.tsx` (new).
- **Dependencies:** KNW-145
- **Acceptance:**
  - [ ] Fixed width on zoom.
  - [ ] Empty removed.
  - [ ] Markdown shortcuts work.
- **Test plan:** free text tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-906 [ ] Eraser behavior

- **Parent / sub-features:** deepens KNW-146. Children .1 rules, .2 states, .3 errors.
- **What it does:** Stroke erase removes a whole stroke or object and pixel erase splits a stroke, per KNW-146 rule 1.
- **Rules and edge cases:**
  1. Stroke erase removes a whole stroke or object and pixel erase splits a stroke, per KNW-146 rule 1.
  2. Pixel erase never leaves a stroke under two points and a single point stroke is deleted, per rule 2.
  3. Erasing a shape with text deletes the text and undo restores both in one step, per rule 5.
  4. Eraser size has three sizes as a board setting and the cursor previews the radius, per rule 7.
  5. Erasing on a read only board is refused with the locked notice.
  6. One erase drag is one undo entry.
  7. The eraser skips locked nodes.
  8. A node under a locked frame cannot be erased.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/eraser.ts` (new).
- **Dependencies:** KNW-146
- **Acceptance:**
  - [ ] Split makes two strokes.
  - [ ] One undo per drag.
  - [ ] Locked skipped.
- **Test plan:** eraser tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-907 [ ] Lasso behavior

- **Parent / sub-features:** deepens KNW-146. Children .1 rules, .2 states, .3 errors.
- **What it does:** The lasso selects nodes whose bounds intersect the region and a modifier switches to full containment, per KNW-146 rule 3.
- **Rules and edge cases:**
  1. The lasso selects nodes whose bounds intersect the region and a modifier switches to full containment, per KNW-146 rule 3.
  2. A lasso around a frame selects members only when the frame is intersected, per rule 4.
  3. Both tools work with stylus and mouse and palm rejection is in KNW-152, per rule 6.
  4. A lasso with fewer than 3 points selects nothing.
  5. The lasso region closes automatically on release.
  6. Selection from a lasso can move, delete or export.
  7. A selection over 2,000 nodes shows a count and asks before delete.
  8. Escape clears the lasso selection.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/Lasso.tsx` (new).
- **Dependencies:** KNW-146
- **Acceptance:**
  - [ ] Intersect by default.
  - [ ] Fewer than 3 points none.
  - [ ] Large delete asks.
- **Test plan:** lasso tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
