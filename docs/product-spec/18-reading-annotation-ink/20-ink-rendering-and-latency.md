# 18.20 Ink rendering quality and latency

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/ui/InkPad.tsx` exists and the import graph reaches it; `packages/core/tests/ink-frame-budget.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how a stroke looks while it is being drawn and how quickly it appears under the pen: smoothing, width, pressure, and the budget for a frame. The stroke model is 18.1 (INK-001) and the tools are 18.8 (IKT-001); this file is the render path. Verified anchor: `apps/web/src/ui/InkPad.tsx` holds six colors, widths 2, 4 and 8, stroke history undo and a PNG data URL, so width is a fixed choice and there is no pressure or smoothing today.
As built (S8): the pen's render loop is `apps/web/src/ui/VectorInkPad.tsx`, which this slice does not own, so of this file
only the storage half of IRQ-001 and the heavy page half of IRQ-007 are built, both on the reader's page.
As built (S5-RV5w): the budget accounting and the refine-after-the-stroke pass of IRQ-001 are built in core
(`packages/core/src/ink/frame-budget.ts`); the pad still does not call them. Research: `research/audit-learning-ink.md` (verified).

### IRQ-001 The frame budget for drawing

- **Parent / sub-features:** IRQ-000 rendering. Children IRQ-002 smoothing, IRQ-003 width, IRQ-004 pressure, IRQ-005 eraser preview, IRQ-006 zoom and pan, IRQ-007 large page degradation, IRQ-008 what we measure.
- **What it does:** A stroke follows the pen closely enough that the user does not notice lag, and the page keeps that responsiveness as it fills.
- **Rules and edge cases:**
  1. The target is one frame per pointer sample, with the stroke drawn from the raw points immediately and refined later (proposal: under 16 milliseconds per frame).
  2. Refinement of the smoothed shape happens after the stroke ends, never during drawing.
  3. A page with 2000 strokes keeps the same drawing responsiveness as an empty page, verified by a test that draws on both.
  4. The render path never waits on storage or network while drawing.
  5. A dropped frame is counted in a diagnostic counter, not shown to the user.
  6. On a device that cannot keep up, the app reduces refinement quality before it drops samples (BTH-003).
  7. A pen stroke and a finger stroke use the same path, with palm rejection handled by the platform where available.
- **Data:** none.
- **API and events:** the canvas render loop; no route.
- **UI:** the pad, with no visible chrome changes.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` (extend the render path), `packages/core/src/ink/render.ts` (new), tests `apps/web/tests/ink-frame-budget.test.ts` (new).
- **Dependencies:** INK-001, PRF-003, BTH-003.
- **Acceptance:**
  - [ ] Drawing uses raw points immediately and refines after the stroke ends.
  - [ ] A 2000 stroke page draws as responsively as an empty one.
  - [ ] No storage or network call happens during a stroke.
  - [ ] A slow device reduces refinement, not samples.
- **Test plan:** timing test on both page sizes, manual drawing on a low end device, counter check.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified), `research/audit-learning-ink.md` (verified).
- **Baseline:** `[~]` the render path never waits on storage or network while drawing (rule 4), and since S5-RV5w the budget accounting, the refinement ladder and the refine-after-the-stroke pass exist in `packages/core/src/ink/frame-budget.ts`; the pad does not run them, so no frame is measured.
- **As built (S8):** `packages/core/src/ink/save-queue.ts` is the write path the reader's ink layer uses. A push only replaces the newest payload, the write happens after the page has been still for `SAVE_SETTLE_MS`, at most one request is in flight, an edit that arrives during a write is sent after it, and a failed write keeps the newest payload and counts the failure. `PdfReader.tsx` pushes from the pad's change handler and never awaits a request from it. `packages/core/tests/ink-save-queue.test.ts` drives the queue with an injected clock, so "after the page is still" is a budget the test moves, not a stopwatch reading.
- **As built (S5-RV5w):** `packages/core/src/ink/frame-budget.ts` is the budget the pad runs: a frame over 16 milliseconds is counted as dropped and shown to nobody (rule 5), a sustained quarter of a 40 frame window steps refinement down full, light, off, and only at the bottom does the pad spend samples (rule 6), 120 clean frames step it back up, the counts reset per page and the level does not (rule 5), a stroke is captured from the raw points and refined once when it ends, never while drawing (rules 1 and 2), the save path asks `mayPersist` so nothing writes inside a stroke (rule 4), and a pen sample and a finger sample go through the same function (rule 7). `packages/core/tests/ink-frame-budget.test.ts` holds 14 cases. `apps/web/src/ui/VectorInkPad.tsx` now runs it: `onPointerMove` measures the frame and counts it, `finish` refines once through `endStroke` at the level the budget allows and commits the refined points (the raw ones at `off`), and the notify effect asks `mayPersist` before pushing strokes to the parent. `apps/web/tests/ink-frame-budget-wiring.test.ts` fails if any of those four calls leaves the pad, and drives the same sequence the pad runs to check the level steps down on a slow window and back on a clean one.
- **Not built:** no real frame has been measured, because the pad has not been opened in a browser on this box: the wiring is tested from the source and the level from the same functions the pad calls, not from a rendered stroke. Rule 3's 2000 stroke comparison and the latency from sample to drawn pixel are device measurements, and the diagnostics screen is IRQ-008's.
- **Arabic and RTL:** rendering is direction neutral; Arabic handwriting renders as drawn.

### IRQ-002 Smoothing that does not fight the hand

- **Parent / sub-features:** IRQ-001.
- **What it does:** A stroke is smoothed enough to look clean without pulling away from where the pen went, and the amount is a setting.
- **Rules and edge cases:**
  1. Three levels exist: off, light and strong, with light as the default.
  2. Smoothing never moves a point by more than one point of page space (proposal) so the stroke stays where the pen went.
  3. Smoothing is applied to the stored shape, so export and other devices show the same result.
  4. Turning smoothing off shows the raw points and does not change existing strokes.
  5. A straight line drawn with a ruler is not rounded at the ends by smoothing.
  6. Smoothing interacts with the template grid: with a grid active, a light snap may apply, and the setting says so.
  7. The setting is per device.
- **Data:** `settings.ink_smoothing` per device; strokes store the refined points.
- **API and events:** none.
- **UI:** a three way choice in ink settings with a preview stroke.
- **Repo placement:** `packages/core/src/ink/smoothing.ts` (new), tests `packages/core/tests/ink-smoothing.test.ts` (new).
- **Dependencies:** IRQ-001, INB-003.
- **Acceptance:**
  - [ ] Three levels exist with light as default.
  - [ ] No point moves more than one point of page space.
  - [ ] Stored shape matches what is drawn.
  - [ ] Ruler straight lines stay straight.
- **Test plan:** unit on the maximum displacement, visual comparison of the three levels, grid snap check.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ink/frame-budget.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no smoothing exists.
- **Not built:** smoothing is a pass over the points the pad has just captured; the pad stores the points it captured, and a smoothing pass added in the reader would have to rewrite stored strokes that other devices already read. The three levels, the one-point displacement limit and the ruler case wait on the pad.
- **Arabic and RTL:** the preview stroke follows interface direction only for its chrome.

### IRQ-003 Width that means something

- **Parent / sub-features:** IRQ-001.
- **What it does:** Width is chosen from named sizes that map to real page units, so a pen that looks thick on a phone looks the same on a tablet and in export.
- **Rules and edge cases:**
  1. Named sizes are fine, medium, bold and marker, mapping to page units rather than screen pixels.
  2. The current three widths 2, 4 and 8 are kept as the numeric values behind the names.
  3. Width is stored per stroke in page units, so zoom and export are consistent.
  4. A width under 0.5 page points is refused, since it disappears in print.
  5. A marker width is semi transparent and draws under other strokes, stated in the picker.
  6. Changing the default width affects new strokes only.
  7. The picker shows each width as a sample stroke at the current zoom.
- **Data:** `strokes.width` in page units.
- **API and events:** none.
- **UI:** a width picker with four named samples.
- **Repo placement:** `packages/core/src/ink/width.ts` (new), tests `packages/core/tests/ink-width.test.ts` (new).
- **Dependencies:** IRQ-001, INK-001.
- **Acceptance:**
  - [ ] Widths are stored in page units.
  - [ ] The same stroke looks the same on two screen sizes and in export.
  - [ ] A width under 0.5 points is refused.
  - [ ] The marker draws under other strokes.
- **Test plan:** unit on unit conversion, visual comparison across two devices, export check.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified widths 2, 4 and 8).
- **Baseline:** `[~]` widths are page units with a floor; the four named sizes and the marker are not built.
- **As built:** `packages/core/src/ink/presets.ts` stores a width in page units per preset (`width`, `MIN_PRESET_WIDTH` 0.5, `MAX_PRESET_WIDTH` 48), so a width under half a page point is refused (rule 4), the width travels with the stroke rather than the screen, and the three original widths 2, 4 and 8 are `DEFAULT_WIDTHS` (rule 2). A highlighter preset draws translucent and under the pen's strokes (`toolOpacity`).
- **Not built:** the four names fine, medium, bold and marker, the marker's tilt response, and the sample stroke picker at the current zoom; naming them changes the picker the pad owns.
- **Arabic and RTL:** the picker follows interface direction.

### IRQ-004 Pressure and tilt, where the pen has it

- **Parent / sub-features:** IRQ-001.
- **What it does:** On a pen that reports pressure, a stroke gets thinner or thicker along its length, and on hardware without it the stroke keeps a constant width with no fake variation.
- **Rules and edge cases:**
  1. Pressure is recorded per sample when the platform reports it, and the stroke stores which samples had it.
  2. Width varies between 40 and 160 percent of the chosen width (proposal), never outside.
  3. Tilt is used only for a marker width, and only when the platform reports it.
  4. Without pressure data the stroke is constant width and the app never invents variation.
  5. A pressure reading of zero is treated as no reading, not as a hairline.
  6. Pressure data is kept in the stored stroke, so another device renders the same variation.
  7. A setting turns pressure off for users who prefer constant width.
- **Data:** `strokes.pressure` array aligned with points.
- **API and events:** none.
- **UI:** a pressure switch in ink settings, available only when the device reports pressure.
- **Repo placement:** `packages/core/src/ink/pressure.ts` (new), tests `packages/core/tests/ink-pressure.test.ts` (new).
- **Dependencies:** IRQ-003, INX-001.
- **Acceptance:**
  - [ ] Variation stays within the stated band.
  - [ ] No variation is invented without readings.
  - [ ] A zero reading is not a hairline.
  - [ ] Another device renders the same variation.
- **Test plan:** unit on the band and the zero case, manual with a pressure pen and with a finger.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified: no pressure today), `research/audit-learning-ink.md` (verified).
- **Baseline:** `[~]` pressure varies width inside a band and is never invented; tilt is not built.
- **As built:** `packages/core/src/ink/presets.ts` `widthAtPressure` returns the base width when pressure is off or absent (rule 4, no invented variation), clamps the reading to 0 to 1 so a zero reading is the floor rather than a hairline (rule 5), and never leaves the band `floor` to 1 of the base width (rule 2). `validatePreset` raises a floor below `MIN_PRESSURE_FLOOR` instead of removing the band.
- **Not built:** the upper half of rule 2's band (this model varies 40 to 100 percent, not 40 to 160), tilt for the marker (rule 3), storing a pressure array per stroke (rule 1), and the per-device switch (rule 7).
- **Arabic and RTL:** no direction-specific behavior.

### IRQ-005 Eraser preview and honest erasing

- **Parent / sub-features:** IRQ-001.
- **What it does:** The eraser shows what it will remove before it removes it, and the removal is exact for stroke erase and partial for pixel erase.
- **Rules and edge cases:**
  1. Stroke erase highlights the strokes under the eraser before release.
  2. Pixel erase removes only the covered part and keeps the rest of the stroke.
  3. The preview never removes anything on a hover without a press.
  4. Erasing is undoable as one step per drag, not per stroke.
  5. An erased stroke keeps a record so the undo restores the exact shape.
  6. Erase size is chosen in page units like width.
  7. Erasing over a highlight does not change the highlight; it changes only ink.
- **Data:** `stroke_erasures` (stroke id, ranges, erased at), migration `059` (placeholder).
- **API and events:** none.
- **UI:** an eraser mode with a visible size and a pre-removal highlight.
- **Repo placement:** `packages/core/src/ink/eraser.ts` (new), tests `packages/core/tests/ink-eraser.test.ts` (new).
- **Dependencies:** IRQ-003, IKT-001.
- **Acceptance:**
  - [ ] The preview shows what will go.
  - [ ] Pixel erase keeps the uncovered part.
  - [ ] One undo step per drag.
  - [ ] Highlights are untouched by erasing.
- **Test plan:** unit on partial erase ranges, manual erase and undo, highlight check.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ink/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no eraser preview exists.
- **Not built:** `packages/core/src/ink/index.ts` erases whole strokes (`eraseStrokes`) and cuts the covered part out of one (`erasePixels`), which is rules 2 and 5's shape, but the preview before release (rules 1, 3), the one undo step per drag (rule 4) and the eraser size in page units (rule 6) are the pad's pointer handling, which this slice does not own.
- **Arabic and RTL:** no direction-specific behavior.

### IRQ-006 Zoom, pan and drawing at scale

- **Parent / sub-features:** IRQ-001.
- **What it does:** Drawing works at any zoom from 25 to 400 percent, the stroke lands under the pen at every level, and panning does not draw.
- **Rules and edge cases:**
  1. The zoom range is 25 to 400 percent, with a reset to fit page.
  2. A stroke drawn at 400 percent is stored in page units and appears correctly at 100 percent.
  3. Two finger pan and pinch never create a stroke.
  4. A single finger pans when the tool is not a pen, and draws when it is, and the mode is visible.
  5. The cursor or pen position is corrected for zoom so the ink appears exactly under the tip.
  6. Zoom and pan are per page and remembered for the session.
  7. A rotated page keeps drawing coordinates correct (PGM-003).
- **Data:** zoom and pan in session state.
- **API and events:** none.
- **UI:** a zoom control, a fit action and a visible tool mode.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` (extend), tests `apps/web/tests/ink-zoom.test.ts` (new).
- **Dependencies:** IRQ-001, PGM-003.
- **Acceptance:**
  - [ ] Drawing is accurate at 25 and 400 percent.
  - [ ] Pinch and pan never draw.
  - [ ] The tool mode is visible.
  - [ ] Rotation does not break coordinates.
- **Test plan:** unit on the coordinate transform, manual drawing at four zoom levels, rotation check.
- **Sources:** our design.
- **Baseline:** `[~]` a pad and a zoom control exist; the coordinate rules are not built.
- **Not built:** the reader has a zoom step that scales the page text and no pen path of its own: the pad it mounts draws at the size it is given. The 25 to 400 percent range, the page unit coordinate transform, the pinch-never-draws rule and the rotation case are the pad's and the page's (`PGM-003`), and neither is this slice's.
- **Arabic and RTL:** zoom and pan are direction neutral; the fit action mirrors in RTL.

### IRQ-007 When a page is too big to draw smoothly

- **Parent / sub-features:** IRQ-001.
- **What it does:** A page with thousands of strokes or a huge background image stays usable by rendering only what is visible, and says so when it is in a reduced mode.
- **Rules and edge cases:**
  1. Only strokes intersecting the viewport are rendered.
  2. Strokes are cached into tiles, and a tile is re-rendered only when a stroke inside it changes.
  3. A background image over 20 megapixels is shown at a reduced resolution while drawing and at full resolution when idle.
  4. When reduced mode is active, one line names it and disappears when it ends.
  5. Drawing a new stroke never re-renders the whole page.
  6. A test draws on a page with 5000 strokes and asserts the frame budget holds.
  7. Export always uses full resolution, regardless of the drawing mode.
- **Data:** tile cache in memory, no storage.
- **API and events:** none.
- **UI:** the pad with a reduced mode line.
- **Repo placement:** `packages/core/src/ink/tiles.ts` (new), tests `apps/web/tests/ink-tiles.test.ts` (new).
- **Dependencies:** IRQ-001, INX-006.
- **Acceptance:**
  - [ ] Only visible strokes render.
  - [ ] A tile re-renders only when its strokes change.
  - [ ] Reduced mode is stated and ends on its own.
  - [ ] Export uses full resolution.
- **Test plan:** unit on tile invalidation, timing test on a 5000 stroke page, export check.
- **Sources:** our design.
- **Baseline:** `[~]` a heavy page is drawn as a picture; culling, tiles and the reduced background are not built.
- **As built (S8):** `packages/core/src/ink/heavy-page.ts` answers whether a page is past `HEAVY_PAGE_STROKES`, and `PdfReader.tsx` draws such a page as the still SVG the ink model exports, with one line naming the stroke count that goes away by itself on a lighter page (rule 4). `packages/core/tests/ink-heavy-page.test.ts` holds the threshold, and `apps/web/tests/dom/reader-ink-layers.test.tsx` holds the page a reader sees.
- **Not built:** rule 1's viewport culling, rule 2's tiles, rule 3's reduced resolution background (the reader draws no background image), rule 5's incremental redraw, rule 6's 5000 stroke frame budget and rule 7's export at full resolution; the first three are the pad's render loop and the last is the export surface, neither of which this slice owns.
- **Arabic and RTL:** the reduced mode line follows interface language.

### IRQ-008 What we measure, and what we do not claim

- **Parent / sub-features:** IRQ-001.
- **What it does:** The app measures its own drawing latency and frame drops locally, and the interface makes no claim about a latency figure that depends on the device.
- **Rules and edge cases:**
  1. Latency from pointer sample to drawn pixel is measured locally and kept in memory.
  2. A diagnostic screen shows the median and the worst frame of the last minute, with the device model.
  3. No latency number appears in marketing copy or in the interface outside diagnostics.
  4. The measurement never sends anything off the device.
  5. Frame drops are counted per page and reset on page change.
  6. The diagnostic screen is reachable from ink settings behind one action.
  7. A regression test compares the median across a fixed drawing script on a reference device, and fails on a large change.
- **Data:** in memory only.
- **API and events:** none.
- **UI:** a diagnostics screen with three numbers and the device model.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` (extend with counters), `apps/web/src/components/ink/InkDiagnostics.tsx` (new), tests `apps/web/tests/ink-diagnostics.test.ts` (new).
- **Dependencies:** IRQ-001, PRF-003.
- **Acceptance:**
  - [ ] Latency is measured and shown only in diagnostics.
  - [ ] Nothing is sent off the device.
  - [ ] The regression test compares the median.
  - [ ] No latency claim appears outside diagnostics.
- **Test plan:** manual diagnostics check on two devices, unit on the counters, regression run.
- **Sources:** our design; no vendor latency figure is adopted.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ink/frame-budget.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no measurement exists.
- **Not built:** measuring pointer sample to drawn pixel is inside the pad's loop, and the diagnostics screen belongs beside the ink settings the pad owns. `packages/core/src/ink/save-queue.ts` counts what it sent, coalesced and failed, which is the one number the reader can honestly report about its own writes; nothing is sent off the device (rule 4).
- **Arabic and RTL:** the diagnostics screen follows interface direction.
