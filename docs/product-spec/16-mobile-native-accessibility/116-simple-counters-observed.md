# 16.116 Simple counters observed behavior

**Status:** reachable - `apps/web/src/components/tasks/SimpleCounters.tsx` exists and the import graph reaches it; `packages/core/tests/tasks-counters.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed behavior of the simple counters (counters.ts, run as a copy; the increment route and tables read). Observed defects: streak math throws on one bad day string, a NaN count poisons totals, future days inflate best and total days, taps without a day land on the UTC day, and a tap can never be undone.

### CNW-001 Counter streak math: what the pure function returns for real logs

- **Parent / sub-features:** CNW-000 simple counters. Child CNW-002.
- **What it does:** The streak, best run and total days for a counter, checked on 19 cases.
- **Rules and edge cases:**
  1. Observed: an empty log gives current 0, best 0, total days 0; taps on 30 Nov, 29 Nov and 28 Nov with today 30 Nov give current 3, best 3, total 3; with today untapped (29 and 28 Nov only) the streak stays 2, because today is still open; with only 28 Nov tapped it is current 0, best 1.
  2. Observed: runs cross month and leap day boundaries correctly (1 Dec back to 29 Nov gives 3; 1 Mar 2028 back to 28 Feb 2028 gives 3).
  3. Observed: best streak is found over separated runs (three days in January and one tap today gives current 1, best 3, total days 4); a log of 9000 consecutive days is computed in 49 ms and 4500 alternating days in 18 ms, so size is not a concern.
  4. Observed: duplicate rows for a day are summed before the check; a zero count does not count the day; a day whose counts sum to 0 is not active.
  5. Observed defect: a negative count in a row makes the day count only if the sum stays above 0 (a row of minus 1 on today with one tap yesterday gives current 1, which treats today as untapped); the database route cannot write negatives (CNW-002), so this only matters for imported or synced rows.
  6. Observed defect: future days are not excluded: taps on 5 and 4 Dec with today 30 Nov give best 2 and total days 2, so a wrong device clock or a bad sync row inflates 'best' and 'total days' (current stays 0).
  7. Observed defect: any day string that is not a full date throws 'Invalid time value': 'nope', a date with a time part (`2026-11-30T10:00:00Z`) and a malformed today (`30/11/2026`) all throw; one bad row therefore breaks the whole counters panel.
  8. Observed defect: a NaN count is not a tap for the streak but makes the total NaN (`counterTotalTaps` of 1 and NaN is NaN), and fractional counts add as floats (0.1 plus 0.2 gives 0.30000000000000004).
  9. Rule: ignore rows with a malformed day, a non finite count or a count below 1 when computing streaks and totals, count them in a 'skipped' number, and never throw.
  10. Rule: the best streak and total days exclude days after today; the current streak anchor stays today, else yesterday.
  11. Rule: totals are integers; a counter log row whose count is not a whole number is skipped.
- **Data:** Row shape `{ day: 'YYYY-MM-DD', count }`; result `{ current, best, totalDays }`; proposed addition `skipped` (rows ignored).
- **API and events:** `counterStreak(logs, today)`, `counterTotalTaps(logs)`, `counterTotal(logs)` (exist in core).
- **UI:** The counter card shows a streak badge when current is above 0, and a tapped today badge; a note 'N rows skipped' under the card when rows were ignored.
- **Repo placement:** packages/core/src/tasks/counters.ts (exists)
- **Dependencies:** CNW-002
- **Acceptance:**
  - [ ] Taps on 28, 29 and 30 Nov with today 30 Nov give current 3, best 3, total days 3.
  - [ ] With 30 Nov untapped the streak of 29 and 28 Nov stays 2.
  - [ ] A malformed day row does not throw and is counted as skipped.
  - [ ] Future day rows do not raise best or total days.
  - [ ] The total of 1 and NaN is 1.
  - [ ] A row of 0.5 is skipped.
- **Test plan:** Tests (core): `empty_log_all_zero`, `three_day_run_with_today`, `untapped_today_keeps_streak`, `untapped_yesterday_breaks_streak`, `crosses_month_boundary`, `crosses_leap_day_2028`, `separate_runs_best_3_current_1`, `duplicate_days_summed`, `zero_count_day_inactive`, `future_days_counted_today` (documents), `future_days_excluded` (fails today), `malformed_day_throws_today` (documents), `malformed_day_skipped` (fails today), `datetime_day_throws_today` (documents), `malformed_today_throws_today` (documents), `nan_count_total_nan_today` (documents), `nan_count_skipped` (fails today), `fractional_count_float_sum_today` (documents), `performance_9000_days_under_200ms`.
- **Sources:** `packages/core/src/tasks/counters.ts` (read in full), `packages/db/src/schema.ts` lines 2362 to 2390 (counter and per day log tables), `packages/db/src/repos/tasks.ts` (`incrementCounter`, lines 1840 to 1870), `apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts` (read in full) and the top of `apps/web/src/components/tasks/SimpleCounters.tsx`; streak outputs observed by running a copy of counters.ts (Node 22, type stripping, not the repo test runner); the route and repo rules are by reading only.
- **Baseline:** `[x]` the streak rule (open today, broken yesterday), best run, total days, month and leap day handling and summing of duplicate rows exist (read, run); skipping bad rows, excluding future days, integer only totals and a skipped note are `[ ]`; observed defects: three throw or poison paths (bad day, NaN count, fractions) and future days inflating best.
- **Arabic and RTL:** Streak badges use the plural forms of the language ('3 days' and the Arabic dual and plural); day numbers use the learner's numeral setting.

### CNW-002 Tapping a counter: the increment route, the day it lands on and what cannot be undone

- **Parent / sub-features:** CNW-001.
- **What it does:** How a tap is recorded and the limits of the route.
- **Rules and edge cases:**
  1. Verified (by reading): the route takes an optional `day` and `by` (a whole number from 1 to 1000, default 1); the repo upserts the (counter, day) row and adds `by`, with a unique index on counter and day; an unknown counter throws 'counter not found' and a day that is not `YYYY-MM-DD` throws; the schema counts `count` as an integer with default 1.
  2. Verified: with no `day` the route uses the SERVER's UTC date (`new Date().toISOString().slice(0, 10)`); the card sends the client's local day key on each tap, so the two agree only when the client is sent; a call from the CLI or another client without `day` lands on the UTC day, so for a learner in Cairo (UTC plus 2) a tap between 00:00 and 02:00 local goes to yesterday's row and can break or extend a streak by one day.
  3. Verified: `by` has a minimum of 1, so a tap can never be reduced: a mistaken tap or a tap of 1000 cannot be undone from the route; the only way back is deleting the counter (the repo has a delete with a tombstone).
  4. Verified: the `day` accepts any valid calendar date, past or future, with no window, so a tap can be recorded for next year; the web card always sends today.
  5. Verified: the log rows keep only `count` per day; the time of each tap is not stored (only the row's created time of the first tap), so a per day timeline is not possible.
  6. Rule: add `decrement` as `by` from minus 1000 to minus 1 for a counter whose day count stays at or above 0, and a 'Undo last tap' button on the card for 5 seconds after a tap (proposal); a day row that reaches 0 is kept (CNW-001 ignores it).
  7. Rule: `day` is limited to the window from 366 days ago to today plus 1 day (the plus 1 allows a client ahead of the server); outside it the route answers 400 'Day out of range'.
  8. Rule: when `day` is missing, the server uses the day in the learner's stored timezone setting, not UTC.
  9. Rule: the route answers the new day count and the counter's streak so the card needs no second request.
- **Data:** `simple_counters`: id, label, color, archived, created at, updated at; `simple_counter_logs`: id, counter id, day, count (integer, default 1), created at; unique (counter id, day). Proposed: none new.
- **API and events:** POST /api/tasks-counters/[id]/increment with `{ day?, by? }` (exists). Proposed: `by` negative, a `day` window, the response gains `streak`.
- **UI:** A tap button, a tapped today badge, a 5 second Undo link, an error line for 'Day out of range'.
- **Repo placement:** apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts and packages/db/src/repos/tasks.ts (exist)
- **Dependencies:** CNW-001
- **Acceptance:**
  - [ ] A tap with no day at 01:00 Cairo time lands on today's local date.
  - [ ] `by` 1001 is refused with 400.
  - [ ] A tap for a day 400 days ago is refused with 400 'Day out of range'.
  - [ ] Undo within 5 seconds lowers the day count by 1.
  - [ ] A decrement below 0 is refused.
  - [ ] The response includes the current streak.
- **Test plan:** Tests (route and db): `tap_adds_one_by_default`, `tap_accumulates_same_day`, `by_min_1_max_1000`, `unknown_counter_throws`, `bad_day_format_throws`, `no_day_uses_utc_today` (documents), `no_day_uses_learner_timezone` (fails today), `future_year_accepted_today` (documents), `day_window_enforced` (fails today), `negative_by_refused_today` (documents), `undo_decrements_by_one` (fails today), `decrement_below_zero_refused` (fails today), `unique_index_one_row_per_counter_day`, `response_includes_streak` (fails today).
- **Sources:** `packages/core/src/tasks/counters.ts` (read in full), `packages/db/src/schema.ts` lines 2362 to 2390 (counter and per day log tables), `packages/db/src/repos/tasks.ts` (`incrementCounter`, lines 1840 to 1870), `apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts` (read in full) and the top of `apps/web/src/components/tasks/SimpleCounters.tsx`; streak outputs observed by running a copy of counters.ts (Node 22, type stripping, not the repo test runner); the route and repo rules are by reading only.
- **Baseline:** `[x]` the route, the accumulating upsert, the day format check, the by limits and the unique index exist (read); the learner's timezone default, the day window, undo and a streak in the response are `[ ]`; observed by reading: the default day is UTC and a tap cannot be reduced.
- **Arabic and RTL:** The undo link and error lines are translated; the day shown on the card uses the learner's calendar and numerals.
