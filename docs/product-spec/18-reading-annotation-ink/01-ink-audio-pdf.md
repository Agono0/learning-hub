# 18. Reading, annotation, ink and PDF

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research (Goodnotes file is QUARANTINED, no credit): `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md`, `../research/notability-inventory-01-ink-audio-math.md`, `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only, nothing run). No source-code license is claimed for those products. Today the repo has one ink component, `apps/web/src/ui/InkPad.tsx`, which stores a PNG data URL and is used by `apps/web/app/review/page.tsx`. No PDF annotation, handwriting recognition or audio anchoring exists.

### INK-001 Stroke model: vector strokes instead of a flat image

- **Parent / sub-features:** INK-000 ink. Children: INK-002 pen presets, INK-003 shapes.
- **What it does:** Handwriting is stored as strokes (points with pressure and time), not only as a PNG. Strokes can be erased, selected, moved and exported.
- **Rules and edge cases:**
  1. A stroke stores points, pressure when available, pen id, color, width and a timestamp.
  2. Pointer events from touch, mouse and stylus are all accepted. Palm rejection is a setting.
  3. Undo and redo work per stroke.
  4. Stroke data is capped per page (a limit is a product decision, `unknown`) and the user sees a message at the cap.
  5. A page can still export as PNG for places that need an image.
- **Data:** `ink_pages` and `ink_strokes` tables or a JSON column on the owning item (`unknown`: a JSON column avoids a migration for notes, decide in a record). Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** `PUT /api/ink/:ownerType/:ownerId` with stroke batches. Event: ink.page.saved.
- **UI:** Canvas with pen, eraser, color and width controls, undo and redo.
- **Repo placement:** Extend `apps/web/src/ui/InkPad.tsx` (existing, used by `apps/web/app/review/page.tsx`), new `packages/core/src/ink/model.ts` (`new`), tests `packages/core/tests/ink.test.ts` (`new`).
- **Dependencies:** A11-001, area 12 sync.
- **Acceptance:**
  - [ ] Stroke undo removes exactly the last stroke.
  - [ ] A saved page reloads with identical stroke count and order.
  - [ ] Pressure is stored when the device sends it and absent otherwise.
  - [ ] Export to PNG still works.
- **Test plan:** Unit tests on the model; e2e with synthetic pointer events.
- **Sources:** Pen and ink-response parameters, see `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` (QUARANTINED, no credit, behavior ideas only, support pages, no app tested, terms https://www.goodnotes.com/terms-and-conditions, no source-code license claimed). Parameters are vendor facts (tip sharpness, pressure minimum), our model is a design.
- **Baseline:** [~] `InkPad.tsx` has stroke history undo, pen widths and PNG export, and stores a data URL. Vector storage is [ ].
- **Arabic and RTL:** Pen tool works in any direction. UI labels from the catalog. Check that the toolbar mirrors, the canvas does not.

### INK-002 Pen presets and ink response

- **Parent / sub-features:** INK-001.
- **What it does:** Users keep named pen presets: pattern (solid, dashed, dotted), thickness, color slots they can reorder, and optional pressure sensitivity and tip sharpness.
- **Rules and edge cases:**
  1. Presets are per user and sync.
  2. Color slots can be reordered by drag.
  3. Pressure sensitivity has a minimum value that reduces but never removes it.
  4. A preset that needs a hardware feature shows as limited on devices without it, never as an error.
  5. Highlighter is a separate tool with its own opacity and does not hide text below.
- **Data:** `ink_presets` (`new`) or JSON in `user_settings`. Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** `GET/PUT /api/ink/presets`.
- **UI:** Preset strip with edit sheet.
- **Repo placement:** `packages/core/src/ink/presets.ts` (`new`), `InkPad.tsx` has six colors and three widths today (verified), which become the default preset.
- **Dependencies:** INK-001.
- **Acceptance:**
  - [ ] Default preset reproduces today's six colors and three widths.
  - [ ] Reordering colors persists across reload.
  - [ ] A dashed pattern renders as dashed in export.
- **Test plan:** Unit and visual tests.
- **Sources:** Pen presets in `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` (QUARANTINED, no credit, behavior ideas only, support pages, no app tested, terms https://www.goodnotes.com/terms-and-conditions, no source-code license claimed).
- **Baseline:** [~] fixed colors and widths exist in `InkPad.tsx`; presets are [ ].
- **Arabic and RTL:** Color names are localized, swatches use a label plus a shape, never color alone.

### INK-003 Shape recognition on hold, shapes and connectors

- **Parent / sub-features:** INK-001.
- **What it does:** Drawing a rough line, oval or polygon and holding at the end turns it into a clean shape. Shapes have fill, stroke, corner style, and connectors that stay attached when shapes move.
- **Rules and edge cases:**
  1. Draw-and-hold is a setting and off by default.
  2. Handles: corner scale, side resize, rotate.
  3. A connector attaches to a shape's edge point and follows it on move and resize.
  4. Shapes convert back to strokes with one undo.
  5. Recognition failure leaves the stroke untouched.
- **Data:** Shape objects `ink_shapes` (`new`): type, bounds, stroke, fill, corner, connectors. Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** Same endpoint as INK-001.
- **UI:** Shape handles, connector handles, setting toggle.
- **Repo placement:** `packages/core/src/ink/shapes.ts` (`new`). The canvas, mindmap and graph pages already draw nodes (`apps/web/app/canvas`, `mindmap`, `graph`), `unknown` whether shared code exists.
- **Dependencies:** INK-001, area 05 canvas.
- **Acceptance:**
  - [ ] A held rough oval becomes an oval within a set tolerance, tested on fixed stroke fixtures.
  - [ ] Moving a shape moves its attached connector ends.
  - [ ] Undo restores the original stroke.
- **Test plan:** Fixture-based recognizer tests; manual with a stylus.
- **Sources:** Draw and Hold, Shape Tool and connectors, see `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` (QUARANTINED, no credit, behavior ideas only, support pages, no app tested, terms https://www.goodnotes.com/terms-and-conditions, no source-code license claimed). Some options there are phased by version, so they are not a stable contract.
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Shapes are language neutral. Connector label text follows `dir=auto`.

### INK-004 Handwriting search and text conversion

- **Parent / sub-features:** INK-000.
- **What it does:** Handwriting can be searched and converted to text. Recognition language is chosen per notebook. Converted text keeps the original strokes recoverable.
- **Rules and edge cases:**
  1. Recognition runs on device by default. Server recognition needs an explicit setting and a disclosure (not approved, a product decision).
  2. Languages are listed with a visible support state. A language missing from an observed vendor list does not prove that RTL is unsupported, so we test our own engine with Arabic samples before claiming anything.
  3. Conversion is reversible: strokes are kept until the user deletes them.
  4. Search results link to the page and highlight the region.
  5. Index entries are rebuilt when strokes change.
- **Data:** `ink_text_index` (`new`): pageId, text, bounds, language. Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** `POST /api/ink/:id/recognize` (only when the server option is on).
- **UI:** Convert button, language picker, search highlight.
- **Repo placement:** `packages/core/src/ink/recognition.ts` (`new`). Search handlers in `apps/web/src/server/handlers` (`unknown` list), `packages/core/src/tasks/search.ts` pattern for indexing.
- **Dependencies:** INK-001, I18N-007.
- **Acceptance:**
  - [ ] Search finds a recognized word on the right page.
  - [ ] Converted text and original strokes both exist after conversion.
  - [ ] With the server option off, no stroke data leaves the device (network test).
- **Test plan:** Unit tests with a fake recognizer; network capture test; manual Arabic and English samples.
- **Sources:** Handwriting search and conversion, see `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` (QUARANTINED, no credit, behavior ideas only, support pages, no app tested, terms https://www.goodnotes.com/terms-and-conditions, no source-code license claimed) (an Apple recognition list is observed there, that does not decide Arabic or RTL support).
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** This entry is where Arabic handwriting is tested. Result is unknown until a trial is run and recorded.

### INK-005 Audio recording anchored to notes

- **Parent / sub-features:** INK-000. Related: audio features.
- **What it does:** A recording can be attached to a page. Strokes and text get timestamps, so tapping a stroke jumps to that moment and playback highlights what was written then.
- **Rules and edge cases:**
  1. Recording needs microphone permission, with a clear prompt.
  2. Anchors are stored as offsets from the recording start.
  3. Deleting the recording leaves notes intact.
  4. Storage size is shown. Long recordings are chunked for upload.
  5. Transcription is an option, off by default. Server transcription needs disclosure and consent.
- **Data:** `audio_anchors` (`new`): recordingId, strokeId, offsetMs. Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** Recording upload endpoint (`unknown`: reuse existing audio handlers under `apps/web/app/audio-commute`?).
- **UI:** Record button, timeline with stroke markers, tap to seek.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (existing), `apps/web/src/platform/permissions.ts` (existing), new `packages/core/src/ink/anchors.ts` (`new`).
- **Dependencies:** INK-001, A11-003 captions and transcripts.
- **Acceptance:**
  - [ ] Tapping a stroke seeks to its offset.
  - [ ] Deleting a recording does not delete strokes.
  - [ ] Without microphone permission, a clear state appears and nothing records.
- **Test plan:** Unit tests on anchors; manual device test.
- **Sources:** Audio anchoring in the Notability research, see `../research/notability-inventory-01-ink-audio-math.md` (docs only, Arabic and Hebrew appear in the transcription list, not in handwriting recognition). Overlap with `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` (QUARANTINED, no credit, behavior ideas only, support pages, no app tested, terms https://www.goodnotes.com/terms-and-conditions, no source-code license claimed) earns no extra credit.
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Transcription language is a per-recording choice. Arabic support is not assumed.

### INK-006 PDF import and annotation with an honest export

- **Parent / sub-features:** INK-000.
- **What it does:** Users import a PDF, annotate it, and export either editable or flattened. The export dialog says what each choice keeps.
- **Rules and edge cases:**
  1. Editable keeps outlines and links and keeps annotations selectable in other viewers, but handwriting is not searchable. Flattened bakes annotations in. The dialog says this in plain words.
  2. A round trip to other viewers is not assumed to work, we test it with named viewers and record results.
  3. Import has a size limit, shown before upload.
  4. Imported Word and slide files may change layout, the user is warned.
  5. Exporting does not overwrite the source file unless the user picks that.
- **Data:** `pdf_documents`, `pdf_annotations` (`new`). Migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** `POST /api/pdf/import`, `POST /api/pdf/:id/export?mode=editable|flattened`.
- **UI:** Import sheet, annotate view, export dialog with the tradeoff table.
- **Repo placement:** `packages/core/src/pdf/` (`new`). Existing import and export code in `packages/core/src/share*/` and `packages/db/src/backup.ts`, `unknown` PDF handling. The existing limits file `packages/core/src/limits.ts` has `MAX_ROW_LIMIT`.
- **Dependencies:** INK-001, area 15 export.
- **Acceptance:**
  - [ ] Flattened export shows annotations in two named viewers.
  - [ ] Editable export keeps links and outlines in a checked sample.
  - [ ] The import size limit is enforced before upload with a clear message.
- **Test plan:** Fixture PDFs; viewer checks recorded in a table.
- **Sources:** Import and export tradeoffs, see `../research/quarantine/goodnotes-inventory-01-ink-ocr-audio-pdf.md` (QUARANTINED, no credit, behavior ideas only, support pages, no app tested, terms https://www.goodnotes.com/terms-and-conditions, no source-code license claimed). Vendor size limits are not adopted.
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Check an Arabic PDF with RTL text for selection order and annotation placement. Result unknown until tested.
