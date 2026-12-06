# 18.30 Progress, plans and reading modes

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/reading/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover library progress, pace, plans, lists, skim and study modes, focus, minimap and export. Core reading is 18.4.

### PRG-001 Library progress view

- **Parent / sub-features:** PRG-000 progress. Children PRG-002 to PRG-008.
- **What it does:** A library view shows each document's progress as a bar with text, and sorts by it.
- **Rules and edge cases:**
  1. Progress is pages read or percent of text.
  2. Text states the number.
  3. Documents finished show a mark.
  4. Sort by progress, title or last opened.
  5. Marking finished or unread is one action.
  6. Progress is local first and syncs.
- **Data:** progress fields.
- **API and events:** none.
- **UI:** a library list.
- **Repo placement:** `packages/core/src/reading/library-progress.ts` (new), tests `packages/core/tests/library-progress.test.ts` (new)
- **Dependencies:** BMK-004
- **Acceptance:**
  - [ ] Bar with text.
  - [ ] Sorts.
  - [ ] Manual finish.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/page.tsx`, `apps/web/src/components/reading/LibraryProgressPanel.tsx`, `packages/core/src/reading/library-progress.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** bars fill from the leading side.

### PRG-002 Reading time estimates

- **Parent / sub-features:** PRG-001.
- **What it does:** Documents show an estimated time left based on the user's own pace.
- **Rules and edge cases:**
  1. Pace is computed from the user's past sessions.
  2. With no data a default is used and labeled default.
  3. Estimates update after each session.
  4. They are hidden if the user turns them off.
  5. Estimates never appear in exams.
  6. Pace is local.
- **Data:** computed.
- **API and events:** none.
- **UI:** a time line.
- **Repo placement:** `packages/core/src/reading/pace.ts` (new), tests `packages/core/tests/pace.test.ts` (new)
- **Dependencies:** BMK-006
- **Acceptance:**
  - [ ] Own pace used.
  - [ ] Default labeled.
  - [ ] Can be off.
  - [ ] Local.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `apps/web/src/components/reading/ReaderPaceLine.tsx`, `packages/core/src/reading/pace.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-003 Reading plans for a document

- **Parent / sub-features:** PRG-001.
- **What it does:** A user can set a finish date and the app splits pages into daily portions.
- **Rules and edge cases:**
  1. Portions can skip days.
  2. Missed days redistribute by choice.
  3. Portions show as a list.
  4. Reminders follow notification rules.
  5. Plans link to the study plan.
  6. Plans can be paused.
- **Data:** `reading_plans`, migration `075` (placeholder).
- **API and events:** event `reading.plan_set`.
- **UI:** a plan card.
- **Repo placement:** `packages/core/src/reading/plans.ts` (new), tests `packages/core/tests/plans.test.ts` (new)
- **Dependencies:** BMK-005
- **Acceptance:**
  - [ ] Daily portions.
  - [ ] Redistribute choice.
  - [ ] Pause.
  - [ ] Study plan link.
- **Test plan:** unit.
- **Sources:** `packages/core/src/study-plan.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-004 Series and reading lists

- **Parent / sub-features:** PRG-001.
- **What it does:** Documents can be put in ordered lists such as a syllabus and tracked together.
- **Rules and edge cases:**
  1. Order is manual.
  2. List progress is the sum of items.
  3. Next item opens from the list.
  4. Lists sync.
  5. A list can be shared read only.
  6. Deleting a list keeps documents.
- **Data:** `reading_lists`, migration `075` (placeholder).
- **API and events:** none.
- **UI:** a list page.
- **Repo placement:** `packages/core/src/reading/lists.ts` (new), tests `packages/core/tests/lists.test.ts` (new)
- **Dependencies:** EPB-007
- **Acceptance:**
  - [ ] Manual order.
  - [ ] Sum progress.
  - [ ] Share read only.
  - [ ] Delete safe.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-005 Reading modes: skim and study

- **Parent / sub-features:** PRG-001.
- **What it does:** Skim and study modes change what the reader shows: skim shows headings and highlights, study shows notes beside text.
- **Rules and edge cases:**
  1. Mode is per document.
  2. Skim collapses body text by choice.
  3. Study opens the notes pane.
  4. Mode switch keeps position.
  5. Modes are named in text.
  6. Keyboard toggle exists.
- **Data:** per doc pref.
- **API and events:** none.
- **UI:** a mode toggle.
- **Repo placement:** `packages/core/src/reading/modes.ts` (new), tests `packages/core/tests/modes.test.ts` (new)
- **Dependencies:** BMK-008
- **Acceptance:**
  - [ ] Two modes.
  - [ ] Position kept.
  - [ ] Per document.
  - [ ] Keyboard.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `packages/core/src/reading/modes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-006 Focus mode for reading

- **Parent / sub-features:** PRG-001.
- **What it does:** A focus mode hides chrome and notifications for the session and restores them after.
- **Rules and edge cases:**
  1. Hides toolbars and badges.
  2. Notifications queue silently.
  3. Exit is always visible on tap or Escape.
  4. Timer is optional.
  5. State restores after leaving.
  6. Never active in other apps.
- **Data:** session.
- **API and events:** none.
- **UI:** a focus toggle.
- **Repo placement:** `packages/core/src/reading/focus.ts` (new), tests `packages/core/tests/focus.test.ts` (new)
- **Dependencies:** NFH-001
- **Acceptance:**
  - [ ] Chrome hidden.
  - [ ] Queue silent.
  - [ ] Exit visible.
  - [ ] Restores.
- **Test plan:** UI test.
- **Sources:** OS focus integration is unverified.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/focus.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-007 Annotation counts and density view

- **Parent / sub-features:** PRG-001.
- **What it does:** A minimap shows where marks are dense in a document.
- **Rules and edge cases:**
  1. Minimap is a vertical strip.
  2. Colors map to kinds with patterns.
  3. Tap jumps.
  4. Strip is reachable by keyboard.
  5. It handles 10,000 marks by binning.
  6. Hidden on compact widths.
- **Data:** derived.
- **API and events:** none.
- **UI:** a minimap.
- **Repo placement:** `packages/core/src/reading/minimap.ts` (new), tests `packages/core/tests/minimap.test.ts` (new)
- **Dependencies:** ARV-003
- **Acceptance:**
  - [ ] Strip shows density.
  - [ ] Patterns.
  - [ ] Binning.
  - [ ] Keyboard.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `apps/web/src/components/reading/ReaderNavigator.tsx`, `packages/core/src/reading/library-view.ts`. 2 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** the strip sits on the trailing side in RTL.

### PRG-008 Progress data export

- **Parent / sub-features:** PRG-001.
- **What it does:** Export of reading progress. The stored progress is a snapshot per source (a whole percent, a status and two dates); there is no history of sessions, so the export can state where each source stands, not how it got there.
- **Rules and edge cases:**
  1. Verified `sources` columns usable for progress: `id`, `kind`, `title`, `url`, `priority` (0 to 100, rounded to a whole number on update), `position` (integer percent), `status` (`queued`, `reading` or `done` by the column comment), `added_at`, `last_read_at` (null until the first position save). There is no reading time, no session table for reading, no per day record and no word count column (a count can be computed from `content`).
  2. Verified: the status is a free text column and the patch route accepts any string (`status: z.string()`), so a row can hold a value outside the three names; the export writes the stored value and flags unknown ones in a `status_note` column instead of changing them.
  3. Verified: saving a position sets `last_read_at`, sets `done` at 100 or more and moves `queued` to `reading`; setting `status` alone does not touch `position`, so a row can be `done` at position 40 or `queued` at position 80; the export keeps both values and does not repair them.
  4. Verified: the list route returns at most 200 sources ordered by priority, high first, and returns the full `content` of each; a progress export must select columns without `content` and must not use the list route (it would carry up to 200 full texts).
  5. Verified: deleting a source deletes its highlights and its study session rows in one transaction and writes a tombstone for sync; a deleted source cannot be in the export, and the export must not read from the tombstone.
  6. Verified: the only CSV export read (the worklog) is a `text/csv; charset=utf-8` attachment with quoting on the title only; the highlight export of ANN-009 sets stricter rules (RFC 4180 quoting, formula guard) and this export reuses them.
  7. Rule: CSV columns: `id,title,kind,url,status,status_note,position_percent,priority,words,added_at,last_read_at,highlights_total,highlights_kept`; `words` is the count of white space separated words in the content (computed during the export, not stored); counts of highlights are computed by a grouped query on `highlights` (triage 1 is kept).
  8. Rule: dates are ISO 8601 strings as stored (UTC, with the Z); an empty `last_read_at` is an empty cell, never `null` or `0`.
  9. Rule: JSON is `{exportedAt, count, sources:[...]}` with the same fields as the CSV and numbers as numbers; the file names are `reading-progress-YYYY-MM-DD.csv` and `.json` with the date in the user's time zone.
  10. Rule: the first version has no import; an import by file hash (the entry's idea) needs a stored content hash that does not exist today, so it is deferred and named in the baseline.
  11. Rule: 200 or fewer sources download at once; more than 200 is cut into pages of 200 by priority and id, since the repo's list function caps at 200 (a streaming export is a later change).
  12. Rule: round trip test: export, parse the CSV with a compliant parser and compare to the rows; Arabic titles and titles with commas, quotes and line feeds must survive.
- **Data:** No new column for the export. A content hash column on `sources` (text, a sha 256 digest of the extracted content) is proposed only for a later import (migration 091 placeholder).
- **API and events:** Proposed `GET /api/reading/progress/export?format=csv|json` (new; no export route for reading exists); the grouped highlight counts are a new repo function.
- **UI:** An export action on the reading library with a format choice, a count line ('42 sources') and a download.
- **Repo placement:** `packages/core/src/reading/progress-export.ts` (new), tests `packages/core/tests/progress-export.test.ts` (new)
- **Dependencies:** EPB-008
- **Acceptance:**
  - [ ] The CSV has exactly the 13 columns listed, one row per source, and no `content` text.
  - [ ] A source with no reads has an empty `last_read_at` cell.
  - [ ] A source with status `finished` (not one of the three) is exported as stored with a `status_note` of `unknown status`.
  - [ ] A title with a comma, a quote and a line feed round trips.
  - [ ] An Arabic title round trips.
  - [ ] A source deleted before the export is absent.
- **Test plan:** Tests (repo function and route, new; none exist for reading export): `csv_exact_13_columns`, `csv_no_content_column`, `csv_empty_last_read_cell`, `csv_unknown_status_noted_not_changed`, `csv_done_at_position_40_kept_as_is`, `csv_title_comma_quote_lf_roundtrip`, `csv_arabic_title_roundtrip`, `csv_formula_title_prefixed`, `json_numbers_are_numbers`, `words_count_whitespace_split`, `highlight_counts_total_and_kept`, `deleted_source_absent`, `export_pages_of_200_by_priority_then_id`, `file_name_uses_user_time_zone_date`, `export_does_not_select_content` (query inspection).
- **Sources:** `packages/db/src/schema.ts` (`sources`, lines 258 to 275, `highlights`, lines 277 to 296), `packages/db/src/repos/reading.ts` (`listSources`, lines 74 to 88, `updateSource`, lines 155 to 193, `deleteSource`, lines 195 to 207), `apps/web/src/server/handlers/reading/route.ts` and `apps/web/src/server/handlers/reading/[id]/route.ts`, and `apps/web/src/server/handlers/tasks-worklog/export/route.ts` (the one CSV export read, a text/csv attachment); all of it by reading, none run.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/page.tsx`, `apps/web/src/components/reading/LibraryProgressPanel.tsx`, `packages/core/src/reading/progress-export.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no reading export exists (read); progress is a snapshot (integer percent, status, two dates), there is no session history and no content hash, and the list route returns full content for up to 200 sources.
- **Arabic and RTL:** Arabic titles are written as stored in UTF-8; a byte order mark for spreadsheet tools is proposed and needs a test (unverified).
