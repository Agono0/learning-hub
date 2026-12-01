# 38.08 Insight gaps

Header: read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file records where the shipped insight code is weaker than its own comments or than the honesty rules in 38.03 and 38.04. Each entry names one gap and what closing it needs. No owned folder was found to contradict these.

### LSI-801 Retention is correct share of all reviews, not mature true retention

- **Parent / sub-features:** root of 38.08. No children.
- **What it does:** AS-BUILT: the `InsightInput.retention` comment in `packages/core/src/insights.ts` says "true retention 0..1 (from v_true_retention), null when no mature reviews that day". The handler does not read `v_true_retention`, which is an all-time aggregate with no day column. It computes `correct / reviews` from `v_daily_reviews`, where correct means rating above 1. So the number labelled "true retention" in sentences is the day's non-Again share of every review, including new and learning cards. No owned entry in 10 or 12 defines the insight input, so no entry ID is in conflict; the divergence stays open.
- **Rules and edge cases:**
  - 1. `v_true_retention` filters `state >= 2` (review state) and excludes undone rows, which is the mature definition the comment names. `v_daily_reviews` does not filter by state.
  - 2. A day of mostly new cards can show retention near the pass rate of learning steps, which is not memory retention.
  - 3. Days with only a few reviews give noisy ratios. A day with one review has retention 0 or 1.
  - 4. The null rule in the comment (no mature reviews) differs from the code (no reviews), so a day of only new cards is a valid, non-null point today.
  - 5. Closing the gap needs a per-day mature view or a query that filters `state >= 2` by day, then a decision on how few mature reviews a day needs before it counts (`proposal`: a floor, not decided).
  - 6. Until closed, either the label "true retention" or the code must change; both statements cannot be true. The choice belongs to the reconciliation pass.
  - 7. Existing statements and the `daysWithRetention` count inherit whichever definition wins.
- **Data:** a new view or query by day over `revlog`, migration number 040 or later if a view is added (`proposal`).
- **API and events:** none new; the `/api/insights` payload is unchanged.
- **UI:** the outcome label "true retention" in sentences (LSI-501).
- **Repo placement:** `apps/web/src/server/handlers/insights/route.ts` (the `retention` series), `packages/db/src/migrations/004-fsrs-and-undo.ts` (both views), `packages/core/src/insights.ts` (comment).
- **Dependencies:** LSI-101, 10 for the retention definition.
- **Acceptance:**
  - [x] A day containing only new-card reviews is null retention, or the label stops saying "true".
  - [x] The comment in core and the handler describe the same definition.
  - [x] A test seeds mature and new reviews on one day and checks the ratio used.
- **Test plan:** handler test with mixed-state `revlog` rows; a review of the label wording after the definition is chosen.
- **Sources:** `packages/core/src/insights.ts`, `apps/web/src/server/handlers/insights/route.ts`, `packages/db/src/migrations/004-fsrs-and-undo.ts`; read.
- **Baseline:** [x] built. The series is the day's mature share: `apps/web/src/server/handlers/insights/route.ts` counts only `revlog` rows with `state >= 2` and reports a day only when at least `MIN_MATURE_REVIEWS_PER_DAY` (5) of them happened, so a day of only new cards is null; the `retention` comment in `packages/core/src/insights.ts` states the same definition. Tests in `apps/web/tests/insights-handler.test.ts`: `ignores retention on days with fewer than 5 mature reviews`, `counts a day with 5 mature reviews and ignores new-card reviews`, `excludes undone mature reviews`.
- **Arabic and RTL:** no direction-specific behavior; the localized label must follow the final definition.

### LSI-802 Insight day keys are UTC while logs are local days

- **Parent / sub-features:** child of LSI-801 theme.
- **What it does:** The insight handler builds its 60 day axis with `dayKey(date)` and no offset, and groups reviews and focus sessions with `substr(..., 1, 10)` on stored timestamps, so its day is a UTC day. Physio and journal rows carry the calendar date the learner chose, which can be a local day. A late night review can therefore pair with the wrong sleep entry. The full derivation of the UTC bucket is in AGD-107 (folder 35, as reported by the consolidator; not read here), and is not repeated.
- **Rules and edge cases:**
  - 1. `GET /api/insights` accepts no `tzOffset`, while `POST /api/physio` does, so the two ends can disagree about what a day is.
  - 2. The effect is limited to the hours between local midnight and the zone offset, but late night study makes it common.
  - 3. The fix should reuse the `offsetMinutes` argument that `dayKey` already has and convert stored timestamps to local days before grouping.
  - 4. A single fixed offset is wrong across a daylight saving change inside the 60 day window.
  - 5. Closing this changes existing r and n values, so it needs a release note.
- **Data:** none; may use a stored user time zone if one exists (not verified).
- **API and events:** optional `tzOffset` query parameter on `GET /api/insights` (`proposal`).
- **UI:** none.
- **Repo placement:** `apps/web/src/server/handlers/insights/route.ts`, `packages/core/src/streaks.ts` (`dayKey`), `apps/web/src/server/handlers/physio/route.ts` (`tzOffsetSchema`).
- **Dependencies:** LSI-102, AGD-107.
- **Acceptance:**
  - [x] A review at 00:30 local time in a UTC+2 zone is attributed to the local date.
  - [x] Sleep logged for a local date pairs with that local date's reviews.
  - [x] Insights for a UTC user are unchanged.
- **Test plan:** handler test with a review at 22:30 UTC and an offset of +120; a daylight saving boundary test.
- **Sources:** `apps/web/src/server/handlers/insights/route.ts`, `apps/web/src/server/handlers/physio/route.ts`, `packages/core/src/streaks.ts`; read. AGD-107: cited, not read.
- **Baseline:** [x] built. `GET /api/insights` takes `tzOffset` (minutes from `Date#getTimezoneOffset()`), `dayKey(..., tzOffset)` builds the day axis and the review query buckets with `date(reviewed_at, localMod)`, and `physio_log` and `journal_entries` are read by their own `date` column, so a logged local date pairs with that date's local-day reviews. A missing or invalid offset means UTC. Tests in `apps/web/tests/insights-handler.test.ts`: `buckets days by tzOffset: 22:30 UTC at UTC+2 is the next local day`, `falls back to UTC for an invalid tzOffset`. The one-offset-per-window limit across a daylight saving change stays accepted and is documented in the route header.
- **Arabic and RTL:** no direction-specific behavior; dates are Gregorian keys.

### LSI-803 No lag, no significance test, no robustness to outliers

- **Parent / sub-features:** child of LSI-801 theme.
- **What it does:** The maths compares same-day values with plain Pearson r. A learner who sleeps badly on Monday and forgets on Tuesday is not seen, and a single odd day can create a strong r at small n. The module does not claim otherwise, but the screen cannot tell the learner this either.
- **Rules and edge cases:**
  - 1. Lag: `alignByDate` pairs equal dates only. A one-day shift option would pair sleep on day d with retention on day d+1, which fits how sleep is usually thought to act.
  - 2. Significance: no p value or interval. n of 12 and r of 0.5 is labelled strong with the same word as n of 55.
  - 3. Outliers: one 14 hour sleep entry can move r a lot. A rank correlation or a trimmed check would be steadier. Neither is built.
  - 4. Multiple comparisons: six pairs are tested every time, so a chance finding becomes likely over many reports. The UI does not say that six were looked at.
  - 5. Any added method must keep the honesty rules, remain pure, and not change the label wording without review.
  - 6. These are proposals, not commitments; closing them should be driven by a user need, not by completeness.
  - 7. The unused `exercise_hours_after_learning` field in `physio_log` is the one logged value that already encodes timing and could ground a first lag-aware pair.
- **Data:** none.
- **API and events:** none.
- **UI:** an optional "how this was checked" note (`proposal`).
- **Repo placement:** `packages/core/src/insights.ts` (`alignByDate`, `pearson`), `packages/core/tests/insights.test.ts`.
- **Dependencies:** LSI-201, LSI-202.
- **Acceptance:**
  - [x] The report states, in one fixed sentence, that same-day pairing is used.
  - [ ] A strong r at n of 12 is distinguishable from one at n of 55 in the UI.
  - [x] Any lag pair is added as its own insight id and leaves the six existing ids unchanged.
- **Test plan:** unit tests with an injected outlier; a lagged synthetic series test once a lag pair exists.
- **Sources:** `packages/core/src/insights.ts`, `packages/db/src/schema.ts` (`physioLog`); read.
- **Baseline:** [~] two of the three acceptance items are built, and the proposals are not. `packages/core/src/insights.ts` carries `SAME_DAY_PAIRING_NOTE` as `pairingNote` on every report and `METHOD_NOTE` as `methodNote`, a `confidence` band (`confidenceOf`, low below `MIN_RELIABLE_N` days), a `pValue` from `fisherPValue`, a `rankR` Spearman check and an `outlierSensitive` flag; `includeNextDaySleep` adds `sleep-retention-next-day` as its own id and leaves the six existing ids and their numbers alone. Tests in `packages/core/tests/learning-insights.test.ts`. Not built: the confidence band is computed and never rendered - `apps/web/src/components/InsightsSection.tsx` shows `statement`, `caveat` and the direction tone and promotes a pair only on `reliable` (at least `MIN_RELIABLE_N` days), so a strong r at n of 12 still reads like one at n of 55; a lag pair beyond the one night-before shift; and any change to the statement wording.
- **Arabic and RTL:** no direction-specific behavior in the maths; any note is a catalog string.

### LSI-804 Focus minutes count planned time for unfinished sessions

- **Parent / sub-features:** child of LSI-801 theme.
- **What it does:** The focus series sums `coalesce(actual_minutes, planned_minutes)`. A session that was started and never closed has no `actual_minutes`, so its planned length is added. An abandoned 50 minute block then counts as 50 focused minutes, and `focus-reviews` and `sleep-focus` are computed on inflated days.
- **Rules and edge cases:**
  - 1. `focus_sessions` has `completed`, `ended_early` and `ended_at` columns, none of which the query reads.
  - 2. A session with `ended_early` true but a recorded `actual_minutes` is counted correctly; the error is only for rows with null actual.
  - 3. Sessions that cross midnight are attributed wholly to the start date by `substr(started_at, 1, 10)`.
  - 4. The window filter is `started_at >= fromDate`, a string comparison on ISO text, which works for ISO values only.
  - 5. A fix is to read only rows with a non-null `actual_minutes`, or to treat null actual with a null `ended_at` as unknown.
  - 6. The correct choice affects the n of both focus pairs and is a product decision, not decided here.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/server/handlers/insights/route.ts` (the `focus` query); `packages/db/src/schema.ts` (`focusSessions`).
- **Dependencies:** LSI-101.
- **Acceptance:**
  - [x] An abandoned session with null `actual_minutes` does not add its planned minutes.
  - [x] A completed session adds its actual minutes.
  - [ ] A day with only abandoned sessions is null.
- **Test plan:** handler test with completed, early-ended and abandoned rows on one day.
- **Sources:** `apps/web/src/server/handlers/insights/route.ts`, `packages/db/src/schema.ts`; read.
- **Baseline:** [~] the planned-time fallback is gone. `loadInsightInput` in `packages/db/src/repos/insights.ts` (shared by the route, the MCP tool and the CLI) sums `focus_session_records.focused_seconds` over non-deleted rows by their frozen `local_date`, so an abandoned session contributes only the seconds it actually recorded and no planned length is ever substituted (test: `reads focus from non-deleted focus_session_records by local date` in `apps/web/tests/insights-handler.test.ts`). Still open: a day whose only session was abandoned records 0 focused minutes rather than null, so the third acceptance item is not met.
- **Arabic and RTL:** no direction-specific behavior.

### LSI-805 Insights exist only on the Analytics page

- **Parent / sub-features:** child of LSI-801 theme.
- **What it does:** `computeLearningInsights` is called from one place, the web handler for `GET /api/insights`. The MCP `lifestyle` tools and the CLI `lifestyle` command expose physiology advice through `getPhysioInsights` (arousal, caffeine and exercise advice), which is a different module. A learner or an assistant using MCP or the CLI cannot ask for the six correlations.
- **Rules and edge cases:**
  - 1. `apps/mcp/src/tools/lifestyle.ts` and `apps/cli/src/commands/lifestyle.ts` import `getPhysioInsights`; the grep for the insights report names found no call to `computeLearningInsights` there.
  - 2. `packages/core/src/physio.ts` also builds sleep-versus-retention numbers with a different method (short sleep mean against the rest). Two sleep-and-retention statements can therefore differ on one screen set.
  - 3. Any new surface must reuse the stored `statement` and `caveat` (LSI-401) and must keep the same `n`.
  - 4. A new MCP tool needs a documented read-only description so an assistant does not add causal advice of its own.
  - 5. There is no digest, notification or weekly summary use of the report today.
  - 6. The comparison between `physio.ts` and `insights.ts` is a reconciliation item, not decided here.
- **Data:** none.
- **API and events:** a read-only MCP tool and CLI command `insights` (`proposal`).
- **UI:** none.
- **Repo placement:** `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`, `packages/core/src/physio.ts`.
- **Dependencies:** LSI-602.
- **Acceptance:**
  - [x] An MCP call returns the same six insights as `/api/insights` for the same data.
  - [x] The CLI prints each statement with its caveat.
  - [ ] The two sleep-versus-retention outputs are explained together or merged.
- **Test plan:** MCP and CLI tests comparing output to the handler; a doc check of the tool description.
- **Sources:** `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`, `packages/core/src/physio.ts`; read in part (imports and call sites).
- **Baseline:** [~] MCP and CLI both read the report now. `apps/mcp/src/tools/insights.ts` exposes `insights_report` over `loadInsightInput` plus `computeLearningInsights`, with a read-only description that forbids causal advice of its own; the CLI command `insights` (`apps/cli/src/commands/insights.ts`, registered in `apps/cli/src/index.ts`) calls the same two functions and prints `insightReportLines` (`packages/core/src/insights.ts`) - the pairing sentence, every pair's stored statement and caveat, the numbers behind them, how many pairs were tested and the method note. Same bounds as the route: `--tz`, `--days`, `--next-day-sleep`. Still open: the two sleep-versus-retention outputs (`packages/core/src/physio.ts` against `insights.ts`) are not explained together, which is the reconciliation item this entry leaves undecided.
- **Arabic and RTL:** CLI output is plain text; no direction-specific behavior beyond LSI-501.
