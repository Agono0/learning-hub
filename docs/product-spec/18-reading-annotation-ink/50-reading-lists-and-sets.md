# 18.50 Reading lists and sets

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/lists/create.ts` exists and the import graph reaches it; `packages/core/tests/lists-create.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover grouping documents into reading lists with order and progress. Core reading is 18.4.

### RLE-001 Create a reading list

- **Parent / sub-features:** RLE-000 reading lists. Children RLE-002 to RLE-008.
- **What it does:** A reading list holds documents in an order with a title and notes.
- **Rules and edge cases:**
  1. Many lists per user.
  2. Doc in many lists.
  3. Reorder by hand.
  4. Notes field.
  5. Local and synced.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/create.ts` (new), tests `packages/core/tests/create.test.ts` (new)
- **Dependencies:** RSM-002
- **Acceptance:**
  - [ ] Doc in two lists.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/lists/create.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-002 List progress

- **Parent / sub-features:** RLE-001.
- **What it does:** Progress is the share of documents finished and pages read.
- **Rules and edge cases:**
  1. Computed locally.
  2. Text and bar.
  3. Hidden option.
  4. Excluded docs.
  5. Resets never automatic.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/progress.ts` (new), tests `packages/core/tests/progress.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Progress matches.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/lists/progress.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-003 Due dates for readings

- **Parent / sub-features:** RLE-001.
- **What it does:** A list or doc can have a due date feeding reminders.
- **Rules and edge cases:**
  1. Optional.
  2. Zone aware.
  3. Links to course timetable.
  4. Overdue text.
  5. Reminder via RPI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/due.ts` (new), tests `packages/core/tests/due.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Overdue shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/lists/due.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-004 Next up queue

- **Parent / sub-features:** RLE-001.
- **What it does:** A queue shows what to read next from lists.
- **Rules and edge cases:**
  1. Order by due then list order.
  2. Skip.
  3. Pin.
  4. Limit 5 items.
  5. Explain why in text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/queue.ts` (new), tests `packages/core/tests/queue.test.ts` (new)
- **Dependencies:** RLE-003
- **Acceptance:**
  - [ ] Order rule applied.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/lists/NextUpPanel.tsx`, `packages/core/src/lists/queue.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-005 Course syllabus lists

- **Parent / sub-features:** RLE-001.
- **What it does:** A syllabus can be pasted as text and turned into a list with a preview.
- **Rules and edge cases:**
  1. Local parsing.
  2. Preview and edit.
  3. Unmatched lines kept as notes.
  4. No cloud.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/syllabus.ts` (new), tests `packages/core/tests/syllabus.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Preview editable.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-006 List export and share

- **Parent / sub-features:** RLE-001.
- **What it does:** Export a list as text or markdown.
- **Rules and edge cases:**
  1. Titles and notes.
  2. No private annotations.
  3. File names from title.
  4. Sharing needs confirm.
  5. Arabic titles.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Annotations excluded.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/lists/ListExportPanel.tsx`, `packages/core/src/lists/export.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-007 List views

- **Parent / sub-features:** RLE-001.
- **What it does:** Views by list, by course or by due date.
- **Rules and edge cases:**
  1. Saved filters.
  2. Sort options.
  3. Keyboard.
  4. Empty states.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/lists/views.ts` (new), tests `packages/core/tests/views.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Views save.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/lists/ListViewsPanel.tsx`, `packages/core/src/lists/views.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLE-008 Reading list tests

- **Parent / sub-features:** RLE-001.
- **What it does:** Tests for reading lists, written on the real reading queue that exists: sources with a status, a priority and a position percent, and the daily fragment function.
- **Rules and edge cases:**
  1. Verified in `packages/db/src/schema.ts` (`sources`): fields `kind`, `title`, `url`, `content`, `priority` (real, default 50, range 0 to 100), `position` (integer percent, default 0), `status` (text `queued`, `reading` or `done`, default `queued`), `added_at`, `last_read_at`; there is no list table, no list order and no due date field, so lists, due dates and list progress are `[ ]`.
  2. Verified in `nextFragment(source, wordsPerDay = 800)` (`packages/core/src/reading.ts`): words are split on whitespace; `fromWord = min(total, floor(position / 100 * total))`; `toWord = min(total, fromWord + max(1, floor(wordsPerDay)))`; `nextPosition = min(100, toWord / total * 100)`; `done` when `toWord >= total`; an empty text gives position 100 and `done: true`.
  3. Worked values for a 2000 word source at 800 per day: day 1 position 0 gives words 0 to 800 and next position 40; day 2 gives 800 to 1600 and next 80; day 3 gives 1600 to 2000 (400 words) and next 100 with `done: true`.
  4. Because position is a stored integer percent, a 2000 word source cannot represent word 1234 exactly; floor of percent times total moves the start back by up to one percent of the document (20 words here); the test pins this rounding and the spec accepts it or stores words (open decision).
  5. List progress (RLE-002) is `done sources / all sources` in the list, shown as whole percent and as 'n of m'; a source in `reading` counts its `position` as a fraction only in the detailed view.
  6. Next up (RLE-004): order is `reading` first, then `queued` by priority descending, then by `added_at` ascending (proposal); a `done` source never appears.
  7. Due dates (RLE-003): a list due date stores a local day, not an instant; overdue is judged against the user's local day.
  8. Arabic text splits correctly on whitespace for the word count; test an Arabic fixture of 100 words.
- **Data:** Fixture sources: S1 2000 words priority 50, S2 100 Arabic words priority 80, S3 empty; list `{id, title, sourceIds[], dueDay?}` (proposal).
- **API and events:** `nextFragment(source, wordsPerDay)` (exists); `listProgress(list, sources)`, `nextUp(lists, sources)` (new).
- **UI:** Test only; list screens show 'n of m read' and a percent.
- **Repo placement:** `packages/core/src/lists/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] The three day sequence of the 2000 word source matches the worked values.
  - [ ] The empty source returns done at position 100.
  - [ ] List with 3 of 4 done gives 75 percent and '3 of 4'.
  - [ ] Next up puts the reading source first, then priority 80 before priority 50.
  - [ ] A list due day of today is not overdue at 23:59 local.
  - [ ] The Arabic fixture counts 100 words.
- **Test plan:** Existing tests in `packages/core/tests/reading.test.ts` (read): 'returns an empty done fragment when source content has no words', 'extracts wordsPerDay starting at position 0 and advances nextPosition', 'flags done=true when reading reaches or exceeds document length'. New: `fragment_2000_words_three_days`, `fragment_rounding_start_back_20_words`, `fragment_arabic_100_words`, `list_progress_3_of_4`, `next_up_order_reading_then_priority`, `done_never_in_next_up`, `due_day_local_not_overdue_2359`, `wordsperday_zero_floors_to_one`.
- **Sources:** `packages/db/src/schema.ts` (sources table) and `packages/core/src/reading.ts` (`nextFragment`), `packages/core/tests/reading.test.ts` (read).
- **Baseline:** `[~]` sources with status, priority and position, plus the daily fragment function with 3 tests, exist (verified); lists, progress, next up and due days are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
