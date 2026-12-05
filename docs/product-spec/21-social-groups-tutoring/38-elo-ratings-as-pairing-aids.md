# 21.38 Elo ratings as pairing and difficulty aids

**Status:** reachable - `apps/web/src/server/handlers/curriculum/exam/route.ts` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elo.ts` (53 lines, read in full), `apps/web/src/server/handlers/social/duels/route.ts` (lines 45 to 65 read) and `apps/web/src/server/handlers/curriculum/exam/route.ts` (lines 130 to 145 read): expected score is 1 over 1 plus 10 to the power of (difficulty minus rating) over 400; the update is rating plus K times (outcome minus expected); K is K0 divided by 1 plus attempts over a decay constant, with defaults K0 32 and decay 400, separately for learner and item; ratings and difficulties are clamped to 100 to 3000; a NaN or out of range outcome is replaced (NaN gives 0.5, else clamped to 0 to 1) so it cannot poison a rating; `outcomeFrom(grade, confidence)` is 0.7 times (grade minus 1) over 3 plus 0.3 times confidence; `streakBonus` is 5 points per streak step capped at 10 steps. The duel route computes new ratings from `player1CurrentElo` and `player2CurrentElo` read from the request body, so the server trusts client supplied ratings, a finding; the exam route uses `outcomeFrom` and treats outcome 0.5 or more as correct. Elo here is a pairing and difficulty aid, never a ranking shown to learners.

### SOC-2485 The Elo exchange

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** A learner rating and an item difficulty move together by a fixed formula.
- **Rules and edge cases:**
  - 1. Expected is 1 over 1 plus 10 to the power of (difficulty minus rating) over 400.
  - 2. The learner's rating changes by K times (outcome minus expected).
  - 3. The item's difficulty changes by K times (expected minus outcome).
  - 4. Ratings are kept between 100 and 3000.
  - 5. A learner at the same level as the item has expected 0.5.
  - 6. Outcome is 0 to 1.
  - 7. The update returns before and after values and the expected value.
  - 8. A test with rating 1000, difficulty 1000, outcome 1 and no attempts asserts expected 0.5 and a gain of 16.
- **Data:** ratings and difficulties.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elo.ts:25`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] The formula is exact.
  - [ ] Bounds hold.
- **Test plan:** a 16-point test; a bounds test; a symmetry test.
- **Sources:** `packages/core/src/elo.ts:1` to `:6` and `:25` to `:52`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals.

### SOC-2486 K decays with attempts

- **Parent / sub-features:** SOC-2485.
- **What it does:** The step size shrinks as a learner or an item gets more attempts.
- **Rules and edge cases:**
  - 1. K is K0 over 1 plus attempts over the decay constant.
  - 2. Defaults are K0 32 and decay 400.
  - 3. The learner and the item have their own K.
  - 4. With 400 attempts K is half of K0.
  - 5. K0 and the decay can be set per call.
  - 6. A new learner moves fast and an old one slowly.
  - 7. The learner is told the rating is a rough guide while attempts are few.
  - 8. A test with 400 attempts asserts a gain of 8 where expected is 0.5 and outcome 1.
- **Data:** attempt counts.
- **API and events:** none.
- **UI:** a rough-guide note.
- **Repo placement:** `packages/core/src/elo.ts:38` to `:41`.
- **Dependencies:** SOC-2485.
- **Acceptance:**
  - [ ] K halves at 400 attempts.
  - [ ] Learner and item are separate.
- **Test plan:** a half test; a custom-K test; a new-learner test.
- **Sources:** `packages/core/src/elo.ts:32` to `:41`.
- **Baseline:** `[x]` exists, the note `[ ]`.
- **Arabic and RTL:** The note mirrors.

### SOC-2487 A bad outcome cannot poison a rating

- **Parent / sub-features:** SOC-2485.
- **What it does:** An outcome that is not a number or out of range is repaired before use.
- **Rules and edge cases:**
  - 1. A NaN outcome is replaced by 0.5.
  - 2. An outcome below 0 becomes 0 and above 1 becomes 1.
  - 3. The repair is silent in the formula and logged by the caller, `proposal`.
  - 4. A rating can never become NaN.
  - 5. A stored rating that is not finite is reset by the host to a start value, `[unverified]`.
  - 6. The comment in code says a NaN would poison both ratings permanently.
  - 7. Ratings are clamped on every update.
  - 8. A test passes NaN, 7 and -3 and asserts 0.5, 1 and 0 effects and finite ratings.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elo.ts:34`.
- **Dependencies:** SOC-2485.
- **Acceptance:**
  - [ ] A rating is always finite.
  - [ ] Outcomes are clamped.
- **Test plan:** a NaN test; an over-range test; a finite test.
- **Sources:** `packages/core/src/elo.ts:33` to `:36`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### SOC-2488 From a grade and a confidence to an outcome

- **Parent / sub-features:** SOC-2485.
- **What it does:** A review grade and a sure or unsure flag become one outcome from 0 to 1.
- **Rules and edge cases:**
  - 1. The grade score is (grade minus 1) over 3.
  - 2. The outcome is 0.7 times the grade score plus 0.3 times confidence.
  - 3. Confidence is 0 or 1.
  - 4. Grade 4 with confidence 1 gives 1 and grade 1 with confidence 0 gives 0.
  - 5. The mock exam treats outcome 0.5 or more as correct.
  - 6. Both numbers are self-reported by the learner.
  - 7. A missing grade gives 0 in the exam route.
  - 8. A test asserts outcomes for grade 3 with 0 and with 1: 0.467 and 0.767.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elo.ts:16` and `apps/web/src/server/handlers/curriculum/exam/route.ts:138`.
- **Dependencies:** SOC-2485.
- **Acceptance:**
  - [ ] The mix is 0.7 and 0.3.
  - [ ] The correct line is 0.5.
- **Test plan:** a four-corner test; a grade-3 test; a missing-grade test.
- **Sources:** `packages/core/src/elo.ts:15` to `:19` and `exam/route.ts:138` to `:139`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### SOC-2489 Duel ratings come from the client

- **Parent / sub-features:** SOC-2485.
- **What it does:** The duel route computes new ratings from ratings in the request, and the spec records the risk.
- **Rules and edge cases:**
  - 1. The route reads both current ratings from the request body.
  - 2. It computes each new rating with the outcome from the winner alias.
  - 3. A client can send any rating, so the result is only as honest as the client, a finding.
  - 4. Ratings are pairing aids with no prize, so the harm is small.
  - 5. A server held rating per signed player is a proposal, per the leagues authority.
  - 6. Until then the screen does not show Elo as a rank.
  - 7. No reward depends on a rating.
  - 8. A test asserts no reward path reads a rating, and a proposal test asserts a server held rating wins over the body value.
- **Data:** none.
- **API and events:** `social/duels` route.
- **UI:** none.
- **Repo placement:** `apps/web/src/server/handlers/social/duels/route.ts:45`.
- **Dependencies:** SOC-2485.
- **Acceptance:**
  - [ ] The risk is recorded.
  - [ ] No reward reads a rating.
- **Test plan:** a no-reward test; a client-rating test; a server-held test.
- **Sources:** `apps/web/src/server/handlers/social/duels/route.ts:45` to `:65`.
- **Baseline:** `[x]` the route exists, a server held rating `[ ]`.
- **Arabic and RTL:** Not applicable.

### SOC-2490 Streak bonus and ranking limits

- **Parent / sub-features:** SOC-2485.
- **What it does:** A streak adds a small capped bonus and no screen ranks learners by Elo.
- **Rules and edge cases:**
  - 1. The streak bonus is 5 points per streak step.
  - 2. The cap is 10 steps, so at most 50.
  - 3. A negative streak gives 0.
  - 4. A bonus is a rating tweak and not a reward.
  - 5. No list sorts learners by Elo.
  - 6. Leagues show alphabetical rosters, and Elo only chooses pairings.
  - 7. A learner can see their own rating with the rough-guide note.
  - 8. A test asserts bonuses for 0, 3, 10 and 15 are 0, 15, 50 and 50.
- **Data:** none.
- **API and events:** none.
- **UI:** an own-rating line.
- **Repo placement:** `packages/core/src/elo.ts:49`.
- **Dependencies:** SOC-2485.
- **Acceptance:**
  - [ ] The cap is 50.
  - [ ] No ranking surface exists.
- **Test plan:** a bonus test; a no-sort test; a roster-order test.
- **Sources:** `packages/core/src/elo.ts:49` to `:52`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals.
