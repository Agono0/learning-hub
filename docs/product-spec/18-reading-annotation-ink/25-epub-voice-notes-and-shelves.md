# 18.25 EPUB, voice notes and shelves

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover EPUB reading, anchors, footnotes, fixed layout, book search, voice notes and shelves. Core reading is 18.4.

### EPB-001 EPUB import and reflow

- **Parent / sub-features:** EPB-000 EPUB. Children EPB-002 to EPB-008.
- **What it does:** EPUB files import and render as reflowable text with chapters, without DRM files.
- **Rules and edge cases:**
  1. Only unprotected EPUB is accepted; DRM files are refused with a reason.
  2. Chapters come from the navigation file.
  3. Images load from inside the file only.
  4. Scripts inside the EPUB never run.
  5. Size limit follows the file rules.
  6. The original file is stored unchanged.
- **Data:** document row type `epub`.
- **API and events:** event `ingest.epub_added`.
- **UI:** a book reader.
- **Repo placement:** `packages/core/src/reading/epub.ts` (new), tests `packages/core/tests/epub.test.ts` (new)
- **Dependencies:** RDG-001, BMK-003
- **Acceptance:**
  - [ ] DRM files refused.
  - [ ] Scripts never run.
  - [ ] Chapters from navigation.
  - [ ] Original unchanged.
- **Test plan:** fixture EPUB test.
- **Sources:** `packages/core/src/ingest.ts` (verified) for ingest flow; EPUB parser choice open (unverified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/EpubImportCheck.tsx`, `packages/core/src/reading/epub-nav.ts`, `packages/core/src/reading/epub-preflight.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EPB-002 EPUB annotation anchors

- **Parent / sub-features:** EPB-001.
- **What it does:** Annotations on EPUB use a chapter and text offset anchor that survives font size changes.
- **Rules and edge cases:**
  1. Anchor stores chapter id, a text quote and offsets.
  2. Re-anchoring uses the quote when offsets fail.
  3. Failure shows the needs anchor state.
  4. Anchors are the same across devices.
  5. Font changes never move marks off their text.
  6. Tests change the font size 5 times.
- **Data:** anchor fields.
- **API and events:** event `reading.annotation_created`.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/epub-anchor.ts` (new), tests `packages/core/tests/epub-anchor.test.ts` (new)
- **Dependencies:** ANN-001, EPB-001
- **Acceptance:**
  - [ ] Anchors survive font changes.
  - [ ] Quote fallback works.
  - [ ] Failure is shown.
  - [ ] Cross device equal.
- **Test plan:** unit.
- **Sources:** `packages/core/src/anchored/` (verified).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/book/[id]/ReaderBookRoute.tsx`, `apps/web/app/reading/book/[id]/page.tsx`, `apps/web/src/components/reading/ReaderBook.tsx`. 4 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EPB-003 EPUB footnotes and links

- **Parent / sub-features:** EPB-001.
- **What it does:** Footnotes and links in EPUB today: the app converts each chapter to flat Markdown text at import, so footnote links and internal links do not survive. There is no EPUB viewer with a popover or back stack in the files read.
- **Rules and edge cases:**
  1. Observed: `<p>The cell divides.<a epub:type="noteref" href="#n1"><sup>1</sup></a> Then it grows.</p><aside epub:type="footnote" id="n1"><p>See chapter 3.</p></aside>` gives `The cell divides.1 Then it grows.` then a blank line then `See chapter 3.`; the note marker is fused to the word before it as a plain digit, there is no link, and the note text lands as its own paragraph where the aside stood in the file.
  2. Observed: `<a href="ch2.xhtml#s3">section three</a>` and `<a href="https://example.com">the site</a>` both give only their text (`Go to section three or the site.`); internal and external targets are dropped (same cause as CNV-002).
  3. Observed: superscript and subscript lose their position: `E = mc<sup>2</sup> and H<sub>2</sub>O` gives `E = mc2 and H2O`, so a footnote number after a word and an exponent cannot be told apart.
  4. Verified by reading: chapters are joined in spine order, `linear="no"` items are skipped, and the chapter title comes from the first heading of level 1 to 3, else the html title, else `Section N`; the table of contents file (nav or ncx) is never read.
  5. Rule: at import, a `noteref` anchor becomes a Markdown footnote reference `[^id]` and the target element's text becomes the definition `[^id]: text` placed at the end of the chapter; the number shown is the book's own label.
  6. Rule: the reader renders footnote references as buttons that open a popover with the note text and a 'Go to note' link; focus moves into the popover, Escape closes it and focus returns to the reference.
  7. Rule: an internal link to another chapter becomes an in-app link to that chapter and offset; following it pushes the current position on a back stack of at most 50 entries; Back pops one.
  8. Rule: an external link shows 'Leave Learning HUB for example.com?' with Open and Cancel; the link opens in a new tab with no opener.
  9. Rule: a footnote whose target is missing keeps its marker as plain text and counts a loss 'footnote target missing' (CNV-001).
  10. Rule: superscript and subscript are kept as `^2^` and `~2~`, or as Unicode characters for digits when that is lossless.
- **Data:** Stored text with `[^id]` definitions; no new column; back stack is component state.
- **API and events:** Import conversion rules in `htmlFragmentToMarkdown` (new); reader popover (client).
- **UI:** Footnote button, popover, back control, leave site dialog.
- **Repo placement:** `packages/core/src/reading/epub-links.ts` (new), tests `packages/core/tests/epub-links.test.ts` (new)
- **Dependencies:** EPB-001
- **Acceptance:**
  - [ ] The noteref sample becomes a footnote reference with a definition `See chapter 3.`.
  - [ ] The marker is no longer fused to the previous word.
  - [ ] Following a chapter link then pressing Back returns to the exact offset.
  - [ ] An external link asks before leaving.
  - [ ] The popover opens with the keyboard and closes with Escape, returning focus.
  - [ ] `mc<sup>2</sup>` is stored as an exponent, not `mc2`.
- **Test plan:** Tests (core import; none exist for EPUB notes): `noteref_fused_today` (documents `divides.1 Then`), `noteref_becomes_footnote_reference` (fails today), `footnote_definition_at_chapter_end`, `missing_target_marker_kept_loss_counted`, `internal_link_dropped_today` (documents), `internal_link_kept_with_offset` (fails today), `sup_position_lost_today` (documents `mc2`), `sup_kept_as_exponent` (fails today); web: `back_stack_returns_exact_offset`, `back_stack_max_50`, `external_link_confirm_dialog`, `popover_keyboard_and_escape_focus_return`.
- **Sources:** `packages/core/src/ingest.ts` (lines 88 to 125 and 126 to 275: `htmlFragmentToMarkdown`, `extractEpubBytes`) read in full for those ranges; the outputs quoted below come from running copies of those functions with the repo's own `archive-limits.ts` and fflate, on small EPUB files built here (not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/epub-links.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: footnotes, links, the popover and back stack do not exist; chapters import as flat text (`[x]`, observed); the old UI rules describe a viewer that is not in the repo files read.
- **Arabic and RTL:** Footnote labels in Arabic books may use Arabic digits and are kept as written; the popover mirrors in a right to left layout.

### EPB-004 Fixed layout and comics in EPUB

- **Parent / sub-features:** EPB-001.
- **What it does:** Fixed layout and comics today: an EPUB made of page images is refused at import with an error, because only text is read.
- **Rules and edge cases:**
  1. Observed: a fixed layout EPUB (rendition layout `pre-paginated` in the metadata, one page file holding only an svg with an image) fails with the error 'EPUB contains no readable text chapters (DRM-protected or image-only)'; nothing is imported.
  2. Observed: an `<img>` page gives empty text (the alt text is dropped as well), and an `svg` is removed before conversion, so image only chapters are skipped by the rule that drops chapters under 20 characters.
  3. Verified by reading: the metadata flag for fixed layout is not read anywhere in `extractEpubBytes`; images, fonts and style files are never inflated by design (a comment says so), so no page images are available to a viewer.
  4. Observed defect: an OPF item whose address contains a `%` that is not a valid escape (for example `100%.xhtml`) makes the whole import fail with a raw `URIError: URI malformed`, because `decodeURIComponent` is not guarded; an address with `%20` works.
  5. Observed: chapters of 20 characters or more are kept (a dedication of 20 characters is kept, shorter ones dropped without a message).
  6. Rule: fixed layout is detected from the OPF metadata (`rendition:layout` is `pre-paginated`) and from `viewport` meta in the page; it is stored as `layout: 'fixed'` on the source.
  7. Rule: for a fixed layout book the import keeps the page images (bounded: at most 400 pages, 8 MB per image, 200 MB total, proposal) and shows a viewer with zoom, pan and two page spreads; the alt text, if any, is the page's text for screen readers.
  8. Rule: when a fixed layout book has a text layer (text in the page file), the text is kept for search and listening, and the image is the display.
  9. Rule: text options (font, size, spacing) show 'Not available for fixed layout books' and are disabled.
  10. Rule: a book that is image only and not marked fixed layout gets the same viewer, with a notice 'This book has no text'.
  11. Rule: a `%` that is not a valid escape in an OPF address is used as it is (never throws); the import error text says which file failed.
  12. Rule: dropped short chapters are counted in the import summary ('2 short sections skipped').
- **Data:** Proposed source fields `layout` (`reflow` or `fixed`), `page_count`; page images kept as assets with a size cap; migration 088 placeholder.
- **API and events:** `extractEpubBytes` (extend to read layout and images); viewer client side.
- **UI:** Fixed viewer with zoom, pan, spreads; disabled text options with a reason; import summary line.
- **Repo placement:** `packages/core/src/reading/epub-fixed.ts` (new), tests `packages/core/tests/epub-fixed.test.ts` (new)
- **Dependencies:** MAG-003, BMK-007
- **Acceptance:**
  - [ ] The fixed sample imports as a one page fixed layout book, not an error.
  - [ ] Text options are disabled with the reason.
  - [ ] `100%.xhtml` imports without a URIError.
  - [ ] A book with 500 pages is refused with a clear limit message or imports 400 pages and says so.
  - [ ] An image only reflow book opens in the viewer with a no text notice.
  - [ ] The import summary reports skipped short sections.
- **Test plan:** Tests (core import, using small built EPUB fixtures; none exist for these): `fixed_layout_refused_today` (documents the error), `fixed_layout_imports_pages` (fails today), `layout_flag_read_from_opf`, `percent_href_urierror_today` (documents), `percent_href_imports` (fails today), `percent20_href_imports`, `short_chapter_under_20_dropped_today`, `short_chapters_counted_in_summary`, `image_only_reflow_viewer_notice`, `pages_over_400_limit_message`, `image_over_8mb_refused`; web: `text_options_disabled_for_fixed`, `spread_two_pages`.
- **Sources:** `packages/core/src/ingest.ts` (lines 88 to 125 and 126 to 275: `htmlFragmentToMarkdown`, `extractEpubBytes`) read in full for those ranges; the outputs quoted below come from running copies of those functions with the repo's own `archive-limits.ts` and fflate, on small EPUB files built here (not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/FixedLayoutSpread.tsx`, `apps/web/src/server/handlers/reading/page/route.ts`, `apps/web/src/server/reading-book.ts`. 3 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: fixed layout and comics are not supported (observed: refused at import); the EPUB text import with limits, spine order and short chapter rule exists (`[x]`, observed); the percent address crash is a defect.
- **Arabic and RTL:** Right to left comics (manga) use right to left page order; the spine's `page-progression-direction` attribute must be read to set the spread order (not read by the importer today, by reading).

### EPB-005 Search inside a book

- **Parent / sub-features:** EPB-001.
- **What it does:** Search finds text across chapters with hits listed by chapter.
- **Rules and edge cases:**
  1. Search is local.
  2. Results show a snippet and chapter.
  3. Hits highlight in the text.
  4. Arabic fold applies.
  5. Regex is not offered.
  6. Result count is the true total.
- **Data:** index.
- **API and events:** none.
- **UI:** a search panel.
- **Repo placement:** `packages/core/src/reading/book-search.ts` (new), tests `packages/core/tests/book-search.test.ts` (new)
- **Dependencies:** EPB-001, CHR-005
- **Acceptance:**
  - [ ] Local search.
  - [ ] Chapter grouping.
  - [ ] Highlights.
  - [ ] Arabic fold.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderSearchSheet.tsx`, `apps/web/src/server/handlers/reading/search/route.ts`, `packages/core/src/reading/book-search.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic fold per shared rule.

### EPB-006 Audio annotations

- **Parent / sub-features:** EPB-001.
- **What it does:** A user can attach a short voice note to a passage, stored on device and synced as a file.
- **Rules and edge cases:**
  1. Max length 5 minutes (proposal).
  2. Recording needs permission asked in context.
  3. Playback has speed and a visible transcript if one is made on device.
  4. Delete removes the file.
  5. The note appears in the annotation list with a duration.
  6. Audio is never uploaded for analysis.
- **Data:** file plus annotation row.
- **API and events:** event `reading.voice_note`.
- **UI:** a record button.
- **Repo placement:** `packages/core/src/reading/voice-note.ts` (new), tests `packages/core/tests/voice-note.test.ts` (new)
- **Dependencies:** ARV-001, VOX-001
- **Acceptance:**
  - [ ] Length limit holds.
  - [ ] Permission in context.
  - [ ] Duration in list.
  - [ ] No analysis upload.
- **Test plan:** manual.
- **Sources:** our design; transcript quality unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EPB-007 Collections and shelves

- **Parent / sub-features:** EPB-001.
- **What it does:** Documents can be grouped into shelves with a manual order.
- **Rules and edge cases:**
  1. A document can be on many shelves.
  2. Shelf order is manual.
  3. Deleting a shelf never deletes documents.
  4. Shelf names are up to 60 characters.
  5. Shelves sync.
  6. A default shelf for unfiled items exists.
- **Data:** `shelves`, migration `069` (placeholder).
- **API and events:** event `reading.shelf_changed`.
- **UI:** a shelf list.
- **Repo placement:** `packages/core/src/reading/shelves.ts` (new), tests `packages/core/tests/shelves.test.ts` (new)
- **Dependencies:** RDG-001
- **Acceptance:**
  - [ ] Many to many.
  - [ ] Delete keeps documents.
  - [ ] Manual order.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EPB-008 Reading import and export of data

- **Parent / sub-features:** EPB-001.
- **What it does:** Reading data (positions, bookmarks, notes) exports as JSON and imports back without duplicates.
- **Rules and edge cases:**
  1. Export includes ids and anchors.
  2. Import matches documents by file hash.
  3. Unmatched data is listed, not dropped.
  4. Duplicates are skipped.
  5. Import runs in the background above 1000 items.
  6. The format is documented.
- **Data:** none.
- **API and events:** `POST /api/reading/import`.
- **UI:** an import wizard.
- **Repo placement:** `packages/core/src/reading/data-io.ts` (new), tests `packages/core/tests/data-io.test.ts` (new)
- **Dependencies:** ARV-008, BMK-004
- **Acceptance:**
  - [ ] Round trip lossless.
  - [ ] Hash match.
  - [ ] Unmatched listed.
  - [ ] Format documented.
- **Test plan:** round trip test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
