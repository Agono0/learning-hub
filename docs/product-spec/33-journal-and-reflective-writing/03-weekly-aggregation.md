# 33.03 Weekly aggregation

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a). Template: `../00-entry-template.md`. Prefix JRA. Grounded in `aggregateWeek`, `WeekData` and `WeeklySummary` in `packages/core/src/journal.ts`, the handler `apps/web/src/server/handlers/journal/weekly/route.ts` and the weekly view in `apps/web/app/journal/page.tsx`. The reflection offer, report and prompts layered on top of this summary are owned by PLN-251 in `../19-study-planning/16-session-review-and-journal.md`; this file covers only how the summary itself is built.

### JRA-301 The seven-row summary and its totals

- **Parent / sub-features:** area 33. Siblings JRA-302 (week start), JRA-303 (day bucketing), JRA-304 (the weekly view).
- **What it does:** `aggregateWeek(weekStartDate, data)` takes raw rows and returns `{ weekStart, days, totals, moodAvg, prompts }`. `days` always has exactly seven rows, each with `date`, `reviews`, `xp`, `focusMinutes`, `habitsDone` and `mood`. Days with no data are zero rows with `mood: null`.
- **Rules and edge cases:**
  - 1. The function is pure. It reads no database; the handler queries `v_daily_reviews`, `v_xp_daily`, `focus_sessions`, `habit_logs` and `journal_entries` and passes the rows in.
  - 2. Totals are the sum of the seven day rows, so a row dated outside the window is ignored even if the handler passed it.
  - 3. `focusMinutes` per day is rounded with `Math.round`, and the weekly total sums the rounded values, so the total can differ by a minute or two from the rounded sum of raw minutes.
  - 4. `habitsDone` counts check-in rows, one per habit per day, not distinct habits.
  - 5. `moodAvg` is the mean of non-null daily moods rounded to one decimal place, or `null` when no day has a mood. Days without mood are left out of the mean, not counted as zero.
  - 6. `DailyReviewsRow` also carries `correct` and `avg_time_ms`; the aggregate ignores both, so accuracy is not part of the weekly summary.
  - 7. The same input always yields an equal output, which `packages/core/tests/motivation.test.ts` asserts.
- **Data:** no new data; reads the views and tables named above.
- **API and events:** `GET /api/journal/weekly?weekStart=YYYY-MM-DD&tzOffset=N`.
- **UI:** the weekly view (JRA-304).
- **Repo placement:** `packages/core/src/journal.ts`, `apps/web/src/server/handlers/journal/weekly/route.ts`, `packages/core/tests/motivation.test.ts` (suite `aggregateWeek`).
- **Dependencies:** JRA-302, JRA-303, JRA-401.
- **Acceptance:**
  - [ ] A week with data on two days returns seven rows and correct totals.
  - [ ] A week with a mood on no day returns `moodAvg: null`.
  - [ ] Two identical inputs return deeply equal summaries.
- **Test plan:** the existing suite already covers seven rows, totals 35, 100, 75 and 3, a mood average of 3 and determinism; add a case for a rounding difference in focus minutes.
- **Sources:** `packages/core/src/journal.ts` (verified), `apps/web/src/server/handlers/journal/weekly/route.ts` (verified), `packages/core/tests/motivation.test.ts` (verified).
- **Baseline:** `[x]` implemented and tested: `packages/core/src/journal.ts`.
- **Arabic and RTL:** the summary holds numbers and ISO dates only. Numerals and calendar display are applied by the page.

### JRA-302 Which seven days make a week

- **Parent / sub-features:** JRA-301.
- **What it does:** The handler picks the Monday of the current week unless the caller passes a `weekStart`. The aggregate then counts seven days from whatever date it is given.
- **Rules and edge cases:**
  - 1. `mondayOf` in the handler finds the Monday of the date's local day using the offset. The page has its own copy of the same function.
  - 2. A `weekStart` that is a valid calendar day but not a Monday is accepted as is. `weekStart=2026-11-04` (a Wednesday) returns Wednesday to Tuesday and labels it a week.
  - 3. An invalid `weekStart` is ignored and the current Monday is used, with no error, so a typo returns this week's data.
  - 4. The response adds `weekEnd` (start plus six days) and `isCurrentWeek`, which is true only when `weekStart` equals this week's Monday.
  - 5. Monday is hard-coded. PLN-151 refers to a user-chosen week start; the shipped code has no setting for it.
  - 6. `weekEnd` is computed with `dayKey` and no offset, which is safe because the arithmetic is on date strings, not instants.
- **Data:** none.
- **API and events:** `weekStart`, `tzOffset` parameters.
- **UI:** the page always requests the current Monday (JRA-304).
- **Repo placement:** `apps/web/src/server/handlers/journal/weekly/route.ts` (`mondayOf`), `apps/web/app/journal/page.tsx` (`mondayOf`).
- **Dependencies:** JRA-301, PLN-151.
- **Acceptance:**
  - [~] A non-Monday `weekStart` is rejected or snapped to its Monday, and the response says which. Core rule tested (snap and report); the route response fields `requestedWeekStart` and `snapped` are not yet run by a handler test.
  - [~] A malformed `weekStart` returns a 400. Core rule tested (refused); the route's 400 is not yet run by a handler test.
  - [ ] The week start follows the user's setting once PLN-151 ships.
- **Test plan:** handler tests for a Wednesday date, a malformed date, and a Sunday at 23:30 local with offset -120.
- **Sources:** `apps/web/src/server/handlers/journal/weekly/route.ts` (verified), `apps/web/app/journal/page.tsx` (verified), `../19-study-planning/16-session-review-and-journal.md` (verified).
- **Baseline:** `[~]` Monday weeks work; arbitrary starts are accepted silently: `apps/web/src/server/handlers/journal/weekly/route.ts`. Claimed for the snap and 400 rules in `packages/core/src/journal/week-start.ts` (tests in `packages/core/tests/journal-week-start.test.ts`); the page and route now use `mondayOf` from that module, which removes the double offset.
- **Arabic and RTL:** many Arabic-locale users start the week on Saturday or Sunday. The shipped code has no direction or calendar logic; the week-start setting is a settings-lane item.

### JRA-303 Why the columns of one week can disagree about the day

- **Parent / sub-features:** JRA-301, JRA-202.
- **What it does:** The five sources are bucketed to a day in different ways, so near midnight a session, a check-in and a mood can fall on different days.
- **Rules and edge cases:**
  - 1. Focus sessions are bucketed by `startedAt.slice(0, 10)`, the UTC date of the ISO timestamp, not the local date.
  - 2. Habit check-ins and journal entries use their stored `date`, which the web page writes as a local date.
  - 3. Reviews and XP come from `v_daily_reviews` and `v_xp_daily`, which `ensureViews` in `packages/db/src/index.ts` defines with `day` as `substr(reviewed_at, 1, 10)` and `substr(created_at, 1, 10)`. Both timestamps are ISO strings, so those days are UTC dates too. Only the journal and habit dates are local.
  - 4. The handler's focus query uses a text comparison on `startedAt` from `weekStart` to `weekEnd + 'T23:59:59'`, so a session starting at 23:59:59.500 UTC on the last day falls outside the window.
  - 5. A focus session with `completed` null is counted. Only `completed === false` is skipped, and negative or null `actualMinutes` count as zero.
  - 6. For a person at UTC+2, a session started at 00:30 local on Monday is dated Sunday in the previous week's UTC bucket, and the week that owns it is the earlier one.
- **Data:** none.
- **API and events:** none new.
- **UI:** the per-day focus figure is not shown in the weekly grid; only the total reaches the Studio.
- **Repo placement:** `packages/core/src/journal.ts` (`focusByDay`), `apps/web/src/server/handlers/journal/weekly/route.ts` (focus query).
- **Dependencies:** JRA-202, JRA-301.
- **Acceptance:**
  - [ ] A session at 00:30 local on a Monday counts on that Monday for a UTC+2 user.
  - [ ] A session ending in the last second of Sunday UTC is not dropped.
  - [ ] Reviews, XP, focus and journal rows share one day boundary, or the page states which source uses UTC.
- **Test plan:** unit test with a session at 2026-11-08T22:30:00Z and offset -120; handler test for a session at the last second of the window.
- **Sources:** `packages/core/src/journal.ts` (verified), `apps/web/src/server/handlers/journal/weekly/route.ts` (verified), `packages/db/src/index.ts` (verified, `ensureViews`, read at docs/product-spec-1 head 001cacf), `packages/db/src/schema.ts` (verified, `reviewed_at` is ISO text).
- **Baseline:** `[~]` weekly totals work; day assignment is UTC for reviews, XP and focus and local for journal and habit rows: `packages/core/src/journal.ts`.
- **Arabic and RTL:** no direction-specific behavior; the issue is timezone, which affects Cairo at UTC+2 and UTC+3 depending on the season.

### JRA-304 The weekly view on the journal page

- **Parent / sub-features:** JRA-301, JRA-302.
- **What it does:** The "Weekly Retrospective" tab shows a seven-column grid of day numbers, mood emoji and review counts, a row of totals, and the three prompts. It always shows the current week.
- **Rules and edge cases:**
  - 1. A day with no mood shows a dot. A day with a mood shows the emoji from a local `MOODS` array in `page.tsx`, not from `moodEmoji` in core.
  - 2. The grid shows reviews per day but not XP, focus or habits per day, although the aggregate carries them.
  - 3. The totals row passes five metrics to `KeyMetricRow` with `columns={3}`, so the last row has two cells.
  - 4. Mood average shows a dash when `moodAvg` is null.
  - 5. There is no control for the previous or next week, although the API accepts `weekStart`. Last week's data cannot be viewed from the page.
  - 6. The prompts are a read-only list. A person cannot answer them in the page, and nothing stores an answer.
  - 7. While the request loads the grid is empty and the totals show zero, which reads as a quiet week. There is no loading or error state.
- **Data:** none.
- **API and events:** `GET /api/journal/weekly`.
- **UI:** the weekly tab in `apps/web/app/journal/page.tsx`; empty, loading and error states are all missing.
- **Repo placement:** `apps/web/app/journal/page.tsx`, `apps/web/src/components/ui/key-metric-row.tsx`.
- **Dependencies:** JRA-301, JRA-302, PLN-251.
- **Acceptance:**
  - [ ] Previous and next week controls load the matching `weekStart`.
  - [ ] A loading state is shown instead of zeros.
  - [ ] Totals do not render as a final row of two cells on narrow screens.
- **Test plan:** a UI test that mocks the weekly request as slow and as failing; a visual check at 360 px width.
- **Sources:** `apps/web/app/journal/page.tsx` (verified), `apps/web/src/server/handlers/journal/weekly/route.ts` (verified).
- **Baseline:** `[~]` current-week view works: `apps/web/app/journal/page.tsx`. `[ ]` no navigation, no loading or error state.
- **Arabic and RTL:** the seven-column grid should mirror so the first day sits on the right; the code uses `grid-cols-7` with no direction handling. Day numbers and counts should use the user's numerals.
