# 18.8 Ink tools beyond the pen

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The base ink surface is `apps/web/src/ui/InkPad.tsx` (verified: pointer input, high-DPI scaling, stroke history undo, six colors, three widths, PNG data URL). These entries add tools that sit on the same stroke model from INK-001. Research: `../research/notability-inventory-01-ink-audio-math.md` (docs only). The quarantined Goodnotes file is not used.

### IKT-001 Ruler and straight line guide

- **Parent / sub-features:** IKT-000 tools. Children IKT-002 guide snapping, IKT-003 templates.
- **What it does:** A ruler can be placed and rotated on the canvas, and strokes drawn along its edge snap to a straight line.
- **Rules and edge cases:**
  1. The ruler is an overlay, not a stroke; it is never saved into the page content.
  2. Rotation is by drag with 5 degree snapping unless the modifier is held.
  3. A stroke within 12 px of the edge snaps to it (proposal).
  4. Two fingers move and rotate the ruler while a stylus draws.
  5. The ruler state is per session and not persisted.
- **Data:** none.
- **API and events:** none.
- **UI:** ruler overlay with a rotate handle and an angle readout.
- **Repo placement:** `apps/web/src/ui/InkRuler.tsx` (new), tests `apps/web/tests/ink-ruler.test.ts` (new).
- **Dependencies:** INK-001, INK-009.
- **Acceptance:**
  - [ ] The ruler is never stored as content.
  - [ ] Snapping happens within 12 px.
  - [ ] Two finger move and rotate works with a stylus.
  - [ ] Angle readout shows 5 degree steps.
- **Test plan:** e2e with synthetic input, manual on a tablet, unit on snapping.
- **Sources:** our design; ruler behavior in note apps is described in `../research/notability-inventory-01-ink-audio-math.md` (docs only) as an idea.
- **Baseline:** `[ ]` no ruler exists.
- **Arabic and RTL:** the angle readout stays LTR and the tool panel mirrors.

### IKT-002 Ink templates: grid, dot, ruled, music

- **Parent / sub-features:** IKT-001.
- **What it does:** A page can use a blank, ruled, grid, dot, music staff or Arabic ruled template, and the template is a background that never becomes strokes.
- **Rules and edge cases:**
  1. The template is stored as a background id plus a spacing value.
  2. Spacing is adjustable for ruled and grid in 2 px steps between 16 and 64 px.
  3. A template change never moves existing strokes.
  4. Printing and export render the template unless the user turns it off.
  5. An Arabic ruled template has wider line spacing than the default ruled one.
- **Data:** `ink_pages.background` and `background_spacing`.
- **API and events:** none.
- **UI:** template picker with a preview of each.
- **Repo placement:** `packages/core/src/ink/backgrounds.ts` (new), tests `packages/core/tests/ink-backgrounds.test.ts` (new).
- **Dependencies:** INK-001.
- **Acceptance:**
  - [ ] Six templates render.
  - [ ] Spacing adjusts in 2 px steps.
  - [ ] A template change does not move strokes.
  - [ ] Export can exclude the template.
- **Test plan:** visual test per template, unit on spacing, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no templates exist.
- **Arabic and RTL:** the Arabic ruled template and its spacing are the direction specific part.

### IKT-003 Math conversion from handwriting

- **Parent / sub-features:** IKT-000, OCR-001.
- **What it does:** A handwritten equation can be converted to typed math, shown beside the handwriting, and edited as a formula.
- **Rules and edge cases:**
  1. Conversion is a suggestion; the handwriting stays unless the user accepts.
  2. The recognized formula is shown in an editable field with the handwriting above it.
  3. A conversion below a confidence threshold is labeled low confidence.
  4. Accepted formulas can become cards through CLP-012.
  5. Conversion works offline only where a local model exists; otherwise the action is disabled with the reason.
- **Data:** `ink_conversions(page_id, region, latex, confidence, accepted)`.
- **API and events:** `POST /api/ink/convert-math`.
- **UI:** conversion panel with handwriting, formula field and accept.
- **Repo placement:** `packages/core/src/ink/math.ts` (new), tests `packages/core/tests/ink-math.test.ts` (new).
- **Dependencies:** OCR-001, INK-004.
- **Acceptance:**
  - [ ] Conversion never replaces handwriting automatically.
  - [ ] Low confidence is labeled.
  - [ ] An accepted formula can become a card.
  - [ ] Offline availability is stated honestly.
- **Test plan:** fixture equations, manual on a tablet, review of the copy.
- **Sources:** our design; math conversion surfaces are described in `../research/notability-inventory-01-ink-audio-math.md` (docs only) as an idea.
- **Baseline:** `[ ]` no conversion exists.
- **Arabic and RTL:** Arabic numerals in a handwritten equation convert with the numeral system chosen in ARB-003.

### IKT-004 Tape, laser pointer and presentation mode

- **Parent / sub-features:** IKT-000.
- **What it does:** In a presentation mode the user can point with a laser dot, dim the page, and draw temporary ink that fades after 3 seconds.
- **Rules and edge cases:**
  1. Temporary ink is not stored and disappears on its own.
  2. The laser pointer follows the stylus or the pointer and leaves no trail.
  3. Dimming covers everything except a circular spotlight around the pointer.
  4. Presentation mode hides all toolbars until the pointer moves to an edge.
  5. Leaving presentation mode restores the previous tool and zoom.
- **Data:** none.
- **API and events:** none.
- **UI:** presentation toolbar with three tools and an exit.
- **Repo placement:** `apps/web/src/ui/InkPresenter.tsx` (new), tests `apps/web/tests/ink-presenter.test.ts` (new).
- **Dependencies:** INK-001, A11-002.
- **Acceptance:**
  - [ ] Temporary ink is never stored.
  - [ ] The laser leaves no trail.
  - [ ] Dimming keeps the spotlight.
  - [ ] Leaving restores tool and zoom.
- **Test plan:** e2e in presentation mode, manual with a projector, visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no presentation mode exists.
- **Arabic and RTL:** the toolbar mirrors and the spotlight is direction free.

### IKT-005 Zoom, pan and mini map on a large canvas

- **Parent / sub-features:** IKT-000, INK-011.
- **What it does:** An infinite canvas supports zoom to 800 percent, a mini map, and a jump to a page area, with drawing accuracy preserved at every zoom.
- **Rules and edge cases:**
  1. Coordinates are document space, so zoom never changes stroke geometry.
  2. The mini map shows the viewport rectangle and annotation density.
  3. Jump to area accepts a page number or a percentage.
  4. At 800 percent, pressure and width still map to the same document width.
  5. Panning with two fingers and with space plus drag both work.
- **Data:** view state per document.
- **API and events:** none.
- **UI:** mini map panel and a zoom indicator.
- **Repo placement:** `apps/web/src/ui/InkMiniMap.tsx` (new), tests `apps/web/tests/ink-canvas-view.test.ts` (new).
- **Dependencies:** INK-001, INP-004.
- **Acceptance:**
  - [ ] Geometry is unchanged by zoom.
  - [ ] The mini map tracks the viewport.
  - [ ] Jump accepts page or percentage.
  - [ ] Width maps to document width at 800 percent.
- **Test plan:** visual diff at 4 zoom levels, unit on coordinate math, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no canvas view controls exist.
- **Arabic and RTL:** the mini map mirrors with the canvas origin at the reading start.

### IKT-006 Sticky note cards on the ink canvas

- **Parent / sub-features:** IKT-000, area 02.
- **What it does:** The canvas supports text cards that can be moved, resized and connected, and a card's text is real text, searchable and editable with the keyboard.
- **Rules and edge cases:**
  1. A card has a title, a body and a color from a fixed palette.
  2. Card text is indexed for search and is not part of the ink layer.
  3. A card can be converted to a page block and back only one way, with a note that conversion is one way.
  4. Cards snap to a 16 px grid unless the user holds the modifier.
  5. A card over 2,000 characters shows a scroll inside the card.
- **Data:** canvas items with `kind: 'card'` and a text payload.
- **API and events:** `POST /api/canvas/cards`.
- **UI:** card component with a resize handle and an inline editor.
- **Repo placement:** `packages/core/src/ink/cards.ts` (new), tests `packages/core/tests/ink-cards.test.ts` (new).
- **Dependencies:** INK-001, area 05 canvas.
- **Acceptance:**
  - [ ] Card text is searchable.
  - [ ] Grid snapping works with a modifier override.
  - [ ] A long card scrolls internally.
  - [ ] Conversion is documented as one way.
- **Test plan:** e2e create and edit, search test, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no canvas cards exist.
- **Arabic and RTL:** card text follows content direction and the resize handle mirrors.

### IKT-007 Handwriting search

- **Parent / sub-features:** IKT-000, OCR-001.
- **What it does:** Handwriting on a page can be searched after recognition, and a match opens the page scrolled to the stroke region with the recognized text shown.
- **Rules and edge cases:**
  1. Recognition runs on demand or on a schedule the user sets, never in the background by default.
  2. Indexed handwriting is marked in the page properties so the user knows it is searchable.
  3. A match highlights the region, not the whole page.
  4. Arabic handwriting search uses the same normalization as text search.
  5. Recognition errors are visible in the match view so a miss is explainable.
- **Data:** `ink_recognition(page_id, region, text, confidence)`.
- **API and events:** `POST /api/ink/recognize`.
- **UI:** search results with a region preview and the recognized text.
- **Repo placement:** `packages/core/src/ink/recognize.ts` (new), tests `packages/core/tests/ink-recognition.test.ts` (new).
- **Dependencies:** OCR-001, INK-004.
- **Acceptance:**
  - [ ] Recognition never runs in the background by default.
  - [ ] Indexed pages are marked.
  - [ ] A match highlights the region.
  - [ ] Errors are visible in the match view.
- **Test plan:** fixture pages, search test, manual with Arabic handwriting.
- **Sources:** our design; handwriting search is described in `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only) as an idea.
- **Baseline:** `[ ]` no handwriting search exists.
- **Arabic and RTL:** Arabic handwriting search quality is `[unverified]` and the match view shows the recognized text so the user can judge.

### IKT-008 Ink layers for a shared study page

- **Parent / sub-features:** IKT-000, INK-006.
- **What it does:** On a shared page each participant gets their own ink layer, and the layer can be shown, hidden or merged by the owner.
- **Rules and edge cases:**
  1. A new participant gets a layer named after them on first stroke.
  2. Hiding another participant's layer does not delete it.
  3. Merging layers is an owner action and is undoable for 10 minutes.
  4. A participant can clear their own layer but not another's.
  5. Layer colors are assigned from a fixed palette to keep them distinct.
- **Data:** `ink_layers.author_id` and a per user palette index.
- **API and events:** `POST /api/ink/layers/merge`.
- **UI:** layer panel grouped by author with a color dot.
- **Repo placement:** `packages/core/src/ink/shared-layers.ts` (new), tests `packages/core/tests/shared-ink-layers.test.ts` (new).
- **Dependencies:** INK-006, area 11 sharing.
- **Acceptance:**
  - [ ] A participant's layer is created on first stroke.
  - [ ] Hiding does not delete.
  - [ ] Merging is undoable for 10 minutes.
  - [ ] A participant cannot clear another layer.
- **Test plan:** two account test, unit on permissions, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared ink exists.
- **Arabic and RTL:** author names render with their own direction and the panel mirrors.

### IKT-009 Ink in a card answer and in an exam answer

- **Parent / sub-features:** IKT-000, INK-012.
- **What it does:** Ink is accepted as an answer in review and in an exam, stored per attempt, and never counted as a graded answer without human or explicit automatic grading.
- **Rules and edge cases:**
  1. An ink answer in an exam is stored with the attempt and a timestamp.
  2. Automatic grading of ink requires recognition enabled by the exam author, and the result is marked automatic.
  3. Ink answers are excluded from answer text search unless recognized.
  4. An exam that forbids ink disables the tool with a reason.
  5. Ink answers survive a reconnect during an exam.
- **Data:** attempt rows with an ink reference.
- **API and events:** `POST /api/exams/:id/attempts/:attempt/ink`.
- **UI:** writing area in the answer sheet with the same tools as INK-002.
- **Repo placement:** `packages/core/src/ink/answers.ts` (new), tests `packages/core/tests/ink-answers.test.ts` (new).
- **Dependencies:** INK-012, area 20 exams.
- **Acceptance:**
  - [ ] Ink is stored per attempt with a timestamp.
  - [ ] Automatic grading is marked as automatic.
  - [ ] A forbidden tool is disabled with a reason.
  - [ ] Ink survives a reconnect.
- **Test plan:** e2e exam with ink, reconnect test, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no exam ink exists.
- **Arabic and RTL:** the answer sheet direction follows the exam language and the ink area is direction free.

### IKT-010 Ink tool settings and per document memory

- **Parent / sub-features:** IKT-000.
- **What it does:** Tool choice, color, width and eraser mode are remembered per document and can be reset to the user default in one action.
- **Rules and edge cases:**
  1. The last tool per document is restored on open.
  2. A document that was opened read only restores the last editing tool but starts in read only.
  3. Reset applies to the current document only, with a second action for all documents.
  4. Tool state never syncs between devices, only the user default does.
  5. A document deleted and restored keeps its tool memory for 30 days.
- **Data:** tool memory in local storage per document.
- **API and events:** none.
- **UI:** tool settings in the ink toolbar overflow menu.
- **Repo placement:** `apps/web/src/lib/ink-tool-memory.ts` (new), tests `apps/web/tests/ink-tool-memory.test.ts` (new).
- **Dependencies:** INK-002.
- **Acceptance:**
  - [ ] The last tool per document is restored.
  - [ ] Read only documents start read only.
  - [ ] Reset is scoped and offers both scopes.
  - [ ] Tool state does not sync.
- **Test plan:** e2e open close reopen, manual, unit on the storage key.
- **Sources:** our design.
- **Baseline:** `[ ]` no tool memory exists.
- **Arabic and RTL:** no direction-specific behavior.
