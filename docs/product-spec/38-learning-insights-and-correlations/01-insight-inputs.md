# 38.01 Insight inputs

**Status:** reachable - `apps/web/app/api/insights/route.ts` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file owns where the insight numbers come from: the seven daily series and the query window. The maths is in 38.02, the wording in 38.04 and 38.05.

### LSI-101 The seven daily input series

- **Parent / sub-features:** root of 38. Children: LSI-102.
- **What it does:** The insight report is computed from seven day-keyed series that the user already produces: sleep hours, sleep quality, exercise minutes, mood, focus minutes, reviews done and true retention. Nothing new is asked of the learner. A day with no logged value for a series carries `null` for that series, and a null is never treated as zero.
- **Rules and edge cases:**
  - 1. `InsightInput` has exactly seven arrays: `sleep` (hours), `sleepQuality` (1..5), `exercise` (minutes), `mood` (1..5), `focusMinutes`, `reviews` and `retention` (0..1). Each element is `{ date: 'YYYY-MM-DD', value: number | null }`.
  - 2. Sleep, sleep quality and exercise come from `physio_log` (`sleep_hours`, `sleep_quality`, `exercise_minutes`). That table has one row per date (unique index `physio_date_idx`), so a series cannot contain two values for one day.
  - 3. Mood comes from `journal_entries.mood` only, and only rows where mood is not null are read. The `mood` column on `focus_sessions` is not used, so a session mood never leaks into the daily mood series.
  - 4. Focus minutes are the per-day sum of `coalesce(actual_minutes, planned_minutes)` over `focus_sessions`. An unfinished session with no `actual_minutes` therefore counts its planned length, which can overstate a day. This is recorded as LSI-804.
  - 5. A day with zero focus sessions is null, not 0. A learner who did not focus on Tuesday contributes no pair to any focus insight rather than a pair at zero.
  - 6. Reviews are `v_daily_reviews.reviews`, the count of non-undone `revlog` rows for that day.
  - 7. Retention for a day is `correct / reviews` and is null when that day has no reviews.
  - 8. Fields stored in `physio_log` but not read here (`exercise_hours_after_learning`, `caffeine_cutoff_hour`, `arousal`) are out of scope for this report.
- **Data:** no new storage. Reads `physio_log`, `journal_entries`, `focus_sessions` and the view `v_daily_reviews` (created in `packages/db/src/migrations/004-fsrs-and-undo.ts`). Any future persisted insight table would start at migration 040 (`proposal`).
- **API and events:** consumed by `GET /api/insights` (LSI-601). No events.
- **UI:** none directly; the series feed the cards in LSI-601.
- **Repo placement:** types `DailyMetric` and `InsightInput` in `packages/core/src/insights.ts`; row reads in `apps/web/src/server/handlers/insights/route.ts`; schema in `packages/db/src/schema.ts` (`physioLog`, `journalEntries`, `focusSessions`).
- **Dependencies:** 10 for the review log and retention definitions; the physio and journal logging screens.
- **Acceptance:**
  - [ ] The handler passes exactly seven series to `computeLearningInsights`.
  - [ ] A day with no focus session yields null focus minutes, not 0.
  - [ ] A `focus_sessions.mood` value never appears in the mood series.
- **Test plan:** handler test with seeded `physio_log`, `journal_entries`, `focus_sessions` and `revlog` rows, asserting each series by date; a test with a day that has only a focus session and no review.
- **Sources:** `packages/core/src/insights.ts`, `apps/web/src/server/handlers/insights/route.ts`, `packages/db/src/schema.ts`, `packages/db/src/migrations/004-fsrs-and-undo.ts`; read.
- **Baseline:** [x] `apps/web/src/server/handlers/insights/route.ts` builds all seven series.
- **Arabic and RTL:** no direction-specific behavior in the inputs. Dates are ISO keys independent of display calendar.

### LSI-102 The 60-day window and the continuous date axis

- **Parent / sub-features:** child of LSI-101.
- **What it does:** The insight request looks at the last 60 days, ending today. The handler builds one continuous list of 60 date keys and lays every series over it, so each series has the same length and the same dates in the same order. Days with nothing logged stay in the list as null.
- **Rules and edge cases:**
  - 1. `WINDOW_DAYS` is 60 and is a constant in the handler. It is not a request parameter, so a client cannot widen or narrow it.
  - 2. The axis runs oldest to newest, 60 entries, built as today minus 59 days up to today.
  - 3. Rows older than the first axis date are filtered out by the SQL `date >= fromDate`. Rows with a date after today are possible in `physio_log` because the POST accepts an optional `date`; they are ignored because they are not on the axis.
  - 4. A date present in a source table but absent from the axis is dropped silently, so a future-dated log never changes the report.
  - 5. Because the axis is fixed at 60, a learner who has used the app for 9 days has 51 null days at the start; `daysWithRetention` counts only non-null retention days, which is how the screen stays honest (LSI-301).
  - 6. Day keys come from `dayKey(date)` in `packages/core/src/streaks.ts` called with no offset, which is a UTC day. The physio POST takes a `tzOffset`, so a local-day log and a UTC-day review can land on different keys. This is recorded as LSI-802 and is not corrected here.
  - 7. The window ends at the request time; there is no caching in the handler, only a 5 minute client cache (LSI-601).
- **Data:** none; derived per request.
- **API and events:** `GET /api/insights` takes no query parameters. A `days` parameter would be a proposal and is not built.
- **UI:** none; the window length is not shown to the learner today.
- **Repo placement:** `apps/web/src/server/handlers/insights/route.ts` (`WINDOW_DAYS`, `dates`, `series`); the shim `apps/web/app/api/insights/route.ts` re-exports `GET`.
- **Dependencies:** LSI-101, LSI-802.
- **Acceptance:**
  - [ ] The axis has 60 entries ending on the request day.
  - [ ] A `physio_log` row dated tomorrow does not change any insight.
  - [ ] All seven series have the same length as the axis.
- **Test plan:** handler test with a frozen clock asserting axis length and ends; a test with a future-dated physio row.
- **Sources:** `apps/web/src/server/handlers/insights/route.ts`, `apps/web/app/api/insights/route.ts`, `packages/core/src/streaks.ts` (`dayKey`); read.
- **Baseline:** [x] fixed 60-day axis in `apps/web/src/server/handlers/insights/route.ts`; configurable window [ ] not built.
- **Arabic and RTL:** no direction-specific behavior; keys are Gregorian ISO strings.
