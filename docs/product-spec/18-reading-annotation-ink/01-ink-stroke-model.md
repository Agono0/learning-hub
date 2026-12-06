# 18. Reading, annotation, ink and PDF

**Baseline recheck, 2026-12-05, main 02520e002e:** 2 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/app/review/page.tsx` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notability-inventory-01-ink-audio-math.md` and `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only, nothing run), `../research/audit-learning-ink.md` (audit notes). The Goodnotes research file is QUARANTINED (`../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md`): no credit, no citation as support, behavior ideas only where a file says so. No source-code license is claimed for any product named here.

## 18.0 What the repo has today

- `apps/web/src/ui/InkPad.tsx` is the only ink surface. It accepts pointer input from touch, mouse and stylus, has high-DPI scaling, stroke history undo, six colors (`Default`, `Indigo`, `Emerald`, `Amber`, `Rose`, `Cyan`), three widths (`Fine` 2, `Medium` 4, `Thick` 8), and PNG export through a data URL. It is used by `apps/web/app/review/page.tsx`.
- `packages/core/src/reading.ts` holds reading sources and fragments (`nextFragment` with `wordsPerDay` default 800), highlight triage (`HighlightTriageState` 0 new, 1 kept, 2 discarded), `resurfaceHighlights`, `extractHighlightCandidates`, and `sourceToClozePrompt`.
- `packages/core/src/anchored/` exists through `anchored-engine` and is the anchor helper to extend rather than replace.
- No PDF reader, no EPUB reader beyond `extractEpubBytes` in `packages/core/src/ingest.ts`, no handwriting recognition, no audio anchoring, and no vector stroke storage exist.

### INK-001 Vector stroke model instead of a flat image

- **Parent / sub-features:** INK-000 ink. Children INK-002 presets, INK-003 shapes, INK-010 layers.
- **What it does:** Handwriting is stored as strokes: ordered points with pressure and time, a pen reference, a color and a width. A page can still export a PNG for places that need an image.
- **Rules and edge cases:**
  1. A stroke stores `points[]` (x, y, pressure, t), `penId`, `color`, `width`, `opacity` and `createdAt`.
  2. Points are stored in document coordinates, not screen coordinates, so zoom and rotation never change the ink.
  3. Pressure is stored when the device reports it and is absent, not zero, when it does not.
  4. A stroke batch is appended atomically: a failed write leaves the page unchanged.
  5. Undo removes exactly the last stroke of the current user; redo restores it with the same id.
  6. A page keeps a PNG fallback for viewers that cannot render strokes, generated on demand and cached.
- **Data:** `ink_pages(id, owner_type, owner_id, width, height, background, updated_at)` and `ink_strokes(id, page_id, seq, payload_json, author_id, created_at)` in migration `040` (placeholder).
- **API and events:** `PUT /api/ink/:ownerType/:ownerId/strokes` with a batch; event `ink.page.saved` with the stroke count.
- **UI:** canvas with pen, eraser, color, width, undo and redo, plus a page thumbnail.
- **Repo placement:** extend `apps/web/src/ui/InkPad.tsx` (existing), new `packages/core/src/ink/model.ts` (new), repo `packages/db/src/repos/ink.ts` (new), tests `packages/core/tests/ink-model.test.ts` (new).
- **Dependencies:** INK-002, area 12 sync.
- **Acceptance:**
  - [ ] A saved page reloads with the same stroke count and order.
  - [ ] Undo removes exactly one stroke.
  - [ ] Pressure is absent, not zero, when the device reports none.
  - [ ] A failed batch leaves the page unchanged.
  - [ ] PNG export still works.
- **Test plan:** unit on the model, e2e with synthetic pointer events, round trip test of 500 strokes.
- **Sources:** our design; the existing component in `apps/web/src/ui/InkPad.tsx` is verified code. Pen and ink response parameters in the quarantined Goodnotes file are not used.
- **Baseline:** `[~]` `InkPad.tsx` has history undo, widths and PNG export and stores a data URL; vector storage is `[ ]`.
- **Arabic and RTL:** the canvas never mirrors; ink is stored in document coordinates, so an RTL interface does not move existing strokes. Toolbar labels are translated and the toolbar mirrors.

### INK-002 Pen presets with named slots

- **Parent / sub-features:** INK-001.
- **What it does:** Users keep named pen presets: pattern (solid, dashed, dotted), thickness, color slots they can reorder, and optional pressure response.
- **Rules and edge cases:**
  1. Presets are per user and sync across devices.
  2. Color slots can be reordered by drag and by keyboard.
  3. Pressure sensitivity has a floor that reduces the width range but never removes it.
  4. A preset that needs a hardware feature shows as limited on devices without it, never as an error.
  5. The highlighter is a separate tool with its own opacity and blends under text rather than over it.
  6. The default preset reproduces today's six colors and three widths exactly.
- **Data:** `ink_presets(id, user_id, name, pattern, width, color_slots, pressure, sort)` in migration `040` (placeholder).
- **API and events:** `GET/PUT /api/ink/presets`; event `ink.preset.changed`.
- **UI:** preset strip with an edit sheet and a reorder handle.
- **Repo placement:** `packages/core/src/ink/presets.ts` (new), `apps/web/src/ui/InkPad.tsx` (existing), tests `packages/core/tests/ink-presets.test.ts` (new).
- **Dependencies:** INK-001.
- **Acceptance:**
  - [ ] The default preset matches the six colors and three widths in `InkPad.tsx`.
  - [ ] Reordering colors persists across reload.
  - [ ] A dashed pattern renders dashed in PNG export.
  - [ ] The highlighter blends under text.
- **Test plan:** unit on preset resolution, visual test of patterns, manual on a stylus device.
- **Sources:** our design; the current color and width constants are verified in `apps/web/src/ui/InkPad.tsx`.
- **Baseline:** `[~]` fixed colors and widths exist; presets are `[ ]`.
- **Arabic and RTL:** color names are localized, and a swatch is labeled by name and shape, never by color alone.

### INK-003 Shape recognition on hold

- **Parent / sub-features:** INK-001, INK-004.
- **What it does:** Drawing a rough line, rectangle, ellipse or triangle and holding at the end turns it into a clean shape with fill, stroke and corner style.
- **Rules and edge cases:**
  1. Draw and hold is a setting, off by default, with a hold time of 400 ms (proposal).
  2. Recognition accepts a tolerance of 15 percent of the shape size (proposal) and refuses with no change beyond it.
  3. A recognized shape keeps the original stroke as an undo step, so the user can go back to freehand.
  4. Shapes have eight handles: four corners, four sides, plus rotation.
  5. A shape converts back to strokes with one action.
  6. Recognition never runs on a stroke that overlaps a selection marquee.
- **Data:** shape strokes with `kind: 'shape'` and a `shape` payload.
- **API and events:** client side only; the stored result is strokes.
- **UI:** shape tool with a live preview during recognition, handles on selection.
- **Repo placement:** `packages/core/src/ink/shapes.ts` (new), tests `packages/core/tests/ink-shapes.test.ts` (new).
- **Dependencies:** INK-001.
- **Acceptance:**
  - [ ] A rough rectangle becomes a clean rectangle after hold.
  - [ ] Beyond tolerance nothing changes.
  - [ ] Undo returns to the freehand stroke.
  - [ ] Handles resize and rotate.
- **Test plan:** unit on the recognizer with 20 fixtures, e2e with synthetic strokes, manual.
- **Sources:** our design; shape tools are described in `../research/notability-inventory-01-ink-audio-math.md` (docs only) as an idea.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/ui/InkPad.tsx`, `packages/core/src/ink/shapes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no shape tool exists.
- **Arabic and RTL:** shape coordinates are absolute, so direction does not affect them; labels are translated.

### INK-004 Selection, move, scale and copy of ink

- **Parent / sub-features:** INK-001.
- **What it does:** A lasso or rectangle selection picks strokes, which can be moved, scaled, rotated, copied, pasted, deleted or converted to an image.
- **Rules and edge cases:**
  1. The lasso selects strokes whose points fall inside the path, plus strokes fully enclosed.
  2. Moving a selection offsets every point and keeps pressure and time.
  3. Scaling is uniform by default; non-uniform scaling is allowed and warns that pen width will look uneven.
  4. Copy places the copied strokes on the clipboard as our own ink format and as an image.
  5. Deleting a selection is one undo step.
  6. A selection that includes strokes from another author (in a shared page) is not deletable by a viewer.
- **Data:** none beyond strokes.
- **API and events:** none.
- **UI:** selection tool with handles and a context menu.
- **Repo placement:** `packages/core/src/ink/selection.ts` (new), tests `packages/core/tests/ink-selection.test.ts` (new).
- **Dependencies:** INK-001, area 11 permissions.
- **Acceptance:**
  - [ ] The lasso selects enclosed strokes.
  - [ ] Moving keeps pressure and time.
  - [ ] Copy offers both formats.
  - [ ] A viewer cannot delete another author's strokes.
- **Test plan:** unit on selection geometry, e2e move and scale, permission test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ink/index.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no selection exists.
- **Arabic and RTL:** handles mirror with the selection, and the context menu is translated.

### INK-005 Eraser modes: stroke and pixel

- **Parent / sub-features:** INK-001.
- **What it does:** Two eraser modes: stroke eraser removes a whole stroke on touch, pixel eraser splits strokes and removes only the covered part.
- **Rules and edge cases:**
  1. The stroke eraser removes a stroke in one undo step.
  2. The pixel eraser splits a stroke into two strokes at the erased segment and records both halves.
  3. The pixel eraser never changes the id of the surviving halves in a way that breaks the page order.
  4. Erasing across a selection erases inside the selection only.
  5. The eraser size is independent of the pen width.
  6. Erasing a highlighter stroke does not remove the text underneath.
- **Data:** strokes with a `split_from` field to keep lineage.
- **API and events:** none.
- **UI:** eraser tool with a size control and a mode switch.
- **Repo placement:** `packages/core/src/ink/erase.ts` (new), tests `packages/core/tests/ink-erase.test.ts` (new).
- **Dependencies:** INK-001, INK-004.
- **Acceptance:**
  - [ ] The stroke eraser removes a whole stroke.
  - [ ] The pixel eraser splits a stroke into two.
  - [ ] Erasing inside a selection affects only the selection.
  - [ ] Text under a highlighter is untouched.
- **Test plan:** unit on splitting, e2e erase and undo, manual with a stylus.
- **Sources:** our design.
- **Baseline:** `[~]` `InkPad.tsx` has an eraser icon; the modes are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### INK-006 Layers on an ink page

- **Parent / sub-features:** INK-001, INK-010.
- **What it does:** An ink page has layers: a background layer for the document, an ink layer, an annotation layer and an optional notes layer. Layers can be hidden, locked and reordered.
- **Rules and edge cases:**
  1. A locked layer refuses strokes and shows a lock cursor state.
  2. A hidden layer is not rendered but its strokes stay and still count toward storage.
  3. Layer order is a single integer per layer, renumbered on reorder.
  4. Moving a stroke between layers is one action and one undo step.
  5. Deleting a layer moves its strokes to the trash with the page, not to another layer.
  6. A page always has at least one ink layer; the last one cannot be deleted.
- **Data:** `ink_layers(id, page_id, name, kind, visible, locked, sort)` in migration `040` (placeholder).
- **API and events:** `PATCH /api/ink/layers/:id`; event `ink.layer.changed`.
- **UI:** layer panel with visibility, lock and reorder controls.
- **Repo placement:** `packages/core/src/ink/layers.ts` (new), tests `packages/core/tests/ink-layers.test.ts` (new).
- **Dependencies:** INK-001.
- **Acceptance:**
  - [ ] A locked layer refuses strokes.
  - [ ] A hidden layer keeps its strokes.
  - [ ] Reorder renumbers the sort values.
  - [ ] The last ink layer cannot be deleted.
- **Test plan:** unit on the layer model, e2e lock and hide, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no layers exist.
- **Arabic and RTL:** the layer panel mirrors and layer names follow content direction.

### INK-007 Ink on top of a page block or a PDF page

- **Parent / sub-features:** INK-001, PDF-001.
- **What it does:** Ink attaches to a page block or to a PDF page at a fixed coordinate space, so zooming, reflowing or changing window size does not move the ink relative to its target.
- **Rules and edge cases:**
  1. The ink layer records the target width and height in points and a scale factor.
  2. On a PDF page, ink is anchored to the page number and the page box, not to the viewport.
  3. When a page block reflows, ink anchored to the block scales with the block and is marked "scaled" in the properties.
  4. Ink on a page that is deleted goes to the trash with the page.
  5. A PDF re-render at a different zoom does not resample the ink.
- **Data:** `ink_pages.owner_type` includes `pdf_page` and `block`, with `anchor` JSON.
- **API and events:** part of the ink save route.
- **UI:** ink toolbar appears over the target with an "annotate" toggle.
- **Repo placement:** `packages/core/src/ink/anchor.ts` (new), tests `packages/core/tests/ink-anchor.test.ts` (new).
- **Dependencies:** INK-001, PDF-001.
- **Acceptance:**
  - [ ] Ink stays aligned at 3 zoom levels.
  - [ ] PDF ink follows the page box.
  - [ ] A reflowed block scales its ink and marks it.
  - [ ] Deleting the target trashes the ink.
- **Test plan:** visual diff at 3 zoom levels, unit on the anchor math, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no anchoring exists.
- **Arabic and RTL:** an RTL page block anchors from the right edge and the anchor math uses the logical start edge.

### INK-008 Ink export formats

- **Parent / sub-features:** INK-001, area 15.
- **What it does:** Ink exports as PNG, SVG with real stroke paths, and a JSON page bundle that can be re-imported.
- **Rules and edge cases:**
  1. PNG exports at 1x, 2x and 3x with a transparent option.
  2. SVG keeps each stroke as a path with its width and color and no rasterized text.
  3. The JSON bundle carries the page size, layers and strokes, and imports back to the same page shape.
  4. Export never includes strokes from hidden layers unless the user asks.
  5. A page over 10,000 strokes warns about file size before export.
- **Data:** none.
- **API and events:** `GET /api/ink/:id/export?format=`.
- **UI:** export dialog with format, scale and hidden layer options.
- **Repo placement:** `packages/core/src/ink/export.ts` (new), tests `packages/core/tests/ink-export.test.ts` (new).
- **Dependencies:** INK-001.
- **Acceptance:**
  - [ ] PNG export at 3 scales.
  - [ ] SVG strokes are paths, not images.
  - [ ] A JSON bundle round trips.
  - [ ] Hidden layers are excluded by default.
- **Test plan:** file comparison tests, manual open of the SVG in a browser.
- **Sources:** our design; PNG export already exists in `InkPad.tsx` (verified).
- **Baseline:** `[~]` PNG export exists; SVG and bundle export are `[ ]`.
- **Arabic and RTL:** exported SVG keeps Arabic text blocks with `direction` set, and the ink itself is direction independent.

### INK-009 Palm rejection and stylus versus finger input

- **Parent / sub-features:** INK-001.
- **What it does:** When a stylus is in use, a resting palm does not draw, and a finger can be set to scroll or to draw.
- **Rules and edge cases:**
  1. Pointer type is read per event; a `touch` event while a `pen` was seen within 2 seconds is rejected (proposal).
  2. The setting offers three modes: pen draws and finger scrolls, both draw, finger draws and pen scrolls.
  3. A rejected touch shows nothing, not even a dot.
  4. Two-finger gestures always scroll or zoom, whatever the mode.
  5. The mode is per device and remembered.
- **Data:** setting `ink.inputMode` per device.
- **API and events:** none.
- **UI:** input mode control in the ink toolbar settings.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx` (existing), `packages/core/src/ink/input.ts` (new), tests `packages/core/tests/ink-input.test.ts` (new).
- **Dependencies:** INK-001.
- **Acceptance:**
  - [ ] A palm touch after a pen stroke draws nothing.
  - [ ] Two-finger gestures always scroll or zoom.
  - [ ] The mode persists per device.
  - [ ] A rejected touch leaves no dot.
- **Test plan:** device test on a tablet with a stylus, unit on the rejection rule, manual.
- **Sources:** our design; palm rejection behavior per device is `[unverified]`.
- **Baseline:** `[ ]` no palm rejection exists.
- **Arabic and RTL:** no direction-specific behavior.

### INK-010 Undo, redo and history across ink and text

- **Parent / sub-features:** INK-001, area 12.
- **What it does:** One undo stack covers text edits and ink edits in the order they happened, so undo after a text change followed by a stroke removes the stroke first.
- **Rules and edge cases:**
  1. Each undo entry records a type (text, ink, layer, move) and a scope (block, page).
  2. Undo is per user per document, and a remote change from another user does not enter the local stack.
  3. Redo is cleared by a new edit of any type.
  4. A page reload clears the stack and shows no undo, rather than an undo that cannot apply.
  5. A batch of strokes drawn in one gesture is one entry.
  6. The stack keeps at most 200 entries (proposal) and drops the oldest.
- **Data:** in-memory stack plus a persisted stack per document for crash recovery.
- **API and events:** none.
- **UI:** undo and redo buttons with a tooltip naming the next action, for example "Undo stroke".
- **Repo placement:** `packages/core/src/tasks/undo.ts` (existing, verify), `packages/core/src/ink/undo.ts` (new), tests `packages/core/tests/ink-undo.test.ts` (new).
- **Dependencies:** INK-001, area 12.
- **Acceptance:**
  - [ ] Undo after text then ink removes the ink first.
  - [ ] Redo clears on a new edit.
  - [ ] A reload shows no undo.
  - [ ] A gesture is one entry.
- **Test plan:** unit on the stack, e2e mixed edits, manual crash recovery.
- **Sources:** our design; the existing undo module is verified code.
- **Baseline:** `[~]` an undo module exists in core; the mixed stack is `[ ]`.
- **Arabic and RTL:** the tooltip is translated and the buttons mirror.

### INK-011 Ink performance on long pages

- **Parent / sub-features:** INK-001, PRF-003.
- **What it does:** Drawing stays smooth on a page with 5,000 strokes: only the visible area renders, and a new stroke draws without waiting for the page to re-render.
- **Rules and edge cases:**
  1. Rendering uses a tiled cache; only tiles intersecting the viewport are redrawn.
  2. A new stroke draws into an overlay layer and merges on pointer up.
  3. Target (proposal): 55 fps while drawing on a mid-range tablet at 5,000 strokes.
  4. A page over 20,000 strokes opens in a read-only fast mode with a notice and an option to edit.
  5. Memory for tiles is capped and evicted by distance from the viewport.
- **Data:** none persisted.
- **API and events:** mark `ink.frame` with the draw duration in development builds.
- **UI:** no new screen; the fast mode notice appears once per page.
- **Repo placement:** `packages/core/src/ink/render.ts` (new), tests `apps/web/tests/ink-perf.test.ts` (new).
- **Dependencies:** INK-001, PRF-004.
- **Acceptance:**
  - [ ] Only visible tiles render.
  - [ ] A new stroke does not trigger a full page redraw.
  - [ ] The 20,000 stroke page opens in fast mode with a notice.
  - [ ] Tile memory stays under the cap.
- **Test plan:** profiler run on a 5,000 stroke fixture, frame timing test, manual on a tablet.
- **Sources:** our design.
- **Baseline:** `[ ]` no tiling exists.
- **Arabic and RTL:** no direction-specific behavior.

### INK-012 Ink in the review screen

- **Parent / sub-features:** INK-001, A11-024.
- **What it does:** A card can carry an ink answer: the user writes the answer by hand, and the ink is stored with the review record and shown beside the expected answer.
- **Rules and edge cases:**
  1. The ink answer is stored as strokes on the review record, not on the card.
  2. Self grading is required; the app does not grade handwriting unless recognition is enabled and the user opts in.
  3. The ink answer can be replayed as an animation at 2x speed.
  4. A card with an ink answer still works with a keyboard and a screen reader; the ink is described as "handwritten answer".
  5. Ink answers count toward storage and are deleted with the review history retention setting.
- **Data:** `review_ink(review_id, strokes_json, created_at)` in migration `040` (placeholder).
- **API and events:** `POST /api/review/:id/ink`; event `review.ink.saved`.
- **UI:** review screen with a writing area and a replay control.
- **Repo placement:** `apps/web/app/review/page.tsx` (existing), `apps/web/src/ui/InkPad.tsx` (existing), tests `apps/web/tests/review-ink.test.ts` (new).
- **Dependencies:** INK-001, A11-024.
- **Acceptance:**
  - [ ] Ink is stored per review, not per card.
  - [ ] Grading stays manual unless recognition is on.
  - [ ] Replay works at 2x.
  - [ ] The screen reader announces a handwritten answer.
- **Test plan:** e2e review with ink, manual replay, screen reader check.
- **Sources:** our design; the review page and InkPad are verified code.
- **Baseline:** `[~]` `InkPad.tsx` is used by `apps/web/app/review/page.tsx`; per review storage is `[ ]`.
- **Arabic and RTL:** handwriting area is direction free; the expected answer beside it follows its own direction.
