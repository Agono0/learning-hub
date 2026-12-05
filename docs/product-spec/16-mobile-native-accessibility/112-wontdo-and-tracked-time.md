# 16.112 Won't do and tracked time observed behavior

**Status:** reachable - `apps/web/src/lib/use-tracked-title.ts` exists and the import graph reaches it; `packages/core/tests/tasks-time-tracking.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed behavior of the won't do helpers and the tracked time roll up and tab title (core, run as copies; hook read). Observed defects: the default count includes done tasks against its comment, NaN poisons the day total, a repeated tag counts twice, the minute text can show NaN, the hook uses the UTC day and leaves out done tasks.

### WDO-001 Won't do: what the helpers guarantee and where the doc and the code differ

- **Parent / sub-features:** WDO-000 won't do tasks. Child WDO-002.
- **What it does:** The written off state of a task and the helper that is meant to be the only way to build counts.
- **Rules and edge cases:**
  1. Observed: marking an open task as won't do sets the flag and the update time; marking it again returns the very same object (no new update time); un-marking clears the flag and sets the update time.
  2. Observed: marking a done task as won't do returns it unchanged (the flag stays false), as the comment says; but un-marking a task that has both flags (done and won't do) works and leaves it done, so a task with both flags can exist (it can be made by other code) and is then counted as live by the default count below.
  3. Observed defect (doc and code differ): `countLiveTasks` is documented as counting open tasks by default, but its default does not exclude done tasks: four tasks (done and won't do, open, won't do, done) count 2 by default (the open and the done) and 1 with `excludeDone: true`; `withoutWontDo` is the same, and only the 'both' task and the 'won't do' task are dropped by default.
  4. Observed: a task whose flag is missing (undefined) is counted as live and `isWontDo` returns undefined, not false, so a row from an older save without the field is live; the type says it is required.
  5. Rule: a counter has one name per meaning: `countOpen` (not done, not won't do), `countDone` and `countWrittenOff`; the vague `countLiveTasks` is removed or made to match its own comment.
  6. Rule: a task cannot be done and won't do together: setting done on a won't do task is refused with a named error (the comment says the complete step throws; not checked here), and a stored row with both flags is repaired on read to won't do cleared (the learner did the work).
  7. Rule: `isWontDo` returns a strict boolean; a missing flag is false.
  8. Rule: marking a task won't do keeps its tracked time and subtasks, shows an undo for 10 seconds, and hides it from Today, overdue and project totals; the archive shows it under 'Won't do' with the date.
  9. Rule: a repeating task marked won't do skips only this occurrence and the next one is made as usual (proposal; the repeat code was not read).
- **Data:** Existing task field `wonthado` (boolean; the spelling is as in the schema). Proposed: `wontdo_at` (ISO time) for the archive date (migration 091 placeholder).
- **API and events:** `setWontDo`, `isWontDo`, `withoutWontDo`, `countLiveTasks` (exist in core); no route read.
- **UI:** A 'Won't do' action on a task with an undo toast, a 'Won't do' filter in the archive and a muted style for written off rows.
- **Repo placement:** packages/core/src/tasks/wontdo.ts (exists)
- **Dependencies:** WDO-002
- **Acceptance:**
  - [ ] Four tasks (done and won't do, open, won't do, done) give open 1, done 2 (the done task and the repaired both flags row), written off 1.
  - [ ] A row with no flag is open.
  - [ ] Marking a done task as won't do returns an error to the caller.
  - [ ] Undo within 10 seconds restores the task.
  - [ ] A won't do task keeps its tracked minutes in the project report.
- **Test plan:** Tests (core): `set_wont_do_sets_flag_and_time`, `set_wont_do_twice_same_object`, `unmark_clears_flag`, `done_task_stays_unchanged_today` (documents), `done_task_refused_with_error` (fails today), `both_flags_row_counts_live_today` (documents), `both_flags_row_repaired_on_read` (fails today), `count_live_default_includes_done_today` (documents: 4 tasks give 2), `count_open_excludes_done` (fails today), `missing_flag_is_live_today` (documents), `is_wont_do_missing_returns_undefined_today` (documents), `is_wont_do_strict_boolean` (fails today), `undo_restores_within_10s`.
- **Sources:** `packages/core/src/tasks/wontdo.ts` and `packages/core/src/tasks/work-context.ts` (both read in full), `packages/core/src/tasks/time-tracking.ts` (lines 123 to 136: `trackedOnDay` and `formatTracked`) and `apps/web/src/lib/use-tracked-title.ts` (lines 1 to 50); core outputs were observed by running a copy of the modules with the task type stubbed (Node 22, type stripping, not the repo test runner); the hook facts are by reading, not run. The header comments name another product's behavior; repo text, not used as a source.
- **Baseline:** `[x]` the flag helper, the exclusion filter and the done task guard exist (read, run); named counters, a refusal error, row repair, a strict boolean, an archive date and undo are `[ ]`; observed defects: the default count includes done tasks against its own comment, a both flags row counts live, a missing flag reads undefined.
- **Arabic and RTL:** The action and archive labels are translated; the muted row keeps its text direction.

### WDO-002 Tracked time per project and tag, and the tab title

- **Parent / sub-features:** WDO-001.
- **What it does:** The day's tracked time rolled up per project and per tag, the minute text and the browser tab title.
- **Rules and edge cases:**
  1. Observed (day 2026-11-30): task 1 (inbox, tags 1 and 2, 10 minutes), task 2 (project 5, tag 1 listed twice, 1 minute), task 3 (other day), task 4 (project 5, tag 2, minus 5 seconds) and task 5 (project 6, NaN) give per project: inbox 600000, project 5 60000, project 6 NaN; per tag: tag 1 720000 (the 10 minutes plus the 1 minute counted twice because the tag is listed twice), tag 2 600000; the total is NaN.
  2. Observed defect: one bad number poisons the total: the NaN of task 5 makes the day total NaN and project 6 NaN, and the title would show `Today NaNh NaNm`; a negative number is skipped (only positive values count).
  3. Observed defect: a tag listed twice on a task counts its time twice; the sum over tags (1,320,000) is larger than the real total by design (a task counts toward every tag), which is stated in the comment but the page must label it so ('a task counts under each tag').
  4. Observed: the day key must be exactly `YYYY-MM-DD`; a key with a time or a different format finds nothing (0).
  5. Observed: the minute text is rounded down: 59,999 ms gives `0m`, 60,000 gives `1m`, 3,599,999 gives `59m`, 3,600,000 gives `1h`, 90,000,000 gives `25h` (no day unit); a negative value gives `-1h -1m`, `NaN` gives `NaNh NaNm` and Infinity gives `Infinityh NaNm`.
  6. Observed: the title is `12m · Write` while tracking, `Today 1h 5m` when idle with time, `Today 0m` when the day has under a minute, and `Learning HUB` for an empty day; an empty current title still takes the tracking form (`0m · `); a 300 character title is not shortened (the string was 307 characters), and a title with markup or a line break is written as is.
  7. Verified (by reading the hook): the day defaults to the UTC date from the clock (`toISOString`, first 10 characters), so a learner in Cairo working between midnight and 02:00 or 03:00 local time sees the previous day's total; and the hook is fed the open tasks, so finished tasks are left out of the day total although the core comment says completed work still counts.
  8. Rule: the roll up ignores any value that is not a finite number of at least 0 and counts a repeated tag id once per task; a bad value is counted in a `skipped` field.
  9. Rule: the day key is the learner's local date; the hook gets the done tasks of the day as well so the total matches the report.
  10. Rule: the minute text shows days above 24 hours (`1d 1h`), never shows a minus or `NaN` (an invalid value shows `0m`), and the tab title cuts the task name at 40 characters with an ellipsis and strips line breaks.
  11. Rule: the tab title is plain text only (the browser does not run markup), so no escaping is needed, but control characters are removed.
- **Data:** No stored field; reads `timeSpentOnDay` (a map from day key to ms) of each task. Proposed response field `skipped` on the roll up.
- **API and events:** `workContextTotals`, `trackedTitle` (exist in core); `formatTracked`, `trackedOnDay` (exist in the time tracking module); the hook `useTrackedTitle` (exists in the web app).
- **UI:** Project and tag totals for today, a note 'tasks count under each tag', and the tab title.
- **Repo placement:** packages/core/src/tasks/work-context.ts, packages/core/src/tasks/time-tracking.ts and apps/web/src/lib/use-tracked-title.ts (exist)
- **Dependencies:** WDO-001
- **Acceptance:**
  - [ ] A NaN value is skipped and counted, the total stays finite.
  - [ ] A tag listed twice counts once.
  - [ ] `formatTracked(90000000)` gives `1d 1h`.
  - [ ] An invalid value gives `0m`.
  - [ ] A 300 character task name gives a title of at most 43 characters.
  - [ ] At 01:00 Cairo time the day is today's local date.
  - [ ] A task finished today still counts in the total.
- **Test plan:** Tests (core and web): `roll_up_per_project_and_tag`, `nan_poisons_total_today` (documents), `nan_skipped_and_counted` (fails today), `negative_value_skipped`, `duplicate_tag_counted_twice_today` (documents), `duplicate_tag_counted_once` (fails today), `day_key_must_be_exact`, `format_boundaries_0m_1m_59m_1h_25h`, `format_over_24h_shows_days` (fails today), `format_nan_text_today` (documents), `format_invalid_is_0m` (fails today), `title_forms_tracking_idle_empty`, `title_empty_name_today` (documents), `title_cut_at_40` (fails today), `hook_day_is_utc_today` (documents, by reading), `hook_day_is_local` (fails today), `hook_excludes_done_tasks_today` (documents, by reading), `hook_includes_done_tasks_of_day` (fails today).
- **Sources:** `packages/core/src/tasks/wontdo.ts` and `packages/core/src/tasks/work-context.ts` (both read in full), `packages/core/src/tasks/time-tracking.ts` (lines 123 to 136: `trackedOnDay` and `formatTracked`) and `apps/web/src/lib/use-tracked-title.ts` (lines 1 to 50); core outputs were observed by running a copy of the modules with the task type stubbed (Node 22, type stripping, not the repo test runner); the hook facts are by reading, not run. The header comments name another product's behavior; repo text, not used as a source.
- **Baseline:** `[x]` the roll up per project and tag, the minute text, the three title forms and the hook with restore on unmount exist (read, run, hook read); value checks, a repeated tag guard, a day unit, a title cut, a local day and done tasks in the total are `[ ]`; observed defects: NaN poisons the total, a repeated tag counts twice, long titles are not cut, the hook uses the UTC day and open tasks only.
- **Arabic and RTL:** Minute text uses the learner's digit setting and unit words; the tab title keeps the task name's own direction and the separator dot stays between the two parts.
