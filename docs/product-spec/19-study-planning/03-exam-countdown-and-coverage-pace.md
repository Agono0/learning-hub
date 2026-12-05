# 19.3 Exam countdown, coverage pace and readiness-gated review planning

**Status:** reachable - `apps/web/app/exam-sim/page.tsx` exists and the import graph reaches it; `packages/core/tests/exam-prep-drift.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..114. Every constant quoted as a repo value was read in the tree; every other number is marked `proposal`. Research is cited per entry from `../research/` and nothing was fetched for this file.

### PLN-120 Exam countdown anchors

- **Parent / sub-features:** area 19 planning. Children PLN-121 (coverage pace), PLN-127 (after the exam). Related PLN-103.
- **What it does:** An exam is one row with a title, an optional course and a date. The planner, the exam-prep planner and the countdown card all read that row. One course may have several exams, and an exam may have no course at all, for a national exam that is not taught inside the app.
- **Rules and edge cases:**
  - 1. `exam_dates.date` is an ISO date with no time of day. A start time, when the user gives one, goes in a separate field and never inside the date string.
  - 2. An exam stops driving planning on the day after it, compared by the local day key, not by UTC midnight.
  - 3. Two exams for the same course are two rows. The nearest future row is the one the planner weights.
  - 4. Deleting an exam keeps the plan already generated, and the plan header says the exam was removed instead of silently dropping the blocks.
  - 5. A course-less exam appears in the countdown list and produces study blocks with no course weight.
  - 6. Editing the date recomputes the countdown and offers to regenerate the plan. It never rewrites blocks without the offer.
  - 7. An exam imported from a calendar is a read-only row carrying its source. A local edit writes an override row and leaves the import intact.
  - 8. The countdown shows days, not hours, until the day of the exam, when it switches to a single word for today.
- **Data:** `exam_dates` exists today: id, courseId, title, date, createdAt (`packages/db/src/schema.ts:490`). Proposal: add `startsAt`, `timeZone`, `source`, `notes`; migration 040 or later in `packages/db/src/migrations/` (`new`).
- **API and events:** the exam-prep handler exists at `apps/web/src/server/handlers/exam-prep/route.ts`. Proposal: `GET/POST/PATCH/DELETE /api/exam-dates`. Events: exam.created, exam.date-changed, exam.passed.
- **UI:** countdown list on `apps/web/app/planner/page.tsx` (the page already shows exam dates in its live feed), exam editor on the course page, exam-prep page `apps/web/app/exam-prep` (exists).
- **Repo placement:** core `packages/core/src/exam-prep/model.ts` for the row shape, handlers `apps/web/src/server/handlers/exam-prep/route.ts` (exists), db repo for exams (`unknown`: confirm whether a dedicated repo file exists in `packages/db/src/repos/`).
- **Dependencies:** CAL-004 day boundary, PLN-103 deadlines, PLN-121.
- **Acceptance:**
  - [ ] An exam dated yesterday does not appear in the planner weighting and is listed as past.
  - [ ] A course with two future exams weights only the nearer one.
  - [ ] Deleting an exam leaves the generated plan and states that the exam is gone.
  - [ ] Editing a calendar-imported exam creates an override and leaves the imported row unchanged.
  - [ ] The countdown shows a whole number of days and the word for today on the day.
- **Test plan:** unit tests over the day-key comparison and the nearest-exam selection; handler tests for create, edit and delete; UI test for the three countdown states; manual script with a course-less exam.
- **Sources:** our design; repo verified. No competitor behavior is claimed here.
- **Baseline:** `[~]` the table and a planner feed exist (`schema.ts:490`, `apps/web/app/planner/page.tsx`); no start time, source or override field.
- **Arabic and RTL:** The countdown uses the user's numerals and, when the user chose it, a Hijri display with the Gregorian date in the tooltip. The word for today is translated, never an English fallback.

### PLN-121 Syllabus coverage pace against the exam date

- **Parent / sub-features:** PLN-120. Children PLN-122 (readiness gate), PLN-126 (capacity).
- **What it does:** The planner compares the lessons left in a course with the weeks left before the exam and states a pace: how many lessons or minutes per week are needed. When the pace is above the user's available time, it says by how much instead of quietly producing an impossible plan.
- **Rules and edge cases:**
  - 1. Remaining work is the sum of `lessons.estMinutes` for lessons without `completedAt` inside the exam's course.
  - 2. Pace is remaining minutes divided by the number of study days left, using the user's study days and rest day, not a flat seven.
  - 3. A deficit is shown as a number of minutes per study day and as a percentage over capacity.
  - 4. Lessons with no estimate use the course median, and the pace line says how many lessons were estimated that way.
  - 5. The pace recalculates when a lesson completes or an estimate changes; the last computed pace is kept for comparison so the user sees movement.
  - 6. A course already past its last lesson shows no pace and states that only review remains.
  - 7. An exam further away than the horizon limit of the prep planner is refused by that planner and still gets a pace line, because pace does not need a day-by-day plan.
- **Data:** reads `courses.estHours` (`packages/db/src/schema.ts:365`), `lessons.estMinutes` and `lessons.completedAt`. No new table; a cached pace per course and exam (`proposal`) lives in the plan response, not in storage.
- **API and events:** `GET /api/study-plan/pace?courseId=&examId=` (`new`), or an added field on the existing study-plan route `apps/web/src/server/handlers/study-plan/route.ts`.
- **UI:** a pace line under the countdown with three states: on pace, behind by N minutes per day, no time left. The line links to the course tree.
- **Repo placement:** pure function `packages/core/src/exam-prep/pace.ts` (`new`), reused by `packages/core/src/study-plan.ts` (exists, `buildStudyPlan`), route `apps/web/src/server/handlers/study-plan/route.ts` (exists).
- **Dependencies:** PLN-120, PLN-130 daily target, LMS-020 course model.
- **Acceptance:**
  - [ ] A course with 600 minutes left and 5 study days gives 120 minutes per day.
  - [ ] A deficit above capacity is reported as a number and a percentage, not as a warning with no figure.
  - [ ] Lessons without estimates are counted and the count is shown.
  - [ ] Completing a lesson lowers the pace line on the next read.
- **Test plan:** table tests with fixed day keys and study-day sets; one fixture with missing estimates; UI snapshot of the three states.
- **Sources:** our design. The repo already spreads minutes by spacing and gives a near-exam course a doubled weight in `packages/core/src/study-plan.ts` (verified); the pace line is new and is not a copy of any vendor figure.
- **Baseline:** `[ ]` no pace computation; `buildStudyPlan` distributes minutes per week only.
- **Arabic and RTL:** The line reads right to left and keeps the number before its unit as Arabic does for minutes. Percentages use the locale percent sign position.

### PLN-122 Readiness-gated review planning for an exam

- **Parent / sub-features:** PLN-120. Children PLN-123 (mock exams), PLN-124 (cram). Related to the readiness model in area 10.
- **What it does:** From the learner's real card state, the planner builds a day-by-day review schedule that ends on the exam date and shows the expected recall on exam day. It is an estimate under stated assumptions, and the screen says so.
- **Rules and edge cases:**
  - 1. The plan runs from today to the day before the exam, one entry per day, with rest weekdays skipped.
  - 2. Default per day is 30 reviews, and the request may not exceed 500 per day (`PREP_DEFAULTS.maxPerDay`, `packages/core/src/exam-prep/model.ts`).
  - 3. A card enters a day only when that review lifts exam-day recall by at least the minimum gain, default 0.01.
  - 4. One card appears at most three times in the whole plan by default, and the caller may raise it to 10.
  - 5. A horizon longer than 366 days is refused rather than shortened, because a plan that stops early would not describe exam day.
  - 6. The work is bounded: at most 4000 cards by default, 8000 at the ceiling, and a cards times days ceiling that keeps one request under about 3.5 seconds of CPU.
  - 7. Suspended cards never enter the plan. Unseen cards are counted and reported separately, because a review cannot lift recall for a card never seen.
  - 8. When the plan is capacity bound, the response says so and names the card count that was considered.
  - 9. An exam in the past or today returns no plan instead of an empty schedule.
  - 10. The plan writes nothing. It does not move due dates and does not create reviews.
- **Data:** none new. Reads card state through the readiness model (`packages/core/src/readiness/model.ts`, `ReadinessCard`).
- **API and events:** `apps/web/src/server/handlers/exam-prep/route.ts` (exists) returns `PrepPlan`; proposal to add `capacityBound` and `truncated` flags to the response schema if they are not already returned.
- **UI:** exam-prep page with the day list, a recall curve, rest-day toggles, per-day limit, and a footer that repeats the assumptions from `PREP_ASSUMPTIONS`.
- **Repo placement:** `packages/core/src/exam-prep/plan.ts` (`planExamPrep`, exists), `packages/core/src/exam-prep/model.ts` (`PREP_DEFAULTS`, exists), tests `packages/core/tests/exam-prep.test.ts` (`unknown`: confirm the test file name).
- **Dependencies:** PLN-120, PLN-126, readiness model in area 10.
- **Acceptance:**
  - [ ] A 30-day exam with 10 seen cards and a per-day limit of 30 plans at most 30 reviews a day.
  - [ ] A horizon of 400 days is refused with a message naming the 366-day limit.
  - [ ] Suspended cards are absent from every day.
  - [ ] The response marks a plan whose card set was cut at the ceiling.
  - [ ] Running the plan twice with the same inputs returns the same schedule.
- **Test plan:** unit tests over a fixed card fixture for gain filtering, per-card cap and determinism; handler test for the refusal path; manual check that no review rows are written.
- **Sources:** our design, verified in the repo. The greedy gain-per-review heuristic is our own and is described as a heuristic in the module comment.
- **Baseline:** `[x]` the planner, its defaults and the horizon refusal exist in `packages/core/src/exam-prep/`.
- **Arabic and RTL:** Day rows use the user's date format and numerals. The recall curve is mirrored so the exam day sits on the left in RTL, and its axis labels are translated.

### PLN-123 Mock exam schedule

- **Parent / sub-features:** PLN-122. Children PLN-124 (cram), PLN-127 (after the exam).
- **What it does:** The planner proposes mock exams: full-length papers in the final weeks and short sections earlier, spaced so two mocks never fall on the same day and none falls in the last two days before the real exam.
- **Rules and edge cases:**
  - 1. A full mock is placed only when the learner's mean exam-day recall for the course is at or above a threshold the user can see and change (`proposal`, default 0.7).
  - 2. Section mocks are allowed earlier and are capped at 30 minutes each (`proposal`).
  - 3. The last full mock is at least two days before the exam (`proposal`), so a poor result can still change the plan.
  - 4. Two mocks for the same course are at least three days apart (`proposal`).
  - 5. A mock is a task plus an exam-sim session, not a new object type: it appears in the task list and can be moved like any task.
  - 6. Moving a mock keeps the spacing rules and shows a warning when the move breaks one, without blocking the move.
  - 7. A mock that the learner starts but abandons is recorded as abandoned and does not count toward spacing.
- **Data:** reuses tasks and `courseExamAttempts` (`packages/db/src/schema.ts:551`). New fields on the attempt (`proposal`): `kind` of full or section, `abandonedAt`.
- **API and events:** `POST /api/exam-prep/mocks/plan` (`new`) returns proposed tasks; `POST /api/tasks` creates them. Events: mock.planned, mock.abandoned.
- **UI:** mock rows in the planner with a badge, and the exam-sim page `apps/web/app/exam-sim/page.tsx` (exists) for taking one.
- **Repo placement:** `packages/core/src/exam-prep/mocks.ts` (`new`), page `apps/web/app/exam-sim/page.tsx` (exists), route `apps/web/src/server/handlers/exam-prep/route.ts` (exists).
- **Dependencies:** PLN-122, PLN-127, area 10 exam simulation.
- **Acceptance:**
  - [ ] No full mock is proposed within two days of the exam.
  - [ ] Two mocks of one course are at least three days apart.
  - [ ] A full mock is not proposed below the recall threshold.
  - [ ] An abandoned mock does not block the next proposal.
- **Test plan:** table tests over candidate dates; UI test for the move warning; manual run of one full and one section mock.
- **Sources:** our design. Brilliant-style spaced assessment is a comparison only, see `../research/brilliant-inventory-01-assessment.md` (official pages, nothing tested).
- **Baseline:** `[ ]` no mock scheduling. `courseExamAttempts` stores attempts after the fact.
- **Arabic and RTL:** Mock badges and counts use locale digits; the schedule list keeps day order per the user's week start.

### PLN-124 Cram mode with stated limits

- **Parent / sub-features:** PLN-122.
- **What it does:** In the last days before an exam the user can switch the plan to cram mode, which triages by expected gain per minute instead of by due date, and states what cramming cannot do.
- **Rules and edge cases:**
  - 1. Cram mode is offered only inside a window the user sets (`proposal`, default 3 days) and is never on by default.
  - 2. Ranking is gain on exam-day recall divided by the card's median answer time, so a fast card with a small gain can outrank a slow card with a larger one.
  - 3. Cards without timing data use the overall median, and the screen says the ranking is partly estimated.
  - 4. The plan keeps the per-day review ceiling from PLN-122 and never raises it in cram mode.
  - 5. The screen shows one honest line about the limits of cramming, with no promise of a grade.
  - 6. Leaving cram mode restores the normal plan and keeps the reviews already done.
  - 7. Cram mode never hides the readiness estimate, so the user can see the plan is not a guarantee.
- **Data:** a per-plan `mode` field (`proposal`) and the timing estimate source already available in `packages/core/src/retention-planner/model.ts` (`TimingSource`).
- **API and events:** `POST /api/exam-prep/plan` with `mode: 'cram'` (`new` field on the existing route).
- **UI:** a switch on the exam-prep page with the window, and the honest line placed under the plan, not in a tooltip.
- **Repo placement:** `packages/core/src/exam-prep/cram.ts` (`new`), reusing `planExamPrep` from `packages/core/src/exam-prep/plan.ts`.
- **Dependencies:** PLN-122, timing estimates from area 10.
- **Acceptance:**
  - [ ] Cram mode is not available outside its window without the user changing the window.
  - [ ] Ranking changes when a card's median answer time changes.
  - [ ] The per-day ceiling is unchanged in cram mode.
  - [ ] Turning cram off keeps completed reviews.
- **Test plan:** unit tests on ranking with a fixture of two cards; UI test for the switch and the window; manual run.
- **Sources:** our design. The gain-per-review idea is the same heuristic as `planExamPrep`, extended with time.
- **Baseline:** `[ ]` not present.
- **Arabic and RTL:** The honest line is a translated sentence, not a concatenation, so word order stays correct in Arabic.

### PLN-125 Plan drift and regeneration

- **Parent / sub-features:** PLN-122. Related PLN-121.
- **What it does:** A plan made yesterday is out of date as soon as cards are added or the learner misses a day. The app detects drift and offers a re-plan that names what changed.
- **Rules and edge cases:**
  - 1. Drift is measured on the inputs that matter: seen card count, mean exam-day recall, days left and the per-day limit.
  - 2. A drift above a threshold (`proposal`, 5 percent change in mean recall or any day lost) marks the plan stale.
  - 3. A stale plan keeps working. Nothing is regenerated without the user accepting the offer.
  - 4. The offer states the change in plain numbers: cards considered, mean recall before and after, days left.
  - 5. A regenerated plan is stored as a new version with a timestamp, and the previous version stays readable for comparison.
  - 6. Only the last three versions are kept (`proposal`), and older ones are dropped with a note.
  - 7. A plan generated for a deleted exam is marked orphaned and is never offered for regeneration.
- **Data:** `prep_plan_versions` (`new`): id, examId, createdAt, mode, inputsHash, plan JSON. Migration 040 or later.
- **API and events:** `GET /api/exam-prep/plan/drift`, `POST /api/exam-prep/plan/regenerate`. Events: plan.stale, plan.regenerated.
- **UI:** a stale banner on the exam-prep page with the numbers and two actions, regenerate or keep.
- **Repo placement:** `packages/core/src/exam-prep/drift.ts` (`new`), handler `apps/web/src/server/handlers/exam-prep/route.ts` (exists).
- **Dependencies:** PLN-122, PLN-120.
- **Acceptance:**
  - [ ] Losing a day marks the plan stale and the banner shows the day count.
  - [ ] Regeneration stores a new version and the old one is still readable.
  - [ ] A plan for a deleted exam is not offered for regeneration.
  - [ ] Keeping a stale plan leaves the plan bytes unchanged.
- **Test plan:** unit tests on the drift calculation; handler test for version retention; UI test for the banner.
- **Sources:** our design.
- **Baseline:** `[ ]` no versions, no drift check.
- **Arabic and RTL:** The banner's numbers use locale digits and the sentence is a full translated string with placeholders.

### PLN-126 Study capacity and per-day ceilings

- **Parent / sub-features:** PLN-121, PLN-122.
- **What it does:** One place states how much the learner can do in a day: study hours, the rest day, the per-day review ceiling and the plan's own work ceiling. Every planner reads the same numbers, so two screens never promise different amounts.
- **Rules and edge cases:**
  - 1. Capacity per weekday is a start and end time, or unavailable. The default is a product decision and is marked as such in settings.
  - 2. Minutes are computed per local day with the user's time zone, never from a fixed offset.
  - 3. The per-day review ceiling for exam prep is separate from the study-hours capacity, because review time and lesson time are different budgets.
  - 4. A plan that hits the work ceiling (cards times days) is reported as capacity bound, not as complete.
  - 5. Changing capacity changes the pace line (PLN-121) and never edits existing blocks.
  - 6. A day with zero capacity is allowed and produces no placement, with a message naming the day.
  - 7. Capacity is per user, not per device, and syncs with the rest of the settings.
- **Data:** `study_hours` per weekday and `review_ceiling` in settings (`proposal`); no new table beyond a settings row.
- **API and events:** `GET/PUT /api/settings/capacity` (`new`). Event: capacity.changed.
- **UI:** a capacity panel in planner settings and a one-line summary on the planner page.
- **Repo placement:** `packages/core/src/planner/capacity.ts` (`new`), settings page `apps/web/app/settings` (exists).
- **Dependencies:** CAL-001 week start, CAL-004 day boundary, PLN-130.
- **Acceptance:**
  - [ ] A weekday marked unavailable yields no blocks and a message.
  - [ ] Capacity minutes across a daylight saving change stay correct for a zone with DST.
  - [ ] The per-day review ceiling and the study-hour budget are stored and read separately.
  - [ ] A capacity change updates the pace line without touching blocks.
- **Test plan:** unit tests with a DST fixture; handler round trip; UI test for the panel.
- **Sources:** our design. Sunsama's planning rules are a comparison only, see `../research/sunsama-inventory-01-planning.md` (official help, nothing tested).
- **Baseline:** `[ ]` no capacity model. `buildStudyPlan` takes a weekly minute total as an argument and stores nothing.
- **Arabic and RTL:** Times follow the user's 12 or 24 hour choice and numerals; the week strip mirrors and starts on the user's first day.

### PLN-127 After the exam: archive, debrief and carry-over

- **Parent / sub-features:** PLN-120. Debrief prompts live in this entry.
- **What it does:** When an exam passes, the plan closes, the app asks three short questions about what worked, and the review load that was aimed at the exam returns to the normal scheduler.
- **Rules and edge cases:**
  - 1. On the day after the exam the plan is archived, not deleted, and the exam row is kept as past.
  - 2. The debrief asks at most three questions (`proposal`): what helped, what was skipped, what to change. Answers are optional and skippable in one action.
  - 3. Answers are stored as text against the exam and are shown when a later exam for the same course is created.
  - 4. Cards whose only purpose was the exam stay in their deck. Nothing is deleted or suspended automatically.
  - 5. A course whose exam passed and whose lessons are all complete is marked complete in the course list, with the certificate rule from area 20 deciding whether a certificate is issued.
  - 6. A user who moves an exam date forward after the debrief keeps the debrief attached to the exam row.
- **Data:** `exam_dates` gains `debrief` JSON (`proposal`); `prep_plan_versions` rows are archived by the same timestamp.
- **API and events:** `POST /api/exam-dates/:id/debrief`. Events: exam.archived, debrief.recorded.
- **UI:** a debrief card on the planner the day after the exam, and the past exams list with the debrief text.
- **Repo placement:** `packages/core/src/exam-prep/debrief.ts` (`new`), page `apps/web/app/planner/page.tsx` (exists).
- **Dependencies:** PLN-120, PLN-125, LMS-040 completion rules.
- **Acceptance:**
  - [ ] The plan is archived the day after the exam and the exam shows as past.
  - [ ] Skipping the debrief in one action closes the card.
  - [ ] A later exam for the same course shows the earlier answers.
  - [ ] No card is deleted or suspended by the archive step.
- **Test plan:** unit test on the day-after boundary; handler test for debrief storage; UI test for the card and its skip path.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing closes or archives a plan.
- **Arabic and RTL:** The three prompts are translated strings; the answer field follows the direction of its first strong character.
