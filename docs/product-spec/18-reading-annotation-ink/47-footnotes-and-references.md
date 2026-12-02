# 18.47 Footnotes and references in the reader

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover footnotes, endnotes and cross references in documents. Core reading is 18.4.

### FTR-001 Footnote popovers

- **Parent / sub-features:** FTR-000 footnotes. Children FTR-002 to FTR-008.
- **What it does:** Tapping a footnote mark shows its text in a popover with a go to link.
- **Rules and edge cases:**
  1. Popover is keyboard reachable.
  2. Back returns to the spot.
  3. Works in EPUB and web copies.
  4. Long notes scroll.
  5. Screen reader reads the note.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/popover.ts` (new), tests `packages/core/tests/popover.test.ts` (new)
- **Dependencies:** RDG-001
- **Acceptance:**
  - [ ] Back returns.
  - [ ] Reads aloud.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/footnotes/parse.ts` and `xref.ts`: markers found in the bracket, caret and symbol forms, notes found in the four line forms, markers matched to notes by label, a marker with no note kept in place and marked `missing`, an orphan note counted, and a back stack that holds ten places and returns them newest first. `[ ]` the popover itself, its keyboard reach, reading the note aloud and the Back control are UI.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.

### FTR-002 Endnotes and return links

- **Parent / sub-features:** FTR-001.
- **What it does:** Endnotes link back to their marker.
- **Rules and edge cases:**
  1. Two way links.
  2. Return restores position.
  3. Numbering preserved.
  4. Missing target marked.
  5. Both languages numerals.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/endnotes.ts` (new), tests `packages/core/tests/endnotes.test.ts` (new)
- **Dependencies:** FTR-001
- **Acceptance:**
  - [ ] Return works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/footnotes/endnotes.ts`: endnotes with a return offset for every marker that has one, numbering taken from the document rather than from position, and the label shown in the reader's numeral set (Latin or Arabic-Indic) while the stored label never changes. `[ ]` the return control and the position restore are UI.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.

### FTR-003 Cross references inside documents

- **Parent / sub-features:** FTR-001.
- **What it does:** Internal links jump and keep a back stack.
- **Rules and edge cases:**
  1. Back stack depth 10.
  2. Back button visible.
  3. Keyboard shortcut.
  4. Works for PDF links.
  5. Broken link message.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/xref.ts` (new), tests `packages/core/tests/xref.test.ts` (new)
- **Dependencies:** FTR-001
- **Acceptance:**
  - [ ] Back stack works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/footnotes/xref.ts`: the ten place back stack, pop returning nowhere as null rather than moving the reader, and a broken link notice with a key. `[ ]` the Back button, the keyboard shortcut and PDF link following are UI; an internal link's target resolution is the viewer's.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.

### FTR-004 Reference lists and links to sources

- **Parent / sub-features:** FTR-001.
- **What it does:** Bibliography entries can be saved as source records.
- **Rules and edge cases:**
  1. Parse local only.
  2. User confirms fields.
  3. Link to citation entries.
  4. No lookup service.
  5. Unparsed shown as text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/refs.ts` (new), tests `packages/core/tests/refs.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Confirm step.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` not built. `packages/core/src/footnotes/refs.ts` (parsing a reference list into fields for the reader to confirm) is not in this branch; the entry keeps its rules and nothing here claims them.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.

### FTR-005 Footnotes in notes you write

- **Parent / sub-features:** FTR-001.
- **What it does:** Notes support footnotes with numbering and export.
- **Rules and edge cases:**
  1. Auto numbering.
  2. Move on reorder.
  3. Export to markdown footnotes.
  4. Delete cleans up.
  5. RTL placement.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/notes.ts` (new), tests `packages/core/tests/notes.test.ts` (new)
- **Dependencies:** FTR-001
- **Acceptance:**
  - [ ] Numbering updates.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/footnotes/notes.ts`: numbering follows marker order so a moved paragraph renumbers itself, deleting a marker drops its note and leaves the rest numbered, the next label is one past the highest, and the export is Markdown footnote syntax. `[ ]` the editor's own footnote insertion and the RTL placement are UI.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.

### FTR-006 Search inside footnotes

- **Parent / sub-features:** FTR-001.
- **What it does:** Search covers footnote text and labels the hit.
- **Rules and edge cases:**
  1. Hit label says footnote.
  2. Jump to marker.
  3. Filter option.
  4. Arabic normalization.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** FTR-001
- **Acceptance:**
  - [ ] Hit labeled.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/footnotes/search.ts`: footnote text searched with the app's Arabic folding, the hit ranges mapped onto the original text, every hit labelled as a footnote with a key rather than a hardcoded word, the marker offset carried for the jump, and an empty state. `[ ]` the result row and the jump are UI.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.

### FTR-007 Footnotes in print and export

- **Parent / sub-features:** FTR-001.
- **What it does:** Exports place footnotes at page bottom or end by choice.
- **Rules and edge cases:**
  1. Option.
  2. Numbers preserved.
  3. Links kept in PDF.
  4. Large notes split.
  5. Tested sample.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** FTR-001
- **Acceptance:**
  - [ ] Option works.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/footnotes/export.ts`: page bottom or end placement (page notes follow the markers, endnotes follow the label order), the document's numbers kept, the labels that are linked reported so a PDF export can keep the links, and a note too long for the space split at a sentence or word boundary rather than cut mid-word, with the split reported. `[ ]` the PDF layout itself is the exporter's work.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.

### FTR-008 Footnote tests

- **Parent / sub-features:** FTR-001.
- **What it does:** Tests across formats for marker and text matching.
- **Rules and edge cases:**
  1. Fixtures EPUB, HTML, PDF.
  2. Marker count equals note count.
  3. Broken cases.
  4. Back stack cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/footnotes/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** FTR-001
- **Acceptance:**
  - [ ] Counts match on fixtures.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[x]` the fixtures below in `packages/core/tests/footnotes.test.ts` (13 cases): a well formed document where marker and note counts match, a marker with no note marked rather than dropped, an orphan note counted, the three marker forms and the four note line forms read, endnote return offsets, numbering preserved, both numeral sets, the ten place back stack, renumbering after a move, the Markdown export, an Arabic folded search hit, and a long note split without cutting a word. `[ ]` the per entry test file names in the repo placements (`popover.test.ts`, `endnotes.test.ts`, `xref.test.ts`, `refs.test.ts`, `notes.test.ts`, `search.test.ts`, `export.test.ts`, `tests.test.ts`) collide with existing files, `notes.test.ts` among them, so every case lives in `packages/core/tests/footnotes.test.ts`.
- **Arabic and RTL:** footnote labels print in the reader's numeral set (Arabic-Indic when the reader uses them) while the stored label stays Latin, and footnote search folds Arabic so a note with أ is found by typing ا. The 11 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-footnotes.ts` in both locales, with the orphan count using all six Arabic plural categories. Placement of the note block in a right to left page is UI.
