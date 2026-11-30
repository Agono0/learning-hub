# 19.24 A plan built backwards from an exam date

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-180..189 (deadlines and slippage), PLN-260..267 (limits) and PLN-310..317 (the today list). Grounded in `packages/core/src/exam-prep/model.ts` (`PrepOptions` with `perDay`, `restWeekdays`, `minGain`, `maxReviewsPerCard`, `maxCards`, `desiredRetention` and `weights`; `PREP_DEFAULTS` with `perDay` 30, `minGain` 0.01, `maxReviewsPerCard` 3, `maxPerDay` 500, `maxCards` 4000, `maxCardsCeiling` 8000, `maxHorizonDays` 366 and `maxCardDays` 300000), and in `packages/core/src/readiness/model.ts` for `ReadinessCard` and `ReadinessConfidence`. The module says what it is: a greedy heuristic over real card state that estimates under stated assumptions and writes nothing. This file keeps that honesty in the product.

### PLN-318 The plan is an estimate, and the screen says so first

- **Parent / sub-features:** PLN-180, area 19. Children PLN-319 (limits), PLN-321 (what it writes).
- **What it does:** A learner gets a day-by-day schedule toward an exam date, and the screen states before anything else that it is an estimate under assumptions rather than a guarantee.
- **Rules and edge cases:**
  - 1. The plan is computed from the learner's real card state through the readiness model, and no card state is changed by computing it.
  - 2. The screen states that the schedule is a greedy heuristic, not an optimal plan, in one sentence above the schedule.
  - 3. The assumptions are listed where the learner can read them: reviews per day, rest days, the minimum gain that justifies a review, and the retention target.
  - 4. The estimate is never presented as a predicted score, a pass probability or a grade.
  - 5. Every figure on the screen is described as an estimate under the stated assumptions, per the module comment.
  - 6. A change to the assumptions re-computes the plan and says that it did, rather than adjusting quietly.
  - 7. The plan shows the exam date it is built toward and refuses to be read as open-ended.
  - 8. A test computes a plan and asserts no review row and no card state was written, and a test asserts the estimate sentence is rendered above the schedule.
- **Data:** none written by the planner.
- **API and events:** `POST /api/exam-prep/plan`. Events: none.
- **UI:** the plan screen with the estimate line and the assumption list.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (exists).
- **Dependencies:** PLN-180.
- **Acceptance:**
  - [ ] Computing writes nothing.
  - [ ] The estimate sentence sits above the schedule.
  - [ ] The assumptions are listed.
  - [ ] No score or pass probability is shown.
- **Test plan:** the no-write test; an estimate-line position test; an assumption-list test.
- **Sources:** `packages/core/src/exam-prep/model.ts:1` (the module comment), `:10` (`PrepOptions`).
- **Baseline:** `[x]` the planner exists and is pure.
- **Arabic and RTL:** The plan mirrors and the estimate line is written in both languages.

### PLN-319 The limits, and what happens at each edge

- **Parent / sub-features:** PLN-318. Children PLN-320 (horizon).
- **What it does:** Each limit in the planner is stated, and hitting one produces a stated message rather than a silently shortened plan.
- **Rules and edge cases:**
  - 1. Reviews per day default to 30 and are capped at 500, per `PREP_DEFAULTS`, and the screen states which value it used.
  - 2. A card appears at most 3 times in the whole plan, per `maxReviewsPerCard`, and the screen states that a card can repeat.
  - 3. A card is only added to a day when one more review lifts its exam-day recall by at least 0.01, per `minGain`, and the screen explains what that means in one sentence.
  - 4. The planner considers at most 4000 cards, lowest exam-day recall first, and up to a hard ceiling of 8000, per `maxCards` and `maxCardsCeiling`.
  - 5. A collection above the ceiling produces a plan over the first 4000 by that order, and the screen states that the plan covers part of the collection and names the count left out.
  - 6. The work bound of 300000 card-days, per `maxCardDays`, is enforced and a request that would exceed it is refused with the bound named rather than timing out.
  - 7. Rest weekdays are the learner's, and a rest day shows no reviews rather than zero-reviews rows.
  - 8. A test sets perDay to 900 and asserts the effective value is 500, and a test sets maxCards above the ceiling and asserts the ceiling applies.
- **Data:** none.
- **API and events:** the plan route. Events: none.
- **UI:** the assumption list and the partial-coverage line.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (exists).
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] Each limit is stated with the value used.
  - [ ] Above the ceiling the plan covers part and says how much.
  - [ ] The work bound is enforced with a message.
  - [ ] A rest day shows no rows.
- **Test plan:** the perDay-clamp test; a ceiling test; a work-bound refusal test.
- **Sources:** `packages/core/src/exam-prep/model.ts:25` (`PREP_DEFAULTS`).
- **Baseline:** `[x]` the limits exist in the module.
- **Arabic and RTL:** The counts use the user's numerals and the messages mirror.

### PLN-320 An exam too far away, and one too close

- **Parent / sub-features:** PLN-319. Children PLN-322 (readiness).
- **What it does:** A horizon beyond the stated maximum is refused rather than shortened, and an exam inside a day or two gets a plan that says plainly what it can and cannot do.
- **Rules and edge cases:**
  - 1. An exam more than 366 days away is refused with `maxHorizonDays` named, per the module comment that longer horizons are refused and not silently shortened.
  - 2. An exam already past is refused, and the refusal states the date and the current date.
  - 3. An exam within the next day produces a plan for the days that remain, and the screen states that the plan is short and why.
  - 4. A plan that cannot reach the learner's retention target within the remaining days says so, and does not present the target as reachable.
  - 5. The screen states the number of reviews the plan asks for in total and per day, so a plan that asks for 400 a day is visible as such.
  - 6. A learner can lower the retention target and see the plan change, and the screen states which target produced the shown plan.
  - 7. Nothing in the refusal suggests cramming, and no copy recommends an unsafe number of reviews.
  - 8. A test asks for a 400-day horizon and asserts a refusal naming the maximum, and a test asks for an exam tomorrow and asserts a short plan with the statement.
- **Data:** none.
- **API and events:** the plan route. Events: none.
- **UI:** the refusals and the short-plan statement.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (exists).
- **Dependencies:** PLN-319.
- **Acceptance:**
  - [ ] A horizon over the maximum is refused, not shortened.
  - [ ] A past date is refused with both dates.
  - [ ] An unreachable target is stated as unreachable.
  - [ ] No cramming suggestion exists.
- **Test plan:** the 400-day refusal test; a tomorrow-exam test; a target-change test.
- **Sources:** `packages/core/src/exam-prep/model.ts:32` (`maxHorizonDays`).
- **Baseline:** `[x]` the horizon check exists.
- **Arabic and RTL:** The dates use the reader's format with the zone named.

### PLN-321 A plan that writes nothing, and the one action that turns it into work

- **Parent / sub-features:** PLN-318, PLN-319.
- **What it does:** The plan is a view until the learner accepts it, and accepting adds study blocks rather than rewriting their review schedule.
- **Rules and edge cases:**
  - 1. Computing a plan writes no review and no card state, per the module comment, and a test asserts it.
  - 2. Accepting a plan creates planner blocks from the plan's day totals, per PLN-110, and does not touch the review queue's own due dates.
  - 3. The blocks are labelled with the course and the exam they serve, so a learner can see why a block exists.
  - 4. Accepting twice does not duplicate blocks, and the second accept is refused with the existing plan's date.
  - 5. A learner can discard a plan and nothing was written to discard.
  - 6. A plan that is accepted and then becomes stale because the learner's card state changed is flagged as stale rather than silently followed.
  - 7. The accept action states how many blocks it will create before it creates them.
  - 8. A test accepts a plan and asserts blocks created, due dates unchanged, and a second accept refused.
- **Data:** the existing plan block storage.
- **API and events:** `POST /api/exam-prep/accept`. Events: `exam.plan.accepted` (`new`).
- **UI:** the accept action with its block count.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (exists) plus the plan write path.
- **Dependencies:** PLN-320, PLN-110.
- **Acceptance:**
  - [ ] Computing writes nothing.
  - [ ] Accepting creates blocks and changes no due date.
  - [ ] A second accept is refused.
  - [ ] A stale plan is flagged.
- **Test plan:** the no-write test; an accept-and-due-dates test; a stale-plan test.
- **Sources:** `packages/core/src/exam-prep/model.ts:1`, PLN-110.
- **Baseline:** `[~]` the planner is pure; no accept path exists.
- **Arabic and RTL:** The accept action mirrors and states the block count in the user's numerals.

### PLN-322 What the plan says about readiness

- **Parent / sub-features:** PLN-320, PLN-318.
- **What it does:** The plan shows the learner's readiness estimate and its confidence, and it never turns that into a prediction of the exam result.
- **Rules and edge cases:**
  - 1. Readiness comes from `ReadinessCard` values and their `ReadinessConfidence`, and a card without a confident estimate is marked as such rather than given a default.
  - 2. The screen states the share of cards with a low-confidence estimate, so a readiness figure over a small sample is visible as such.
  - 3. The readiness figure is not a score, a percentage of a pass mark, or a probability of passing.
  - 4. No readiness figure is shown to a teacher, a tutor or a group, per LMS-053 and SOC-1806.
  - 5. The figure carries the date it was computed, and an old figure is marked as old.
  - 6. A learner can hide the readiness figure and keep the schedule, and the setting is remembered.
  - 7. The screen states that readiness is an estimate from review history and not a measurement of knowledge.
  - 8. A test computes readiness with a small sample and asserts the low-confidence share is shown, and a test asserts no route returns readiness to another person.
- **Data:** none stored beyond the computed view.
- **API and events:** the plan route. Events: none.
- **UI:** the readiness line and the hide setting.
- **Repo placement:** `packages/core/src/readiness/` (exists) plus the plan screen.
- **Dependencies:** PLN-321.
- **Acceptance:**
  - [ ] Low-confidence cards are counted and shown.
  - [ ] No pass probability is shown.
  - [ ] No other person sees it.
  - [ ] It can be hidden.
- **Test plan:** the low-confidence test; an other-person-route test; a hide-setting test.
- **Sources:** `packages/core/src/readiness/model.ts` (`ReadinessCard`, `ReadinessConfidence`), LMS-053.
- **Baseline:** `[~]` the model exists; the display rules do not.
- **Arabic and RTL:** The readiness line mirrors and the date uses the reader's format.

### PLN-323 A plan that collides with the rest of the week

- **Parent / sub-features:** PLN-321, PLN-110.
- **What it does:** When a plan asks for more time than the week has, the app states the shortfall before accepting rather than creating overlapping blocks.
- **Rules and edge cases:**
  - 1. Before accepting, the app compares the plan's day totals with the learner's available hours, per PLN-110.
  - 2. A shortfall is stated as a number of minutes per day and as a total, not as a warning with no figure.
  - 3. The accept action is still available, and accepting a plan with a shortfall creates the blocks it can and states which days are over capacity.
  - 4. Blocks never overlap, and a day over capacity is flagged rather than stacked.
  - 5. The screen offers the rebalance from PLN-182 as the one action when a shortfall exists.
  - 6. A learner who accepts anyway is not warned again that day.
  - 7. A test builds a plan needing 90 minutes on a day with 45 available and asserts the shortfall figure and no overlap.
  - 8. A test accepts with a shortfall and asserts the flagged days match the shortfall list.
- **Data:** none.
- **API and events:** none.
- **UI:** the shortfall line and the flagged days.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (exists) plus the plan write path.
- **Dependencies:** PLN-321, PLN-110.
- **Acceptance:**
  - [ ] The shortfall is stated as figures.
  - [ ] Accepting still works and flags the days.
  - [ ] No blocks overlap.
  - [ ] One rebalance action is offered.
- **Test plan:** the 90-of-45 test; an accept-with-shortfall test; an overlap test.
- **Sources:** PLN-110, PLN-182.
- **Baseline:** `[ ]` no shortfall check.
- **Arabic and RTL:** The minutes use the user's numerals and the line mirrors.

### PLN-324 What this planner does not do

- **Parent / sub-features:** PLN-323.
- **What it does:** The file lists what the planner deliberately does not do, so nobody reads the schedule as a guarantee about the exam.
- **Rules and edge cases:**
  - 1. It does not change the review scheduler's due dates, per PLN-321, and it cannot make a card due sooner.
  - 2. It does not read the exam's content, the syllabus or past papers, and it plans only over the learner's own cards.
  - 3. It does not know the pass mark, the format or the examiner, and it makes no claim about any of them.
  - 4. It does not plan for a subject the learner has no cards in, and it says so rather than producing an empty schedule.
  - 5. It does not adapt daily in the background, and a plan is recomputed when the learner asks.
  - 6. It does not compare a learner with anyone else, and no cohort figure appears.
  - 7. It does not optimise: the module's own comment says greedy heuristic, and the screen repeats it.
  - 8. A test asserts no pass-mark field exists on a plan, and a test asserts a learner with no cards in the subject gets a statement rather than an empty schedule.
- **Data:** none.
- **API and events:** none.
- **UI:** the statement on the plan screen.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (exists).
- **Dependencies:** PLN-323.
- **Acceptance:**
  - [ ] Due dates are untouched.
  - [ ] No pass-mark or format claim exists.
  - [ ] No cards in the subject produces a statement.
  - [ ] No background adaptation exists.
- **Test plan:** the pass-mark-field test; a no-cards test; a no-background-job test.
- **Sources:** `packages/core/src/exam-prep/model.ts:1` (the heuristic statement).
- **Baseline:** `[~]` the absences hold in the module; they are not stated in the product.
- **Arabic and RTL:** The statement is written in both languages and reads as plain sentences.

### PLN-325 The plan a learner returns to a week later

- **Parent / sub-features:** PLN-322, PLN-324.
- **What it does:** A plan saved earlier is shown with its date and assumptions, and it is marked stale when the learner's card state has moved since.
- **Rules and edge cases:**
  - 1. A saved plan carries the date it was computed and the assumptions it used.
  - 2. It is marked stale when the learner's review history has changed enough to move the estimate, and the marking states the date of the last computation.
  - 3. A stale plan is still readable, and the app offers a recompute as one action.
  - 4. Recomputing replaces the saved plan rather than adding a second one, and the earlier one is not kept.
  - 5. A learner can discard a saved plan, and discarding removes its blocks if they were accepted, per PLN-321, and says how many.
  - 6. A saved plan for an exam that has passed is marked as past rather than deleted, so the learner can see what they had.
  - 7. A test saves a plan, changes review history, and asserts the stale mark and its date.
  - 8. A test discards an accepted plan and asserts the block count removed is stated.
- **Data:** a saved plan row (`new`): user_id, exam_id, computed_at, assumptions_json, accepted_at.
- **API and events:** the plan route. Events: `exam.plan.stale` (`new`).
- **UI:** the saved plan with its marks.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (exists) plus storage.
- **Dependencies:** PLN-322, PLN-324.
- **Acceptance:**
  - [ ] The date and assumptions are shown.
  - [ ] A stale plan is marked with its last computation date.
  - [ ] Recompute replaces rather than duplicates.
  - [ ] Discarding states the block count removed.
- **Test plan:** the stale-mark test; a recompute-replace test; a discard-count test.
- **Sources:** `packages/core/src/exam-prep/model.ts` (`PrepOptions` are the assumptions to store).
- **Baseline:** `[ ]` no saved plan.
- **Arabic and RTL:** The marks mirror and the dates use the reader's format.
