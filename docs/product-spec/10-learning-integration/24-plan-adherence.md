# 10.24 Plan adherence and catching up

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what the app says and does when the learner falls behind a plan: a missed day, a backlog, and the honest number that describes it. The prep planner is `07-exam-prep-and-mock-exams.md` (XPR-002, XPR-003); daily limits and queue order are `02-scheduling-comparison.md` (SCH-006); the energy budget is `04-review-session-and-card-state.md` (SES-002); the planner's own countdown is `../19-study-planning/03-exam-countdown-and-coverage-pace.md` (PLN-120).

Read in the tree before writing:

- `packages/core/src/exam-prep/model.ts` states the planner's bounds: `PREP_DEFAULTS` carries `perDay` 30, `maxPerDay` 500, `maxCards` 4000, `maxCardsCeiling` 8000 and `maxHorizonDays` 366, and `PREP_ASSUMPTIONS` is a fixed list of seven stated lines. A catch-up feature must not exceed those bounds.
- `packages/core/src/readiness/` exposes `planBudget` and `reviewsNeededFor`, which are what a catch-up estimate has to use instead of a second model.
- `revlog` records every review with its time, which is the only evidence of what the learner actually did; nothing in the tree records a planned-versus-done comparison.
- `packages/core/src/focus-timer/index.ts` and the session builder (`04-review-session-and-card-state.md`) are where a day's work actually happens, so adherence is measured from sessions, not from a separate checklist.

### ADH-001 A missed day is shown as missed, and the plan re-plans from today

- **Parent / sub-features:** root of 10.24. Children ADH-002 (the number), ADH-003 (catching up).
- **What it does:** When a planned day passes with less work done than planned, the app says so plainly and rebuilds the remaining plan from today, rather than pretending the missed work happened or hiding it.
- **Rules and edge cases:**
  - 1. Adherence is computed per planned day as reviews done against reviews planned, from `revlog` and the plan's own day rows.
  - 2. A missed day is marked missed and stays in the plan's history; it is never rewritten to look done, and a day with no reviews at all is marked missed rather than blank.
  - 3. Re-planning starts from today and respects the planner's own bounds (`perDay`, `maxPerDay`, `maxCards`), so a catch-up cannot demand more per day than the planner allows.
  - 4. Re-planning states what changed: days remaining, the new per-day figure, and whether the target recall at the exam date is still reachable under the assumptions (XPR-003).
  - 5. A learner who missed several days sees the same statement, not a growing pile of warnings; the plan has one current state, not a queue of scoldings.
  - 6. Re-planning happens when the learner opens the plan, not by a background job that changes numbers they are not looking at.
  - 7. A plan for a past exam is not re-planned; it is closed and its adherence kept for the record.
  - 8. A test skips two planned days and asserts both are marked missed and the remaining plan is rebuilt from today within the bounds.
  - 9. A test asserts a day with zero reviews is marked missed, not blank.
  - 10. A test asserts a past exam's plan is closed and not re-planned.
- **Data:** plan day rows with a done count (`new`), computed from `revlog`.
- **API and events:** `GET /api/plans/:id/adherence`, `POST /api/plans/:id/replan` (`new`). Events `plan.replanned`.
- **UI:** the plan screen's missed-day marks and the re-plan statement.
- **Repo placement:** core `packages/core/src/plans/adherence.ts` (`new`), tests (`new`).
- **Dependencies:** XPR-002, XPR-003, PLN-120, SCH-006.
- **Acceptance:**
  - [ ] Adherence comes from `revlog` against the plan's day rows.
  - [ ] A missed day is marked missed and never rewritten.
  - [ ] Re-planning respects the planner's own bounds.
  - [ ] Re-planning states days remaining, new per-day figure and reachability.
  - [ ] One current state, not a stack of warnings.
- **Test plan:** a two-day-miss test; a zero-review-day test; a bounds test; a closed-plan test.
- **Sources:** our design; the bounds and assumptions are read from `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[ ]` no adherence record exists.
- **Arabic and RTL:** The statement is translated and mirrors; day rows use the locale's date format.

### ADH-002 The adherence number states its own definition

- **Parent / sub-features:** ADH-001. Children ADH-002.1 (definition), ADH-002.2 (what it is not).
- **What it does:** The screen shows one adherence figure with the definition it uses in the same view, and the figure never stands in for a streak or a grade.
- **Rules and edge cases:**
  - 1. The definition is stated in one line: the share of planned reviews completed over the stated window, counting only days the plan covered.
  - 2. The window is stated (the last stated number of days, or the whole plan), and changing the window changes the figure visibly rather than silently.
  - 3. The figure is not a streak and is never presented as one; a streak counts days touched, adherence counts work done, and the screen keeps them apart.
  - 4. Days the plan did not cover, such as before the plan started, are excluded and the exclusion is stated.
  - 5. A plan with fewer than the stated minimum of covered days shows no figure and says there is not enough yet, rather than showing a misleading 0 or 100.
  - 6. The figure is rounded to a stated precision and is never shown with more precision than the underlying counts support.
  - 7. A test asserts the figure matches a hand-computed value on a small fixture, including a partially done day.
  - 8. A test asserts a plan with too few covered days shows no figure.
  - 9. A test asserts the streak and the adherence figure can disagree and both are shown.
- **Data:** computed from `revlog` and plan day rows; nothing stored.
- **API and events:** part of `GET /api/plans/:id/adherence` (`new`).
- **UI:** the figure with its definition line and window selector.
- **Repo placement:** core `packages/core/src/plans/adherence.ts` (`new`), tests (`new`).
- **Dependencies:** ADH-001, STA-001.
- **Acceptance:**
  - [ ] The definition is shown with the figure.
  - [ ] The window is stated and changing it changes the figure visibly.
  - [ ] Adherence and streaks are kept apart.
  - [ ] Uncovered days are excluded and the exclusion is stated.
  - [ ] Too few covered days shows no figure.
- **Test plan:** a hand-computed fixture test; a window-change test; a too-few-days test; a streak-disagreement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no figure exists.
- **Arabic and RTL:** The figure uses the locale's numerals and percent format; the definition line is translated.

### ADH-003 Catching up is bounded and can be refused

- **Parent / sub-features:** ADH-001. Children ADH-003.1 (the bound), ADH-003.2 (the refusal).
- **What it does:** The app offers to catch up a backlog only up to a stated daily increase, and when the backlog cannot be absorbed before the exam it says so instead of quietly raising the daily demand.
- **Rules and edge cases:**
  - 1. The catch-up offer raises the daily figure by at most a stated multiple of the learner's own recent average, and the multiple is stated on the screen.
  - 2. The raised figure never exceeds the planner's `maxPerDay`; when the backlog would need more, the app says the target is not reachable in the days left rather than presenting an impossible plan.
  - 3. The app offers the honest alternatives in that case: drop the target recall, extend the horizon, or cut scope to the cards that move readiness most (`reviewsNeededFor`), each stated as what it costs.
  - 4. Catching up is never automatic: it is an offer the learner accepts, and the accepted figure is recorded on the plan so the next re-plan does not silently keep it.
  - 5. A learner who accepts a catch-up and then misses again is not offered a larger increase the next day without the unreachability statement first.
  - 6. The offer shows the estimated minutes from the session model (SES-002) rather than only a card count, because a card count hides how long the day will take.
  - 7. A test builds a backlog that exceeds the multiple and asserts the unreachability statement and the three alternatives.
  - 8. A test accepts a catch-up and asserts the figure is recorded and not silently raised again.
  - 9. A test asserts the offered figure never exceeds `maxPerDay`.
- **Data:** the accepted catch-up figure on the plan row (`new`).
- **API and events:** `POST /api/plans/:id/catch-up` (`new`). Events `plan.catch_up.accepted`, `plan.unreachable`.
- **UI:** the catch-up offer with the minutes estimate and the alternatives.
- **Repo placement:** core `packages/core/src/plans/catch-up.ts` (`new`), tests (`new`).
- **Dependencies:** ADH-001, XPR-002, SES-002, SCH-006.
- **Acceptance:**
  - [ ] The daily increase is bounded by a stated multiple and by `maxPerDay`.
  - [ ] An unreachable backlog produces a statement, not an impossible plan.
  - [ ] Three alternatives are offered with their costs.
  - [ ] Catch-up is accepted, never automatic, and the figure is recorded.
  - [ ] The offer shows estimated minutes.
- **Test plan:** a bound test; an unreachable test; an accepted-figure test; a repeat-miss test.
- **Sources:** our design; `planBudget` and `reviewsNeededFor` are the existing estimates used here.
- **Baseline:** `[ ]` no catch-up path exists.
- **Arabic and RTL:** The offer is translated and mirrors; minutes use the locale's numerals.
