# 19.46 Successive relearning core

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/successive-relearning/successive-relearning-engine.ts` lines 1 to 450 read (header research notes, constants, schemas, `calculateEbbinghausSavings`, `calculateDeceleratedLambda`, `predictRetentionAtDays`, `calibrateFSRSStability`, `calibrateFSRSDifficulty`, `createRelearningItem`, `recordItemTrial`, `computeQueueState`, `advancePlanToNextSession`, `flagHighAttritionItems`); lines 451 to 707 (audit, deck synthesis, calibrated suites) are not read yet. The header cites Rawson and Dunlosky 2011 and 2012, Dunlosky et al. 2013, Ebbinghaus 1885 and Nelson and Leonesio 1988; its claim of effect sizes above 1.5 is the file's own comment and is `[unverified]` here.

### PLN-451 Criterion within a session

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** Each item is practised in a session until it meets a recall criterion.
- **Rules and edge cases:**
  - 1. 1. The criterion is 1 to 4 correct recalls in a row, default 2 as the optimal value, with 1 as the plain default constant.
  - 2. 2. A wrong answer resets the streak to 0.
  - 3. 3. Criterion is met when the streak reaches it, and stays met for the session.
  - 4. 4. The trial count that first met it is stored: initial trials in session 0, else in the history slot for that session.
  - 5. 5. Items that met criterion leave the active queue and the queue shows percent met.
  - 6. 6. The next item is the first unmet one in plan order.
  - 7. 7. The screen shows the streak and the target.
  - 8. 8. A test with criterion 2 asserts correct, correct meets it at 2 trials, and wrong, correct, correct meets it at 3.
- **Data:** the relearning plan and its items.
- **API and events:** none.
- **UI:** a session screen.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:24` to `:36` and `:250` to `:333`.
- **Dependencies:** PLN-451.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:24` to `:36` and `:250` to `:333`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-452 Savings measure

- **Parent / sub-features:** PLN-451.
- **What it does:** Savings is how much fewer trials a relearning session needs than the first.
- **Rules and edge cases:**
  - 1. 1. Savings is initial minus relearn trials over initial times 100.
  - 2. 2. Initial trials 0 or less give 0.
  - 3. 3. Relearn trials 0 or less give 100.
  - 4. 4. The result is clamped to 0 to 100 and rounded to one decimal.
  - 5. 5. Session 0 is the baseline and counts 0 savings.
  - 6. 6. The mean over items is the session's average savings.
  - 7. 7. Savings is shown as a personal trend and never as a rank.
  - 8. 8. A test with 6 initial and 3 relearn trials asserts 50.
- **Data:** the relearning plan and its items.
- **API and events:** none.
- **UI:** a session screen.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:145` to `:158` and `:354` to `:362`.
- **Dependencies:** PLN-451.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:145` to `:158` and `:354` to `:362`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-453 Spaced waves

- **Parent / sub-features:** PLN-451.
- **What it does:** Sessions come in waves at growing gaps after each one meets criterion.
- **Rules and edge cases:**
  - 1. 1. The canonical schedule is 1, 3, 7, 16 and 35 days.
  - 2. 2. A plan stores its own schedule of whole days of at least 1 each.
  - 3. 3. The gap after session n is the nth schedule day, or the last one when past the end, or 30 when the list is empty.
  - 4. 4. A session cannot advance while any item has not met criterion, and advancing then throws.
  - 5. 5. Advancing resets each item's session counters and sets the next due time.
  - 6. 6. The summary is saved to the plan history.
  - 7. 7. The schedule is the engine's constant from Rawson and Dunlosky and is not tuned to this learner.
  - 8. 8. A test advances with one item unmet and asserts the error, then asserts the next due is now plus 1 day after session 0.
- **Data:** the relearning plan and its items.
- **API and events:** none.
- **UI:** a session screen.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:33` and `:335` to `:417`.
- **Dependencies:** PLN-451.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:33` and `:335` to `:417`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-454 Forgetting model and the stability it feeds

- **Parent / sub-features:** PLN-451.
- **What it does:** A decay rate shrinks with each wave and sets a predicted retention and a stability.
- **Rules and edge cases:**
  - 1. 1. The base decay is 0.12 per day.
  - 2. 2. After wave n the rate is base times (1 plus 0.45 n) to the power minus 0.85, floor 0.005, four decimals.
  - 3. 3. Retention after t days is e to the minus rate times t, between 0 and 1, 1 for t of 0 or less.
  - 4. 4. Stability is minus ln 0.9 over the rate, one decimal, rate floor 0.005.
  - 5. 5. Difficulty is 2.5 plus 1.4 per trial over criterion, the extra capped at 7, so 2.5 to 9.5.
  - 6. 6. Predicted retention is reset to 1 after a trial and is not a measured value.
  - 7. 7. The screen says these are model numbers and not measurements.
  - 8. 8. A test asserts the rate at wave 0 is 0.12 and falls at wave 1.
- **Data:** the relearning plan and its items.
- **API and events:** none.
- **UI:** a session screen.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:36` and `:160` to `:207`.
- **Dependencies:** PLN-451.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:36` and `:160` to `:207`.
- **Baseline:** `[x]` exists, the note `[ ]`.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-455 High attrition items

- **Parent / sub-features:** PLN-451.
- **What it does:** Items that took many trials are flagged for extra scaffolding.
- **Rules and edge cases:**
  - 1. 1. The median of positive initial trials is found, default 2 when none.
  - 2. 2. The threshold is the larger of 4 and the median times 1.5 rounded.
  - 3. 3. An item is flagged when its initial trials reach the threshold or its session trials reach 5.
  - 4. 4. Finding: the header comment says 2.5 times the median, the code uses 1.5, so the comment is stale.
  - 5. 5. Finding: at advance the flags run after the session counters are reset to 0, so the session trials clause cannot fire there.
  - 6. 6. The flag leads to a hint offer such as adding a cue, never a penalty.
  - 7. 7. The flag is private to the learner.
  - 8. 8. A test with initial trials 2, 2, 2 and 8 asserts only the 8 is flagged.
- **Data:** the relearning plan and its items.
- **API and events:** none.
- **UI:** a session screen.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:415` to `:449` and `:403` to `:405`.
- **Dependencies:** PLN-451.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:415` to `:449` and `:403` to `:405`.
- **Baseline:** `[x]` exists, the doc fix `[ ]`.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-456 Placeholders in the session record and a finding

- **Parent / sub-features:** PLN-451.
- **What it does:** Two session numbers are fixed values and must not be shown as measured.
- **Rules and edge cases:**
  - 1. 1. Finding: the session record sets median latency to 1450 ms for every session.
  - 2. 2. Finding: retention estimate at start is 0.35 for session 0 and 0.82 after, fixed values.
  - 3. 3. Latency is supplied by each trial (default 1500) but is not used in the record.
  - 4. 4. The screen does not show these two numbers until they are computed from trials.
  - 5. 5. The record is still saved with them.
  - 6. 6. A proposal computes the median of trial latencies and an estimate from the model.
  - 7. 7. Until then the schema keeps the fields and the UI hides them.
  - 8. 8. A test asserts two sessions with different latencies give the same recorded latency today, as a finding.
- **Data:** the relearning plan and its items.
- **API and events:** none.
- **UI:** a session screen.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:371` to `:380`.
- **Dependencies:** PLN-451.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:371` to `:380`.
- **Baseline:** `[~]` fields exist, the values are fixed, the fix `[ ]` proposal.
- **Arabic and RTL:** Numerals and dates follow the user's locale.
