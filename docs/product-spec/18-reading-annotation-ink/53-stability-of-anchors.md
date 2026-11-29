# 18.53 Anchor stability

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how highlights and notes stay attached when documents change. Core reading is 18.4.

### STB-001 Anchor model
- **Parent / sub-features:** STB-000 anchors. Children STB-002 to STB-008.
- **What it does:** An anchor stores quote text, prefix, suffix, position and format specific location.
- **Rules and edge cases:**
  1. Multiple strategies.
  2. Prefix and suffix 32 characters (proposal).
  3. Version of anchor format.
  4. Stored with annotation.
  5. Docs in spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/model.ts` (new), tests `packages/core/tests/model.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Anchor has all parts.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-002 Re anchoring after reflow
- **Parent / sub-features:** STB-001.
- **What it does:** After font or layout change anchors resolve by text, not page.
- **Rules and edge cases:**
  1. Text match first.
  2. Fuzzy fallback.
  3. Confidence label.
  4. Never silent drop.
  5. Fixtures at three sizes.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/reflow.ts` (new), tests `packages/core/tests/reflow.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Resolve at three sizes.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-003 Document edits and replaced files
- **Parent / sub-features:** STB-001.
- **What it does:** When a file is replaced, anchors are re matched and unmatched ones are listed.
- **Rules and edge cases:**
  1. Report after replace.
  2. Keep unmatched as orphans.
  3. Manual re attach.
  4. Count.
  5. Undo replace.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/replace.ts` (new), tests `packages/core/tests/replace.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Orphans listed.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-004 Orphaned annotations
- **Parent / sub-features:** STB-001.
- **What it does:** Orphans show their quote and let the user re attach or keep.
- **Rules and edge cases:**
  1. List view.
  2. Search in doc for text.
  3. Keep as note.
  4. Delete.
  5. Badge count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/orphans.ts` (new), tests `packages/core/tests/orphans.test.ts` (new)
- **Dependencies:** STB-003
- **Acceptance:**
  - [ ] Re attach works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-005 PDF anchors
- **Parent / sub-features:** STB-001.
- **What it does:** PDF anchors use page and text positions with a text fallback.
- **Rules and edge cases:**
  1. Page index plus rects.
  2. Text fallback.
  3. Scanned PDFs use region.
  4. Rotation safe.
  5. Fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/pdf.ts` (new), tests `packages/core/tests/pdf.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Rotation safe.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-006 EPUB and HTML anchors
- **Parent / sub-features:** STB-001.
- **What it does:** Reflowable anchors use structural path plus text.
- **Rules and edge cases:**
  1. Path plus offsets.
  2. Text fallback.
  3. Versions of same book.
  4. Fixtures.
  5. Edge cases noted.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/epub.ts` (new), tests `packages/core/tests/epub.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Fallback works.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-007 Anchor performance
- **Parent / sub-features:** STB-001.
- **What it does:** Resolving many anchors stays fast.
- **Rules and edge cases:**
  1. Budget 200 ms for 500 anchors (proposal).
  2. Batch lookups.
  3. Cache results.
  4. Measure on low devices.
  5. Report.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/perf.ts` (new), tests `packages/core/tests/perf.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Budget met on test device.
- **Test plan:** Perf test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-008 Anchor tests
- **Parent / sub-features:** STB-001.
- **What it does:** Tests with generated edits and shifts.
- **Rules and edge cases:**
  1. Random edit tests.
  2. Shift tests.
  3. Known tricky texts.
  4. Arabic diacritics.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Diacritic case passes.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
