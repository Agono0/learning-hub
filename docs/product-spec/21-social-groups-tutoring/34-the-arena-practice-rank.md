# 21.34 The arena practice rank

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/arena/progression.ts` (214 lines; header, ranks and points read): a local practice rank and an activity heatmap, pure functions over the player's own settled runs; the header says the rank is a practice ladder that rewards showing up and retrieving correctly, is never compared against other people, never competitive, never moves coins or the scheduler, and that points come from correct retrieval and not combat score so it cannot be farmed by mashing a high score run; `PRACTICE_RANKS` Initiate 0, Squire 60, Knight 200, Captain 500, Paladin 1000, Warden 2000, Archon 4000; `runPracticePoints` is 1 per correct answer, plus 10 for a victory and 15 more for a boss victory, a defeat still pays its correct answers; `practiceRank` sums points and returns tier, next tier, points into the tier, span and progress percent; `buildArenaActivityHeatmap`; `paceStats` over the last 20 runs; `DEFAULT_MS_PER_CARD` 9000. The rank names are personal tiers and the spec keeps them out of every shared or ranked surface.

### SOC-2461 Points from correct answers

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** Practice points come mostly from correct answers and are hard to farm.
- **Rules and edge cases:**
  - 1. 1. One point per correct answer.
  - 2. 2. Ten more for a victory.
  - 3. 3. Fifteen more for a boss victory, on top of the ten.
  - 4. 4. A defeat still pays its correct answers.
  - 5. 5. A negative or fractional correct count is floored at 0 and whole.
  - 6. 6. Combat score does not enter the points.
  - 7. 7. Points are never money and never move coins.
  - 8. 8. A test asserts points for a 12 correct defeat, a 12 correct victory and a 12 correct boss victory: 12, 22 and 37.
- **Data:** none stored, computed from runs.
- **API and events:** none.
- **UI:** a points line.
- **Repo placement:** `packages/core/src/arena/progression.ts:40`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] The three cases are exact.
  - [ ] Combat score is excluded.
- **Test plan:** a three-case test; a floor test; a no-score test.
- **Sources:** `packages/core/src/arena/progression.ts:36` to `:44`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals.

### SOC-2462 Seven tiers

- **Parent / sub-features:** SOC-2461.
- **What it does:** The tiers are fixed steps at set point totals and the learner sees only their own.
- **Rules and edge cases:**
  - 1. 1. Tiers are Initiate 0, Squire 60, Knight 200, Captain 500, Paladin 1000, Warden 2000 and Archon 4000.
  - 2. 2. The rank is the highest tier whose minimum is reached.
  - 3. 3. Exactly at a minimum the tier applies.
  - 4. 4. The result has the next tier, points into the tier, the span and progress percent.
  - 5. 5. At the top tier the percent is 100 and the span is 0.
  - 6. 6. A learner can hide their rank.
  - 7. 7. The rank is never shown to others and never in a recap unless the learner added it, as in SOC-2401.
  - 8. 8. A test uses 0, 59, 60, 4000 and 9000 points and asserts tiers and percent.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a rank card.
- **Repo placement:** `packages/core/src/arena/progression.ts:26` and `:59`.
- **Dependencies:** SOC-2461.
- **Acceptance:**
  - [ ] Boundaries are exact.
  - [ ] The rank can be hidden.
- **Test plan:** a boundary test; a top-tier test; a hide test.
- **Sources:** `packages/core/src/arena/progression.ts:26` to `:73`.
- **Baseline:** `[x]` exists, hide is `[ ]`.
- **Arabic and RTL:** Tier names are English in code, Arabic names are a gap.

### SOC-2463 Never compared with other people

- **Parent / sub-features:** SOC-2461.
- **What it does:** The practice rank is for one person and no surface compares ranks.
- **Rules and edge cases:**
  - 1. 1. The header says never compared against other people.
  - 2. 2. No list sorts learners by rank.
  - 3. 3. No guild, league or roster shows a practice rank.
  - 4. 4. No friend can see another's rank.
  - 5. 5. A rank is not an input to pairing, Elo or any season.
  - 6. 6. The rank never unlocks features.
  - 7. 7. A route scan finds no response that carries another learner's rank.
  - 8. 8. A test lists screens and asserts no rank field outside the learner's own view.
- **Data:** none.
- **API and events:** none.
- **UI:** none, a constraint.
- **Repo placement:** `packages/core/src/arena/progression.ts:1`.
- **Dependencies:** SOC-2461.
- **Acceptance:**
  - [ ] No comparison surface exists.
  - [ ] The rank unlocks nothing.
- **Test plan:** a screen-field test; a route-scan test; a no-unlock test.
- **Sources:** `packages/core/src/arena/progression.ts:1` to `:9`.
- **Baseline:** `[x]` by the header, the scans are `[ ]`.
- **Arabic and RTL:** Not applicable.

### SOC-2464 The activity heatmap

- **Parent / sub-features:** SOC-2461.
- **What it does:** A heatmap shows the learner's own arena days without pressure.
- **Rules and edge cases:**
  - 1. 1. `buildArenaActivityHeatmap` builds days from the learner's runs.
  - 2. 2. A day with no runs is empty, not failed.
  - 3. 3. No streak counter is shown.
  - 4. 4. Each day has a text value of runs and points.
  - 5. 5. The window is stated.
  - 6. 6. Days follow the learner's time zone.
  - 7. 7. The view is private.
  - 8. 8. A test feeds runs on three days and asserts counts and an empty day.
- **Data:** none.
- **API and events:** none.
- **UI:** a heatmap and table.
- **Repo placement:** `packages/core/src/arena/progression.ts:113`.
- **Dependencies:** SOC-2461.
- **Acceptance:**
  - [ ] Empty days are neutral.
  - [ ] Text values exist.
- **Test plan:** a day-count test; an empty test; a zone test.
- **Sources:** `packages/core/src/arena/progression.ts:75` and `:113`.
- **Baseline:** `[x]` exists, zone handling `[unverified]`.
- **Arabic and RTL:** Weeks start on the user's chosen day.

### SOC-2465 Pace and time estimates for a run

- **Parent / sub-features:** SOC-2461.
- **What it does:** The arena estimates how long a run will take from the learner's own pace.
- **Rules and edge cases:**
  - 1. 1. `paceStats` uses up to the last 20 runs.
  - 2. 2. The default is 9000 ms per card when there is no history.
  - 3. 3. The estimate is shown as about N minutes.
  - 4. 4. An estimate is an estimate and never a limit.
  - 5. 5. A learner with an accessibility time extension gets a longer estimate.
  - 6. 6. Pace is private.
  - 7. 7. Pace never changes scores.
  - 8. 8. A test with no runs asserts 9000 ms and with 20 runs asserts the mean.
- **Data:** none.
- **API and events:** none.
- **UI:** an estimate line.
- **Repo placement:** `packages/core/src/arena/progression.ts:177` and `:189`.
- **Dependencies:** SOC-2461.
- **Acceptance:**
  - [ ] The default is 9000 ms.
  - [ ] Pace never affects scores.
- **Test plan:** a default test; a mean test; a no-effect test.
- **Sources:** `packages/core/src/arena/progression.ts:164` to `:200`.
- **Baseline:** `[x]` exists, details `[unverified]`.
- **Arabic and RTL:** The line uses the user's numerals.

### SOC-2466 Calm rank messages

- **Parent / sub-features:** SOC-2461.
- **What it does:** A tier change is told once and kindly.
- **Rules and edge cases:**
  - 1. 1. A rank up is shown on the result screen once.
  - 2. 2. A rank never goes down, since points only rise.
  - 3. 3. The message names the new tier and the next one.
  - 4. 4. No confetti or sound by default.
  - 5. 5. The message can be turned off.
  - 6. 6. Several rank ups in one run show as one message.
  - 7. 7. No notification is sent.
  - 8. 8. A test earns two tiers in one run and asserts one message.
- **Data:** none new.
- **API and events:** none.
- **UI:** a result line.
- **Repo placement:** `packages/core/src/arena/progression.ts:59`.
- **Dependencies:** SOC-2461.
- **Acceptance:**
  - [ ] A rank never goes down.
  - [ ] One message per run.
- **Test plan:** a no-decrease test; a one-message test; a switch-off test.
- **Sources:** `packages/core/src/arena/progression.ts:59`.
- **Baseline:** `[ ]` message not found.
- **Arabic and RTL:** The message mirrors.
