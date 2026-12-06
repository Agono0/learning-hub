# 30.04 Arena progression, export and sharing

Header: read at head of `docs/product-spec-1`. Template: `../00-entry-template.md`. This file covers the local practice rank, heatmap, pace, personal bests, export and share text. Coins and experience are area 31's and are not restated here.

### ARN-401 A practice rank is a ladder built from retrieval, never from combat score

- **Parent / sub-features:** area 30. Parents area 30. Boundary: area 31 owns coins and experience.
- **What it does:** `practiceRank` sums practice points over the player's runs and maps the total to one of seven tiers: Initiate, Squire, Knight, Captain, Paladin, Warden, Archon.
- **Rules and edge cases:**
  - 1. Points per run are 1 per correct answer, plus 10 for a victory, plus 15 more for a boss victory. A defeat still pays its correct answers.
  - 2. Tier minimums are 0, 60, 200, 500, 1000, 2000 and 4000 points.
  - 3. The result carries the tier, the next tier, points into the tier, the tier span and a progress percentage from 0 to 100. The top tier returns span 0 and progress 100.
  - 4. The source says the ladder cannot be farmed by a high-score run because combat score is not an input.
  - 5. It is not compared to other people, and it moves no coins and does not touch the scheduler.
  - 6. The input list is every run the repo returns. The progress route reads up to 5000 runs, so a player with more is ranked on that cap. Which runs the repo keeps at the cap was not read.
- **Data:** Derived at request time from arena runs. No rank is stored.
- **API and events:** Returned as `rank` by `GET /api/arena/progress`.
- **UI:** A rank badge with a progress bar to the next tier.
- **Repo placement:** `packages/core/src/arena/progression.ts` (`PRACTICE_RANKS`, `runPracticePoints`, `practiceRank`).
- **Dependencies:** ARN-402 for the same route.
- **Acceptance:**
  - [ ] A run with 12 correct and a boss victory is worth 37 points.
  - [ ] 59 points is Initiate with progress 98, and 60 points is Squire.
  - [ ] The top tier returns progress 100 and no next tier.
- **Test plan:** Table tests at each tier boundary and for a defeat that still pays points.
- **Sources:** read at head: `packages/core/src/arena/progression.ts` and `apps/web/src/server/handlers/arena/progress/route.ts`.
- **Baseline:** `[x]` implemented in the file above.
- **Arabic and RTL:** Tier names are translated strings. A progress bar fills from the right in a right to left page.

### ARN-402 The activity heatmap counts runs per UTC day and bands them against the busiest day

- **Parent / sub-features:** area 30. Sibling ARN-401.
- **What it does:** `buildArenaActivityHeatmap` returns one cell per UTC day for a span of days ending today, with a run count and a level from 0 to 4, plus totals and two streaks.
- **Rules and edge cases:**
  - 1. The span defaults to 84 and the function clamps it to 1 to 366. The route accepts 7 to 180 and rejects the rest through its schema.
  - 2. Levels compare a day's runs to the busiest day shown: above 0.75 is 4, above 0.5 is 3, above 0.25 is 2, any other day with a run is 1, none is 0.
  - 3. Run times are parsed from the creation string. A run with an unparseable time is ignored.
  - 4. Current streak counts days ending today. If today has no run it may still be alive through yesterday. The longest streak is the longest run of active days in the shown span only, so it can be lower than the true all-time value.
  - 5. AS-BUILT: day keys come from `toISOString`, so the day is a UTC day. For a learner east or west of UTC, a run late in the evening can land on the next or previous heatmap cell. The shared UTC day statement is in AGD-107 (area 35). This entry only records that the heatmap shares it.
  - 6. The busiest day is the first day with the highest count, or null with no runs.
- **Data:** Object with days[], totalRuns, activeDays, currentStreak, longestStreak, busiestDay.
- **API and events:** `GET /api/arena/progress?days=N`, returned as `heatmap`.
- **UI:** A grid of day cells shaded by level.
- **Repo placement:** `packages/core/src/arena/progression.ts` (`buildArenaActivityHeatmap`, `levelFor`, `dayKey`).
- **Dependencies:** ARN-401, AGD-107.
- **Acceptance:**
  - [ ] Four runs on the busiest day and one on another gives levels 4 and 1.
  - [ ] Playing nothing today and yesterday gives current streak 0.
  - [ ] days=3 is rejected and days=7 is accepted by the route.
- **Test plan:** Tests with a fixed now and run times either side of UTC midnight.
- **Sources:** read at head: `packages/core/src/arena/progression.ts` and `apps/web/src/server/handlers/arena/progress/route.ts`.
- **Baseline:** `[x]` implemented. Re-verified at 02520e00: `dayKey` takes the learner's `tzOffset` and the progress panel sends it, so the day is the learner's local day.
- **Arabic and RTL:** Weekday labels are localized. A heatmap grid runs right to left in an Arabic page, so the newest day sits on the left.

### ARN-403 Run length is estimated from the player's median pace

- **Parent / sub-features:** area 30. Parent ARN-401.
- **What it does:** `paceStats` and `estimateRunMinutes` give a minutes estimate for a run of a given card count, using the player's own median time per card when available and a default otherwise.
- **Rules and edge cases:**
  - 1. The pace sample is the last 20 runs (maxRuns default) that have rounds above 0 and a duration above 0, taking the last entries of the list given. Callers must pass the runs oldest first.
  - 2. The pace is the median of duration divided by rounds. For an even count it is the mean of the two middle values, rounded. The median is used so one abandoned tab does not skew it.
  - 3. With no usable runs the median is null and the default of 9000 ms per card applies, and `personal` is false.
  - 4. Minutes is the rounded product divided by 60000, at least 1.
  - 5. The boss flag is true when the card count reaches a threshold passed in by the caller. The threshold itself belongs to the arena engine (ARN-201 says 15).
  - 6. A negative or fractional card count is floored and clamped at 0 before the estimate.
- **Data:** Two small objects: PaceStats (sampleRuns, medianMsPerCard) and RunEstimate (cards, minutes, personal, boss).
- **API and events:** Pace is returned as `pace` by the progress route.
- **UI:** A line near the start button showing the estimate. The file `apps/web/src/components/arena/RunEstimateLine.tsx` exists. I did not read it.
- **Repo placement:** `packages/core/src/arena/progression.ts` (`paceStats`, `estimateRunMinutes`, `DEFAULT_MS_PER_CARD`).
- **Dependencies:** ARN-401.
- **Acceptance:**
  - [ ] With no timed runs the estimate for 10 cards is 2 minutes and `personal` is false.
  - [ ] One run with a 3 hour tab left open does not move the median when 4 normal runs exist.
  - [ ] 20 cards at 9000 ms is 3 minutes.
- **Test plan:** Tests on median odd and even counts and on the default.
- **Sources:** read at head: `packages/core/src/arena/progression.ts`; the UI file was found by code search and not opened.
- **Baseline:** `[x]` implemented. `RunEstimateLine` read at 02520e00 and now takes its text from the catalog in English and Arabic (`arena.estimate.*`).
- **Arabic and RTL:** The estimate text is a translated string with a plural for minutes. Digits follow the locale setting.

### ARN-404 Personal bests keep the earliest run on a tie, and accuracy needs eight rounds

- **Parent / sub-features:** area 30. Siblings ARN-401, ARN-405.
- **What it does:** `personalBests` scans the runs oldest first and returns the best score, best combo, best accuracy, fastest time per card and the longest win streak.
- **Rules and edge cases:**
  - 1. A record is set once: on a tie the earlier run keeps it, because the comparison is strictly better.
  - 2. Best accuracy considers only runs with at least 8 rounds (MIN_ROUNDS_FOR_ACCURACY_BEST), so a 1 card run at 100 percent cannot win it.
  - 3. Fastest per card considers only victories with rounds and a duration above 0, and the value is the rounded milliseconds per card.
  - 4. The win streak counts consecutive victories, and any other result resets it to 0.
  - 5. The function lives in the share module in the repo, not in the progression module. The progress route imports it from core.
  - 6. Every value is null when there are no eligible runs, except the streak, which is 0.
- **Data:** Object with four nullable records and one number.
- **API and events:** Returned as `bests` by the progress route.
- **UI:** A small records card with the run each record came from.
- **Repo placement:** `packages/core/src/arena/share.ts` (`personalBests`, `MIN_ROUNDS_FOR_ACCURACY_BEST`).
- **Dependencies:** ARN-401.
- **Acceptance:**
  - [ ] Two runs both scoring 900 keep the first run's id.
  - [ ] A 3 round run at 100 percent does not set best accuracy.
  - [ ] Victory, victory, defeat, victory gives a longest streak of 2.
- **Test plan:** Tests on ties, the 8 round floor and the streak reset.
- **Sources:** read at head: `packages/core/src/arena/share.ts`.
- **Baseline:** `[x]` implemented in the file above.
- **Arabic and RTL:** Record labels are translated. Run ids and scores are shown as locale digits.

### ARN-405 The CSV export neutralizes spreadsheet formulas and quotes by RFC 4180

- **Parent / sub-features:** area 30. Siblings ARN-406.
- **What it does:** `arenaRunsToCsv` writes one header row and one row per settled run with fifteen columns, using CRLF line ends.
- **Rules and edge cases:**
  - 1. Columns are run_id, played_at, result, guardian, boss, rounds, correct, accuracy_pct, best_combo, crits, score, coins, xp, duration_s and deck_ids.
  - 2. A cell starting with =, +, -, @, tab or carriage return is prefixed with an apostrophe, unless the whole text is a number. This stops a spreadsheet from running a formula from file content.
  - 3. A cell with a comma, a quote or a line break is wrapped in double quotes and inner quotes are doubled.
  - 4. Accuracy is a percentage with one decimal. Duration is whole seconds. Boss is yes or no. Deck ids are joined with a space.
  - 5. Only the guardian name, result and played_at are text a user could shape. Card content and deck names are not exported.
  - 6. Because numbers that parse as numbers are not prefixed, a negative number stays a number.
- **Data:** The CSV text. Nothing is stored.
- **API and events:** `GET /api/arena/export` with format csv, the default.
- **UI:** A download button for the record book.
- **Repo placement:** `packages/core/src/arena/export.ts` (`csvCell`, `arenaRunsToCsv`, `ARENA_CSV_COLUMNS`).
- **Dependencies:** ARN-406.
- **Acceptance:**
  - [ ] A guardian value of `=SUM(A1)` is exported as `'=SUM(A1)`.
  - [ ] A cell with a comma is double quoted.
  - [ ] The file ends with a CRLF and has 15 columns per row.
- **Test plan:** Tests on csvCell for each leading character, quotes and numbers.
- **Sources:** read at head: `packages/core/src/arena/export.ts` and `apps/web/src/server/handlers/arena/export/route.ts`.
- **Baseline:** `[x]` implemented in the files above.
- **Arabic and RTL:** The CSV is UTF-8 and carries no byte order mark in what I read, so a spreadsheet may mis-detect Arabic text. This is a gap to check.

### ARN-406 The JSON export is versioned and marked self reported

- **Parent / sub-features:** area 30. Sibling ARN-405.
- **What it does:** `buildArenaExport` returns a document with a version, an export time, a self-reported marker, a run count, totals and the runs.
- **Rules and edge cases:**
  - 1. ARENA_EXPORT_VERSION is 1. The document sets `selfReported` to true because grades come from the client.
  - 2. Totals are victories, defeats (any result other than victory), rounds, correct, accuracy (0 with no rounds), best score and best combo.
  - 3. The route returns the file as an attachment named `arena-record-<date>.json` or `.csv`, with the date in UTC.
  - 4. The format parameter accepts csv or json only, default csv, through a zod schema. Anything else is rejected.
  - 5. The route comment says the export is capped at 2000 runs. The cap is in the repo call and I did not read it.
  - 6. The export is read only and touches no coins, schedule or settlement.
- **Data:** JSON document of runs and totals.
- **API and events:** `GET /api/arena/export?format=json`.
- **UI:** The same download button with a format choice.
- **Repo placement:** `packages/core/src/arena/export.ts` (`buildArenaExport`); `apps/web/src/server/handlers/arena/export/route.ts`.
- **Dependencies:** ARN-405.
- **Acceptance:**
  - [ ] A user with no runs gets runCount 0, accuracy 0 and an empty runs array.
  - [ ] The document always carries selfReported true.
  - [ ] format=xml is rejected.
- **Test plan:** Tests on totals with defeats and zero rounds.
- **Sources:** read at head: `packages/core/src/arena/export.ts` and `apps/web/src/server/handlers/arena/export/route.ts`.
- **Baseline:** `[x]` implemented in the files above.
- **Arabic and RTL:** File names use ASCII. Text fields inside carry UTF-8 characters unescaped.

### ARN-407 The run summary text is local, honest about being self reported and free of card content

- **Parent / sub-features:** area 30. Siblings ARN-404.
- **What it does:** `formatRunShareText` builds a short plain text recap of one run that the player copies.
- **Rules and edge cases:**
  - 1. Line 1 is `Review Arena practice run: Victory vs <guardian>` or Defeat, and a boss adds `(boss)`.
  - 2. Line 2 gives correct over rounds, a rounded percent, best combo, crits with a singular form for 1, and score.
  - 3. An optional third line adds the twist name and the practice rank, joined with a dot.
  - 4. The last line is `Self-reported practice log.` The text never says verified.
  - 5. Accuracy is clamped to 0 to 1 before it becomes a percent.
  - 6. Nothing is uploaded. No id, deck name or card content is included. The player pastes it themselves.
- **Data:** A string only.
- **API and events:** None on the server. `apps/web/src/components/arena/CopyRunSummary.tsx` calls it (found by code search, not opened).
- **UI:** A copy button on the run result.
- **Repo placement:** `packages/core/src/arena/share.ts` (`formatRunShareText`).
- **Dependencies:** ARN-401 for the rank name.
- **Acceptance:**
  - [ ] A victory over a boss ends with the line `Self-reported practice log.`
  - [ ] One crit prints `1 crit` and two print `2 crits`.
  - [ ] No deck or card text appears in the output.
- **Test plan:** Snapshot test of the four-line output.
- **Sources:** read at head: `packages/core/src/arena/share.ts`. Button file not opened.
- **Baseline:** `[x]` implemented. `CopyRunSummary` read at 02520e00. The text and the button labels now come from the catalog (`arena.share.*`), with Arabic templates and bidi isolates around the guardian, twist and rank names on a right-to-left page.
- **Arabic and RTL:** The text is English only in the source. An Arabic build needs translated templates and a mark for mixed direction text. That is a gap.
