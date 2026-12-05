# 31.08 Achievements catalogue

Header: repo checked at commit bc8b076 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `ACHIEVEMENTS` and `AchievementStats` in `packages/core/src/motivation.ts` (457 lines) and the achievements panel on `apps/web/app/motivation/page.tsx`.

### ECO-801 Every achievement is a positive milestone

- **Parent / sub-features:** area 31. Children ECO-802 (stats), ECO-803 (arena), ECO-804 (learning).
- **What it does:** The catalogue is a list of twenty-eight badges, and each one unlocks on a positive count. There is no badge for a failure, a lapse or a missed day.
- **Rules and edge cases:**
  - 1. The module labels the catalogue as white-hat milestones only.
  - 2. Every predicate is a greater-or-equal test on a counter.
  - 3. No predicate reads a streak of failures, a lapse count or a penalty.
  - 4. There is no achievement that can be lost once unlocked.
  - 5. The catalogue is a constant array in the motivation module rather than a table.
  - 6. So adding a badge is a code change, and the interface reads the same constant the evaluator uses.
- **Data:** the catalogue constant.
- **API and events:** none.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module.
- **Dependencies:** ECO-802.
- **Acceptance:**
  - [ ] Every predicate compares a counter with greater-or-equal.
  - [ ] No predicate reads a negative counter.
  - [ ] The catalogue holds twenty-eight entries.
- **Test plan:** a static review of each predicate and a count test.
- **Sources:** repo verified at bc8b076: the catalogue.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** titles and descriptions are translated text.

### ECO-802 One stats object with twenty-two counters feeds every predicate

- **Parent / sub-features:** ECO-801.
- **What it does:** Achievement evaluation takes a single object of counts: reviews, streaks, teachbacks, focus sessions and minutes, courses, mastered skills, ideas, journal entries, exams prepped, palaces, certificates, exams aced, and the arena figures.
- **Rules and edge cases:**
  - 1. The interface documents every counter as a count of at least zero.
  - 2. The object is built by the live unlock check from database aggregates, not stored as a row.
  - 3. The arena counters are runs, victories, best combo, boss wins, flawless wins and lifetime critical strikes.
  - 4. The learning counters cover reviews, streaks, teachbacks, focus, courses, skills, ideas, journals, exams and memory palaces.
  - 5. Because the object is assembled per check, a badge unlocks as soon as the underlying count crosses its threshold.
  - 6. There is no per-badge state beyond the stats, so nothing records when a badge was earned.
- **Data:** the stats object.
- **API and events:** the unlock check.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module.
- **Dependencies:** ECO-805.
- **Acceptance:**
  - [ ] The stats object has twenty-two counters.
  - [ ] Every counter is documented as non-negative.
  - [ ] The object is built from aggregates rather than stored.
- **Test plan:** a type-level check of the counter list.
- **Sources:** repo verified at bc8b076: the stats interface and its comments.
- **Baseline:** `[~]` the counters exist; no earned-at timestamp is stored.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-803 Ten arena badges, from a first run to fifty critical strikes

- **Parent / sub-features:** ECO-801, ECO-802.
- **What it does:** Ten badges read the arena counters: first run, ten wins, twenty-five runs, twenty-five wins, a ten-combo, a twenty-combo, a boss win, a boss veteran, a flawless win and fifty lifetime critical strikes.
- **Rules and edge cases:**
  - 1. The first badge unlocks on a single finished run, win or lose.
  - 2. Two badges count runs and two count victories, which rewards showing up as well as winning.
  - 3. The combo badges read the best combo ever landed.
  - 4. The boss badges read wins on queues of fifteen or more challenges.
  - 5. The flawless badge reads a win at full accuracy over at least ten rounds.
  - 6. The critical-strike badge reads a lifetime total, so it accumulates across runs.
- **Data:** the arena counters.
- **API and events:** the unlock check.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module.
- **Dependencies:** ECO-802.
- **Acceptance:**
  - [ ] Ten arena badges exist.
  - [ ] A single finished run unlocks the first badge.
  - [ ] The critical-strike badge reads a lifetime counter.
- **Test plan:** predicate tests per badge at one below and at the threshold.
- **Sources:** repo verified at bc8b076: the arena predicates.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** titles are translated text.

### ECO-804 Eighteen learning badges across reviews, streaks, focus, courses, ideas and exams

- **Parent / sub-features:** ECO-801, ECO-802.
- **What it does:** Eighteen badges read the learning counters: a first review, a hundred and a thousand reviews, a seven-day and a thirty-day streak, a first teachback, a first focus session, six hundred focus minutes, a first course, three courses, a first certificate, an aced exam, a mastered skill, a first idea, an evolved idea, seven journal entries, a prepped exam and a built memory palace.
- **Rules and edge cases:**
  - 1. The review ladder is first, hundred, thousand, which gives a beginner, an intermediate and a long-run badge.
  - 2. The streak ladder is seven and thirty days.
  - 3. The focus ladder is a first session and six hundred minutes.
  - 4. The course ladder is a first course and three courses, and certificates are counted separately from courses.
  - 5. An aced exam is an attempt at or above eight tenths.
  - 6. The idea and journal badges reward capture and development rather than volume of reading.
- **Data:** the learning counters.
- **API and events:** the unlock check.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module.
- **Dependencies:** ECO-802.
- **Acceptance:**
  - [ ] Eighteen learning badges exist.
  - [ ] The review ladder is first, hundred, thousand.
  - [ ] An aced exam requires a score of at least eight tenths.
- **Test plan:** predicate tests per badge at the threshold.
- **Sources:** repo verified at bc8b076: the learning predicates.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** titles are translated text.

### ECO-805 Evaluation is a pure filter over the catalogue

- **Parent / sub-features:** ECO-802.
- **What it does:** One function filters the catalogue by each badge's predicate and returns the keys that pass.
- **Rules and edge cases:**
  - 1. The function is pure: stats in, keys out.
  - 2. It returns keys rather than badge objects, so a caller maps keys to display data from the same catalogue.
  - 3. It runs every predicate on every call, so twenty-eight comparisons per evaluation.
  - 4. It does not deduplicate or sort; the order follows the catalogue.
  - 5. It does not write anything, so an unlock is derived rather than recorded.
  - 6. Because nothing is recorded, a badge list is always recomputed from current counts.
- **Data:** the catalogue and the stats.
- **API and events:** the unlock check.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module.
- **Dependencies:** ECO-801.
- **Acceptance:**
  - [ ] The function is pure and writes nothing.
  - [ ] It returns keys, not objects.
  - [ ] The order follows the catalogue.
- **Test plan:** unit test with a stats object that satisfies two badges.
- **Sources:** repo verified at bc8b076: the unlock function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-806 The reward table names an achievement amount of one hundred

- **Parent / sub-features:** ECO-805, ECO-204.
- **What it does:** The reward table declares a hundred experience for the achievement source. This area found the declaration and did not find the caller that pays it.
- **Rules and edge cases:**
  - 1. The amount sits in the table alongside the other thirteen sources.
  - 2. The unlock function returns keys and writes nothing, so the payment must happen in a caller.
  - 3. This area's read of the motivation module and the panel did not locate that caller.
  - 4. So the honest statement is that the amount is declared and the payment path is unverified, not that achievements pay a hundred.
  - 5. If the caller exists outside the files read here, the spec should cite it once found.
  - 6. A reader planning work should treat the payment as a gap to confirm.
- **Data:** the reward table.
- **API and events:** none found.
- **UI:** the achievements panel.
- **Repo placement:** the reward table.
- **Dependencies:** ECO-204.
- **Acceptance:**
  - [ ] The achievement amount is one hundred in the table.
  - [ ] The unlock function writes nothing.
  - [ ] The payment caller is documented as unverified.
- **Test plan:** a static search for the achievement source across the repository.
- **Sources:** repo verified at bc8b076: the reward table and the unlock function. The caller is stated as not found in the files read.
- **Baseline:** `[~]` declared but unwired in the files inspected.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-807 The league badges stay in their own area

- **Parent / sub-features:** ECO-801.
- **What it does:** Promotion, division and league-round badges are not in this catalogue. They belong to area 21's league surface, and this area does not restate them.
- **Rules and edge cases:**
  - 1. This catalogue's arena badges are about review-arena runs, not leagues.
  - 2. The league surfaces in area 21 carry their own entries and their own vocabulary.
  - 3. The only league-related item here is the experience amount for a round win, in ECO-205.
  - 4. No badge in this catalogue reads a division or a rank.
  - 5. Keeping the split avoids two descriptions of one reward drifting apart.
  - 6. A reader looking for league rewards should go to area 21 and for the amount to ECO-205.
- **Data:** the catalogue.
- **API and events:** none.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module.
- **Dependencies:** ECO-205.
- **Acceptance:**
  - [ ] No badge reads a division or rank counter.
  - [ ] League badges are not described here.
  - [ ] The league amount is referenced, not restated.
- **Test plan:** a review of the catalogue for league counters.
- **Sources:** repo verified at bc8b076: the catalogue and area 21's entries.
- **Baseline:** `[x]` no overlap.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-808 A badge cannot be lost, and nothing decays

- **Parent / sub-features:** ECO-805.
- **What it does:** Because a badge is derived from lifetime counters, crossing a threshold keeps it for good. Counters do not decrease in the product paths this area read.
- **Rules and edge cases:**
  - 1. Reviews, focus minutes, courses and ideas are cumulative counts.
  - 2. The streak badges read the best streak as well as the current one, so a broken streak does not revoke a seven-day badge.
  - 3. The arena counters include lifetime totals.
  - 4. No path in this area decrements a counter.
  - 5. A badge therefore behaves as permanent from the moment its count crosses.
  - 6. The only way to lose one would be a manual data change, which no product path offers.
- **Data:** the counters.
- **API and events:** the unlock check.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module.
- **Dependencies:** ECO-804.
- **Acceptance:**
  - [ ] A broken streak leaves the seven-day badge unlocked.
  - [ ] No counter is decremented by a product path.
  - [ ] Lifetime arena counters feed the badges.
- **Test plan:** a test with a stats object that has a best streak above the threshold and a current streak of zero.
- **Sources:** repo verified at bc8b076: the streak and arena predicates.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ECO-809 The catalogue records no unlock time and shows no progress

- **Parent / sub-features:** ECO-802, ECO-805.
- **What it does:** A badge's state is recomputed on every read, so the product knows which badges are unlocked but not when each one was earned.
- **Rules and edge cases:**
  - 1. There is no achievement table in migration 016 and no earned-at column anywhere this area read.
  - 2. The panel can show unlocked and locked badges from the derived list.
  - 3. It cannot show a date, a celebration trigger at the moment of unlock, or a notification for a new badge without a stored comparison.
  - 4. The catalogue carries a title and a description per badge, which is enough for a locked badge's hint.
  - 5. Progress toward a locked badge would need the threshold exposed per badge, and the predicates are opaque functions.
  - 6. This is the main limitation of the achievement layer and should be stated rather than implied.
- **Data:** the catalogue and the counters.
- **API and events:** the unlock check.
- **UI:** the achievements panel.
- **Repo placement:** the motivation module and the panel.
- **Dependencies:** ECO-805.
- **Acceptance:**
  - [ ] No earned-at value is stored.
  - [ ] No threshold is exposed for progress display.
  - [ ] The panel renders unlocked and locked states.
- **Test plan:** schema inspection and a review of the panel's data use.
- **Sources:** repo verified at bc8b076: migration 016 and the panel.
- **Baseline:** `[ ]` no unlock history or progress exists.
- **Arabic and RTL:** titles and descriptions are translated text.
