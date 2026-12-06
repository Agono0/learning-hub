# 18.2 PDF reader

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/pdf/document.ts` exists and the import graph reaches it; `packages/core/tests/reading-extractor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. No PDF renderer exists in the repo today. Research: `../research/onenote-inventory-01-ink-audio-search-ocr.md` and `../research/notability-inventory-01-ink-audio-math.md` (docs only, nothing run). Every rendering number is a proposal, not a measured result.

### PDF-001 Open, render and navigate a PDF

- **Parent / sub-features:** PDF-000. Children PDF-002 text layer, PDF-003 thumbnails, PDF-004 outline.
- **What it does:** A PDF opens in the reader with continuous scrolling, a page indicator, zoom, and a remembered position per document.
- **Rules and edge cases:**
  1. Rendering is progressive: the visible page renders first, neighbours render after idle.
  2. Zoom steps are fit width, fit page, 50, 75, 100, 125, 150, 200 percent, and pinch.
  3. The position is stored as page number plus a fraction of the page height, so it survives a zoom change.
  4. A password protected PDF asks for the password once per session and never stores it.
  5. A corrupt page renders a placeholder with the page number and the file stays open.
  6. A PDF over 200 MB opens with a warning and a page count before rendering.
- **Data:** `documents(id, kind, path, page_count, title, added_at)` and `reading_positions(document_id, page, fraction, updated_at)` in migration `040` (placeholder).
- **API and events:** `GET /api/documents/:id`, `PUT /api/documents/:id/position`; event `pdf.opened`.
- **UI:** reader with a toolbar (zoom, page field, outline, search), a page canvas and a thumbnail rail.
- **Repo placement:** `apps/web/src/components/PdfReader.tsx` (new), core `packages/core/src/pdf/document.ts` (new), page `apps/web/app/library/[id]/page.tsx` (new), tests `apps/web/tests/pdf-open.test.ts` (new).
- **Dependencies:** PDF-002, area 15 import.
- **Acceptance:**
  - [ ] A 100 page PDF opens with the first page rendered first.
  - [ ] The position survives a zoom change and a reload.
  - [ ] A password prompt appears once per session.
  - [ ] A corrupt page shows a placeholder.
- **Test plan:** fixture PDFs of 3 sizes, e2e open and navigate, manual with a protected file.
- **Sources:** our design; the reader is new work, no vendor behavior adopted.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/[id]/page.tsx`, `apps/web/src/server/handlers/reader/documents/[id]/position/route.ts`, `apps/web/src/ui/ReadingSourceView.tsx`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no PDF reader exists.
- **Arabic and RTL:** an RTL document opens with the page fitting the width; the toolbar mirrors and the page number uses locale digits.

### PDF-002 Text layer extraction for search and selection

- **Parent / sub-features:** PDF-001.
- **What it does:** Text is extracted from the PDF text layer so the user can select, search and highlight, and a page without a text layer is marked as image only.
- **Rules and edge cases:**
  1. Extraction runs in a worker and stores per page text with word boxes.
  2. A page with no text layer is flagged; the reader offers OCR from area 17 on that page.
  3. Selection across lines and columns follows reading order, and a two-column page uses column detection.
  4. Arabic text extracts in logical order and the reader shows it right to left even when the PDF stores presentation forms.
  5. A ligature-heavy font that extracts as garbage is flagged per page with a low confidence marker.
- **Data:** `pdf_pages(document_id, page, text, boxes_json, has_text)` in migration `040` (placeholder).
- **API and events:** `GET /api/documents/:id/pages/:page/text`; event `pdf.text.extracted`.
- **UI:** selection overlay with a highlight action and a copy action.
- **Repo placement:** `packages/core/src/pdf/text.ts` (new), tests `packages/core/tests/pdf-text.test.ts` (new).
- **Dependencies:** PDF-001, OCR-001.
- **Acceptance:**
  - [ ] Text extracts with word boxes for a digital PDF.
  - [ ] A scanned page is flagged and offers OCR.
  - [ ] Two-column selection follows reading order.
  - [ ] Arabic extraction is in logical order.
- **Test plan:** fixtures for digital, scanned and Arabic PDFs, unit on column detection, manual selection.
- **Sources:** our design; Arabic extraction order is a requirement, quality is `[unverified]` until fixtures run.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/reader/documents/[id]/pages/route.ts`, `packages/core/src/pdf/text.ts`, `packages/db/src/migrations/390-pdf-pages.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no text extraction exists.
- **Arabic and RTL:** this entry is the Arabic PDF extraction rule.

### PDF-003 Thumbnails and page overview

- **Parent / sub-features:** PDF-001.
- **What it does:** A thumbnail rail and a page overview grid let the user jump between pages, and thumbnails render lazily with a bounded cache.
- **Rules and edge cases:**
  1. Thumbnails render at 120 px wide and are cached by page and zoom bucket.
  2. The rail shows the current page and scrolls to keep it visible.
  3. The overview grid shows page numbers and supports jump by typing a number.
  4. A thumbnail cache is cleared when the document closes.
  5. A 1,000 page document renders thumbnails only for the visible range plus 20.
- **Data:** thumbnail cache in memory and in the local cache directory.
- **API and events:** none.
- **UI:** rail and overview grid with a page number field.
- **Repo placement:** `apps/web/src/components/PdfThumbnails.tsx` (new), tests `apps/web/tests/pdf-thumbnails.test.ts` (new).
- **Dependencies:** PDF-001, PRF-006.
- **Acceptance:**
  - [ ] Thumbnails render only for the visible range plus 20.
  - [ ] The rail follows the current page.
  - [ ] Typing a page number jumps.
  - [ ] The cache clears on close.
- **Test plan:** e2e with a 1,000 page fixture, memory check, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no thumbnails exist.
- **Arabic and RTL:** the rail sits on the reading start side and mirrors; page numbers use locale digits.

### PDF-004 Outline, bookmarks and named destinations

- **Parent / sub-features:** PDF-001.
- **What it does:** The PDF outline is shown as a tree, named destinations resolve, and the user can add their own bookmarks on top of the document outline.
- **Rules and edge cases:**
  1. The document outline is read only and shown above user bookmarks.
  2. A user bookmark stores page and fraction, with an optional label.
  3. A bookmark with a label is searchable from the command palette.
  4. A broken destination shows the page title and disables the jump.
  5. Outline depth over 4 levels is flattened with a note.
- **Data:** `pdf_bookmarks(document_id, page, fraction, label, created_at)`.
- **API and events:** `POST /api/documents/:id/bookmarks`.
- **UI:** outline panel with two sections, document and mine.
- **Repo placement:** `packages/core/src/pdf/outline.ts` (new), tests `packages/core/tests/pdf-outline.test.ts` (new).
- **Dependencies:** PDF-001.
- **Acceptance:**
  - [ ] The document outline renders as a tree.
  - [ ] A user bookmark jumps to the stored position.
  - [ ] A labeled bookmark is searchable.
  - [ ] A broken destination is disabled with a reason.
- **Test plan:** fixtures with and without an outline, manual bookmark flow.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/hub/handlers-registry.ts`, `apps/web/src/server/handlers/reader/documents/[id]/bookmarks/route.ts`, `apps/web/src/server/handlers/reader/documents/[id]/outline/route.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no outline exists.
- **Arabic and RTL:** outline labels follow their own direction, and the panel mirrors.

### PDF-005 Search inside a document with match navigation

- **Parent / sub-features:** PDF-002.
- **What it does:** Search finds text in the open document, highlights matches, and moves between them with next and previous without losing the position.
- **Rules and edge cases:**
  1. Search runs over the extracted text index and returns page and word box for each match.
  2. Matches are highlighted on the page and counted in the toolbar.
  3. Arabic search matches with and without diacritics and with alef variants, per the area 13 search rules.
  4. A search that finds nothing states the searched page count.
  5. Search is debounced at 200 ms and cancels the previous run.
- **Data:** per page text from PDF-002.
- **API and events:** client side over the local index.
- **UI:** search field in the toolbar, match count, next and previous.
- **Repo placement:** `packages/core/src/pdf/search.ts` (new), tests `packages/core/tests/pdf-search.test.ts` (new).
- **Dependencies:** PDF-002.
- **Acceptance:**
  - [ ] Matches are highlighted and counted.
  - [ ] Next and previous keep the position.
  - [ ] Arabic matches ignore diacritics.
  - [ ] An empty result names the page count.
- **Test plan:** unit on the matcher, e2e search on a 100 page fixture, manual with an Arabic PDF.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/reader/documents/[id]/pages/route.ts`, `packages/core/src/pdf/search.ts`, `packages/db/src/migrations/390-pdf-pages.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no search exists.
- **Arabic and RTL:** Arabic search normalization follows the shared search rules, not a private implementation.

### PDF-006 Page rotation, crop and split view

- **Parent / sub-features:** PDF-001.
- **What it does:** A user can rotate a page view without changing the file, crop the visible area for reading, and open two pages side by side.
- **Rules and edge cases:**
  1. Rotation is a view setting per page, stored with the position, and never writes to the PDF.
  2. Crop is a view setting with a reset.
  3. Split view shows two pages side by side on wide screens and stacked on phones.
  4. Annotation coordinates follow the rotation, so a highlight stays on its words.
  5. An export never includes view rotation or crop unless the user chooses "flatten view".
- **Data:** `reading_views(document_id, page, rotation, crop_json)`.
- **API and events:** none.
- **UI:** view menu with rotate, crop and split.
- **Repo placement:** `packages/core/src/pdf/view.ts` (new), tests `packages/core/tests/pdf-view.test.ts` (new).
- **Dependencies:** PDF-001, ANN-001.
- **Acceptance:**
  - [ ] Rotation does not modify the file.
  - [ ] A highlight stays on its words after rotation.
  - [ ] Split view stacks on a phone.
  - [ ] Export excludes view settings by default.
- **Test plan:** visual test at 4 rotations, e2e annotation after rotation, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no view settings exist.
- **Arabic and RTL:** a right-to-left document may set split view to show the right page first; the default follows the document language.

### PDF-007 Annotation layer on a PDF page

- **Parent / sub-features:** PDF-001, ANN-001, INK-007.
- **What it does:** Highlights, notes, ink and shapes sit on a PDF page in a separate layer that can be shown, hidden or flattened on export.
- **Rules and edge cases:**
  1. The annotation layer is stored in our own format, not as PDF annotation objects, so the file stays unchanged.
  2. Export with annotations produces a new PDF with the layer flattened as an optional content group where the writer supports it.
  3. Hiding the layer hides ink and highlights together, not one at a time.
  4. An annotation on a page that later changes in a new file version is marked orphaned.
  5. A page with 500 annotations still opens in under 2 seconds (proposal).
- **Data:** annotations keyed by document id, page and coordinates.
- **API and events:** `GET/POST /api/documents/:id/annotations`.
- **UI:** layer toggle in the toolbar and an annotation list panel.
- **Repo placement:** `packages/core/src/pdf/annotations.ts` (new), tests `packages/core/tests/pdf-annotations.test.ts` (new).
- **Dependencies:** ANN-001, INK-007.
- **Acceptance:**
  - [ ] The source PDF is never modified in place.
  - [ ] Export flattens the layer.
  - [ ] Hiding hides ink and highlights together.
  - [ ] A changed file marks annotations orphaned.
- **Test plan:** byte comparison of the source file before and after, export test, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no PDF annotation exists.
- **Arabic and RTL:** annotation notes follow content direction; coordinates are page based and direction free.

### PDF-008 Print, share and open in another app

- **Parent / sub-features:** PDF-001, DSK-007.
- **What it does:** A PDF opens in the system viewer, prints, and shares to another app, with the choice of including annotations.
- **Rules and edge cases:**
  1. "Open in" passes the original file unless annotations are included, then it passes the exported copy.
  2. Printing offers page range, scale and annotations.
  3. Sharing a password protected file never includes the password in the share text.
  4. A shared copy over 50 MB warns with the size.
  5. The original file is never deleted by these actions.
- **Data:** none.
- **API and events:** native open and print commands (new).
- **UI:** toolbar menu with open in, print, share.
- **Repo placement:** native `apps/native/src-tauri/src/open.rs` (new), tests `apps/web/tests/pdf-share.test.ts` (new).
- **Dependencies:** PDF-001, DSK-006.
- **Acceptance:**
  - [ ] Open in passes the original by default.
  - [ ] Printing offers a page range.
  - [ ] A password never appears in share text.
  - [ ] The original file is kept.
- **Test plan:** manual on three platforms, unit on the export choice.
- **Sources:** our design.
- **Baseline:** `[ ]` no PDF share path exists.
- **Arabic and RTL:** the print layout follows the document language.

### PDF-009 Large file handling and range loading

- **Parent / sub-features:** PDF-001, PRF-004.
- **What it does:** A large PDF loads page by page over range requests when the file is remote, and from disk when local, so opening does not download the whole file first.
- **Rules and edge cases:**
  1. The reader fetches the trailer and page tree first, then ranges per page.
  2. A server without range support falls back to a full download with a progress line.
  3. A 500 MB file opens within 3 seconds to the first page on a 20 Mbps link (proposal).
  4. A download in progress survives a navigation away and resumes on return.
  5. A partial download is cached and reused.
- **Data:** cache entries keyed by file hash and range.
- **API and events:** range requests against the file route.
- **UI:** progress line in the toolbar for the fallback path.
- **Repo placement:** `packages/core/src/pdf/loader.ts` (new), tests `packages/core/tests/pdf-loader.test.ts` (new).
- **Dependencies:** PDF-001, area 12 cache.
- **Acceptance:**
  - [ ] A remote PDF loads page ranges, not the whole file.
  - [ ] A server without ranges falls back with progress.
  - [ ] A download resumes on return.
  - [ ] Cached ranges are reused.
- **Test plan:** local server test with and without ranges, manual on a slow link.
- **Sources:** our design.
- **Baseline:** `[ ]` no loader exists.
- **Arabic and RTL:** no direction-specific behavior.

### PDF-010 Two documents side by side and linking between them

- **Parent / sub-features:** PDF-001, area 05.
- **What it does:** Two PDFs open side by side with synced scrolling optional, and a selection in one can be linked to a position in the other.
- **Rules and edge cases:**
  1. Synced scrolling matches by page fraction, not page number.
  2. A link from a quote in one document to a position in the other stores both anchors.
  3. The link appears in both documents as a cross reference.
  4. Only two documents open in the split view.
  5. A closed document keeps its links; a deleted one marks links broken.
- **Data:** `document_links(from_document, from_anchor, to_document, to_anchor)`.
- **API and events:** `POST /api/documents/links`.
- **UI:** split view with a sync toggle and a link action in the selection menu.
- **Repo placement:** `packages/core/src/pdf/split.ts` (new), tests `packages/core/tests/pdf-split.test.ts` (new).
- **Dependencies:** PDF-001, ANN-001, area 05.
- **Acceptance:**
  - [ ] Synced scrolling uses page fraction.
  - [ ] A link stores both anchors.
  - [ ] A deleted document marks its links broken.
  - [ ] Only two documents open at once.
- **Test plan:** e2e split view, unit on the sync math, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no split view exists.
- **Arabic and RTL:** in an RTL locale the right pane is the first document, and the link direction follows the pane order.

### PDF-011 Accessible PDF reading

- **Parent / sub-features:** PDF-001, A11-000.
- **What it does:** A tagged PDF is read by a screen reader in structure order, the reading order can be corrected by the user, and an untagged PDF is announced as untagged rather than read as a wall of text.
- **Rules and edge cases:**
  1. Tagged structure is used when present; otherwise text order is used with a warning.
  2. The user can set a reading order per page that persists.
  3. Tables announce row and column context when tags allow it.
  4. Images with alt text in the PDF expose it; images without alt text say "image, no description".
  5. Zoom and text scaling work with the reader active.
- **Data:** `pdf_reading_order(document_id, page, order_json)`.
- **API and events:** none.
- **UI:** reading order editor in the view menu.
- **Repo placement:** `packages/core/src/pdf/a11y.ts` (new), tests `apps/web/tests/pdf-a11y.test.ts` (new).
- **Dependencies:** PDF-002, A11-005.
- **Acceptance:**
  - [ ] A tagged PDF reads in structure order.
  - [ ] An untagged PDF is announced as untagged.
  - [ ] A custom reading order persists.
  - [ ] Missing alt text is announced as missing.
- **Test plan:** manual with NVDA on 3 fixture PDFs, unit on order storage.
- **Sources:** our design; reader behavior per version is `[unverified]`.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/db/src/migrations/412-pdf-reading-order.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no accessible reading path exists.
- **Arabic and RTL:** Arabic PDFs are read in logical order and the voice switches on the language tag when present.

### PDF-012 Reading statistics and progress

- **Parent / sub-features:** PDF-001, area 08.
- **What it does:** The reader records pages read, time on page and completion percent, and shows progress without gamifying reading itself.
- **Rules and edge cases:**
  1. A page counts as read when it has been visible for at least 5 seconds (proposal).
  2. Time is recorded in 15 second buckets and never as a keystroke log.
  3. Completion percent is pages read over total pages, excluding pages skipped twice.
  4. Statistics are per document and per day, visible in the document header.
  5. A user can turn statistics off; turning it off deletes the per page history.
- **Data:** `reading_stats(document_id, day, pages_read, seconds)`.
- **API and events:** `POST /api/reading/stats`; event `reading.progress`.
- **UI:** header line with percent and time, and a small daily bar in the library.
- **Repo placement:** `packages/core/src/reading.ts` (existing), tests `packages/core/tests/reading-stats.test.ts` (new).
- **Dependencies:** PDF-001, area 08.
- **Acceptance:**
  - [ ] A page counts after 5 seconds visible.
  - [ ] Turning statistics off deletes history.
  - [ ] Completion excludes skipped pages.
  - [ ] No keystroke data is recorded.
- **Test plan:** unit with a fake clock, e2e reading session, manual.
- **Sources:** our design; `packages/core/src/reading.ts` is verified code for fragments and triage, not for statistics.
- **Baseline:** `[ ]` no reading statistics exist.
- **Arabic and RTL:** the header percent uses locale digits and the bar fills from the reading start side.
