# 21.29 Duel scores and the season pass

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/guilds/index.ts` lines 60 to 175 (read): `calculateDuelRoundScore(isCorrect, timeMs)` gives 0 when wrong, else 100 plus a speed bonus of `round((3000 - timeMs) / 40)` clamped 0 to 50, so full bonus at 1000 ms or less and none at 3000 ms or more (the doc comment says under 2000 ms, which differs from the formula, a finding); `calculateElo(player, opponent, outcome, k = 32)` standard Elo with a floor of 100; `generateSeasonTiers(30)` with 100 XP per tier and named rewards at tiers 5, 10, 15, 20, 25 and 30 (themes, a streak shield, a sound pack, a 2x XP boost for a weekend, a crown badge); `calculateSeasonProgress`. The spec treats Elo as an internal pairing number, never shown as a ranking, and rewards as cosmetic or comfort items with no money value.

### SOC-2431 Scoring one duel round

- **Parent / sub-features:** SOC-2419 area 21.
- **What it does:** A correct answer scores 100 plus a speed bonus up to 50, a wrong one scores 0.
- **Rules and edge cases:**
  - 1. 1. A wrong answer scores 0 at any speed.
  - 2. 2. A correct answer scores 100 at the base.
  - 3. 3. The speed bonus is round of (3000 minus time in ms) divided by 40, clamped to 0 to 50.
  - 4. 4. At 1000 ms or less the bonus is 50, at 2000 ms it is 25, at 3000 ms or more it is 0.
  - 5. 5. A finding: the doc comment says the bonus is up to 50 points for recall under 2000 ms, but the formula reaches the maximum at 1000 ms and has 25 points at 2000 ms, so the spec follows the formula and the comment needs a fix.
  - 6. 6. A negative time is clamped by the maximum to 50, `[unverified]` whether callers can pass one.
  - 7. 7. Time is measured by the authority's clock when known, and the device time otherwise.
  - 8. 8. A test asserts scores for 500, 1000, 2000, 3000 and 5000 ms and for a wrong answer.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a round score line.
- **Repo placement:** `packages/core/src/guilds/index.ts:60`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] The formula is exact.
  - [ ] The comment mismatch is recorded.
- **Test plan:** a five-time test; a wrong-answer test; a clamp test.
- **Sources:** `packages/core/src/guilds/index.ts:60` to `:66`.
- **Baseline:** `[x]` exists, comment fix `[ ]`.
- **Arabic and RTL:** Scores use the user's numerals.

### SOC-2432 A speed bonus that does not punish slow learners

- **Parent / sub-features:** SOC-2431.
- **What it does:** Speed is a small bonus and accuracy is the main part.
- **Rules and edge cases:**
  - 1. 1. Accuracy contributes 100 and speed at most 50, so a correct slow answer still scores 100.
  - 2. 2. A learner who needs more time is not shown as slower than others.
  - 3. 3. A duel can be set without a speed bonus by agreement of both sides, `proposal`.
  - 4. 4. An accessibility setting that extends answer time applies to duels.
  - 5. 5. A bonus never turns a lower accuracy into a win against higher accuracy with the same prompts, `proposal` check.
  - 6. 6. The result screen shows accuracy first.
  - 7. 7. Time is never shown as a comparison to other players beyond the one opponent.
  - 8. 8. A test builds two sides, one fully correct slow and one half correct fast, and asserts the first wins.
- **Data:** none.
- **API and events:** none.
- **UI:** a result screen.
- **Repo placement:** `packages/core/src/guilds/index.ts:60`.
- **Dependencies:** SOC-2431.
- **Acceptance:**
  - [ ] Accuracy leads the result.
  - [ ] A slow correct side can win.
- **Test plan:** a slow-correct test; an extended-time test; a screen-order test.
- **Sources:** `packages/core/src/guilds/index.ts:60`.
- **Baseline:** `[~]` the formula supports it for one round, the multi-round claim is `[unverified]`.
- **Arabic and RTL:** The result mirrors.

### SOC-2433 The Elo number

- **Parent / sub-features:** SOC-2431.
- **What it does:** Elo pairs players of like level, and is never shown as a standing.
- **Rules and edge cases:**
  - 1. 1. `calculateElo` uses the standard expected score with a divisor of 400.
  - 2. 2. The default K factor is 32.
  - 3. 3. The result is rounded and floored at 100.
  - 4. 4. A win, a draw and a loss use 1, 0.5 and 0.
  - 5. 5. The number is used for pairing only, and no screen lists players by it.
  - 6. 6. A learner can see their own rating with a plain explanation, or hide it.
  - 7. 7. A new player starts at a stated value, `[unverified]`, found in the authority state.
  - 8. 8. A test asserts equal ratings with a win give plus 16, and a floor case at 100.
- **Data:** a rating on the player `[unverified]`.
- **API and events:** none.
- **UI:** an optional rating line.
- **Repo placement:** `packages/core/src/guilds/index.ts:75`.
- **Dependencies:** SOC-2431.
- **Acceptance:**
  - [ ] The floor is 100.
  - [ ] No list is sorted by rating.
- **Test plan:** an equal-rating test; a floor test; a no-list test.
- **Sources:** `packages/core/src/guilds/index.ts:75` to `:86`.
- **Baseline:** `[x]` exists, start value `[unverified]`.
- **Arabic and RTL:** The line mirrors.

### SOC-2434 The 30 tier season pass

- **Parent / sub-features:** SOC-2431.
- **What it does:** A season pass has 30 tiers at 100 XP each with named rewards on six tiers.
- **Rules and edge cases:**
  - 1. 1. Tier t needs t times 100 XP.
  - 2. 2. Tiers 5, 10, 15, 20, 25 and 30 have named rewards: a theme, a streak shield, a sound pack, a theme, a weekend XP boost and a badge.
  - 3. 3. Other tiers give a plain badge.
  - 4. 4. No reward has a money value or can be bought.
  - 5. 5. A streak shield and an XP boost are comfort items, and they are never given in exchange for money.
  - 6. 6. A learner can ignore the pass entirely.
  - 7. 7. The pass is never shown as a ranking.
  - 8. 8. A test builds 30 tiers and asserts thresholds, six named rewards and 24 plain badges.
- **Data:** season XP.
- **API and events:** none.
- **UI:** a pass progress bar.
- **Repo placement:** `packages/core/src/guilds/index.ts:97`.
- **Dependencies:** SOC-2431.
- **Acceptance:**
  - [ ] There are 30 tiers.
  - [ ] No reward is purchasable.
- **Test plan:** a thirty-tier test; a reward-count test; a no-money test.
- **Sources:** `packages/core/src/guilds/index.ts:97` to `:128`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Reward names are English in code, Arabic names are a gap.

### SOC-2435 Season progress math

- **Parent / sub-features:** SOC-2431.
- **What it does:** Progress shows the current tier and the percent to the next.
- **Rules and edge cases:**
  - 1. 1. The tier is floor of season XP divided by 100, clamped from 0 to the total tiers.
  - 2. 2. Next tier XP is (tier plus 1) times 100.
  - 3. 3. Percent to next is round of the part into the tier, clamped 0 to 100.
  - 4. 4. At the top tier the percent is 100.
  - 5. 5. Negative XP gives tier 0 and 0 percent.
  - 6. 6. The percent never exceeds 100.
  - 7. 7. The bar has a text value.
  - 8. 8. A test uses 0, 99, 100, 2999, 3000 and 9999 XP and asserts tiers 0, 0, 1, 29, 30, 30.
- **Data:** none.
- **API and events:** none.
- **UI:** a progress bar with text.
- **Repo placement:** `packages/core/src/guilds/index.ts:137`.
- **Dependencies:** SOC-2431.
- **Acceptance:**
  - [ ] Bounds hold.
  - [ ] A text value exists.
- **Test plan:** a six-XP test; a negative test; a top-tier test.
- **Sources:** `packages/core/src/guilds/index.ts:137` to `:160`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The bar mirrors and the text keeps the user's numerals.

### SOC-2436 A season ends

- **Parent / sub-features:** SOC-2431.
- **What it does:** A season has an end and the rules for what carries over are stated.
- **Rules and edge cases:**
  - 1. 1. The code defines tiers and progress but no season dates, a finding.
  - 2. 2. A season has a start and an end date set by the product, `proposal`.
  - 3. 3. Earned cosmetic rewards stay after the end.
  - 4. 4. Unspent comfort items expire only if stated up front, `proposal`.
  - 5. 5. Season XP resets to 0 at the end.
  - 6. 6. The learner is told one week before.
  - 7. 7. Ending never removes a badge.
  - 8. 8. A test ends a season and asserts badges kept and XP reset.
- **Data:** season row (`new`).
- **API and events:** none. Events: `season.ended` (`new`).
- **UI:** an end notice.
- **Repo placement:** `packages/core/src/guilds/index.ts`.
- **Dependencies:** SOC-2431.
- **Acceptance:**
  - [ ] Badges are kept.
  - [ ] The notice is sent once.
- **Test plan:** a keep test; a reset test; a notice test.
- **Sources:** `packages/core/src/guilds/index.ts:97`.
- **Baseline:** `[ ]` no season dates found by a search of the guilds folder.
- **Arabic and RTL:** Dates use the user's calendar.
