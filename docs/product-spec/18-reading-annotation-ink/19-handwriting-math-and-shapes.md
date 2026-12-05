# 18.19 Handwriting math and shape recognition

**Status:** reachable - `apps/web/src/ui/InkPad.tsx` exists and the import graph reaches it; `packages/core/tests/ink-shapes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what happens when a user writes an equation, a diagram or a shape on a page: how it is recognized, what it becomes, and how the result stays tied to the original strokes. Ink capture and tools are 18.1 and 18.8; document OCR is 18.15. Verified anchor: `apps/web/src/ui/InkPad.tsx` stores strokes with color, width and points and no structure beyond that. Research: `research/audit-learning-ink.md` (verified), `research/notability-inventory-01-ink-audio-math.md` (verified).

### MSH-001 Recognize a selected region on request

- **Parent / sub-features:** MSH-000 recognition. Children MSH-002 equation result, MSH-003 shape result, MSH-004 diagram links, MSH-005 correcting a result, MSH-006 math in review, MSH-007 limits and honesty, MSH-008 privacy.
- **What it does:** A user selects strokes and asks what they are; the app returns an equation, a shape or a diagram reading, and nothing is converted without that request.
- **Rules and edge cases:**
  1. Recognition runs on a selection of strokes, never on a whole page automatically.
  2. The result appears in a panel beside the selection with the original strokes still visible.
  3. Three result kinds are offered: equation, shape and diagram.
  4. A selection of fewer than three strokes is refused with a line, since there is nothing to read.
  5. Recognition never modifies or deletes strokes; the panel only proposes.
  6. A second request on the same selection replaces the panel result.
  7. The panel states which model version produced the result.
- **Data:** `ink_recognitions` (page id, stroke ids, kind, result JSON, model version, created at), migration `056` (placeholder).
- **API and events:** `POST /api/ink/recognize` with stroke ids; event `ink.recognized`.
- **UI:** a selection toolbar with a recognize action and a result panel.
- **Repo placement:** `packages/core/src/ink/recognize.ts` (new), `apps/web/src/components/ink/RecognitionPanel.tsx` (new), tests `packages/core/tests/ink-recognize.test.ts` (new).
- **Dependencies:** INK-001, IKT-001, INB-001.
- **Acceptance:**
  - [ ] Recognition runs only on a selection.
  - [ ] Strokes are never modified.
  - [ ] The model version is shown.
  - [ ] A tiny selection is refused with a line.
- **Test plan:** unit on the selection guard, manual recognize of three kinds, check that strokes are unchanged.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified stroke model), `research/notability-inventory-01-ink-audio-math.md` (verified).
- **Baseline:** `[ ]` no recognition exists.
- **Arabic and RTL:** the panel follows interface direction and an equation is displayed left to right even on an RTL page.

### MSH-002 What an equation result can do

- **Parent / sub-features:** MSH-001.
- **What it does:** A recognized equation can be copied as text, inserted as a formula block, or turned into a review prompt, and each of those is a separate choice.
- **Rules and edge cases:**
  1. Copy gives plain text and a LaTeX form, with a choice between them.
  2. Insert as formula block places a text block under the strokes, keeping the handwriting as the source.
  3. Turn into a review prompt creates a card whose front is the handwriting image and whose back is the equation.
  4. A result with a low confidence band is marked and the copy action warns once.
  5. Insert never replaces the handwriting; both stay and are linked.
  6. Editing the inserted formula marks it as edited and does not re-run recognition.
  7. Deleting the strokes keeps the inserted formula and marks the source as missing.
- **Data:** `ink_recognitions.result` JSON with a latex field; prompt link.
- **API and events:** `POST /api/ink/recognitions/:id/insert`, `POST /api/ink/recognitions/:id/to-prompt`; events `ink.formula_inserted`, `review.prompt_created`.
- **UI:** three actions on the result panel with a confidence mark.
- **Repo placement:** `packages/core/src/ink/equation.ts` (new), tests `packages/core/tests/ink-equation.test.ts` (new).
- **Dependencies:** MSH-001, RPI-005, IKT-001.
- **Acceptance:**
  - [ ] Copy offers plain and LaTeX forms.
  - [ ] Insert keeps the handwriting and links it.
  - [ ] A prompt uses the handwriting as its front.
  - [ ] Deleting strokes keeps the formula and marks the source.
- **Test plan:** unit on the three actions, manual insert and edit, prompt check.
- **Sources:** our design.
- **Baseline:** `[ ]` no equation handling exists.
- **Arabic and RTL:** a formula block is always left to right; Arabic text around it keeps its own direction.

### MSH-003 Shapes and diagram readings

- **Parent / sub-features:** MSH-001.
- **What it does:** A drawn rectangle, circle, arrow or line can be replaced by a clean shape, and a boxed diagram can be read as labelled nodes and connections.
- **Rules and edge cases:**
  1. A recognized shape is offered as a clean replacement for the strokes, applied only on accept.
  2. Recognized shapes snap to the page template grid when one is active.
  3. A diagram reading lists nodes by their handwriting labels and connections by arrow direction.
  4. A node label that cannot be read is listed as unlabelled rather than guessed.
  5. The diagram reading can be inserted as a text list under the drawing, keeping the drawing.
  6. A connection that crosses another line is marked ambiguous in the reading.
  7. Nothing is inserted automatically.
- **Data:** `ink_recognitions.result` JSON with nodes and edges.
- **API and events:** `POST /api/ink/recognitions/:id/replace-shape`, `.../insert-reading`.
- **UI:** a shape preview with accept and discard, and a diagram reading list.
- **Repo placement:** `packages/core/src/ink/shapes.ts` (new), tests `packages/core/tests/ink-shapes.test.ts` (new).
- **Dependencies:** MSH-001, INB-003.
- **Acceptance:**
  - [ ] A shape replaces strokes only on accept.
  - [ ] A shape snaps to the template grid.
  - [ ] An unreadable label is listed as unlabelled.
  - [ ] An ambiguous connection is marked.
- **Test plan:** unit on the reading shape, manual draw and accept, check of the grid snap.
- **Sources:** `research/audit-learning-ink.md` (verified).
- **Baseline:** `[ ]` no shape recognition exists.
- **Arabic and RTL:** Arabic labels in a diagram are read and listed as given; the reading list follows interface direction.

### MSH-004 Corrections that stick

- **Parent / sub-features:** MSH-001.
- **What it does:** When a result is wrong the user can correct it, the correction is stored, and the same strokes keep the corrected value instead of reverting.
- **Rules and edge cases:**
  1. A correction is editable text in the result panel with save and cancel.
  2. A corrected result is marked as corrected and keeps the original model result for comparison.
  3. Re-running recognition on the same strokes offers the corrected value as the default.
  4. A correction applies to every place the result was inserted, or only to the panel, and the choice is asked once.
  5. Corrections are counted and the count is shown in the panel, so the user sees how much they are fixing.
  6. A correction never edits the strokes.
  7. Corrections survive a page move, a rotation and a crop.
- **Data:** `ink_recognitions.corrected_result`, `ink_recognitions.correction_count`.
- **API and events:** `PATCH /api/ink/recognitions/:id` with the corrected text; event `ink.recognition_corrected`.
- **UI:** an edit control on the result with a corrected mark and a count.
- **Repo placement:** `packages/core/src/ink/corrections.ts` (new), tests `packages/core/tests/ink-corrections.test.ts` (new).
- **Dependencies:** MSH-001, MSH-002.
- **Acceptance:**
  - [ ] A correction is stored and marked.
  - [ ] Re-running offers the correction as default.
  - [ ] The apply scope is asked once.
  - [ ] A correction survives page operations.
- **Test plan:** unit on the correction lifecycle, manual correct and re-run, check after a rotation.
- **Sources:** our design.
- **Baseline:** `[ ]` no correction path exists.
- **Arabic and RTL:** corrected Arabic text is stored and displayed as typed.

### MSH-005 Math as review material

- **Parent / sub-features:** MSH-001.
- **What it does:** A recognized equation can become a review card that asks the user to recall it, and the card shows the handwriting on the front so it is recognized in context.
- **Rules and edge cases:**
  1. The prompt front is the cropped handwriting image, not a rendered formula.
  2. The back is the equation text plus a link back to the page.
  3. A card created from a low confidence result is marked as needing a check before its first review.
  4. The card joins the same review queue as other prompts and is scheduled by the existing rules.
  5. Editing the card never changes the page strokes.
  6. Deleting the page keeps the card and marks its source as missing.
  7. A card created from a corrected result uses the correction on its back.
- **Data:** prompt rows with a source type `ink` and the image attachment id.
- **API and events:** created through the existing prompt route; event `review.prompt_created` with source ink.
- **UI:** a create card action on the result panel and a source link on the card.
- **Repo placement:** `packages/core/src/ink/prompt-bridge.ts` (new), tests `packages/core/tests/ink-prompt.test.ts` (new).
- **Dependencies:** MSH-002, MSH-004, RPI-005.
- **Acceptance:**
  - [ ] The front is the handwriting image.
  - [ ] A low confidence card is marked for checking.
  - [ ] The card uses the corrected value when present.
  - [ ] Deleting the page keeps the card and marks the source.
- **Test plan:** unit on the card shape, manual create and review, page deletion check.
- **Sources:** our design; prompt scheduling per RPI-005.
- **Baseline:** `[ ]` no ink prompt exists.
- **Arabic and RTL:** an Arabic handwriting front is shown as drawn; the back follows interface direction.

### MSH-006 What we will not claim about recognition

- **Parent / sub-features:** MSH-001.
- **What it does:** The interface never claims accuracy we cannot measure, and it tells the user when a result should be checked.
- **Rules and edge cases:**
  1. No accuracy percentage appears anywhere, per the rule used for document OCR (TLR-005).
  2. Confidence is expressed in three bands and nothing finer.
  3. A result outside the supported notation set is refused with a line naming what is supported, rather than returned wrong.
  4. The supported notation is stated in one short line: basic arithmetic, fractions, powers, roots, simple systems and common functions.
  5. A multi line equation is supported only when the lines are within one selection, and the panel says so when they are not.
  6. Handwriting in Arabic script for math terms is supported only for the terms we list, and the list is shown.
  7. Every limitation is stated in the panel, not only in documentation.
- **Data:** none.
- **API and events:** the recognizer returns `unsupported` as a distinct outcome.
- **UI:** a limitations line in the panel and an unsupported message.
- **Repo placement:** `packages/core/src/ink/notation.ts` (new), tests `packages/core/tests/ink-notation.test.ts` (new).
- **Dependencies:** MSH-001.
- **Acceptance:**
  - [ ] No accuracy number appears.
  - [ ] Only three confidence bands exist.
  - [ ] An unsupported input is refused with the supported set named.
  - [ ] The limitations line is in the panel.
- **Test plan:** unit on the unsupported path, manual review of the panel wording.
- **Sources:** `research/audit-learning-ink.md` (verified); no vendor accuracy figure is adopted.
- **Baseline:** `[ ]` no recognition exists.
- **Arabic and RTL:** the supported set includes Arabic terms only where listed, and the panel names them in Arabic.

### MSH-007 Recognition stays on the device by default

- **Parent / sub-features:** MSH-001.
- **What it does:** Stroke recognition runs locally, and any server side path is a separate consent that names the page and the purpose.
- **Rules and edge cases:**
  1. The default path is local and makes no network request.
  2. When no local model supports the chosen notation, the panel says recognition is unavailable rather than uploading by default.
  3. A server path requires per selection consent that names the purpose and the retention and expires when the panel closes.
  4. A recognition started under consent is recorded with the consent in the row.
  5. Strokes are never used to improve a model without a separate consent that says so.
  6. Turning the server path off deletes any stroke images held from earlier runs.
  7. The consent block appears only when the local path is unavailable.
- **Data:** `ink_recognitions.consent` text, `ink_recognitions.retention_days` integer.
- **API and events:** the endpoint refuses a server run without consent; event `ink.recognition_consent`.
- **UI:** a consent block in the panel, shown only when needed.
- **Repo placement:** `packages/core/src/ink/recognition-consent.ts` (new), tests `packages/core/tests/ink-recognition-consent.test.ts` (new).
- **Dependencies:** MSH-001, TLR-007, PRV-001.
- **Acceptance:**
  - [ ] A local run makes no network request.
  - [ ] No server run without per selection consent.
  - [ ] Consent is recorded in the row.
  - [ ] Turning the path off deletes held images.
- **Test plan:** network inspection during a local run, unit on the consent guard, manual revoke.
- **Sources:** our design; privacy posture per `packages/core/src/permissions/index.ts` (verified).
- **Baseline:** `[ ]` no recognition exists.
- **Arabic and RTL:** the consent text follows interface language.

### MSH-008 Recognition data and retention

- **Parent / sub-features:** MSH-001.
- **What it does:** Recognition results are stored with the page, deleted with it, and included in export only as text when the user asks.
- **Rules and edge cases:**
  1. A recognition row is deleted when its page is deleted and when its strokes are deleted and the user chooses to remove the result.
  2. Recognition rows are included in a full export as text and excluded from a page image export.
  3. The stroke ids are stored so a result can be traced back to the exact strokes.
  4. A result older than the page's last stroke change is marked as possibly stale.
  5. Recognition rows are never shared with a shared page unless the user includes text.
  6. The privacy panel lists ink recognition as stored derived data with the page's retention.
  7. Deleting all recognitions for a page is one action with a count.
- **Data:** reads `ink_recognitions`; `ink_recognitions.stale_at`.
- **API and events:** `DELETE /api/ink/pages/:id/recognitions`; event `ink.recognitions_cleared`.
- **UI:** a recognitions section on the page with a count and a clear action.
- **Repo placement:** `packages/core/src/ink/recognition-data.ts` (new), tests `packages/core/tests/ink-recognition-data.test.ts` (new).
- **Dependencies:** MSH-001, RDX-001, PRV-001.
- **Acceptance:**
  - [ ] Rows are deleted with the page.
  - [ ] A stale result is marked after a stroke change.
  - [ ] Sharing excludes text unless chosen.
  - [ ] Clearing is one action with a count.
- **Test plan:** unit on deletion and staleness, manual clear, export check.
- **Sources:** our design; retention rules per RDX-002.
- **Baseline:** `[ ]` no recognition data exists.
- **Arabic and RTL:** the section follows interface direction.
