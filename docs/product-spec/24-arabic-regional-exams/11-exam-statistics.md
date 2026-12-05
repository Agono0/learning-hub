# 24.11 Exam statistics depth (detailed entries)

**Status:** reachable - `packages/core/src/streaks.ts` exists and the import graph reaches it; `packages/core/tests/streaks-zone.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-142+). Anchors: `packages/core/src/weakness.ts` (verified: `weaknessRadar`, `detectConfusionPairs`, `calculateTopicRetentionForecast`, `decomposeLeechCard`, `RevlogReviewEntry`), `packages/core/src/streaks.ts` (verified: `StreakState`, `recordActivity`, `liveStreak`, `localDayKey` with offsetMinutes). Folder 22 owns general statistics; this file covers exam-scoped statistics only.

### ARE-142 Per-exam statistics dashboard

- **Parent / sub-features:** ARE-004.
- **What it does:** each exam attempt gets a statistics page: score, section breakdown, time use, and question-level outcomes.
- **Rules and edge cases:**
  1. The page reads only the attempt's stored result (ARE-048); no recomputation at view time.
  2. Sections show raw numbers and percentages per FMT-001; every chart has a text table twin (ACC-003).
  3. Empty states explain what is missing (no timed data, single attempt) instead of rendering zeros.
  4. The page is reachable from the exam row and from the attempt history list.
- **Data:** Attempt result rows (existing schema `courseExamAttempts` concept, verified name).
- **API and events:** Attempt detail route.
- **UI:** Statistics page per attempt.
- **Repo placement:** Exams area; existing stats components.
- **Dependencies:** ARE-004, ARE-048, ACC-003, FMT-001.
- **Acceptance:**
  - [ ] A fixture attempt renders the same numbers in chart and table (UI test).
- **Test plan:** UI; unit formatting.
- **Sources:** Repo code (attempts table name verified).
- **Baseline:** [ ] not built for exam scope.
- **Arabic and RTL:** Charts and tables follow ARB-003 direction rules.

### ARE-143 Section weakness radar for exams

- **Parent / sub-features:** ARE-142.
- **What it does:** the exam's sections feed the existing weakness radar so the learner sees which sections drag the score.
- **Rules and edge cases:**
  1. Section skill scores come from `weaknessRadar` inputs (verified) scoped to the exam's cards and attempts.
  2. A section with fewer than 10 graded items (`proposal`) is marked low-confidence instead of showing a number.
  3. The radar labels use section names from the profile, never question ids.
  4. Tapping a section opens its card list filtered to weak cards.
- **Data:** Weakness radar inputs from revlog rows (verified `RevlogReviewEntry`).
- **API and events:** Stats route scoped to the exam.
- **UI:** Radar chart with confidence marks; drill-down.
- **Repo placement:** `packages/core/src/weakness.ts` (existing); exam stats page.
- **Dependencies:** ARE-142, ARE-002.
- **Acceptance:**
  - [ ] A 5-item section shows low-confidence, not a score (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] radar exists globally; [ ] exam scoping.
- **Arabic and RTL:** Section names render bidi-safe (ARB-003).

### ARE-144 Confusion pairs inside an exam

- **Parent / sub-features:** ARE-143.
- **What it does:** exam attempts feed `detectConfusionPairs` (verified) so repeated mix-ups inside the exam's pool are named.
- **Rules and edge cases:**
  1. Pairs are computed from the exam pool's revlog only; global pairs stay on the general stats page.
  2. Each pair shows both cards side by side with a resolve action (edit or flag for review).
  3. Pairs with a single occurrence never show (the module's threshold applies, verified behavior).
  4. The list is capped at 20 pairs with a count line for the rest.
- **Data:** Revlog rows scoped to the pool.
- **API and events:** Stats route.
- **UI:** Confusion list with resolve actions.
- **Repo placement:** `weakness.ts` (existing); exam stats page.
- **Dependencies:** ARE-143.
- **Acceptance:**
  - [ ] Fixture revlog with a repeated mix-up surfaces the pair (unit test, module verified).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] detection exists; [ ] exam scoping.
- **Arabic and RTL:** Card excerpts render bidi-safe (ARB-003).

### ARE-145 Time-use analysis per attempt

- **Parent / sub-features:** ARE-142.
- **What it does:** for timed attempts, the page shows time per section and per question type, flagging rushed and stalled segments.
- **Rules and edge cases:**
  1. Rushed means under 20 percent of the section's budget (`proposal`); stalled means over 180 percent.
  2. Flags are hints, not judgments: copy states what happened, never why.
  3. Untimed attempts hide the time panel entirely rather than showing empty charts.
  4. Averages across attempts appear only from the third attempt on (small samples are marked).
- **Data:** Timing fields on attempt rows (existing concept).
- **API and events:** Attempt detail route.
- **UI:** Time panel on the statistics page.
- **Repo placement:** Exam stats page; exam-sim timing data (verified interfaces).
- **Dependencies:** ARE-142, ARE-010.
- **Acceptance:**
  - [ ] An untimed attempt renders no time panel (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (verified timing fields in sim interfaces).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Durations format per FMT-003.

### ARE-146 Attempt-over-attempt trend

- **Parent / sub-features:** ARE-142.
- **What it does:** learners with repeated attempts see a trend line of scores with the exam date marked.
- **Rules and edge cases:**
  1. The trend needs at least 2 attempts; a single attempt shows its point without a line.
  2. Each point links to that attempt's statistics page.
  3. Score scale follows the exam's grading convention (ARE-040), never a forced 0..100.
  4. The exam date marker labels days before or after, in the user's zone (CAL-024).
- **Data:** Attempt rows ordered by completion time.
- **API and events:** Attempt history route.
- **UI:** Trend chart with table twin.
- **Repo placement:** Exam stats page.
- **Dependencies:** ARE-040, ARE-142, CAL-024.
- **Acceptance:**
  - [ ] Scale honors a pass/fail exam (no percentages) (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (attempts concept).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Axis labels and markers follow ARB-003.

### ARE-147 Topic retention forecast per exam

- **Parent / sub-features:** ARE-143.
- **What it does:** `calculateTopicRetentionForecast` (verified) runs per exam section to show expected recall on exam day.
- **Rules and edge cases:**
  1. The forecast uses the exam date as the target day; past dates show the forecast as-of that day.
  2. Each section shows its forecast with the estimate label and confidence (ARE-137 wording).
  3. A section whose last review is older than 30 days (`proposal`) carries a staleness mark.
  4. Forecasts never display as predicted exam scores.
- **Data:** Revlog rows; forecast outputs (computed).
- **API and events:** Stats route.
- **UI:** Forecast list per section.
- **Repo placement:** `weakness.ts` (existing); exam stats page.
- **Dependencies:** ARE-137, ARE-143.
- **Acceptance:**
  - [ ] Past exam date yields an as-of forecast, not an error (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] forecast exists; [ ] exam scoping.
- **Arabic and RTL:** Dates format per FMT-004 / CAL-024.

### ARE-148 Exam activity feeds the streak

- **Parent / sub-features:** ARE-142.
- **What it does:** exam work (a simulation, a prep session) counts as activity for the streak through the existing `recordActivity` (verified).
- **Rules and edge cases:**
  1. A simulation counts once on completion; a prep review session counts through the normal review path.
  2. Starting but abandoning a simulation does not count.
  3. Day boundaries follow the streak module's offsetMinutes (verified) which reads the user's zone setting (CAL-024).
  4. The streak display never names exams separately; activity is activity.
- **Data:** StreakState (verified).
- **API and events:** Streak recording (existing).
- **UI:** Streak display (existing).
- **Repo placement:** `streaks.ts` (existing); exam completion handler.
- **Dependencies:** ARE-142, CAL-024.
- **Acceptance:**
  - [ ] Completing a simulation flips today's activity bit (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] streak exists; [ ] exam hook.
- **Arabic and RTL:** No new strings.

### ARE-149 Exam statistics export

- **Parent / sub-features:** BAK-001.
- **What it does:** the learner exports one exam's statistics as CSV or PDF for a teacher or parent.
- **Rules and edge cases:**
  1. CSV carries per-attempt rows (date, score, per-section numbers, time) with UTF-8 BOM so Arabic names open correctly in spreadsheets (I18N-001 convention).
  2. PDF renders the statistics page with its table twins, never screenshots of charts.
  3. The export names the exam, profile version and generation time in the file header.
  4. Exports contain the learner's own data only; shared-exam aggregates (ARE-038) export separately by the teacher.
- **Data:** Attempt rows; stats computations.
- **API and events:** Export route for exam stats.
- **UI:** Export action on the statistics page.
- **Repo placement:** Exam stats page; BAK export route.
- **Dependencies:** ARE-038, ARE-142, BAK-001, I18N-001.
- **Acceptance:**
  - [ ] CSV opens with correct Arabic in a spreadsheet (fixture check).
- **Test plan:** Unit (CSV); manual (PDF).
- **Sources:** Repo code (export conventions).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic content in exports follows ARB-005 file rules.
