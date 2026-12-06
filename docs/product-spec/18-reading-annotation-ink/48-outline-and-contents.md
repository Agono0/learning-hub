# 18.48 Outline and contents

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/outline/build.ts` exists and the import graph reaches it; `packages/core/tests/outline-build.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/build.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/pane.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/search.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/build.ts`, `packages/core/src/outline/guess.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/notes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/progress.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/jump.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/outline/fixtures.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
