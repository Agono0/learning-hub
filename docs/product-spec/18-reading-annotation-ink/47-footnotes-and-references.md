# 18.47 Footnotes and references in the reader

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/footnotes/endnotes.ts` exists and the import graph reaches it; `packages/core/tests/footnotes-endnotes.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/pages/editor/SegmentView.tsx`, `packages/core/src/footnotes/parse.ts`, `packages/core/src/footnotes/popover.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/footnotes/endnotes.ts`, `packages/core/src/footnotes/parse.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/footnotes/types.ts`, `packages/core/src/footnotes/xref.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/footnotes/refs.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/footnotes/notes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/footnotes/search.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/footnotes/export.ts`, `packages/core/src/footnotes/types.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/footnotes/parse.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
