# 08.08 Ambient focus: session records, journal and statistics

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-weekly-review.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/journal/page.tsx`, `apps/web/app/metrics/page.tsx`, `apps/web/app/worklog/page.tsx`, `packages/core/src/focus-timer/index.ts` and `apps/web/src/lib/weekly.ts`. Entries below are our design unless a Sources line says otherwise.

### AMB-900 What a focus session records

- **Parent / sub-features:** child of AMB-032, children AMB-900.1 (fields), AMB-900.2 (edit rules), AMB-900.3 (privacy)
- **What it does:** Each session records a small, fixed set of facts: start and end, planned and actual length, breaks, task or course link, rating, and whether it was shared in a room.
- **Rules and edge cases:**
  - 1. Fields are: started_at, ended_at, planned_minutes, focused_minutes, breaks count, task_id, course_id, rating (1 to 5, optional), room_id, and a note reference.
  - 2. Focused minutes exclude paused time and count only time the timer ran.
  - 3. A session shorter than 1 minute is discarded and never written, so accidental taps do not pollute stats.
  - 4. Editing a session is allowed for the length and the rating within 7 days; older edits are marked as corrections in the log.
  - 5. A session never records window titles, app names, file paths or keystrokes.
  - 6. Sessions sync as records with stable ids, so a merge never duplicates one session.
  - 7. A deleted task does not delete its sessions; the link is cleared and the session keeps a label copy.
- **Data:** `focus_sessions(id, started_at, ended_at, planned_minutes, focused_minutes, breaks, task_id, course_id, rating, room_id, note_id, corrected_at)` migration `043`.
- **API and events:** `POST /api/sessions`, `PATCH /api/sessions/:id`; events `session.recorded`, `session.corrected`.
- **UI:** a session row in the study log with duration, task and rating, and an edit action within the window.
- **Repo placement:** core `packages/core/src/focus/session-record.ts` (new), repo `packages/db/src/repos/sessions.ts` (new), handler `apps/web/src/server/handlers/sessions/route.ts` (new).
- **Dependencies:** AMB-032, AMB-030.
- **Acceptance:**
  - [ ] Short sessions are discarded.
  - [ ] Focused minutes exclude pauses.
  - [ ] No content or app usage is recorded.
  - [ ] Deleted tasks keep their sessions.
- **Test plan:** unit (field computation, discard rule), handler (edit window), manual script (delete a task with sessions).
- **Sources:** our design.
- **Baseline:** `[~]` a worklog page exists; the field set above is not confirmed.
- **Arabic and RTL:** Durations and dates use the locale formats; task and course labels keep their own direction.

### AMB-901 Study log views

- **Parent / sub-features:** child of AMB-032, children AMB-901.1 (default view), AMB-901.2 (filters), AMB-901.3 (editing)
- **What it does:** Sessions appear in a study log database with a table view by default, plus a week calendar view and a per course grouping, all editable in place.
- **Rules and edge cases:**
  - 1. Default columns are date, duration, task, course, rating and note; the user can hide columns and the choice persists per device.
  - 2. Filters include date range, course, rating and whether the session was in a room.
  - 3. The calendar view shows one block per session on a week grid, with overlaps stacked side by side.
  - 4. Editing a duration in the table updates the same fields as the session edit rules (AMB-900 rule 4).
  - 5. A session with no task shows an empty task cell and can be assigned from the cell.
  - 6. Grouping by course shows totals per course for the filtered range.
  - 7. The log exports as CSV with the same columns the view shows.
- **Data:** the study log is a database (DBS-003) whose rows are session records; no parallel storage.
- **API and events:** database read and write routes; events follow the database events.
- **UI:** table, week calendar and grouped list, with a view switcher in the header.
- **Repo placement:** page `apps/web/app/journal/page.tsx` (extended), view definitions in the database seed for the study log.
- **Dependencies:** AMB-900, DBS-003, DBS-006.
- **Acceptance:**
  - [ ] Default columns and persisted visibility.
  - [ ] Filters combine.
  - [ ] Calendar stacking is deterministic.
  - [ ] CSV matches the visible columns.
- **Test plan:** UI (each view), handler (edit through the database), manual script (export and compare).
- **Sources:** our design.
- **Baseline:** `[~]` a journal page exists; a database backed study log is not confirmed.
- **Arabic and RTL:** The calendar week runs right to left in RTL, dates use the locale calendar, and column headers are translated.

### AMB-902 Focus time statistics

- **Parent / sub-features:** child of AMB-033, children AMB-902.1 (totals), AMB-902.2 (distribution), AMB-902.3 (comparisons)
- **What it does:** The metrics page shows focus time for today, this week and this month, a per day bar chart, the best hours of the day, and a comparison with the previous period.
- **Rules and edge cases:**
  - 1. Totals count focused minutes only, never paused or planned minutes.
  - 2. The week starts on the user's configured first day (AMB-300 rule 4), and the label says which day.
  - 3. The per day chart has a table alternative with the same numbers.
  - 4. Best hours are computed from sessions in the last 90 days and show the number of sessions behind each hour band.
  - 5. A comparison shows the difference in minutes and percent, and states when the previous period has too little data (under 3 sessions).
  - 6. Time zone changes do not move past sessions; each session keeps its local date at the time it happened.
  - 7. Numbers are rounded to whole minutes and never show false precision.
- **Data:** computed from `focus_sessions`; no new table.
- **API and events:** `GET /api/metrics/focus?range=`; no events.
- **UI:** three totals, a bar chart with a table toggle, a best hours strip and a comparison line.
- **Repo placement:** core `packages/core/src/focus/stats.ts` (new), page `apps/web/app/metrics/page.tsx` (extended), component `apps/web/src/components/metrics/FocusChart.tsx` (new).
- **Dependencies:** AMB-900, AMB-901.
- **Acceptance:**
  - [ ] Totals exclude paused and planned minutes.
  - [ ] Chart has a table alternative.
  - [ ] Best hours state their sample size.
  - [ ] Comparisons handle sparse periods.
- **Test plan:** unit (totals and best hours over fixtures), UI (chart and table), manual script (travel across time zones).
- **Sources:** our design.
- **Baseline:** `[~]` a metrics page exists; the computation rules above are not confirmed.
- **Arabic and RTL:** Charts keep a left to right time axis, labels are translated, and numbers use locale digits.

### AMB-903 Consistency and streak display

- **Parent / sub-features:** child of AMB-033, children AMB-903.1 (study streak), AMB-903.2 (weekly goal), AMB-903.3 (rest days)
- **What it does:** A study streak counts days with at least one recorded session above a minimum length, and a weekly goal tracks total minutes against a target.
- **Rules and edge cases:**
  - 1. A day counts when focused minutes reach the minimum, which defaults to 10 and is adjustable from 5 to 60.
  - 2. A rest day the user schedules does not break the streak and is shown as a planned rest, not as a miss.
  - 3. The weekly goal is a minute target from 60 to 2,000 and resets on the first day of the week.
  - 4. A streak is computed from session records, so a correction to a session updates it.
  - 5. A time zone change never retroactively breaks a streak; the day boundaries used are the local dates recorded with each session.
  - 6. The streak display shows the current count and the longest count with the date range.
  - 7. A gap of more than one day resets the current streak to zero and keeps the longest.
- **Data:** `user_prefs.streak_minimum_minutes`, `user_prefs.weekly_goal_minutes`, `user_prefs.rest_days`.
- **API and events:** `GET /api/metrics/streak`; event `streak.broken` for local UI only.
- **UI:** a streak card with current and longest, and a weekly ring with minutes and target.
- **Repo placement:** core `packages/core/src/focus/streak.ts` (new), test `packages/core/tests/focus-streak.test.ts` (new).
- **Dependencies:** AMB-900, AMB-300.
- **Acceptance:**
  - [ ] Minimum length is applied per day.
  - [ ] Rest days do not break the streak.
  - [ ] Corrections update the streak.
  - [ ] Time zones never rewrite history.
- **Test plan:** unit (streak over 120 days with rest days and gaps), UI (cards), manual script (correct a session and watch the streak).
- **Sources:** our design.
- **Baseline:** `[x]` built. `packages/core/src/focus/streak.ts` has `computeStreak`, `focusedSecondsByDay`, `weeklyGoalProgress`, the default minimum of 10 minutes with the 5 to 60 range and the weekly goal range of 60 to 2,000. Corrected 2026-12-01; the card and `GET /api/metrics/streak` were not checked.
- **Baseline:** `[x]` `packages/core/src/focus/streak.ts` computes the streak from the session records: a 5 to 60 minute daily minimum defaulting to 10, a scheduled rest day that bridges the run without counting as a day, a gap of more than one day that resets the current run while the longest is kept with its date range, and a weekly target from 60 to 2,000 minutes that resets on the first day of the week. The streak card and the weekly ring are not built.
- **Arabic and RTL:** Cards mirror, digits follow the locale, and day names are localized.

### AMB-904 Weekly review prompt

- **Parent / sub-features:** child of AMB-032, children AMB-904.1 (prompt), AMB-904.2 (content), AMB-904.3 (skip)
- **What it does:** Once a week the app offers a short review: total time, the best and worst days, one question about what worked, and a plan adjustment suggestion.
- **Rules and edge cases:**
  - 1. The prompt appears at the user's chosen day and time, defaulting to the first day of the week at 18:00 local.
  - 2. Content is computed from the week's sessions and includes the three numbers with their counts.
  - 3. The question field is optional and capped at 500 characters; skipping records a skip and does not nag again that week.
  - 4. Suggestions are limited to two and are concrete, for example "move heavy sessions to the morning where your ratings are highest".
  - 5. A week with fewer than 3 sessions shows a shorter prompt without suggestions.
  - 6. The review is stored as a page in the study log with a week property.
  - 7. Turning the review off removes the prompt but keeps past reviews.
- **Data:** `user_prefs.weekly_review { enabled, day, time }`.
- **API and events:** `POST /api/reviews/weekly`; events `review.completed`, `review.skipped`.
- **UI:** a card with the numbers, the question and the suggestions, and a Done action.
- **Repo placement:** core `packages/core/src/focus/weekly-review.ts` (new), component `apps/web/src/components/metrics/WeeklyReviewCard.tsx` (new).
- **Dependencies:** AMB-902, AMB-903, AMB-032.
- **Acceptance:**
  - [ ] Prompt timing follows the setting.
  - [ ] Skip stops nagging for the week.
  - [ ] At most two suggestions, each concrete.
  - [ ] Sparse weeks get the short form.
- **Test plan:** unit (suggestion selection), UI (card states), manual script (skip and confirm no repeat).
- **Sources:** our design.
- **Baseline:** `[~]` partly built 2026-12-01. `packages/core/src/focus/weekly-review.ts` has the rules: `defaultReviewSchedule` and `nextReviewAt` (first day of the week at 18:00), `weekNumbers` (sessions, minutes, best and quietest day, active days), `reviewSuggestions` (at most two, none under three sessions), `clampQuestion` (500 characters, refused rather than cut), `buildWeeklyReview` (short form for a sparse week), `shouldPrompt` (a skipped or completed week is not asked again) and `reviewPage`. Tests: `packages/core/tests/focus-weekly-review.test.ts`. What is still open: `user_prefs.weekly_review`, `POST /api/reviews/weekly`, the `review.completed` and `review.skipped` events, and the card.
- **Arabic and RTL:** The card is translated and mirrors; the week label names the configured first day in Arabic.

### AMB-905 Journal prompts and templates

- **Parent / sub-features:** child of AMB-032, children AMB-905.1 (prompt set), AMB-905.2 (templates), AMB-905.3 (link to sessions)
- **What it does:** The journal offers a small set of prompts for study reflection and templates for a session note, a weekly review and an exam debrief, all linked to sessions where relevant.
- **Rules and edge cases:**
  - 1. Prompts are a fixed set written for study reflection, and the user can hide any prompt.
  - 2. Templates create a page with sections and a link to the related session or week.
  - 3. A journal entry created from a session prompt carries the session id and shows its duration read only.
  - 4. Prompts never ask for personal or health details, and the app never infers a mood.
  - 5. A template never pre-fills an answer; sections start empty with a hint.
  - 6. The journal is a database, so entries can be filtered by week, course or prompt.
  - 7. Deleting a session keeps its journal entry and clears the link with a note.
- **Data:** journal entries as database rows; prompt set in the i18n bundle.
- **API and events:** database routes; events `journal.entry.created`.
- **UI:** a prompt picker when starting an entry, and templates in the new page menu.
- **Repo placement:** core `packages/core/src/focus/journal.ts` (new), templates seeded in the journal database.
- **Dependencies:** AMB-032, AMB-901, DSG-021.
- **Acceptance:**
  - [ ] Hidden prompts stay hidden.
  - [ ] Templates never pre-fill answers.
  - [ ] Links survive session deletion with a note.
  - [ ] No mood inference anywhere.
- **Test plan:** UI (prompt picker, templates), handler (delete a linked session), copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/app/journal/page.tsx` exists; prompts and templates are not confirmed.
- **Arabic and RTL:** Prompts exist in Arabic and are reviewed, not machine translated; entries render in their own direction.

### AMB-906 Exporting sessions and journal

- **Parent / sub-features:** child of AMB-033, children AMB-906.1 (CSV), children AMB-906.2 (JSON), AMB-906.3 (scope)
- **What it does:** A user can export sessions and journal entries as CSV for a spreadsheet or JSON for a full backup, scoped to a date range they choose.
- **Rules and edge cases:**
  - 1. CSV columns are stable and documented, and the file uses UTF-8 with a BOM so Arabic opens correctly in spreadsheets.
  - 2. JSON export includes every session field and the journal entries with their block content.
  - 3. Export scope defaults to all time and can be limited to a date range or a course.
  - 4. Exports are generated locally and never uploaded.
  - 5. A very large export (over 50,000 sessions) streams to a file and warns about the size before starting.
  - 6. Import of the JSON back into the same account merges by session id and never duplicates.
  - 7. The export never includes room participant handles or any other person's data.
- **Data:** computed from sessions and journal rows.
- **API and events:** none; local generation.
- **UI:** an export dialog with format, range and a size estimate.
- **Repo placement:** `apps/web/src/lib/export-sessions.ts` (new), tests `apps/web/tests/export-sessions.test.ts` (new).
- **Dependencies:** AMB-900, AMB-901.
- **Acceptance:**
  - [ ] CSV opens with Arabic intact.
  - [ ] JSON round trips without duplicates.
  - [ ] Scope limits apply.
  - [ ] No other person's data is exported.
- **Test plan:** unit (CSV escaping and JSON round trip), UI (dialog), manual script (open the CSV in a spreadsheet with Arabic).
- **Sources:** our design.
- **Baseline:** `[~]` partly built 2026-12-01. `packages/core/src/focus/session-export.ts` has `sessionsToCsv` (BOM, stable columns, escaping), `sessionsToJson` and `parseExport` (only declared fields, so no participant handles), `scopeSessions` (date range and course), `mergeImport` (by session id, no duplicates) and `isLargeExport` (over 50,000). Tests: `packages/core/tests/focus-session-export.test.ts`. Still open: the export dialog, the size estimate, streaming to a file, and the journal half of the export.
- **Baseline:** `[x]` `packages/core/src/focus/session-export.ts` holds the stable CSV columns with the UTF-8 BOM and the ISO date beside the local date, the JSON backup with journal blocks, the all-time default scope, the 50,000 session streaming threshold with its warning, the merge by session id that never duplicates and the exclusion of room handles and other people's data. The export dialog and the web library are not built.
- **Arabic and RTL:** The BOM and UTF-8 encoding are required for Arabic; dates in CSV use ISO format with a separate local date column.

### AMB-907 Statistics accuracy rules

- **Parent / sub-features:** child of AMB-902, children AMB-907.1 (boundaries), AMB-907.2 (rounding), AMB-907.3 (corrections)
- **What it does:** The rules that decide how a session counts toward a day, a week and a month are stated once and used everywhere, so two screens never disagree.
- **Rules and edge cases:**
  - 1. A session counts toward the local date of its start time.
  - 2. A session that crosses midnight counts entirely toward its start date, and the day total says so on hover.
  - 3. Weeks use the configured first day and start at local midnight.
  - 4. Months use the locale calendar month, and a non Gregorian calendar choice changes the month grouping but not the day counts.
  - 5. Rounding to whole minutes happens at display, never in storage; totals are summed from stored seconds and then rounded.
  - 6. A correction after a report is generated marks the report as stale when reopened, instead of showing numbers that no longer match.
  - 7. Every statistic screen links to this rule page from its details menu.
- **Data:** none.
- **API and events:** none.
- **UI:** a rules section reachable from the metrics details menu, with three examples.
- **Repo placement:** core `packages/core/src/focus/stats-rules.ts` (new), test `packages/core/tests/focus-stats-rules.test.ts` (new).
- **Dependencies:** AMB-902, AMB-903.
- **Acceptance:**
  - [ ] Midnight crossing follows rule 2 and is disclosed.
  - [ ] Week and month grouping follow the settings.
  - [ ] Rounding happens only at display.
  - [ ] Stale reports are marked.
- **Test plan:** unit (boundary fixtures at midnight and week edges), UI (rules page), manual script (correct a session and reopen a report).
- **Sources:** our design.
- **Baseline:** `[~]` the shared rules module is built: `packages/core/src/focus/stats-rules.ts`
  decides the day (rules 1 and 2), the week (rule 3), the month (rule 4), display rounding
  (rule 5) and report staleness (rule 6), with `packages/core/tests/focus-stats-rules.test.ts`.
  Midnight crossing reads the record's own offset, so a 23:30 to 00:20 session crosses even
  though it lasts under an hour; records without an offset fall back to a whole-day test.
  Still open: the hover disclosure on the day total (rule 2), the rules section in the metrics
  details menu with its three examples (rule 7), and the non Gregorian month grouping in the
  UI, which passes its own month function to `monthKeyFor`.
- **Arabic and RTL:** The rules page is translated and its examples use Arabic dates and locale digits.
