# 18.12 Ink interop and import from other tools

**Status:** reachable - `apps/web/src/server/handlers/import/route.ts` exists and the import graph reaches it; `packages/core/tests/notes-markdown-roundtrip.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover getting ink and pages out in formats other tools read, and getting documents in from outside without losing anchors, annotations or the user's own words. The intake policy is deliberately narrow: open formats only, and a format we cannot read is refused with a reason rather than half imported. Research: `research/audit-learning-ink.md` (verified). The Goodnotes, Notability and OneNote inventories are quarantined and are not used as sources here; nothing in this file describes or adopts their behavior.

### INX-001 Ink export to SVG with strokes as paths

- **Parent / sub-features:** INX-000 interop. Children INX-002 PDF export, INX-003 annotation import.
- **What it does:** A page of ink exports as one SVG file whose strokes are real paths, so the drawing opens in a vector editor at any size without pixels.
- **Rules and edge cases:**
  1. Each stroke becomes one path with the stroke width from its stored width and the color from its stored color.
  2. Pressure variation becomes a filled outline path when the stroke has pressure samples, and a constant width path when it does not.
  3. The page size in the SVG is the ink surface size in points, so the drawing lands at its true scale.
  4. A page with no ink exports an empty but valid SVG and the action says the page is empty.
  5. Text on the page is not converted to outlines; it exports as a text element with the page font named, and a note in the file header lists any font that is not a system font.
  6. Strokes are grouped in the order they were drawn and each group carries its stroke id.
  7. The export is deterministic: the same page twice gives byte identical output apart from the timestamp.
  8. Ink that overlaps a highlight is exported in draw order, so the visible result matches the app.
- **Data:** reads stroke rows (id, color, width, points, pressure) and the surface size.
- **API and events:** `exportPageSvg(pageId)` in core; route `GET /api/ink/pages/:id/export.svg`; event `ink.exported` with the format.
- **UI:** an export action on the page menu with format choices SVG, PDF and our archive; the SVG choice states that text stays text.
- **Repo placement:** `packages/core/src/ink/export-svg.ts` (new), `apps/web/src/server/handlers/ink/export/route.ts` (new), tests `packages/core/tests/ink-export-svg.test.ts` (new).
- **Dependencies:** INK-001, IKT-001, IVR-001.
- **Acceptance:**
  - [ ] A stroke with pressure exports as an outline and one without exports as a constant width path.
  - [ ] The SVG page size equals the surface size in points.
  - [ ] Two exports of the same page match apart from the timestamp.
  - [ ] An empty page exports a valid empty SVG with a stated reason.
- **Test plan:** unit on three stroke kinds, visual comparison of an exported fixture page against the app render, manual open in two vector editors.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified: six colors, widths 2, 4 and 8, stroke history and PNG data URL today), `research/audit-learning-ink.md` (verified).
- **Baseline:** `[~]` ink can leave the app only as a PNG data URL today, so it is raster only.
- **Arabic and RTL:** the SVG carries no direction of its own; Arabic text elements keep their own direction and shaping inside the file.

### INX-002 PDF export: flatten or overlay

- **Parent / sub-features:** INX-001.
- **What it does:** A page exports to PDF either with the ink burned into the page or as an overlay layer above the original, and the choice is stated before export.
- **Rules and edge cases:**
  1. Flatten produces one image per page with ink and text rasterized together and is the default because every viewer shows it the same.
  2. Overlay keeps the original page stream and adds ink as a separate content group, so the underlying text stays selectable.
  3. Overlay is offered only for pages that came from a PDF; an ink only page has no overlay choice.
  4. A flattened export states the resolution, and the default is 200 dots per inch (proposal).
  5. Pages with no ink are exported as they are in both modes.
  6. The export keeps the page count and the page order of the document, including pages the user never opened.
  7. A document over 300 pages exports in the background with a progress row and a notification when done.
  8. A failed export leaves no partial file: the temporary file is removed and the user sees the error with the page that failed.
- **Data:** no new fields; the export record keeps format, mode, page count and size.
- **API and events:** `exportPdf(docId, mode)`; route `POST /api/reading/docs/:id/export/pdf`; events `reading.export_started`, `reading.export_ready`, `reading.export_failed`.
- **UI:** a dialog with the two modes, a one line explanation of each, the page range and the resolution; a progress row for long exports.
- **Repo placement:** `packages/core/src/pdf/export.ts` (new), `apps/web/src/server/handlers/reading/export/route.ts` (new), `apps/worker/src/` background job, tests `packages/core/tests/pdf-export.test.ts` (new).
- **Dependencies:** INX-001, PDF-001, ANN-001.
- **Acceptance:**
  - [ ] Flatten produces a file that shows ink in a viewer with no annotation support.
  - [ ] Overlay keeps text selectable in that same viewer.
  - [ ] A 300 page export runs in the background and notifies on completion.
  - [ ] A failed export leaves no partial file.
- **Test plan:** unit on both modes, manual open in two readers with and without annotation support, timing check on a 300 page document.
- **Sources:** `research/audit-learning-ink.md` (verified), our design for the mode choice.
- **Baseline:** `[ ]` no PDF export exists.
- **Arabic and RTL:** overlay keeps the original page direction; flatten renders the page as shown, so Arabic text is already shaped and correct.

### INX-003 Import a PDF that already has annotations

- **Parent / sub-features:** INX-000.
- **What it does:** A PDF carrying highlights and notes from another program opens with those marks shown as a read only layer, so nothing the user did elsewhere disappears on import.
- **Rules and edge cases:**
  1. On import we read the file's own annotation objects and map highlight, underline, strikeout, free text, square and note to our annotation types.
  2. Imported marks are marked as foreign and are not editable, because editing them would break the mapping back to the file.
  3. A foreign highlight can be converted to an own highlight with one action; the foreign mark is hidden afterwards.
  4. An annotation type we cannot map is kept as a note anchored to its page and rectangle, with the type named in its text.
  5. A file with no annotations imports with no layer and no message.
  6. A damaged annotation object is skipped and counted in the import report, and the rest of the file still imports.
  7. The layer can be hidden per document and the setting is remembered.
  8. Imported marks never appear in the review queue or in highlight resurfacing until converted.
- **Data:** `annotations.origin` text (`own`, `foreign`), `annotations.foreign_kind`, `annotations.source_page_rect` JSON, migration `042` (placeholder).
- **API and events:** `importPdfAnnotations(docId)` at import time; event `reading.foreign_annotations` with counts by kind.
- **UI:** a banner on the document with the count and a hide action; each foreign mark shows a small label on tap and the convert action.
- **Repo placement:** `packages/core/src/pdf/annotations-import.ts` (new), import path in `packages/core/src/ingest.ts`, tests `packages/core/tests/pdf-annotations-import.test.ts` (new).
- **Dependencies:** PDF-001, ANN-001, INX-007.
- **Acceptance:**
  - [ ] Six mapped types import and appear in the right place.
  - [ ] An unmapped type becomes a note with its type named.
  - [ ] A damaged object is skipped and reported.
  - [ ] Foreign marks stay out of the review queue.
- **Test plan:** unit with a fixture PDF holding each type plus one damaged object, visual check of mark placement, manual hide and convert.
- **Sources:** our design; the PDF annotation object model is public (verified by the fixture we build in IVR-001).
- **Baseline:** `[ ]` no annotation import exists.
- **Arabic and RTL:** free text imported from an RTL page keeps its own alignment; a rect is stored in page coordinates and never mirrored.

### INX-004 Format intake policy and what is refused

- **Parent / sub-features:** INX-000.
- **What it does:** Import accepts a named list of open formats, and anything else is refused up front with the reason, instead of producing an empty or broken document.
- **Rules and edge cases:**
  1. Accepted document formats are PDF, EPUB, Markdown, plain text and HTML.
  2. Accepted image formats are PNG, JPEG, WebP and HEIC, the last converted on device before upload.
  3. Accepted ink interchange is SVG for read only display and our own archive for round trip.
  4. A proprietary note application archive is refused with a plain message that we cannot read its format and a suggestion to export to PDF first.
  5. A file whose extension is accepted but whose bytes do not match is refused as damaged, and the sniffed type is named.
  6. A file over the size cap is refused before upload when the browser can tell, and by the server otherwise.
  7. A password protected PDF is refused with a message that it must be unlocked first; we never ask for the document password.
  8. Refusals are recorded in the import report so a batch import shows exactly which files were refused and why.
- **Data:** `import_batches` (id, started at, file count, accepted, refused), `import_files` (batch id, name, sniffed type, outcome, reason), migration `042` (placeholder).
- **API and events:** `POST /api/import` accepts multipart files; events `import.started`, `import.file_refused`.
- **UI:** a drop zone listing accepted formats, and a per file row with outcome and reason after the batch.
- **Repo placement:** `packages/core/src/import/policy.ts` (new), `apps/web/src/server/handlers/import/route.ts` (new), tests `packages/core/tests/import-policy.test.ts` (new).
- **Dependencies:** PDF-001, RDG-001, INX-005.
- **Acceptance:**
  - [ ] Each accepted format imports.
  - [ ] A proprietary archive is refused with the stated message and no document is created.
  - [ ] A mismatched extension is refused as damaged with the sniffed type named.
  - [ ] A locked PDF is refused without asking for a password.
- **Test plan:** unit on the policy table, handler test with nine fixture files, manual batch import of a mixed folder.
- **Sources:** our design; format list follows what `packages/core/src/ingest.ts` and the reader already handle (verified).
- **Baseline:** `[~]` EPUB and HTML extraction exist, there is no import surface or policy.
- **Arabic and RTL:** filenames in Arabic are stored and displayed as given; the report follows interface direction.

### INX-005 Markdown folder import with links and attachments

- **Parent / sub-features:** INX-004.
- **What it does:** A folder of Markdown notes imports as documents, with internal links rewritten to our documents and attachments moved alongside, so a vault moves in without broken references.
- **Rules and edge cases:**
  1. Every `.md` file becomes one document, and its first heading becomes the title, falling back to the filename.
  2. A relative link to another file in the folder becomes a link to the imported document once that file is imported.
  3. A link to a file outside the folder is kept as text and counted as one unresolved link in the report.
  4. An embedded image or attachment under the size cap is copied in; over the cap it is kept as a link and counted.
  5. Front matter is parsed for tags and dates and kept verbatim in the document header, never dropped.
  6. A duplicate filename in two folders imports both, with the folder path shown in the title when they collide.
  7. Re-importing the same folder updates the existing documents by path instead of creating copies (INX-007).
  8. Wiki style links are resolved by filename, and an ambiguous match is left as text with a warning in the report.
- **Data:** `documents.source_path` text, `documents.source_batch_id`, links table extension for internal targets.
- **API and events:** `POST /api/import/markdown` with a zip or a folder upload; event `import.link_unresolved`.
- **UI:** the import dialog shows a progress count and, at the end, unresolved links and skipped files; each imported document shows its source path.
- **Repo placement:** `packages/core/src/import/markdown.ts` (new), tests `packages/core/tests/import-markdown.test.ts` (new).
- **Dependencies:** INX-004, INX-007, RDG-001.
- **Acceptance:**
  - [ ] Internal links resolve between imported documents.
  - [ ] An unresolved link is kept as text and reported.
  - [ ] Front matter survives verbatim.
  - [ ] Two files with the same name both import and are distinguishable.
- **Test plan:** unit with a twelve file fixture folder including nested folders and images, manual import of the same folder twice, check of link targets.
- **Sources:** `research/obsidian-inventory-18-uri-cli.md` (verified, for link syntax), our design.
- **Baseline:** `[ ]` no folder import exists.
- **Arabic and RTL:** Arabic filenames and Arabic link targets resolve by exact string; the reader applies direction per paragraph.

### INX-006 Scanned pages and photos as ink backgrounds

- **Parent / sub-features:** INX-004.
- **What it does:** A photo or a scan becomes a page the user can write on, with the image as the background at full resolution and ink stored separately above it.
- **Rules and edge cases:**
  1. An imported image creates one page per image, sized to the image aspect ratio at 72 points per inch (proposal) for the page grid.
  2. The background is stored once and referenced by the page, so ink is never flattened into it.
  3. A page can hold at most one background; a second import onto the same page asks whether to replace it.
  4. A very large image is downscaled for display but kept at original size for export.
  5. A rotated photo keeps its rotation as page metadata, and ink coordinates are stored in unrotated page space.
  6. Cropping a background does not move existing ink; the ink keeps its page coordinates and the crop is recorded.
  7. A background can be removed, leaving the ink on a blank page, with an undo.
  8. The page background is never included in text extraction or OCR unless the user runs OCR on that page.
- **Data:** `ink_pages.background_attachment_id`, `ink_pages.background_rotation` integer, `ink_pages.background_crop` JSON, migration `042` (placeholder).
- **API and events:** `POST /api/ink/pages` with an image; event `ink.background_set`.
- **UI:** page creation from camera or file, a rotate and crop action, and a remove background action with undo.
- **Repo placement:** `packages/core/src/ink/background.ts` (new), `apps/web/src/ui/InkPad.tsx` (extend to draw a background layer), tests `packages/core/tests/ink-background.test.ts` (new).
- **Dependencies:** INK-001, IKT-001, INX-001.
- **Acceptance:**
  - [ ] Ink is stored separately from the background.
  - [ ] A rotated background keeps ink in the right place.
  - [ ] Removing the background keeps the ink and can be undone.
- **Test plan:** unit on rotation and crop coordinates, visual check of ink over a rotated scan, manual import of a phone photo.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified, no background layer today), `research/audit-learning-ink.md` (verified).
- **Baseline:** `[ ]` the ink pad has no background layer.
- **Arabic and RTL:** a scanned Arabic page is displayed as scanned; page chrome follows interface direction.

### INX-007 Import idempotency, duplicates and re-import

- **Parent / sub-features:** INX-004.
- **What it does:** Importing the same file or folder twice updates what came from it the first time, instead of doubling the library.
- **Rules and edge cases:**
  1. Each imported document records its batch and its source path, and a file's content hash is stored at import.
  2. Re-importing a file with the same hash and path is a no-op and says so.
  3. Re-importing with a changed hash updates the document and keeps the previous version as a revision.
  4. A file that matches an existing document by hash but not by path is reported as a likely duplicate with a link to the existing document, and the user chooses.
  5. Annotations anchored in an updated document are re-anchored per ANN-006, and any that cannot be re-anchored are listed in the report.
  6. A document deleted by the user is not resurrected by a re-import; the report says it was skipped as deleted.
  7. A batch can be undone within 24 hours, removing only documents it created and leaving edited ones with a warning.
  8. Concurrent imports of the same path are serialized by a lock on the path key.
- **Data:** `documents.content_hash`, `documents.source_path`, `documents.source_batch_id`, `import_batches.undone_at`, migration `042` (placeholder).
- **API and events:** `POST /api/import` with `mode` (`add`, `update`); events `import.duplicate`, `import.updated`, `import.undone`.
- **UI:** a duplicate dialog with open existing and import anyway; a batch history with the undo action while it is available.
- **Repo placement:** `packages/core/src/import/idempotency.ts` (new), tests `packages/core/tests/import-idempotency.test.ts` (new).
- **Dependencies:** INX-004, INX-005, ANN-006.
- **Acceptance:**
  - [ ] Same hash and path is a no-op with a message.
  - [ ] Changed hash updates and keeps a revision.
  - [ ] A deleted document is not resurrected.
  - [ ] Undo within 24 hours removes only created documents.
- **Test plan:** unit on the four outcomes, handler test with a concurrent double import, manual re-import and undo.
- **Sources:** our design; follows the natural key model in `packages/db/src/sync.ts` (verified).
- **Baseline:** `[ ]` no import exists.
- **Arabic and RTL:** path keys compare exactly, so Arabic and Latin paths never collide by normalization; the dialog follows interface direction.

### INX-008 Import report, and removing an imported source

- **Parent / sub-features:** INX-004.
- **What it does:** After a batch the user sees what came in, what was refused and what needs attention, and can remove everything one source brought in without hunting for it.
- **Rules and edge cases:**
  1. The report counts imported, updated, skipped, refused and duplicates, and lists each refused file with its reason.
  2. Unresolved links and unanchored annotations appear as attention items with a jump to the document.
  3. The report is stored with the batch and can be reopened from the batch history.
  4. Removing a source lists exactly what will be deleted, with counts by kind, before it happens.
  5. Removing a source deletes documents it created, keeps documents the user edited and says which were kept.
  6. Annotations the user converted from foreign to own count as edits and are kept.
  7. Removing a source is available for 30 days after the batch, then the batch record is kept but removal is refused with the reason.
  8. Removal never touches documents that came from a different source.
- **Data:** reads `import_batches`, `import_files`, `documents.source_batch_id`; `import_batches.removed_at`.
- **API and events:** `GET /api/import/batches/:id`, `POST /api/import/batches/:id/remove`; event `import.source_removed`.
- **UI:** a report page with a summary line, grouped lists and a remove source action behind a confirmation that names the counts.
- **Repo placement:** `apps/web/app/import/` (new route), `apps/web/src/components/import/ImportReport.tsx` (new), tests `apps/web/tests/import-report.test.ts` (new).
- **Dependencies:** INX-004, INX-007.
- **Acceptance:**
  - [ ] The report counts match the batch files one for one.
  - [ ] Removal previews counts by kind before it runs.
  - [ ] Edited documents are kept and named.
  - [ ] Removal is refused after 30 days with the reason shown.
- **Test plan:** UI test with a mixed batch, manual remove and verify, check that a second source is untouched.
- **Sources:** our design.
- **Baseline:** `[ ]` no import surface exists.
- **Arabic and RTL:** the report follows interface direction and lists Arabic filenames as given, without transliteration.
