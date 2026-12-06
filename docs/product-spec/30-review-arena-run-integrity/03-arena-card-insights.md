# 30.03 Arena card insights

**Status:** reachable - `apps/web/src/server/handlers/arena/card/[id]/route.ts` exists and the import graph reaches it; `packages/core/tests/arena-nemesis.test.ts` imports it; not driven in a browser.

Header: read at head of `docs/product-spec-1` (core files fetched at that ref). Template: `../00-entry-template.md`. This file covers the arena's per-card practice insight. Settlement and integrity are in 30.01 and 30.02. All of it derives from self-reported grades and never feeds the scheduler or the economy.

### ARN-301 Per-card stats are rebuilt from accepted grade logs

- **Parent / sub-features:** area 30. Siblings ARN-302, ARN-303, ARN-305.
- **What it does:** `analyzeCardPerformance` takes the accepted grade logs of settled runs, oldest first, groups the entries by card and returns one stats row per card. A row holds attempts, correct, misses, accuracy, confident misses, average time, last grade, live correct streak, worst miss streak, a recent delta, a tier and a nemesis score.
- **Rules and edge cases:**
  - 1. Entries with a non-integer card id or a grade outside 1 to 4 are skipped, so malformed log rows cannot create a card.
  - 2. A grade of 3 or 4 counts as correct. A grade of 1 or 2 is a miss. Average time is the rounded mean of the entries' time field.
  - 3. A confident miss is a grade of 2 or lower with confidence exactly 1. The field is named overconfidentMisses and is the costly kind of error.
  - 4. The correct streak is the run of correct answers that ends at the last attempt. The worst miss streak is the longest run of misses anywhere in the history.
  - 5. recentDelta is the accuracy of the last three attempts minus the accuracy before them, rounded to two decimals. It is null under four attempts.
  - 6. Because logs are client-supplied, a player can shape these numbers. The module comment says so and calls the output a practice aid.
- **Data:** One in-memory stats row per card, computed on request. Nothing is stored.
- **API and events:** None directly. Called by the nemesis and card routes (ARN-304, ARN-305).
- **UI:** The stats feed the nemesis list and the tier breakdown.
- **Repo placement:** `packages/core/src/arena/nemesis.ts` (`analyzeCardPerformance`, `statsForCard`).
- **Dependencies:** ARN-104, ARN-105 (what a settled log is).
- **Acceptance:**
  - [ ] A card with grades 4, 4, 1 returns attempts 3, correct 2, misses 1, last grade 1 and correct streak 0.
  - [ ] An entry with grade 5 or card id 1.5 is ignored and creates no row.
  - [ ] recentDelta is null for a card with three attempts and a number for four.
- **Test plan:** Unit tests over hand-built logs for streaks, the recent delta and ignored rows. Code search lists `packages/core/tests/arena-nemesis.test.ts`; I did not open it.
- **Sources:** read at head: `packages/core/src/arena/nemesis.ts` lines 1 to 110.
- **Baseline:** `[x]` implemented in the file above.
- **Arabic and RTL:** Counts and times are language-neutral numbers. Any label shown for them is a translated string, and the numbers use the locale's digit shaping.

### ARN-302 Mastery tiers need volume, so one lucky answer never masters a card

- **Parent / sub-features:** area 30. Parent ARN-301.
- **What it does:** `masteryTier` maps a card's attempts, accuracy and live streak to one of five tiers: new, shaky, learning, steady, mastered. The rule is written so that a small sample cannot reach the top tier.
- **Rules and edge cases:**
  - 1. Under 2 attempts the tier is new. The threshold is the exported constant NEMESIS_MIN_ATTEMPTS.
  - 2. Mastered needs accuracy of at least 0.9, at least 5 attempts and a live streak of at least 3.
  - 3. Steady needs accuracy of at least 0.75 and a streak of at least 2.
  - 4. Learning is accuracy of at least 0.5. Anything below is shaky.
  - 5. The tiers are tested in that order, so a card with high accuracy but a broken streak drops to steady or learning until it recovers.
  - 6. The tier is a label for practice insight. It does not change the card's spaced-repetition schedule or any reward.
- **Data:** A tier string on each stats row. `tierBreakdown` also counts cards per tier.
- **API and events:** The nemesis route returns the breakdown as `tiers` (ARN-304).
- **UI:** A five-bucket summary in the arena insights panel.
- **Repo placement:** `packages/core/src/arena/nemesis.ts` (`masteryTier`, `tierBreakdown`).
- **Dependencies:** ARN-301.
- **Acceptance:**
  - [ ] A card with 4 attempts at 100 percent is steady or lower, never mastered.
  - [ ] A card with 6 attempts at 100 percent and a live streak of 3 is mastered.
  - [ ] A card with accuracy 0.5 and no streak is learning, and 0.49 is shaky.
- **Test plan:** Boundary tests at 0.9, 0.75 and 0.5 and at 4 and 5 attempts.
- **Sources:** read at head: `packages/core/src/arena/nemesis.ts` (`masteryTier`).
- **Baseline:** `[x]` implemented in the file above.
- **Arabic and RTL:** Tier names are translated labels. Layout of the five buckets mirrors in a right to left page.

### ARN-303 The nemesis score ranks the cards the arena keeps catching you on

- **Parent / sub-features:** area 30. Parent ARN-301. Child: the redeemed list.
- **What it does:** `nemesisScore` turns a card's history into one integer. `rankNemeses` sorts the cards with that score, and `redeemedCards` lists the cards that used to hurt and now have a live streak.
- **Rules and edge cases:**
  - 1. Under 2 attempts the score is 0. Otherwise base is miss rate times a volume factor times 100, where volume is attempts divided by 6 capped at 1.
  - 2. Confident misses add 5 each, capped at 20. A miss streak adds 5 per miss beyond the first, capped at 15. A live correct streak subtracts 10 per answer, capped at 30. The result is rounded and floored at 0.
  - 3. rankNemeses keeps cards with at least 2 attempts and a score above 0. Ties break on more misses, then the lower card id. The default limit is 5.
  - 4. redeemedCards keeps cards with a worst miss streak of at least 2 and a live streak of at least 3, sorted by the longer live streak, then by card id.
  - 5. NEMESIS_DRILL_SIZE is 8, the size of a drill dealt from the top of the list. This entry records the constant only. Whether a drill route consumes it was not traced.
  - 6. A single answer cannot make a card a nemesis, because of the 2 attempt floor and the volume factor.
- **Data:** A score on each stats row. No persistence.
- **API and events:** Returned in the nemesis route as `nemeses` and `redeemed`.
- **UI:** A list of hardest cards and a list of defeated nemeses.
- **Repo placement:** `packages/core/src/arena/nemesis.ts` (`nemesisScore`, `rankNemeses`, `redeemedCards`, `NEMESIS_DRILL_SIZE`).
- **Dependencies:** ARN-301.
- **Acceptance:**
  - [ ] A card with 6 attempts, 6 misses and no streak scores 100.
  - [ ] Two cards with equal scores are ordered by more misses, then by lower id.
  - [ ] A card with a live streak of 3 and an earlier streak of 2 misses appears in the redeemed list.
- **Test plan:** Table-driven tests of the formula at the caps (20, 15, 30) and of tie ordering.
- **Sources:** read at head: `packages/core/src/arena/nemesis.ts`.
- **Baseline:** `[x]` implemented. The drill consumer is `[ ]` unverified.
- **Arabic and RTL:** Card fronts shown beside the score may be Arabic. The list direction follows the page and the number stays left to right inside the row.

### ARN-304 The nemesis route reads at most 100 settled runs and tolerates deleted cards

- **Parent / sub-features:** area 30. Parents ARN-301 to ARN-303.
- **What it does:** `GET /api/arena/nemesis` loads the grade logs of up to 100 settled runs, analyses them, and returns the sample size, the count of cards seen, the tier breakdown, the top nemeses and the redeemed cards. Each returned card carries a front and a format.
- **Rules and edge cases:**
  - 1. The window is `listSettledGradeLogs({ limit: 100 })`. A player with more than 100 settled runs is analysed on their latest 100 only. Which end the repo keeps was not read.
  - 2. The `limit` query value goes through the shared `queryLimit` helper with default 5 and maximum 20. The helper itself was not opened.
  - 3. Card fronts come from the cards table in one query. A card that no longer exists returns the front `(card removed)` and a null format.
  - 4. A front is cut to 140 characters with an ellipsis, with whitespace collapsed. It is read from `front`, `text`, `prompt` or `question` of the first object inside the card content.
  - 5. The route is read only. It writes no coins, experience or schedule data.
  - 6. A guarded failure here returns through `withRoute` like other routes. No auth rule specific to the route was read.
- **Data:** Response fields: sampledRuns, cardsSeen, tiers, nemeses, redeemed.
- **API and events:** `GET /api/arena/nemesis?limit=N`.
- **UI:** The arena insights panel and the card links to ARN-305.
- **Repo placement:** `apps/web/src/server/handlers/arena/nemesis/route.ts`.
- **Dependencies:** ARN-303, area 31 only to state that no coin moves.
- **Acceptance:**
  - [ ] The response lists at most the requested number of nemeses.
  - [ ] A deleted card appears with front `(card removed)` and does not break the response.
  - [ ] The route performs no insert or update.
- **Test plan:** Handler test with a fake repo returning two logs and one deleted card.
- **Sources:** read at head: the route file lines 1 to 72.
- **Baseline:** `[x]` implemented in the file above.
- **Arabic and RTL:** A front in Arabic is returned as plain text. The client sets dir per item, not the server.

### ARN-305 A card timeline shows one card's attempts, speed trend and streaks

- **Parent / sub-features:** area 30. Siblings ARN-301, ARN-304.
- **What it does:** `buildCardTimeline` lists every attempt of one card across settled runs with run number, attempt number, grade, confidence, time and two flags. It adds the fastest and slowest time, a speed trend, runs seen and the best correct streak.
- **Rules and edge cases:**
  - 1. Attempts are numbered from 1 in log order and runs from 1 for the oldest.
  - 2. Speed trend compares the mean time of the first half with the second half. A change of minus 15 percent or more is faster, plus 15 percent or more is slower, between is steady. Under 4 attempts the trend is unknown.
  - 3. The stats field reuses `analyzeCardPerformance`, so the timeline and the ranking share one definition.
  - 4. AS-BUILT: the module header says the drilldown and the ranking can never disagree. The routes read different windows: the nemesis route reads 100 settled runs and the card route reads 200. A card's stats in the two views can differ when a player has more than 100 runs. This is a gap, not a design choice.
  - 5. `GET /api/arena/card/[id]` returns 400 for a non-positive or non-integer id and 404 when the card has no arena attempts.
  - 6. A card deleted from the deck but present in old logs still returns a timeline with front `(card removed)`.
- **Data:** Timeline object: attempts[], stats, fastestMs, slowestMs, speedTrend, runsSeen, bestCorrectStreak.
- **API and events:** `GET /api/arena/card/:id`.
- **UI:** A card drilldown with an attempt strip.
- **Repo placement:** `packages/core/src/arena/card-timeline.ts`; `apps/web/src/server/handlers/arena/card/[id]/route.ts`.
- **Dependencies:** ARN-301.
- **Acceptance:**
  - [ ] A card never seen in the arena returns 404.
  - [ ] Times 10, 10, 6, 6 give faster and times 5, 5, 9, 9 give slower.
  - [x] The route and the nemesis route use the same run window (`ARENA_GRADE_LOG_WINDOW`).
- **Test plan:** Unit tests for the trend dead band at exactly 15 percent and for the 404.
- **Sources:** read at head: `packages/core/src/arena/card-timeline.ts` and `apps/web/src/server/handlers/arena/card/[id]/route.ts`.
- **Baseline:** `[x]` implemented. Re-verified at 02520e00: both routes read `ARENA_GRADE_LOG_WINDOW`, so the window mismatch recorded in rule 4 no longer exists.
- **Arabic and RTL:** Front text may be Arabic. The attempt strip reads right to left and the oldest attempt is on the right in an Arabic page.
