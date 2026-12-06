# 18.15 Text layer and search for scanned documents

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/ocr/consent.ts` exists and the import graph reaches it; `packages/core/tests/ocr-consent.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover documents that are images of pages: how we tell, how we make them searchable on request, and how the resulting text is kept honest. Verified baseline: no text extraction or OCR module exists in `packages/core/src` today, so every entry here is `[ ]` except where it reuses the anchoring model in `packages/core/src/anchored/`.
As built (S8): `packages/core/src/pdf/text-state.ts` holds the state reading of TLR-001, and the reader says a scan is a
scan once, in one line; recognition, storage, search over recognized text and export are still absent.
As built (S5-RV5w): `packages/core/src/ocr/` holds the rules of TLR-002 to TLR-008 as pure functions with tests, and
TLR-003's layer has a table and a store path (migration 701, `packages/db/src/repos/page-text-layers.ts`). There is
still no model, no run, no route and no export, so no row is written by the app. Research: `research/audit-learning-ink.md` (verified). Camera capture OCR for the capture folder is a separate concern in 17.5 (OCR-001 to OCR-005); this file is about existing documents.

### TLR-001 Tell the user a document has no text

- **Parent / sub-features:** TLR-000 text layer. Children TLR-002 run OCR, TLR-003 storage, TLR-004 search, TLR-005 quality, TLR-006 export, TLR-007 privacy, TLR-008 re-OCR.
- **What it does:** A document with no text layer opens normally and says once, in one line, that it is a scan, so the user knows why search and copy do not work.
- **Rules and edge cases:**
  1. Detection samples the first three pages and a middle page, and a document with text on fewer than ten percent of sampled pages is treated as a scan.
  2. The line appears once per document, is dismissible, and returns only if the state changes.
  3. A partly scanned document says which pages have text and which do not.
  4. The line offers the scan action (TLR-002) when OCR is available on this device.
  5. A document that is a scan never reports an empty search result as no match; it says the document has no text yet.
  6. Detection is stored, so opening a 400 page document does not resample every time.
  7. A password protected document is reported as locked, not as a scan.
- **Data:** `documents.text_state` text (`text`, `scan`, `mixed`, `locked`), `documents.text_state_checked_at`, migration `047` (placeholder).
- **API and events:** `GET /api/reading/docs/:id` includes the text state; event `reading.scan_detected`.
- **UI:** a single line under the title with the scan action, and a per page mark in the page grid.
- **Repo placement:** `packages/core/src/pdf/text-state.ts` (new), tests `packages/core/tests/pdf-text-state.test.ts` (new).
- **Dependencies:** PDF-001, PGM-001.
- **Acceptance:**
  - [ ] A scan is detected and the line shows once.
  - [ ] A mixed document names its pages.
  - [ ] Search on a scan says no text yet, not no match.
  - [ ] A locked document is not reported as a scan.
- **Test plan:** unit on the four states with fixtures, manual open of a 400 page scan, check of the line behaviour.
- **Sources:** `research/audit-learning-ink.md` (verified), our design.
- **Baseline:** `[~]` a scan is detected and stated; the state is not stored and a locked file is not reported.
- **As built (S8):** `packages/core/src/pdf/text-state.ts` samples the first three pages and a middle one, calls a document a scan when fewer than a tenth of the sampled pages carry text, separates a mixed document's pages with text from its pages without, and answers whether an empty search result is "no match" or "no text yet". `PdfReader.tsx` shows the line once per document state with a dismiss, marks a page with no text in the page rail, and reports a scan's empty search as no text yet. `packages/core/tests/pdf-text-state.test.ts` and `apps/web/tests/dom/reader-ink-layers.test.tsx` hold both halves.
- **Not built:** rule 4's scan action, because there is no recognition to offer (the entry for running it says why); rule 6's stored detection, because `documents.text_state` and `text_state_checked_at` do not exist and nothing in area 1 needs a migration; and rule 7's locked document, because the reader's page route does not report a password protected file, so a locked document arrives with no pages and is read as unopened rather than locked.
- **Arabic and RTL:** the line follows interface direction; the per page mark is direction neutral.

### TLR-002 Run text recognition on request

- **Parent / sub-features:** TLR-001.
- **What it does:** The user starts recognition for a page range, sees progress, and can cancel; the work happens on the device by default.
- **Rules and edge cases:**
  1. Recognition runs on the device by default and never uploads page images without a separate consent (TLR-007).
  2. The range defaults to pages without text, not the whole document.
  3. Progress is per page with a running count, and the document stays readable during the run.
  4. Cancel stops after the current page and keeps the pages already done.
  5. A run continues in the background when the user leaves the document, and notifies when done (NFH-005 pattern).
  6. A page that fails recognition is marked failed with a retry per page, and does not stop the run.
  7. A second run for the same range is refused while one is active, with the active run named.
  8. Recognition over 200 pages asks once before starting, with the estimated time as an estimate.
- **Data:** `ocr_runs` (document id, range, state, started at, finished at, model version), `ocr_pages` (run id, page id, state, confidence), migration `047` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/ocr`, `POST /api/reading/ocr-runs/:id/cancel`; events `reading.ocr_started`, `reading.ocr_progress`, `reading.ocr_finished`.
- **UI:** a range picker with the page count, a progress row with cancel, and per page states in the grid.
- **Repo placement:** `packages/core/src/ocr/run.ts` (new), `apps/worker/src/` local recognition job, tests `packages/core/tests/ocr-run.test.ts` (new).
- **Dependencies:** TLR-001, TLR-007, NFH-005.
- **Acceptance:**
  - [ ] The default range is the pages without text.
  - [ ] Cancel keeps completed pages.
  - [ ] A failed page has its own retry.
  - [ ] No page image leaves the device without consent.
- **Test plan:** unit on the run state machine, manual run and cancel on a 40 page scan, check of background completion.
- **Sources:** our design; the capture OCR pipeline in 17.5 is the reference for page handling.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/reader/documents/[id]/text-layers/route.ts`, `apps/web/src/server/page-text-layers.ts`, `packages/core/src/ocr/index.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no recognition exists.
- **As built (S5-RV5w):** `packages/core/src/ocr/run.ts` is the run as a value: the default range is the pages without text (rule 2), a second run over a range an active run covers is refused and that run is named (rule 7), a range over 200 pages asks once with an estimate in milliseconds (rule 8), cancel stops after the page in flight and keeps the pages already done (rule 4), a failed page is marked failed and the run carries on with a retry of its own (rule 6), progress is a count with the page in flight named (rule 3), and a finished run owes one notice after the reader has left (rule 5). `packages/core/tests/ocr-run.test.ts` holds 12 cases.
- **Not built:** recognition itself: there is no local model, no `apps/worker` job, no `POST /api/reading/docs/:id/ocr` route and no table (`ocr_runs`, `ocr_pages`, `documents.ocr_language`), so nothing here starts a run on a device. The range picker, the progress row and the per page states in the grid are UI this slice did not build, because they would have no run to show.
- **Arabic and RTL:** Arabic recognition is offered only when the device model supports it, and the language choice is explicit per document rather than guessed from the text direction.

### TLR-003 Store the text layer with its positions

- **Parent / sub-features:** TLR-001.
- **What it does:** Recognized text is stored per page with word positions, so search can find it and a highlight can be anchored to a rectangle.
- **Rules and edge cases:**
  1. Each page stores its text plus word level boxes in page coordinates.
  2. Positions are stored in unrotated page space, so page rotation (PGM-003) does not invalidate them.
  3. The text layer is marked as recognized, separate from a native text layer, everywhere it is shown or exported.
  4. A recognized page can be searched and highlighted exactly like a native one.
  5. Storing the layer for a 400 page scan is bounded: boxes are kept per line and per word, with no duplicate page image.
  6. The layer is deleted when its page is deleted, and kept when the page is reordered or cropped.
  7. A re-run replaces the layer for the pages it covered and keeps the previous layer as a revision.
- **Data:** `page_text_layers` (page id, kind `native` or `recognized`, text, boxes JSON, model version), migration `047` (placeholder).
- **API and events:** written by the run worker; read by search.
- **UI:** no new surface; the recognized mark appears in the page header and in export options.
- **Repo placement:** `packages/core/src/ocr/layer.ts` (new), tests `packages/core/tests/ocr-layer.test.ts` (new).
- **Dependencies:** TLR-002, PGM-003, ANN-001.
- **Acceptance:**
  - [ ] Boxes survive a rotation and a crop.
  - [ ] A recognized page is searchable and highlightable.
  - [ ] The kind is labeled wherever the text is shown.
  - [ ] Re-running keeps the previous layer as a revision.
- **Test plan:** unit on box coordinates after rotation, manual highlight on a recognized page, storage size check on a 400 page scan.
- **Sources:** `packages/core/src/anchored/` (verified anchoring model).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/reader/documents/[id]/text-layers/route.ts`, `packages/core/src/ocr/index.ts`, `packages/core/src/ocr/layer.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no recognized text layer is stored.
- **As built (S5-RV5w):** `packages/core/src/ocr/layer.ts` is the layer and the rules over it: word boxes in unrotated page space with `boxToPageSpace`, which takes a box measured on a rotated display back to the page so a rotation cannot invalidate it (rule 2), the kind and its label (rule 3), the searchable question a native and a recognized layer answer the same way (rule 4), the delete with the page and the keep on reorder (rule 6), and a re-run that keeps the previous layer as an older revision (rule 7). `packages/core/tests/ocr-layer.test.ts` holds 8 cases. The layer is stored: migration 701 creates `page_text_layers` (one row per revision, word boxes as JSON in page space, `stale_at_ms`, `model_version`, `confidence`, `rtl`), `packages/db/src/schema.ts` carries the table, and `packages/db/src/repos/page-text-layers.ts` is the store path (`savePageTextLayer` numbers the revision from the table, `latestPageTextLayer`, `pageTextLayerRevisions`, `dropPageTextLayers`, the stale marks). `packages/db/tests/page-text-layers.test.ts` writes a recognized layer, reads it back with its boxes, adds a second revision and drops one page, 7 cases.
- **Not built:** nothing writes a layer in the app yet, because a recognized layer needs word boxes from a run that does not exist and the reader's native layer is still the one the extractor wrote at import. The recognized mark in the page header and in the export options is UI.
- **Arabic and RTL:** boxes are page coordinates and never mirrored; recognized Arabic text keeps its logical order, and a right-to-left page stores boxes in visual order with a direction flag.

### TLR-004 Search inside the document, including recognized text

- **Parent / sub-features:** TLR-001.
- **What it does:** Document search returns hits from native and recognized text together, marks which is which, and jumps to the hit on the page.
- **Rules and edge cases:**
  1. Results are grouped by page in page order, with a count per page.
  2. A hit from recognized text carries a recognized mark and its confidence band.
  3. A hit is shown with one line of context, with the match marked.
  4. Jumping to a hit scrolls the page to the box and flashes it once, respecting reduced motion.
  5. Search covers pages outside the crop and reveals the crop temporarily (PGM-007).
  6. A document with no text layer at all returns the no text yet message from TLR-001.
  7. Arabic search folds per the shared Arabic normalizer, and the match is mapped back to the original text for display.
  8. A query over three characters is required; a shorter query returns a hint, not a full scan.
- **Data:** reads `page_text_layers`.
- **API and events:** `GET /api/reading/docs/:id/search?q=`; no event.
- **UI:** a search bar in the reader with grouped results and prev and next controls.
- **Repo placement:** `packages/core/src/reading/search.ts` (new), `apps/web/src/components/reading/DocSearch.tsx` (new), tests `packages/core/tests/doc-search.test.ts` (new).
- **Dependencies:** TLR-003, PGM-007, ARS-001.
- **Acceptance:**
  - [ ] Native and recognized hits appear together with marks.
  - [ ] A jump lands on the box and flashes once.
  - [ ] A crop does not hide a hit.
  - [ ] Arabic folding matches and displays the original text.
- **Test plan:** unit on the merged result order and folding, manual search and jump, reduced motion check.
- **Sources:** `packages/core/src/anchored/` (verified), our design.
- **Baseline:** `[~]` search over the native text layer exists and says no text yet on a scan; recognized hits do not.
- **As built:** `packages/core/src/pdf/search.ts` searches the stored pages and `PdfReader.tsx` shows the result as a counter with previous and next, folding Arabic as the shared normalizer does; on a scan the empty result is the no text yet line rather than no match (TLR-001 rule 5).
- **As built (S5-RV5w):** `packages/core/src/ocr/search.ts` merges the two kinds of layer: hits grouped by page in page order with a count per page (rule 1), a recognized hit carrying its confidence band and a native one carrying none (rule 2), one line of context with the match offset so the reader can mark it (rule 3), the three character minimum as a hint rather than a scan (rule 8), and the no text yet answer for a document with no layer at all (rule 6). Folding is the reader's existing `foldForSearch`, and the match length is mapped back through it, so an Arabic hit is reported against the text as it was written (rule 7). `packages/core/tests/doc-search.test.ts` holds 8 cases.
- **Not built:** the grouped result list, the jump that flashes the box and the crop reveal; the search that exists in the reader today is still its counter, and this module has no caller yet.
- **Arabic and RTL:** the search field follows interface direction and accepts Arabic input; results show the original Arabic with the match marked.

### TLR-005 Quality, confidence and language choice

- **Parent / sub-features:** TLR-001.
- **What it does:** The app states how confident recognition was per page, lets the user pick the language, and never presents uncertain text as if it were certain.
- **Rules and edge cases:**
  1. Each page carries a confidence band: high, medium or low, from the mean word confidence.
  2. A low confidence page is marked in the grid and named in the run summary with a count.
  3. The language is chosen per document from a short list, with the device language as the default and Arabic and English always offered.
  4. Mixed Arabic and Latin on one page is supported by the same run; the user does not need two runs.
  5. A page recognized with a low confidence band offers re-run with a different language.
  6. Recognized text used in a highlight prompt shows its confidence band in the prompt source.
  7. We never claim a character accuracy figure in the interface; the bands are the only statement.
- **Data:** `ocr_pages.confidence` numeric, `ocr_pages.language`, `documents.ocr_language`.
- **API and events:** the run takes a language; event `reading.ocr_low_confidence` with a count.
- **UI:** confidence band per page in the grid, a language picker in the run dialog, and a low confidence summary.
- **Repo placement:** `packages/core/src/ocr/quality.ts` (new), tests `packages/core/tests/ocr-quality.test.ts` (new).
- **Dependencies:** TLR-002, TLR-004.
- **Acceptance:**
  - [ ] Each page gets a band and low pages are named.
  - [ ] Arabic and Latin on one page need one run.
  - [ ] A low band offers a language change.
  - [ ] No accuracy percentage appears anywhere.
- **Test plan:** unit on band thresholds, manual run on a mixed Arabic and English page, review of the summary wording.
- **Sources:** our design; no vendor accuracy number is adopted, per the template rule.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ocr/index.ts`, `packages/core/src/ocr/quality.ts`, `packages/core/src/ocr/run.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no confidence is recorded.
- **As built (S5-RV5w):** `packages/core/src/ocr/quality.ts`: the bands are cut at 0.85 and 0.6 (rule 1), a page with no reading is low rather than high, low pages are named with counts by band (rule 2), the language list puts the device language first and always offers Arabic and English (rule 3), a language change is offered only on a low band (rule 5), and the only statement about quality is a band key, so no percentage can be written (rule 7). `packages/core/tests/ocr-quality.test.ts` holds 7 cases.
- **Not built:** nothing records a confidence, because no run exists to produce one; the grid mark, the language picker and the low confidence summary are UI.
- **Arabic and RTL:** Arabic recognition is offered explicitly and never inferred from the user's locale or from the script detected in a sample.

### TLR-006 Recognized text in copy, export and citations

- **Parent / sub-features:** TLR-001.
- **What it does:** Copied text and exported files say when text was recognized, so a quotation from a scan is never mistaken for the publisher's own text.
- **Rules and edge cases:**
  1. Copying from a recognized page includes the text and, when more than one line is copied, a short note that the text was recognized.
  2. Export with text produces a searchable PDF whose text layer is marked in the file metadata as recognized, with the model version.
  3. Export without text keeps the original image only, and the option says so.
  4. A citation copied from a recognized page uses the original page number (PGM-008) and adds recognized text to the citation note.
  5. A highlight on recognized text carries the same mark in the annotation list and in any export.
  6. The note wording is one sentence and is the same in copy, export and citation.
  7. Turning the note off is possible in settings, and the export metadata keeps the mark regardless.
- **Data:** export metadata field; no new table.
- **API and events:** export options gain a text layer choice; event `reading.export_with_ocr`.
- **UI:** an export option with two choices and a line explaining the recognized mark.
- **Repo placement:** `packages/core/src/pdf/export-text.ts` (new), tests `packages/core/tests/export-text.test.ts` (new).
- **Dependencies:** TLR-003, INX-002, PGM-008.
- **Acceptance:**
  - [ ] A multi line copy carries the note unless turned off.
  - [ ] An exported searchable PDF is marked in metadata.
  - [ ] A citation from a scan names recognized text.
- **Test plan:** unit on the note builder, manual copy and paste into a plain editor, check of the exported file metadata.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ocr/export-note.ts`, `packages/core/src/ocr/index.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no export option exists.
- **As built (S5-RV5w):** `packages/core/src/ocr/export-note.ts`: one note key is the sentence for all three surfaces (rule 6), a copy of more than one line carries it and a single line copies bare (rule 1), the note setting turns the paste note off (rule 7), a citation from a recognized page carries the key and its original page number (rule 4), and the export metadata is written whatever the setting says and names the model version (rule 2). `packages/core/tests/export-text.test.ts` holds 6 cases.
- **Not built:** an export that writes a text layer (INX-002), so no PDF is produced with a recognized mark yet, and the copy and citation surfaces that would show the note.
- **Arabic and RTL:** the note is written in the interface language and pastes with correct direction marks.

### TLR-007 Page images stay on the device

- **Parent / sub-features:** TLR-001.
- **What it does:** Recognition runs locally, and if a device cannot run it, the app says so and asks before any page image would leave the device.
- **Rules and edge cases:**
  1. The default path is local recognition with no network request.
  2. If no local model is available for the chosen language, the app says recognition is unavailable on this device and offers nothing else by default.
  3. Any server side option is a separate, explicit consent that names the pages, the purpose and the retention, and is off until the user turns it on.
  4. Consent is per document, not global, and expires when the run finishes.
  5. A run started under consent records the consent in the run row.
  6. Page images are never used to improve any model without a separate consent that says so.
  7. Turning off the server option deletes any page images held from previous runs.
- **Data:** `ocr_runs.consent` text, `ocr_runs.retention_days` integer.
- **API and events:** the run endpoint refuses a server run without consent; event `reading.ocr_consent`.
- **UI:** a consent block in the run dialog, shown only when the local path is unavailable.
- **Repo placement:** `packages/core/src/ocr/consent.ts` (new), tests `packages/core/tests/ocr-consent.test.ts` (new).
- **Dependencies:** TLR-002, PRV-001, CAP-001.
- **Acceptance:**
  - [ ] A local run makes no network request.
  - [ ] No server run happens without per document consent.
  - [ ] Consent is recorded in the run row.
  - [ ] Turning the option off deletes held images.
- **Test plan:** network inspection during a local run, unit on the consent guard, manual consent and revoke.
- **Sources:** our design; privacy posture per `packages/core/src/permissions/index.ts` (verified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/ocr/consent.ts`, `packages/core/src/ocr/index.ts`, `packages/core/src/ocr/run.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no recognition exists.
- **As built (S5-RV5w):** `packages/core/src/ocr/consent.ts` is the guard: a device answers local or unavailable (rule 2), no server consent exists until the user gives one (rule 3), a server run passes only for the document and the pages the consent names and only before it expires (rules 3 and 4), a consent that names no pages, no purpose or no retention is refused rather than stored, the run row keeps what the run was sent under (rule 5), turning the option off names every held page (rule 7), and no consent permits training (rule 6). `packages/core/tests/ocr-consent.test.ts` holds 8 cases.
- **Not built:** there is no server path to guard and no run row to write, so nothing leaves the device today because nothing runs; the consent block in the run dialog is UI.
- **Arabic and RTL:** the consent text follows interface language and states the language of recognition explicitly.

### TLR-008 Re-recognize after the pages change

- **Parent / sub-features:** TLR-001.
- **What it does:** When pages are rotated, cropped, replaced or inserted, the text layer is marked stale and can be rebuilt for just those pages.
- **Rules and edge cases:**
  1. A rotation or crop does not invalidate the layer, because boxes are in page space.
  2. A replaced or inserted page has no layer and is marked as needing recognition.
  3. A document whose underlying file was replaced (INX-007 update) marks every layer stale and says so.
  4. Stale layers still serve search but are marked as stale in results.
  5. Rebuild covers only the stale pages and keeps the other layers untouched.
  6. Highlights anchored in a stale layer stay in place; a highlight whose box no longer matches is listed for review rather than moved silently.
  7. The stale mark is cleared per page as the rebuild finishes.
- **Data:** `page_text_layers.stale_at`, `page_text_layers.revision`, migration `047` (placeholder).
- **API and events:** `POST /api/reading/docs/:id/ocr/rebuild-stale`; event `reading.ocr_stale`.
- **UI:** a stale mark in the grid and a rebuild action with the stale page count.
- **Repo placement:** `packages/core/src/ocr/staleness.ts` (new), tests `packages/core/tests/ocr-staleness.test.ts` (new).
- **Dependencies:** TLR-003, TLR-006, PGM-005, INX-007.
- **Acceptance:**
  - [ ] Rotation and crop do not mark a layer stale.
  - [ ] A file replacement marks all layers stale.
  - [ ] Rebuild touches only stale pages.
  - [ ] A mismatched highlight is listed, not moved.
- **Test plan:** unit on the four change kinds, manual rebuild after a file update, check of a highlight after rebuild.
- **Sources:** our design; the anchoring model from `packages/core/src/anchored/` (verified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/page-text-layers.ts`, `packages/core/src/ocr/index.ts`, `packages/core/src/ocr/layer.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no layer can be stale, because no layer is recognized.
- **As built (S5-RV5w):** `packages/core/src/ocr/staleness.ts`: a rotation, a crop and a reorder leave every layer matching its page, while a replace or an insert marks that page and a re-filed document marks all of them (rules 1 to 3), a stale layer still answers search and says it is stale (rule 4), a rebuild plan is the stale pages only and each clears as it finishes (rules 5 and 7), and a highlight whose box no longer sits on a word is listed for review rather than moved (rule 6). `packages/core/tests/ocr-staleness.test.ts` holds 8 cases. The mark is stored: `markPageTextLayerStale` sets `stale_at_ms` only where it is null, so a second page change keeps the first time, `markAllPageTextLayersStale` is the re-filed document, `clearPageTextLayerStale` is the rebuild finishing, and `stalePageIds` is the rebuild plan.
- **Not built:** `POST /api/reading/docs/:id/ocr/rebuild-stale` and the page change events that would call the marking, so no layer goes stale in the running app; the stale mark in the grid and the rebuild action are UI.
- **Arabic and RTL:** no direction-specific behavior beyond the layer rules in TLR-003.
