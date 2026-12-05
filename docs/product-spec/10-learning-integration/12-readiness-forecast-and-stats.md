# 10.12 Exam readiness, forecast and study stats

**Status:** reachable - `packages/core/src/readiness/aggregate.ts` exists and the import graph reaches it; `packages/core/tests/readiness-forecast.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `6fb53068` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the prediction surface: what "ready" means, the forecast to an exam date, the review budget that closes the gap, the confidence label on the number, and the study stats a learner sees. Exam preparation and mock exams are `07-exam-prep-and-mock-exams.md`; courses and mastery are `08-courses-and-mastery.md`.

Read in the tree before writing:

- `packages/core/src/readiness/model.ts` holds `ReadinessCard` (a structural slice of a `cards` row: state 0 to 3, stability, difficulty, `scheduledDays`, `learningStep`, reps, lapses), `ExamTarget`, `ReviewPlan`, `CardForecast`, `GroupReadiness`, and the constants `DEFAULT_TARGET_RECALL = 0.85`, `MIN_USEFUL_REPS = 2`, `MS_PER_DAY`. The header states it is pure with no database import.
- `packages/core/src/readiness/forecast.ts` holds `isSeen` (state not 0, stability above 0, a last review), `daysBetween` (never negative), `recallAt(card, at)` and a simulation kit built on `ts-fsrs` (`simulationKit` with `getScheduler`, `reviewOnce`, `fsrsRecall`, `toFsrs`, `startOfDay`).
- `packages/core/src/readiness/aggregate.ts` holds `round3`, `summarizeGroup`, `groupBy` and `assessConfidence`, which returns a `ReadinessConfidence` with a level of `insufficient`, `low`, `moderate` or `good`.
- `packages/core/src/readiness/gap.ts` holds `ReviewGain`, `ReviewBudgetPlan`, `planBudget(gains, budget)` and `reviewsNeededFor(gains, target)`.
- `packages/core/src/readiness/report.ts` composes the above into a report.
- `exam_dates` (489 rows at last count) is the existing table holding a target date.

### RDY-001 Readiness is a predicted recall at a date, with its inputs shown

- **Parent / sub-features:** root of 10.12. Children RDY-002 (forecast), RDY-003 (budget), RDY-004 (confidence).
- **What it does:** Readiness is the share of a learner's cards predicted to be recalled on the exam date, computed by `recallAt` over seen cards, and the screen shows the target recall and the number of cards behind the number.
- **Rules and edge cases:**
  - 1. The number is a predicted share at a date, never a score, a percentage grade or a promise of passing.
  - 2. `DEFAULT_TARGET_RECALL = 0.85` is the stated default target, and a learner can set their own target per exam, which the report then uses.
  - 3. A card counts only when `isSeen` is true; an unseen card is reported separately as not yet started rather than counted as a failure.
  - 4. `MIN_USEFUL_REPS = 2` means a card with fewer than two reviews is excluded from the predicted share and counted in the confidence input.
  - 5. The number is computed from the learner's own review history, not from a cohort or a benchmark.
  - 6. A card's contribution is its retrievability at the target date from the FSRS state, so a card due before the exam is not counted as if it were reviewed.
  - 7. The screen states the date the number refers to and the deck or skill scope it covers.
  - 8. A change to the target date recomputes, and the previous number is not shown as if it were current.
  - 9. The prediction never reads a wall clock inside the model; the target date is passed in, which the pure-model header already requires.
  - 10. A test fixes a set of cards and a date and asserts the predicted share, so a scheduler upgrade that changes the number is caught.
- **Data:** reads `cards`, `revlog` and `exam_dates`; no new table.
- **API and events:** readiness routes in the server. Events `readiness.viewed`.
- **UI:** the readiness screen with the date, the scope, the target recall and the predicted share.
- **Repo placement:** `packages/core/src/readiness/model.ts`, `forecast.ts`, `report.ts` (exist), tests (`new` for a fixed-input prediction).
- **Dependencies:** SES-003, DKC-001, CRS-003.
- **Acceptance:**
  - [ ] Unseen cards are counted separately.
  - [ ] Cards under `MIN_USEFUL_REPS` are excluded from the share and counted in confidence.
  - [ ] The screen states the date and the scope.
  - [ ] Changing the date recomputes and does not show a stale number.
  - [ ] A fixed-input test pins the prediction.
- **Test plan:** a fixed-input prediction test; an unseen-card test; a date-change test; a target-override test.
- **Sources:** our design; the model constants and `isSeen` are read directly.
- **Baseline:** `[~]` the readiness model, forecast and report exist as pure functions; there is no pinned prediction test.
- **Arabic and RTL:** The readiness screen mirrors; the percentage uses the reader's locale, and the date uses the reader's calendar format.

### RDY-002 The forecast shows the curve, not just one number

- **Parent / sub-features:** RDY-001. Children RDY-002.1 (simulation), RDY-002.2 (assumptions), RDY-002.3 (what-if).
- **What it does:** The forecast shows predicted recall across the days before the exam, and states the assumption behind it (that the learner reviews what is due), so a single number is not mistaken for a guarantee.
- **Rules and edge cases:**
  - 1. The curve comes from `simulationKit` reviewing each card on its due date up to the target date, so it reflects the scheduler rather than a straight line.
  - 2. The stated assumption is that due reviews are done; a second curve shows recall if nothing more is reviewed, and the two are labeled.
  - 3. A what-if control changes the daily review budget and redraws the curve, and the number of reviews implied is shown.
  - 4. A card whose due date is after the exam is not simulated as reviewed, because the learner will not see it.
  - 5. A learner with a very large backlog gets a curve that shows the drop, not a smoothed line that hides it.
  - 6. The forecast never claims certainty; the confidence label (RDY-004) sits next to the curve.
  - 7. A simulation is bounded in work, and a deck too large to simulate in the time allowed falls back to the analytic per-card calculation with the fallback stated.
  - 8. The curve's x axis is days to the exam and its y axis is predicted recall, both labeled, and the target recall is drawn as a line.
  - 9. A change to the exam date or the budget is applied without a full reload, and the previous curve is not left on screen.
  - 10. A test runs the simulation on a small fixed set and asserts the curve's endpoints and its monotonicity where it should be monotonic.
- **Data:** none new.
- **API and events:** `GET /api/readiness/forecast` (`new`). Events `readiness.forecast.viewed`.
- **UI:** the forecast chart with the two curves, the target line and the what-if control.
- **Repo placement:** `packages/core/src/readiness/forecast.ts` (exists), chart component (`new`), tests (`new`).
- **Dependencies:** RDY-001, RDY-003, RDY-004.
- **Acceptance:**
  - [ ] Two curves are shown and labeled by assumption.
  - [ ] A card due after the exam is not simulated as reviewed.
  - [ ] A large deck falls back with the fallback stated.
  - [ ] Both axes are labeled and the target line is drawn.
  - [ ] A fixed-set test pins the endpoints.
- **Test plan:** a two-curve test; a due-after-exam test; a fallback test; an axis and label test.
- **Sources:** our design; the simulation kit and `recallAt` are read directly.
- **Baseline:** `[~]` the simulation functions exist; there is no chart and no two-curve comparison.
- **Arabic and RTL:** The chart mirrors its axis direction where the reader expects it, keeps numbers in the reader's locale, and labels in the reader's language.

### RDY-003 The review budget is a plan the learner can follow

- **Parent / sub-features:** RDY-001. Children RDY-003.1 (budget), RDY-003.2 (needed), RDY-003.3 (unreachable).
- **What it does:** Given a daily budget, `planBudget` says which reviews to do to gain the most recall, and `reviewsNeededFor` says whether a target is reachable at all before the exam.
- **Rules and edge cases:**
  - 1. The plan is ordered by gain, using `ReviewGain` from `gap.ts`, so the highest-value reviews come first.
  - 2. The screen shows the plan as a count per day, not a list of card ids, unless the learner asks for the list.
  - 3. `reviewsNeededFor` returning null is shown as "not reachable with the current cards" with the reason, not as a zero or an error.
  - 4. An unreachable target suggests the two honest options: add cards or move the target, and never suggests lowering the target silently.
  - 5. The budget is the learner's stated daily time converted to a review count by a stated rate, and the rate is `proposal`.
  - 6. A budget larger than the backlog is capped at the backlog, and the screen says the backlog is the limit.
  - 7. A budget of zero is refused with a message, because it cannot produce a plan.
  - 8. The plan is recomputed when the learner's history changes, and the screen states when it was last computed.
  - 9. A plan that would push a card past its due date by more than a stated gap warns, because a late review costs more than it gains.
  - 10. A test pins the plan for a fixed set of gains and a fixed budget.
- **Data:** none new.
- **API and events:** `GET /api/readiness/budget` (`new`). Events `readiness.budget.planned`.
- **UI:** the budget screen with the daily count and the reachability answer.
- **Repo placement:** `packages/core/src/readiness/gap.ts` (exists), tests (`new`).
- **Dependencies:** RDY-001, RDY-002, SCH-001 (the scheduler).
- **Acceptance:**
  - [ ] The plan is ordered by gain.
  - [ ] An unreachable target is stated as unreachable with the two options.
  - [ ] A budget over the backlog is capped and said so.
  - [ ] A zero budget is refused.
  - [ ] A fixed set and budget produce a pinned plan.
- **Test plan:** a fixed-gain plan test; an unreachable test; a cap test; a zero-budget test.
- **Sources:** our design; `planBudget` and `reviewsNeededFor` are read directly.
- **Baseline:** `[~]` the functions exist; the screen and the reachability wording do not.
- **Arabic and RTL:** The screen mirrors; counts use the reader's digits.

### RDY-004 A confidence label, and what it takes to raise it

- **Parent / sub-features:** RDY-001. Children RDY-004.1 (levels), RDY-004.2 (inputs), RDY-004.3 (raising).
- **What it does:** Every readiness number carries a confidence level from `assessConfidence` (insufficient, low, moderate, good), the screen says what drives it, and it says what would raise it.
- **Rules and edge cases:**
  - 1. The four levels are the model's own, and the UI uses those names rather than inventing a colour scale with no meaning.
  - 2. The inputs are stated in words: how many cards are seen, how many have at least `MIN_USEFUL_REPS` reviews, and how recent the reviews are.
  - 3. `insufficient` is shown instead of a number when there is not enough history, because a number with no history is a guess dressed as a measurement.
  - 4. The screen names the smallest useful action to raise the level, for example reviewing the unseen cards in a deck.
  - 5. The label never contradicts the number: a high number with a low label is shown as a low-confidence estimate, not as a strong result.
  - 6. A mock exam result (XPR-004) raises confidence through the extra evidence, and the screen says so when a mock was taken.
  - 7. The confidence calculation is pure and takes its inputs, so a test can pin each level at its boundary.
  - 8. A learner who has not studied a deck at all sees `insufficient` and the reason, not a zero percent.
  - 9. The label is stored with any snapshot the app keeps, so a later comparison does not re-label old numbers with today's rules.
  - 10. A test asserts each of the four levels at its boundary and the wording for each.
- **Data:** none new; snapshots keep the label (`new` if snapshots are stored).
- **API and events:** part of the readiness routes. Events none.
- **UI:** the confidence chip next to the number and the explanation panel.
- **Repo placement:** `packages/core/src/readiness/aggregate.ts` (exists, `assessConfidence`), tests (`new`).
- **Dependencies:** RDY-001, XPR-004, MIG-001.
- **Acceptance:**
  - [ ] The four level names match the model.
  - [ ] `insufficient` replaces the number rather than accompanying a zero.
  - [ ] The panel names the smallest action that raises the level.
  - [ ] A mock exam raises the level and the screen says so.
  - [ ] Each level is pinned at its boundary by a test.
- **Test plan:** a boundary test per level; an insufficient-state test; a mock-exam test; a wording test.
- **Sources:** our design; `assessConfidence` and its level type are read directly.
- **Baseline:** `[~]` `assessConfidence` exists; nothing on screen uses it.
- **Arabic and RTL:** The chip and panel mirror; level names are translated and the stored value stays the English key.

### STA-001 Study stats count what happened, and say what they do not count

- **Parent / sub-features:** root of 10.12 stats. Children STA-002 (streaks).
- **What it does:** The stats screen reports reviews done, time spent, cards added, accuracy and streak from the learner's own records, and states which events are not counted.
- **Rules and edge cases:**
  - 1. Reviews come from `revlog` rows, one per review, and the count is of rows, not of cards, so a card reviewed twice counts twice.
  - 2. Accuracy is derived from the rating, with `isConfidentWrong`-style distinctions stated, so a "confident but wrong" answer is not counted as correct (SES-002).
  - 3. Time spent is summed from recorded durations where they exist and is stated as an estimate where they do not; a review with no duration is excluded rather than counted as zero.
  - 4. Cards added come from the cards table by creation date, and an imported card is marked as imported so a bulk import does not look like a study streak.
  - 5. A mock exam attempt is counted as a separate activity and is not mixed into review counts.
  - 6. The screen states the period and the timezone used for day boundaries.
  - 7. A day with no reviews is a zero day in the chart, not a gap, so a break is visible.
  - 8. A stat that cannot be computed for a learner (no durations recorded) is shown as unavailable with the reason.
  - 9. The numbers are read-only and never edited by hand; a correction is a data fix recorded under USE-005's correction rule for our own counters.
  - 10. A test computes each stat from a fixed `revlog` fixture and asserts the number.
- **Data:** reads `revlog`, `cards`, `exam_dates`; no new table.
- **API and events:** `GET /api/stats` (`new`). Events none.
- **UI:** the stats screen with the period selector.
- **Repo placement:** core `packages/core/src/stats/` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** SES-002, SES-003, STA-002.
- **Acceptance:**
  - [ ] A review count counts rows, not cards.
  - [ ] A confident-wrong answer is not counted as correct.
  - [ ] A missing duration is excluded and the estimate is labeled.
  - [ ] Imported cards do not create a streak.
  - [ ] A zero day appears as zero.
  - [ ] Each stat is pinned from a fixed fixture.
- **Test plan:** a fixture-based stat test per metric; a timezone boundary test; an unavailable-stat test.
- **Sources:** our design; `revlog` and its columns are the source of every number.
- **Baseline:** `[ ]` no stats screen exists, though the data to compute it does.
- **Arabic and RTL:** The stats screen mirrors; dates use the reader's locale and the period selector names the timezone.

### STA-002 A streak is a day boundary rule, stated and testable

- **Parent / sub-features:** STA-001. Children STA-002.1 (day), STA-002.2 (break), STA-002.3 (freeze).
- **What it does:** A streak counts consecutive days with at least one review, using a stated day boundary and the learner's timezone, and a break resets it visibly rather than quietly.
- **Rules and edge cases:**
  - 1. The day boundary is midnight in the learner's own timezone, and the screen states it.
  - 2. A review at 00:05 local counts for the new day, and a test pins the boundary case.
  - 3. A streak is computed from `revlog` timestamps at read time, not stored as a counter that can drift.
  - 4. A missed day breaks the streak and the screen shows the previous best so the loss is visible rather than erased.
  - 5. A learner who travels and changes timezone is not penalized twice for the same calendar day, and the rule for that case is stated.
  - 6. An imported history does not extend a streak, because the import date is not a review date (STA-001 rule 4).
  - 7. A freeze or repair is not offered in the first release; if it is added later it must be recorded as a distinct event so the streak stays honest.
  - 8. The streak is a display value and never changes scheduling, XP or mastery.
  - 9. A learner with no reviews has no streak and the screen says "no reviews yet" rather than zero days.
  - 10. A test covers a boundary review, a missed day, a timezone change and an imported history.
- **Data:** none new; computed from `revlog`.
- **API and events:** part of `GET /api/stats`. Events none.
- **UI:** the streak card with the previous best.
- **Repo placement:** core `packages/core/src/stats/streak.ts` (`new`), tests (`new`).
- **Dependencies:** STA-001.
- **Acceptance:**
  - [ ] The day boundary is midnight local and is stated.
  - [ ] A review at 00:05 counts for the new day.
  - [ ] A missed day breaks the streak and the best is kept.
  - [ ] An imported history does not extend a streak.
  - [ ] No reviews shows "no reviews yet".
- **Test plan:** a boundary test; a missed-day test; a timezone-change test; an import test.
- **Sources:** our design.
- **Baseline:** `[ ]` no streak exists.
- **Arabic and RTL:** The card mirrors; the date uses the reader's locale and the day boundary is named in the reader's language.
