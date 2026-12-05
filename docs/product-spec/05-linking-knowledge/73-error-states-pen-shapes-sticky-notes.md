# 05.73 Error and state detail for pen and highlighter, shape tools and sticky notes

Per state and per error detail that deepens KNW-140, KNW-141 and KNW-142. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-02-canvas.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-140, 141 and 142 give the main rules; discard, limit and read only states are not written out.

### KNW-890 [ ] Stroke capture rules

- **Parent / sub-features:** deepens KNW-140. Children .1 rules, .2 states, .3 errors.
- **What it does:** A stroke is one node with a point list, color, width and tool, per KNW-140 rule 1.
- **Rules and edge cases:**
  1. A stroke is one node with a point list, color, width and tool, per KNW-140 rule 1.
  2. Points are simplified on pointer up with a 0.8 pixel threshold at 100 percent zoom, per rule 2.
  3. Every stroke is one undo step from pointer down to up, per rule 7.
  4. A stroke of a single point is stored as a dot with the width as diameter.
  5. A stroke over 10,000 points is simplified again with double the threshold.
  6. A pointer cancel discards the stroke and stores nothing.
  7. Losing focus mid stroke ends the stroke.
  8. Stroke storage is a labeled proposal of 50 KB per stroke.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/stroke.ts` (new).
- **Dependencies:** KNW-140
- **Acceptance:**
  - [ ] One undo per stroke.
  - [ ] Cancel stores nothing.
  - [ ] Simplify on up.
- **Test plan:** stroke tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-891 [ ] Pen settings and refusals

- **Parent / sub-features:** deepens KNW-140. Children .1 rules, .2 states, .3 errors.
- **What it does:** Pen width has five presets plus a free value from 0.5 to 24 remembered per board, per KNW-140 rule 4.
- **Rules and edge cases:**
  1. Pen width has five presets plus a free value from 0.5 to 24 remembered per board, per KNW-140 rule 4.
  2. A highlighter renders at 35 percent opacity under text nodes, per rule 3.
  3. Drawing in a group frame adds the stroke by the geometric rule, per rule 5.
  4. A stroke on a read only board is refused with the locked notice, per rule 6.
  5. A width out of range is clamped with the field in error.
  6. A stroke on a board at its node limit is refused with the limit.
  7. The highlighter never changes the text contrast result.
  8. Tool and color are shown in the toolbar text as well as visually.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/PenTool.tsx` (new).
- **Dependencies:** KNW-140
- **Acceptance:**
  - [ ] Read only refuses.
  - [ ] Width clamped.
  - [ ] Highlighter below text.
- **Test plan:** pen tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-892 [ ] Shape geometry rules

- **Parent / sub-features:** deepens KNW-141. Children .1 rules, .2 states, .3 errors.
- **What it does:** A shape stores x, y, width, height and rotation and never a raster, per KNW-141 rule 1.
- **Rules and edge cases:**
  1. A shape stores x, y, width, height and rotation and never a raster, per KNW-141 rule 1.
  2. Shift constrains to square or circle and Alt draws from center, per rule 2.
  3. A shape under 4 by 4 pixels on pointer up is discarded, per rule 3.
  4. Rotation uses 15 degree steps with a free mode and the box is recomputed for marquee, per rule 5.
  5. A line has two endpoints rather than a box, per rule 6.
  6. Diamond and ellipse keep aspect with the ratio lock.
  7. A negative drag normalizes to a positive box.
  8. A rotation value wraps into 0 to 359.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/shape.ts` (new).
- **Dependencies:** KNW-141
- **Acceptance:**
  - [ ] Tiny shape discarded.
  - [ ] Shift makes square.
  - [ ] Rotated box recomputed.
- **Test plan:** shape tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-893 [ ] Shape style and frames

- **Parent / sub-features:** deepens KNW-141. Children .1 rules, .2 states, .3 errors.
- **What it does:** Fill options are none, solid and hatch and a hatch uses the stroke color at 30 percent, per KNW-141 rule 4.
- **Rules and edge cases:**
  1. Fill options are none, solid and hatch and a hatch uses the stroke color at 30 percent, per KNW-141 rule 4.
  2. A shape created in a frame joins it by containment and a line joins by its midpoint, per rule 7.
  3. Stroke width is clamped to 0.5 to 24.
  4. A shape that fails the contrast check for its fill and label shows a warning and still saves.
  5. Export keeps shapes as vector.
  6. A shape on a read only board is refused with the locked notice.
  7. Style changes to a multi selection are one undo entry.
  8. The fill choice is shown by name in the inspector.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/ShapeStyle.tsx` (new).
- **Dependencies:** KNW-141
- **Acceptance:**
  - [ ] Hatch at 30 percent.
  - [ ] Line joins by midpoint.
  - [ ] Style change one undo.
- **Test plan:** style tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-894 [ ] Sticky creation rules

- **Parent / sub-features:** deepens KNW-142. Children .1 rules, .2 states, .3 errors.
- **What it does:** A sticky is a text node with sticky true and a palette color, per KNW-142 rule 1.
- **Rules and edge cases:**
  1. A sticky is a text node with sticky true and a palette color, per KNW-142 rule 1.
  2. The default size is 180 by 180 and height grows to 480 then scrolls, per rule 2.
  3. Creation avoids overlap above 25 percent by searching nearby space, per rule 4.
  4. A double click on empty board creates a note in edit mode with the caret placed, per rule 5.
  5. When no free space exists within 2000 pixels the note is placed at the click point.
  6. An empty sticky left after editing is removed after 5 seconds.
  7. Creation on a read only board is refused with the locked notice.
  8. Creation is one undo entry.
- **Data:** none new.
- **API and events:** canvas patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/sticky.ts` (new).
- **Dependencies:** KNW-142
- **Acceptance:**
  - [ ] Overlap under 25 percent.
  - [ ] Edit mode on create.
  - [ ] Empty removed.
- **Test plan:** sticky tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-895 [ ] Sticky color and conversion

- **Parent / sub-features:** deepens KNW-142. Children .1 rules, .2 states, .3 errors.
- **What it does:** The palette has six colors that pass the body text contrast check and custom colors must pass the same check, per KNW-142 rule 3.
- **Rules and edge cases:**
  1. The palette has six colors that pass the body text contrast check and custom colors must pass the same check, per KNW-142 rule 3.
  2. A note dragged onto another does not merge and one dropped in a frame joins it, per rule 6.
  3. Bulk conversion turns each note in a frame into a page keeping text and position, per rule 7.
  4. A failing custom color is refused with the ratio shown.
  5. Bulk conversion asks for confirmation with the count.
  6. Conversion over 100 notes runs as a job with progress.
  7. A failure midway keeps notes already converted and lists the rest.
  8. Converted pages are named from the first line of the note.
- **Data:** none new.
- **API and events:** canvas patch and page create.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/sticky-convert.ts` (new).
- **Dependencies:** KNW-142
- **Acceptance:**
  - [ ] Custom color checked.
  - [ ] No merge on drop.
  - [ ] Bulk asks count.
- **Test plan:** conversion tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
