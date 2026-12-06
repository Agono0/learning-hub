# 18.61 Chunked reading and breaks

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/chunks/done.ts` exists and the import graph reaches it; `packages/core/tests/chunks-done.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover splitting long readings into chunks with progress and rest. Core reading is 18.4.

### TKN-001 Split a long reading into parts

- **Parent / sub-features:** TKN-000 chunking. Children TKN-002 to TKN-008.
- **What it does:** Users split a document into named parts by page ranges or headings.
- **Rules and edge cases:**
  1. Parts list.
  2. Edit ranges.
  3. Progress per part.
  4. Anchors stay.
  5. Export parts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] Parts have progress.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/notices.ts`, `packages/core/src/chunks/split.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-002 Part goals and scheduling

- **Parent / sub-features:** TKN-001.
- **What it does:** Parts can have target dates spread across days.
- **Rules and edge cases:**
  1. Even spread option.
  2. Edit.
  3. Overdue text.
  4. Zone.
  5. Reminder links.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/schedule.ts` (new), tests `packages/core/tests/schedule.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] Spread computed.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/schedule.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-003 Part completion

- **Parent / sub-features:** TKN-001.
- **What it does:** Marking a part done updates the list progress.
- **Rules and edge cases:**
  1. Manual and auto.
  2. Undo.
  3. Text state.
  4. Sync.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/done.ts` (new), tests `packages/core/tests/done.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] Progress updates.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/done.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-004 Part notes summary

- **Parent / sub-features:** TKN-001.
- **What it does:** Each part has a short summary note with a prompt.
- **Rules and edge cases:**
  1. Optional.
  2. Template.
  3. Shows in list.
  4. Export.
  5. Search.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/summary.ts` (new), tests `packages/core/tests/summary.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] Summary shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/summary.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-005 Reading in the order of parts

- **Parent / sub-features:** TKN-001.
- **What it does:** Next part opens at the next start.
- **Rules and edge cases:**
  1. Continue button.
  2. Skip.
  3. Order edit.
  4. Keyboard.
  5. Resume rules.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/next.ts` (new), tests `packages/core/tests/next.test.ts` (new)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] Next opens.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/next.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-006 Part level highlights view

- **Parent / sub-features:** TKN-001.
- **What it does:** A view of highlights by part.
- **Rules and edge cases:**
  1. Group.
  2. Counts.
  3. Filter.
  4. Export.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/highlights.ts` (new), tests `packages/core/tests/highlights.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Grouped by part.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/highlights.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-007 Shared reading parts

- **Parent / sub-features:** TKN-001.
- **What it does:** Parts export as a plan text for others, no accounts shared.
- **Rules and edge cases:**
  1. Text.
  2. Dates.
  3. No private notes.
  4. Preview.
  5. Arabic.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/chunks/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** TKN-002
- **Acceptance:**
  - [ ] Notes excluded.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/export.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TKN-008 Chunk tests

- **Parent / sub-features:** TKN-001.
- **What it does:** Named tests for splitting a reading into parts: range edits, overlaps, gaps, progress and sync, with exact page ranges.
- **Rules and edge cases:**
  1. Fixture: a 100 page document split into parts A 1 to 30, B 31 to 70, C 71 to 100.
  2. Overlap case: editing A to 1 to 35 overlaps B; the edit is refused with `overlap:A,B` or auto trimmed B to 36 to 70 depending on the setting; the default is refuse and the error names both parts.
  3. Gap case: editing B to 31 to 60 leaves pages 61 to 70 in no part; the screen shows 'Pages 61 to 70 are not in any part' and offers to add a part; saving is allowed.
  4. Bounds case: a part 0 to 10 or 90 to 120 is refused with `out_of_range`; a part with start greater than end is refused with `bad_range`.
  5. Progress case: reading to page 45 gives A 100 percent, B `(45-31+1)/(70-31+1)` = 15/40 = 37.5 percent, C 0 percent, and total 45 percent; the display rounds to whole numbers (38 percent and 45 percent).
  6. Anchor case: a highlight at page 40 stays in B after A is edited to 1 to 25 (anchors are by page and text, not by part).
  7. Sync case: two devices split the same document differently at 10:00:00 and 10:00:05; the later split wins as a whole (parts are one value, not merged by part), and the earlier is kept as a version.
  8. Export case: exporting parts gives 3 files named from the part names plus page ranges, in order.
- **Data:** Fixtures: 100 page document, 3 parts, 2 sync versions.
- **API and events:** Functions under test: `splitDocument(doc, ranges)`, `validateRanges`, `partProgress(parts, page)`.
- **UI:** Render test: the gap notice is polite and lists the exact page range.
- **Repo placement:** `packages/core/src/chunks/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TKN-001
- **Acceptance:**
  - [ ] The overlap edit is refused naming A and B.
  - [ ] The gap notice names pages 61 to 70.
  - [ ] Progress at page 45 is 100, 38 and 0 percent with total 45 percent.
  - [ ] A highlight keeps its part membership by page.
  - [ ] The later split wins and the older is kept as a version.
- **Test plan:** Vitest `packages/core/tests/reading-parts.test.ts`: `overlap_refused_names_a_b`, `gap_notice_61_to_70`, `out_of_range_refused`, `bad_range_refused`, `progress_page_45_values`, `highlight_stays_in_b`, `later_split_wins_keeps_version`, `export_three_named_files`.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/chunks/notices.ts`, `packages/core/src/chunks/split.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: splitting does not exist; the chunk by day logic in `nextFragment` (`packages/core/src/reading.ts`, read) works on words and not on pages.
- **Arabic and RTL:** no direction-specific behavior.
