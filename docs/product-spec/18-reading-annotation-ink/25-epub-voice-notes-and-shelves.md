# 18.25 EPUB, voice notes and shelves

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
- **Dependencies:** ['RDG-001', 'BMK-003']
- **Acceptance:**
  - [ ] DRM files refused.
  - [ ] Scripts never run.
  - [ ] Chapters from navigation.
  - [ ] Original unchanged.
- **Test plan:** fixture EPUB test.
- **Sources:** `packages/core/src/ingest.ts` (verified) for ingest flow; EPUB parser choice open (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Dependencies:** ['ANN-001', 'EPB-001']
- **Acceptance:**
  - [ ] Anchors survive font changes.
  - [ ] Quote fallback works.
  - [ ] Failure is shown.
  - [ ] Cross device equal.
- **Test plan:** unit.
- **Sources:** `packages/core/src/anchored/` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### EPB-003 EPUB footnotes and links
- **Parent / sub-features:** EPB-001.
- **What it does:** Footnotes open in a popover and internal links keep a back stack.
- **Rules and edge cases:**
  1. Footnote popover shows text and a go to source link.
  2. Internal links push a back stack entry.
  3. External links ask before leaving.
  4. Back returns to the exact position.
  5. Popover is keyboard reachable.
  6. Footnotes are listed in the outline option.
- **Data:** none.
- **API and events:** none.
- **UI:** a popover.
- **Repo placement:** `packages/core/src/reading/epub-links.ts` (new), tests `packages/core/tests/epub-links.test.ts` (new)
- **Dependencies:** ['EPB-001']
- **Acceptance:**
  - [ ] Popover works.
  - [ ] Back returns exactly.
  - [ ] External asks.
  - [ ] Keyboard works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** footnote markers keep their Arabic digits as in the source.

### EPB-004 Fixed layout and comics in EPUB
- **Parent / sub-features:** EPB-001.
- **What it does:** Fixed layout EPUB shows page images with zoom and no reflow, with a note that text options do not apply.
- **Rules and edge cases:**
  1. Fixed layout is detected from metadata.
  2. Zoom and pan follow MAG-003.
  3. Ink works as on PDFs.
  4. Text options show not applicable.
  5. Two page spread follows BMK-007.
  6. Large images are decoded lazily.
- **Data:** none.
- **API and events:** none.
- **UI:** a fixed viewer.
- **Repo placement:** `packages/core/src/reading/epub-fixed.ts` (new), tests `packages/core/tests/epub-fixed.test.ts` (new)
- **Dependencies:** ['MAG-003', 'BMK-007']
- **Acceptance:**
  - [ ] Detected from metadata.
  - [ ] Ink works.
  - [ ] Options show not applicable.
  - [ ] Lazy decode.
- **Test plan:** fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Dependencies:** ['EPB-001', 'CHR-005']
- **Acceptance:**
  - [ ] Local search.
  - [ ] Chapter grouping.
  - [ ] Highlights.
  - [ ] Arabic fold.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Dependencies:** ['ARV-001', 'VOX-001']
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
- **Dependencies:** ['RDG-001']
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
- **Dependencies:** ['ARV-008', 'BMK-004']
- **Acceptance:**
  - [ ] Round trip lossless.
  - [ ] Hash match.
  - [ ] Unmatched listed.
  - [ ] Format documented.
- **Test plan:** round trip test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
