# 18.14 PDF page management

**Baseline recheck, 2026-12-05, main 02520e002e:** 1 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading.ts` exists and the import graph reaches it; `packages/core/tests/reading-extractor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover changing a PDF's pages inside the app: looking at them, reordering, rotating, deleting, inserting, extracting, cropping and numbering. Every operation here is anchored to the original page identity, so annotations and highlights survive it. Verified anchors: `packages/core/src/anchored/` (anchored engine), `packages/core/src/reading.ts` (highlight rows and positions). Research: `research/audit-learning-ink.md` (verified).

### PGM-001 Page grid with thumbnails

- **Parent / sub-features:** PGM-000 pages. Children PGM-002 reorder, PGM-003 rotate, PGM-004 delete, PGM-005 insert, PGM-006 extract, PGM-007 crop, PGM-008 numbering.
- **What it does:** A document opens a page grid showing a thumbnail per page with its number and the count of annotations on it, and the grid is the entry point for every page operation.
- **Rules and edge cases:**
  1. Thumbnails render lazily, in viewport order, and never block opening the document.
  2. Each tile shows the original page number, not the position in the grid, once pages have been moved.
  3. A tile shows a mark when the page has annotations and a second mark when it has ink.
  4. A page that failed to render shows a placeholder with the page number and a retry.
  5. The grid supports keyboard navigation with roving tabindex and announces page number and annotation count.
  6. A document over 500 pages opens the grid in a virtualized list with the same tiles.
  7. The grid remembers the last page the user was reading and marks it.
- **Data:** none new; reads page metadata and annotation counts.
- **API and events:** `GET /api/reading/docs/:id/pages?from=&to=` returns page metadata and counts.
- **UI:** a grid route per document, tile states for loading, rendered, failed and marked.
- **Repo placement:** `apps/web/app/reading/[id]/pages/` (new), `apps/web/src/components/reading/PageGrid.tsx` (new), tests `apps/web/tests/page-grid.test.ts` (new).
- **Dependencies:** PDF-001, ANN-001, A11-001.
- **Acceptance:**
  - [ ] Thumbnails load lazily and the document opens before they finish.
  - [ ] A moved page shows its original number.
  - [ ] The grid is usable with the keyboard alone.
  - [ ] A failed thumbnail shows a retry.
- **Test plan:** UI test with a 500 page fixture, manual keyboard walk, timing check on first open.
- **Sources:** `packages/core/src/anchored/` (verified), our design.
- **Baseline:** `[ ]` no page grid exists.
- **Arabic and RTL:** the grid flows right to left in RTL and page numbers use Western digits per the numeral rule.

### PGM-002 Reorder pages without losing annotations

- **Parent / sub-features:** PGM-001.
- **What it does:** Pages can be moved by drag or by a move command, and every annotation and highlight stays on the page it belongs to.
- **Rules and edge cases:**
  1. Annotations are anchored to a page identity, not a page index, so a move carries them along.
  2. A move updates the order record and never rewrites the underlying file.
  3. A move is available from the keyboard as move earlier, move later and move to position.
  4. Moving a page never changes the original page numbers shown in the grid (PGM-008).
  5. A move of more than one page at once is supported for a contiguous selection.
  6. Every move is undoable for the session and the undo names the pages.
  7. A move that would break a cross page highlight span is allowed and the span is marked as crossing pages.
  8. Export applies the current order (INX-002).
- **Data:** `document_page_order` (document id, page identity, position), migration `045` (placeholder).
- **API and events:** `PUT /api/reading/docs/:id/page-order` with the ordered identity list; event `reading.pages_reordered`.
- **UI:** drag handles plus a move menu, with a drop indicator and an undo toast.
- **Repo placement:** `packages/core/src/pdf/page-order.ts` (new), tests `packages/core/tests/page-order.test.ts` (new).
- **Dependencies:** PGM-001, ANN-006, INX-002.
- **Acceptance:**
  - [ ] Annotations follow their page through a move.
  - [ ] Keyboard move works for one page and for a range.
  - [ ] Undo restores the previous order exactly.
  - [ ] A crossing span is marked after the move.
- **Test plan:** unit on order changes with annotations attached, manual drag and keyboard move, undo check.
- **Sources:** `packages/core/src/anchored/` (verified anchoring model).
- **Baseline:** `[ ]` no page order exists.
- **Arabic and RTL:** the move direction follows the grid direction, so move earlier means leftward in LTR and rightward in RTL.

### PGM-003 Rotate a page or a range

- **Parent / sub-features:** PGM-001.
- **What it does:** A page that was scanned sideways can be rotated by 90 degrees in either direction, alone or as a range, and the ink and annotations rotate with it.
- **Rules and edge cases:**
  1. Rotation is stored per page as 0, 90, 180 or 270 and applies to display and export.
  2. A rotation does not modify the original file bytes.
  3. Annotations rotate with the page: their rectangles and ink points are stored in page space and the view applies the rotation.
  4. Rotating a range applies the same delta to every page in the range.
  5. Text selection and search work on a rotated page.
  6. A page with ink warns that ink rotates with the page, once, before applying.
  7. Rotation is undoable and the undo restores the previous angles for the whole range.
  8. Export writes the rotation into the output file so other viewers see it upright.
- **Data:** `document_pages.rotation` integer, migration `045` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/pages/rotate` with page ids and delta; event `reading.pages_rotated`.
- **UI:** a rotate left and rotate right action in the grid selection bar and in the reader.
- **Repo placement:** `packages/core/src/pdf/rotate.ts` (new), tests `packages/core/tests/page-rotate.test.ts` (new).
- **Dependencies:** PGM-001, ANN-001, INX-002.
- **Acceptance:**
  - [ ] Rotation survives reload and export.
  - [ ] Annotations stay on the same text after rotation.
  - [ ] Text search works on a rotated page.
  - [ ] Undo restores all angles in the range.
- **Test plan:** unit on the four angles with an annotation on each, visual check of a rotated scan, manual export and open elsewhere.
- **Sources:** our design; anchoring model from `packages/core/src/anchored/` (verified).
- **Baseline:** `[ ]` no rotation exists.
- **Arabic and RTL:** rotating an Arabic page keeps its text direction; the rotate buttons mirror in RTL.

### PGM-004 Delete pages and say what happens to their annotations

- **Parent / sub-features:** PGM-001.
- **What it does:** Deleting pages removes them from the document and states, before it happens, how many annotations and how much ink will go with them.
- **Rules and edge cases:**
  1. The confirmation names the page numbers and the counts of annotations, highlights and ink strokes.
  2. Deleted pages are kept as removed, not destroyed, so the deletion is undoable for 30 days.
  3. A highlight that fed review prompts keeps its prompts; the prompt shows the source as removed.
  4. Deleting a page never deletes a document, and a document cannot be reduced to zero pages: the last page is refused with a message.
  5. A page with a cross page highlight span warns that the span will be truncated.
  6. Deleting a range applies one confirmation for the whole range with totals.
  7. Export leaves deleted pages out.
- **Data:** `document_pages.removed_at`, migration `045` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/pages/delete` with page ids; events `reading.pages_removed`, `reading.pages_restored`.
- **UI:** a confirmation dialog with counts and an undo toast with the restore action.
- **Repo placement:** `packages/core/src/pdf/page-delete.ts` (new), tests `packages/core/tests/page-delete.test.ts` (new).
- **Dependencies:** PGM-001, RPI-005, ANN-004.
- **Acceptance:**
  - [ ] The dialog counts match the pages chosen.
  - [ ] Deletion is undoable for 30 days.
  - [ ] The last page cannot be deleted.
  - [ ] Review prompts survive their page.
- **Test plan:** unit on the counts and the last page guard, manual delete and restore, check of a review prompt after deletion.
- **Sources:** our design.
- **Baseline:** `[ ]` pages cannot be deleted.
- **Arabic and RTL:** the dialog follows interface direction and lists page numbers with Western digits.

### PGM-005 Insert pages from a file or a scan

- **Parent / sub-features:** PGM-001.
- **What it does:** Pages from another PDF or from a camera scan can be inserted at a chosen position, and the inserted pages are marked as added so the original numbering stays readable.
- **Rules and edge cases:**
  1. Insert offers a position before or after the selected page, or at the end.
  2. A PDF source contributes only the pages the user selects.
  3. A scan source runs the page detection step and lets the user drop blank pages before inserting.
  4. Inserted pages carry an added mark and are named in the grid as added, never renumbered silently.
  5. Inserted pages inherit the rotation of their source file.
  6. A page larger than the document's page size is kept at its own size and the grid shows the difference.
  7. Insertion is undoable and removes only the inserted pages.
  8. Inserted pages participate in annotations, ink, search and export like any other page.
- **Data:** `document_pages.origin` text (`original`, `inserted`), `document_pages.source_document_id`, migration `045` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/pages/insert`; event `reading.pages_inserted`.
- **UI:** an insert flow with source choice, page selection, blank page review and position.
- **Repo placement:** `packages/core/src/pdf/page-insert.ts` (new), tests `packages/core/tests/page-insert.test.ts` (new).
- **Dependencies:** PGM-001, INX-006, INX-004.
- **Acceptance:**
  - [ ] Inserted pages are marked as added.
  - [ ] Only selected pages come in from a PDF source.
  - [ ] Blank scan pages can be dropped before insert.
  - [ ] Undo removes only the inserted pages.
- **Test plan:** unit on the three positions and the source filter, manual scan insert, check of numbering after insert.
- **Sources:** our design; scan intake follows INX-006.
- **Baseline:** `[ ]` pages cannot be inserted.
- **Arabic and RTL:** scanned Arabic pages display as scanned; the flow follows interface direction.

### PGM-006 Extract and split

- **Parent / sub-features:** PGM-001.
- **What it does:** A range of pages can be pulled out as a new document or a document can be split at chosen points, with annotations carried into the copies.
- **Rules and edge cases:**
  1. Extract creates a new document from the chosen pages and leaves the original untouched.
  2. Split creates one document per part and asks whether to keep the original as the first part or as an archive.
  3. Annotations and ink travel with their pages into the new document, and their anchors are recreated for the new document.
  4. A highlight used for review prompts keeps pointing at the original so its prompts stay valid, and the copy's highlight is marked as a copy.
  5. The new document's title is the original title plus the page range, editable before saving.
  6. A split of a document with a reading plan item moves the item to the part containing the current position and says so.
  7. Extract and split are undoable within the session by deleting the created documents.
  8. Both operations run in the background over 300 pages with a progress row.
- **Data:** `documents.parent_document_id`, `documents.page_range` text, migration `045` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/extract`, `POST /api/reading/docs/:id/split`; events `reading.doc_extracted`, `reading.doc_split`.
- **UI:** an extract and split flow with a page range picker, a title field and a summary of created documents.
- **Repo placement:** `packages/core/src/pdf/page-extract.ts` (new), tests `packages/core/tests/page-extract.test.ts` (new).
- **Dependencies:** PGM-001, ANN-006, RPI-001.
- **Acceptance:**
  - [ ] Extract leaves the original untouched.
  - [ ] Annotations appear in the new document in the right place.
  - [ ] Review prompts keep pointing at the original.
  - [ ] A plan item follows the part with the current position.
- **Test plan:** unit on extract and split with annotations, manual split of a 20 page document, check of the plan item.
- **Sources:** `packages/core/src/anchored/` (verified), our design.
- **Baseline:** `[ ]` no extract or split exists.
- **Arabic and RTL:** new titles keep Arabic text as given; page ranges use Western digits.

### PGM-007 Crop a page

- **Parent / sub-features:** PGM-001.
- **What it does:** A page can be cropped to remove scanner edges or a wide margin, with the crop stored as a view setting and annotations kept in place.
- **Rules and edge cases:**
  1. The crop rectangle is stored per page in page space and applies to display and export.
  2. An annotation outside the crop is kept and the grid marks the page as having hidden marks, with an option to reveal.
  3. Cropping never moves existing ink or annotations; they keep their page coordinates.
  4. A crop is undoable and the undo restores the previous rectangle exactly.
  5. A crop smaller than 10 percent of the page is refused with a message.
  6. Auto crop proposes a rectangle from the detected content box and the user can adjust it before applying.
  7. Text search still works for text outside the crop, and a result there opens the page with the crop temporarily revealed.
- **Data:** `document_pages.crop` JSON, migration `045` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/pages/crop`; event `reading.pages_cropped`.
- **UI:** a crop overlay with handles, an auto crop button and a reveal marks action.
- **Repo placement:** `packages/core/src/pdf/page-crop.ts` (new), tests `packages/core/tests/page-crop.test.ts` (new).
- **Dependencies:** PGM-001, ANN-001, INX-002.
- **Acceptance:**
  - [ ] Crop survives reload and export.
  - [ ] Marks outside the crop are kept and can be revealed.
  - [ ] A crop under 10 percent is refused.
  - [ ] A search hit outside the crop reveals it.
- **Test plan:** unit on the rectangle math and the refusal, visual check of crop and reveal, manual search on cropped text.
- **Sources:** our design.
- **Baseline:** `[ ]` no crop exists.
- **Arabic and RTL:** the crop rectangle is in page space and never mirrored; the overlay handles mirror in RTL.

### PGM-008 Numbering: original numbers and added labels

- **Parent / sub-features:** PGM-001.
- **What it does:** The document keeps original page numbers visible while showing the current position, so a citation to page 42 still means the page the author numbered 42.
- **Rules and edge cases:**
  1. The grid and the reader show both the original number and the position, in that order, when they differ.
  2. An inserted page has no original number and shows its label, for example 12a.
  3. A deleted page leaves a gap in the original numbering, and the grid states the gap once at the top.
  4. The label is editable per page, so a user can match a printed numbering.
  5. A citation copied from the reader uses the original number, never the position.
  6. Export writes the labels into the output file's page labels where the format allows.
  7. A document whose original numbering is unknown, such as a scan, shows positions only and says so.
- **Data:** `document_pages.label` text, `document_pages.original_number` integer, migration `045` (placeholder).
- **API and events:** `PATCH /api/reading/docs/:id/pages/:pageId/label`; event `reading.page_label_set`.
- **UI:** page header showing original number, position and label; a label field in the page menu.
- **Repo placement:** `packages/core/src/pdf/page-labels.ts` (new), tests `packages/core/tests/page-labels.test.ts` (new).
- **Dependencies:** PGM-001, PGM-005, PGM-004.
- **Acceptance:**
  - [ ] Original and position are both visible when they differ.
  - [ ] An inserted page shows a label and no original number.
  - [ ] A copied citation uses the original number.
  - [ ] A scan without numbering shows positions and says so.
- **Test plan:** unit on the label rules for the four page kinds, manual copy of a citation, check of the export labels.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/cite.ts`, `packages/core/src/reading/notes-export.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: pages carry no label or original number today.
- **Arabic and RTL:** labels accept Arabic letters and digits, and a label with Arabic-Indic digits is stored as typed and shown as typed.
