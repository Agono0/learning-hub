# 18.23 Bookmarks, goals and reading layout

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading.ts` exists and the import graph reaches it; `packages/core/tests/reading-extractor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover bookmarks, outline, resume, goals, statistics and page layout. Annotation review is 18.22.

### BMK-001 Bookmarks and reading marks

- **Parent / sub-features:** BMK-000 bookmarks. Children BMK-002 to BMK-008.
- **What it does:** A reader can bookmark a position with an optional name, and see all bookmarks of a document.
- **Rules and edge cases:**
  1. A bookmark stores the document, a locator and an excerpt of up to 80 characters.
  2. The locator follows ANN anchoring so it survives reflow.
  3. A page corner tap or a key toggles a bookmark.
  4. Duplicate bookmarks at the same locator are merged.
  5. Bookmarks list in document order.
  6. Bookmarks sync and work offline.
- **Data:** `bookmarks`, migration `065` (placeholder).
- **API and events:** `POST /api/reading/bookmarks`; event `reading.bookmarked`.
- **UI:** a corner mark and a list.
- **Repo placement:** `packages/core/src/reading/bookmarks.ts` (new), tests `packages/core/tests/bookmarks.test.ts` (new)
- **Dependencies:** ANN-001, RDG-001
- **Acceptance:**
  - [ ] Toggle works by tap and key.
  - [ ] Locator survives reflow.
  - [ ] Duplicates merge.
  - [ ] Works offline.
- **Test plan:** unit and manual.
- **Sources:** `packages/core/src/reading.ts` (verified) for position state.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/LayoutPanel.tsx`, `packages/core/src/reading/bookmarks.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** the corner mark sits on the binding side and mirrors for RTL documents.

### BMK-002 Named bookmarks and colors

- **Parent / sub-features:** BMK-001.
- **What it does:** Bookmarks can have a name and one of five colors, with a text label for each color.
- **Rules and edge cases:**
  1. The color name is stored as text so color is never alone.
  2. Names are up to 60 characters.
  3. Rename is inline.
  4. Default name is the nearest heading.
  5. Color choice is remembered per document.
  6. Names are searchable.
- **Data:** bookmark columns.
- **API and events:** `PATCH /api/reading/bookmarks/:id`.
- **UI:** a name field and color picker.
- **Repo placement:** `packages/core/src/reading/bookmark-meta.ts` (new), tests `packages/core/tests/bookmark-meta.test.ts` (new)
- **Dependencies:** BMK-001
- **Acceptance:**
  - [ ] Color has a text label.
  - [ ] Default is the nearest heading.
  - [ ] Rename is inline.
  - [ ] Names searchable.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/bookmark-meta.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** names take their own direction.

### BMK-003 Chapter and heading outline

- **Parent / sub-features:** BMK-001.
- **What it does:** An outline panel lists headings with the current one marked and tap to jump.
- **Rules and edge cases:**
  1. The outline comes from the document structure, or from detected headings with a label saying detected.
  2. The current heading is marked by text as well as style.
  3. Collapsing a level persists per document.
  4. Outline works for PDF bookmarks and EPUB navigation.
  5. A document with no outline shows page thumbnails instead.
  6. The outline is reachable by keyboard.
- **Data:** derived.
- **API and events:** none.
- **UI:** an outline panel.
- **Repo placement:** `packages/core/src/reading/outline.ts` (new), tests `packages/core/tests/outline.test.ts` (new)
- **Dependencies:** BMK-001, PGM-001
- **Acceptance:**
  - [ ] Outline from structure or detection.
  - [ ] Current heading marked.
  - [ ] Fallback to thumbnails.
  - [ ] Keyboard reachable.
- **Test plan:** unit with sample structures.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** outline indentation mirrors for RTL.

### BMK-004 Reading position and resume

- **Parent / sub-features:** BMK-001.
- **What it does:** The app saves the last position per document and resumes with a clear note of where.
- **Rules and edge cases:**
  1. The position saves on page change and on leaving.
  2. The resume card shows page label and heading.
  3. Resume across devices follows HND-001.
  4. A document changed since last read resumes by nearest text anchor.
  5. Position is never saved while the user is skimming with the scrub bar until released.
  6. A reset to start is one action.
- **Data:** position row.
- **API and events:** event `reading.position_saved`.
- **UI:** a resume card.
- **Repo placement:** `packages/core/src/reading/resume.ts` (new), tests `packages/core/tests/resume.test.ts` (new)
- **Dependencies:** HND-001, ANN-001
- **Acceptance:**
  - [ ] Position saves and resumes.
  - [ ] Changed documents use anchors.
  - [ ] Scrub does not save.
  - [ ] Reset exists.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BMK-005 Goals and gentle pacing

- **Parent / sub-features:** BMK-001.
- **What it does:** A user can set a reading goal in pages or minutes per week and sees progress without streak pressure.
- **Rules and edge cases:**
  1. Goals are optional and off by default.
  2. Progress shows as a plain number and a bar with text.
  3. Missing a week has no penalty text.
  4. Goals can be paused.
  5. Reading time counts only while the page is visible and active (proposal 30 second idle cutoff).
  6. Numbers are local first and sync.
- **Data:** `reading_goals`, migration `065` (placeholder).
- **API and events:** event `reading.goal_set`.
- **UI:** a goal card.
- **Repo placement:** `packages/core/src/reading/goals.ts` (new), tests `packages/core/tests/goals.test.ts` (new)
- **Dependencies:** BMK-004
- **Acceptance:**
  - [ ] Off by default.
  - [ ] No penalty text.
  - [ ] Idle cutoff holds.
  - [ ] Pause works.
- **Test plan:** unit.
- **Sources:** our design; the no pressure wording follows the product tone rules in LANES.md (read).
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/ProgressPanel.tsx`, `packages/core/src/reading/goals.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BMK-006 Reading statistics view

- **Parent / sub-features:** BMK-001.
- **What it does:** A private view shows time read, pages and documents finished per week, with no social comparison.
- **Rules and edge cases:**
  1. Stats are computed on device.
  2. The view shows 12 weeks.
  3. Numbers match the goal counts.
  4. No sharing from this view.
  5. Export as CSV exists.
  6. Deleting a document keeps its counts unless chosen.
- **Data:** aggregates.
- **API and events:** none.
- **UI:** a stats page.
- **Repo placement:** `packages/core/src/reading/stats.ts` (new), tests `packages/core/tests/stats.test.ts` (new)
- **Dependencies:** BMK-005
- **Acceptance:**
  - [ ] 12 weeks shown.
  - [ ] No sharing.
  - [ ] CSV works.
  - [ ] Counts match goals.
- **Test plan:** unit.
- **Sources:** no analytics; local computation only.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/ProgressPanel.tsx`, `packages/core/src/reading/stats.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BMK-007 Dual page and spread layout

- **Parent / sub-features:** BMK-001.
- **What it does:** Wide screens can show two pages side by side, with a cover offset option.
- **Rules and edge cases:**
  1. Spread appears at 900 px or wider (proposal).
  2. A cover offset toggle moves page pairing.
  3. Zoom applies to the spread.
  4. Annotations work on both pages.
  5. Single page is always one tap away.
  6. RTL documents pair from right to left.
- **Data:** view pref.
- **API and events:** none.
- **UI:** a layout toggle.
- **Repo placement:** `packages/core/src/reading/spread.ts` (new), tests `packages/core/tests/spread.test.ts` (new)
- **Dependencies:** MAG-001, PGM-001
- **Acceptance:**
  - [ ] Spread at the width limit.
  - [ ] Offset toggle works.
  - [ ] Annotations on both pages.
  - [ ] RTL pairing right to left.
- **Test plan:** visual check.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/spread.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** RTL documents show the first page on the right.

### BMK-008 Split view reading and notes

- **Parent / sub-features:** BMK-001.
- **What it does:** A split view shows the document and a notes pane together, with notes linked to the visible page.
- **Rules and edge cases:**
  1. The notes pane shows notes of the visible pages.
  2. Typing a note in the pane anchors it to the selection.
  3. The pane can be left or right.
  4. On small screens the split becomes tabs.
  5. Focus order is document then pane.
  6. Layout persists per device.
- **Data:** view pref.
- **API and events:** none.
- **UI:** a split layout.
- **Repo placement:** `packages/core/src/reading/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** ARV-001, BMK-007
- **Acceptance:**
  - [ ] Notes follow visible pages.
  - [ ] Small screens use tabs.
  - [ ] Focus order holds.
  - [ ] Persists per device.
- **Test plan:** visual and manual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/split.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** the pane side mirrors by default for RTL.
