# 18.48 Outline and contents

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover document outlines, contents panes and navigation. Core reading is 18.4.

### OTL-001 Outline from document structure

- **Parent / sub-features:** OTL-000 outline. Children OTL-002 to OTL-008.
- **What it does:** The outline uses headings, bookmarks or the EPUB nav document.
- **Rules and edge cases:**
  1. PDF outline when present.
  2. Headings fallback.
  3. Page numbers shown.
  4. Empty state message.
  5. Large outlines virtualize.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/build.ts` (new), tests `packages/core/tests/build.test.ts` (new)
- **Dependencies:** RDG-001
- **Acceptance:**
  - [ ] Outline appears for 3 fixtures.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/outline/build.ts`: the outline comes from the PDF outline when the viewer has one, then the EPUB nav document, then the document's own headings, and an empty document gets a message instead of a blank pane. Deeper than six levels clamps at six and keeps the entry, a node with no title is dropped and counted, a page of zero or less clamps to the first page, and a document over 2000 entries is cut with the number cut. `entryAtPage` and `entryAtWord` give the section the reader is in. `[ ]` reading a real PDF's outline object and a real EPUB nav file is the viewer's work, and the pane is UI.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.

### OTL-002 Contents pane behavior

- **Parent / sub-features:** OTL-001.
- **What it does:** A pane shows the outline with current position highlighted.
- **Rules and edge cases:**
  1. Highlight follows.
  2. Collapse and expand.
  3. Keyboard tree roles.
  4. Remember state.
  5. RTL placement.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/pane.ts` (new), tests `packages/core/tests/pane.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] Tree roles present.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/outline/pane.ts`: open and close, the path of ancestors to open for a jump, the visible rows, the current entry from the reading position, a remembered state that round trips and refuses a corrupt one, the tree item attributes (`role`, `aria-level`, `aria-expanded` only when there are children, `aria-selected`), and the side the pane takes in a right to left document. `[ ]` the pane component, its focus order and its scroll are UI.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.

### OTL-003 Search within outline

- **Parent / sub-features:** OTL-001.
- **What it does:** Filter the outline by text.
- **Rules and edge cases:**
  1. Live filter.
  2. Matches highlighted.
  3. Clear button.
  4. Arabic normalization.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] Filter works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/outline/search.ts`: filter by title with the app's Arabic folding, the match ranges mapped back onto the original title so the pane highlights the hit without searching a folded string again, the path shown with each result, the count, and an empty state for a search that matched nothing. `[ ]` the result rows and the highlight rendering are UI.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.

### OTL-004 Generated outline when none exists

- **Parent / sub-features:** OTL-001.
- **What it does:** If a document has no outline, headings are guessed from font sizes with a note.
- **Rules and edge cases:**
  1. Marked as guessed.
  2. User can edit titles.
  3. Local only.
  4. Off option.
  5. Not saved unless edited.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/guess.ts` (new), tests `packages/core/tests/guess.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] Guess marked.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/outline/guess.ts`: levels from the distinct type sizes above the body size, the body size taken as the mode rather than the mean so one title cannot drag it up, every entry marked `guessed`, a rename that makes the entry the reader's, a switch to turn the guess off, and `shouldSave` false until something is renamed. `[ ]` measuring type sizes from a PDF is the extractor's work.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.

### OTL-005 Outline and notes together

- **Parent / sub-features:** OTL-001.
- **What it does:** Notes and highlights can show beside outline entries as counts.
- **Rules and edge cases:**
  1. Count badges.
  2. Filter to sections with notes.
  3. Jump to first note.
  4. Text twin for counts.
  5. Performance limit.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/notes.ts` (new), tests `packages/core/tests/notes.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Counts match.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/outline/notes.ts`: notes counted into the section they fall in by reading order, the sections with notes filtered out of the rest, the first note as the jump target, a text form for the count, and a cap of 500 per section that reports itself as a floor. `[ ]` the badges and the jump itself are UI.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.

### OTL-006 Section progress

- **Parent / sub-features:** OTL-001.
- **What it does:** Progress per section is shown as text and bar.
- **Rules and edge cases:**
  1. Read share computed locally.
  2. Hidden option.
  3. Not for ink pages.
  4. Updates after reading.
  5. Resets on request.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/progress.ts` (new), tests `packages/core/tests/progress.test.ts` (new)
- **Dependencies:** PRG-001
- **Acceptance:**
  - [ ] Percent correct on fixture.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/outline/progress.ts`: a share of each section from the reading position and the section offsets, rounded, with a hidden option, nothing at all for ink pages (a page of handwriting has no word offsets), a position that is not a number read as the start, and a reset. `[ ]` the bar and its text are UI.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.

### OTL-007 Previous and next section

- **Parent / sub-features:** OTL-001.
- **What it does:** Buttons and shortcuts jump between sections.
- **Rules and edge cases:**
  1. Keys proposal Alt arrows.
  2. Edge states.
  3. Announced.
  4. Works in all modes.
  5. Mobile buttons.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/jump.ts` (new), tests `packages/core/tests/jump.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] Jump lands on heading.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/outline/jump.ts`: previous and next in reading order, the edges reported as edges rather than wrapping, and an announcement with the section title for a keyboard user. `[ ]` the keys (Alt arrows are a proposal) and the mobile buttons are UI.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.

### OTL-008 Outline tests

- **Parent / sub-features:** OTL-001.
- **What it does:** Tests for parsing and navigation across formats.
- **Rules and edge cases:**
  1. Fixtures PDF, EPUB, HTML.
  2. Malformed outlines.
  3. Nested depth 6.
  4. Navigation cases.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/outline/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] All fixtures parse.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[x]` the fixtures below, all in `packages/core/tests/outline.test.ts` (19 cases). A PDF outline, an EPUB nav document and a heading list each parse; a malformed outline drops one node and keeps the rest; nine nested levels clamp at six and keep all nine entries; and the navigation cases cover the current section, previous, next and both edges. `[ ]` the per entry test file names in the repo placements (`build.test.ts`, `pane.test.ts`, `search.test.ts`, `notes.test.ts`, `progress.test.ts`, `jump.test.ts`, `tests.test.ts`) collide with existing files, `notes.test.ts` among them, so every case lives in `packages/core/tests/outline.test.ts`.
- **Arabic and RTL:** no direction-specific behavior in the outline itself; the pane mirrors to the right side in a right to left document (`paneSide`), and search folds Arabic so a heading with أ is found by typing ا. The 18 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-outline.ts` in both locales, and the two counting strings use all six Arabic plural categories.
