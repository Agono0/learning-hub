# 10.7 Exam preparation and mock exams

**Status:** reachable - `apps/web/app/exam-prep/page.tsx` exists and the import graph reaches it; `packages/core/tests/pedagogy.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. Area 19 owns the planner side of exams: countdown rows, coverage pace against a syllabus and readiness-gated planning (`PLN-120` and after). This file owns the learning side: the exam row as study data, the prep sprint over real card state, the cram warning, the mock exam built from cards, and the exam simulation run. Where an entry touches a planner rule it names the area 19 id instead of restating it.

Read in the tree before writing:

- `packages/core/src/exam-prep/model.ts`: `PrepOptions`, `PREP_DEFAULTS` (perDay 30, minGain 0.01, maxReviewsPerCard 3, maxPerDay 500, maxCards 4000, maxCardsCeiling 8000, maxHorizonDays 366, maxCardDays 300000), `PREP_ASSUMPTIONS` (seven stated lines), `PlannedReview`, `PlanDay`, `PrepPlan`.
- `packages/core/src/exam-prep/plan.ts`: `planExamPrep`, a deterministic greedy planner that writes nothing.
- `packages/core/src/readiness/`: `ReadinessCard`, `ExamTarget`, `DEFAULT_TARGET_RECALL`, `MIN_USEFUL_REPS`, `buildReadinessReport`, `READINESS_ASSUMPTIONS`, `planBudget`, `reviewsNeededFor`.
- `packages/core/src/curriculum/pedagogy.ts`: `CRAM_WARNING`, `optimalGapDays`, `examCountdownPlan`, `ExamSkillMastery`, `buildMockExam`, `MockCard`, `MockQuestion`, `MockExam`, and the per-format minute costs.
- `packages/db/src/schema.ts`: `exam_dates` (line 489, courseId nullable, title, date as ISO date), `course_exam_attempts` (score 0 to 1, passed, results as per-question scores, takenAt), `certificates`.
- Web: `apps/web/app/exam-prep/page.tsx`, `apps/web/app/exam-sim/page.tsx` (835 lines, with `viewMode` studio or classic, `questionCount` default 10, `durationMinutes` default 15, `flagged` set, `secondsRemaining`, `gradedReport`, `cardsAdded`), `apps/web/src/components/AdaptiveExamStudio.tsx`.

### XPR-001 The exam row and what it is allowed to hold

- **Parent / sub-features:** root of 10.7. Related PLN-120 (planner countdown). Children XPR-002 (prep sprint), XPR-007 (attempts).
- **What it does:** An exam is one row with a title, an optional course and a date. The prep planner, the mock exam builder and the countdown all read that row, and nothing else stores an exam date.
- **Rules and edge cases:**
  - 1. `exam_dates.date` is an ISO date string with no time. A start time, when the user gives one, is a separate field and never concatenated into the date (`proposal`).
  - 2. `courseId` is nullable, so a national or external exam exists without a course.
  - 3. Two exams on the same date for different courses are two rows; the planner weights the nearest future row per course (PLN-120 rule 3).
  - 4. An exam in the past stops driving prep and appears in a past list, compared by local day key rather than UTC.
  - 5. Deleting an exam leaves generated plans intact and marks them as orphaned instead of deleting work.
  - 6. A title is required and is trimmed; an empty title fails validation.
  - 7. The same exam may be attached to a course that has no lessons, in which case prep runs on the course's decks only.
  - 8. A date edited to a value before today is accepted but immediately treated as past, with a confirmation on save.
  - 9. Exam rows are exported with the workspace and are never included in a deck export.
  - 10. An exam imported from a calendar is a read-only row with a source, and a local edit writes an override (PLN-120 rule 7).
- **Data:** `exam_dates` (exists). `proposal` additions: `startsAt`, `timeZone`, `source`, `notes`.
- **API and events:** `GET/POST/PATCH/DELETE /api/exam-dates` (`new`), read by the existing exam-prep handler `apps/web/src/server/handlers/exam-prep/route.ts` (exists). Events `exam.created`, `exam.date.changed`, `exam.passed`.
- **UI:** exam list on `apps/web/app/exam-prep/page.tsx` (exists), an exam editor with a date picker and an optional time, and a past-exams section.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (row shape, exists), handler (exists), page (exists), tests `packages/core/tests/exam-prep-plan.test.ts` (exists).
- **Dependencies:** PLN-120, CAL-004 day key, XPR-002.
- **Acceptance:**
  - [ ] A course-less exam is valid and produces a prep plan from decks.
  - [ ] An exam dated yesterday is listed as past and does not drive prep.
  - [ ] Deleting an exam leaves its plans and marks them orphaned.
  - [ ] An empty title is refused.
  - [ ] A date with a time is stored as a date plus a separate time field.
- **Test plan:** handler tests for the four verbs; a planner test with a course-less exam; a day-key test around local midnight.
- **Sources:** our design; the table and the handler were read in the tree. The countdown rules live in `19-study-planning/03-exam-countdown-and-coverage-pace.md` and are not restated here.
- **Baseline:** `[x]` the table and the exam-prep handler exist; the time, source and notes fields and the orphan marking are `[ ]`.
- **Arabic and RTL:** The date field uses the learner's calendar and numerals (area 13); the exam title is user text with its own direction, and a time appended after a date follows the locale's order, not a fixed English pattern.

### XPR-002 Prep sprint over real card state

- **Parent / sub-features:** XPR-001. Children XPR-002.1 (defaults), XPR-002.2 (refusals), XPR-002.3 (capacity bound).
- **What it does:** From the learner's actual card state, the prep planner produces a day-by-day review schedule toward an exam date and reports the expected recall on exam day. It writes nothing: no due dates move, no reviews are created.
- **Rules and edge cases:**
  - 1. `PREP_DEFAULTS.perDay` is 30 planned reviews per study day and `maxPerDay` is 500; a request above 500 is refused, not clamped silently.
  - 2. `minGain` is 0.01: a card joins a day only when one more review lifts its exam-day recall by at least that much. The number is a repo value and is printed in the UI.
  - 3. `maxReviewsPerCard` is 3 by default and a caller may raise it to 10; a fourth review of the same card in one plan is refused above the limit.
  - 4. `maxHorizonDays` is 366: a longer horizon is refused rather than shortened, because a shortened plan would not describe exam day.
  - 5. `maxCards` is 4000 by default with a ceiling of 8000, and `maxCardDays` bounds cards times study days at 300000, which the file states is about 3.5 seconds of CPU in one request.
  - 6. When the card bound bites, the planner considers the cards with the lowest exam-day recall first and the response says the plan was capacity bound.
  - 7. Rest weekdays are UTC weekdays, 0 is Sunday, and a rest day carries no reviews and is labelled as rest in the plan.
  - 8. A card never reviewed is counted separately and is neither planned nor treated as forgotten (see `PREP_ASSUMPTIONS` line 6).
  - 9. A suspended card never enters the plan.
  - 10. The same inputs give the same plan: the planner is deterministic, so a reload does not reshuffle a schedule the learner already started.
  - 11. The plan returns per day: date, rest flag, planned reviews with recall before and after, and the mean exam-day recall after that day.
- **Data:** no table. Reads `cards`, `revlog`, deck settings, `exam_dates`. Response type `PrepPlan` exists.
- **API and events:** `apps/web/src/server/handlers/exam-prep/route.ts` (exists) returns the plan. No events; the plan is read-only by design.
- **UI:** day list with the review count per day, the recall curve, rest-day toggles, the per-day limit field, and a footer repeating the assumptions.
- **Repo placement:** `packages/core/src/exam-prep/plan.ts` (`planExamPrep`, exists), `model.ts` (defaults and assumptions, exists), `packages/core/src/readiness/` (model, forecast, aggregate, exist), page `apps/web/app/exam-prep/page.tsx` (exists), tests `packages/core/tests/exam-prep-plan.test.ts`.
- **Dependencies:** XPR-001, readiness model, SCH-001, DKC-003.
- **Acceptance:**
  - [ ] A per-day request of 501 is refused with the ceiling named.
  - [ ] A horizon of 400 days is refused rather than truncated.
  - [ ] A card appears at most `maxReviewsPerCard` times.
  - [ ] Rest days carry no reviews.
  - [ ] Two calls with identical input return identical plans.
  - [ ] The plan writes no rows, proven by a row-count test on `cards` and `revlog`.
- **Test plan:** unit tests at each bound (per day, horizon, cards, card-days, repeats); a determinism test calling twice; a write-free test.
- **Sources:** our design; every default quoted is a repo value read in `packages/core/src/exam-prep/model.ts`, and the assumptions are the file's own `PREP_ASSUMPTIONS`. Research `../research/remnote-inventory-02-rems-references-queues.md` describes exam setup and final review in another product and is a comparison only.
- **Baseline:** `[x]` the planner, its defaults and its assumptions exist.
- **Arabic and RTL:** Dates in the day list use the learner's calendar; the recall curve's axis labels are translated and the legend keeps a fixed order so a mirror does not swap the two lines' meaning.

### XPR-003 The assumptions the plan rests on, shown to the learner

- **Parent / sub-features:** XPR-002. Children XPR-003.1 (assumption list), XPR-003.2 (per-number provenance).
- **What it does:** Every figure in the prep screen is shown with the assumptions behind it, in plain words, so a learner cannot mistake an estimate for a promise about their score.
- **Rules and edge cases:**
  - 1. The seven lines in `PREP_ASSUMPTIONS` are shown verbatim, not summarized, and are the same text the API returns so a client cannot paraphrase them.
  - 2. The readiness report has its own list, `READINESS_ASSUMPTIONS`, and the two are never mixed in one paragraph.
  - 3. A recall figure is labelled an estimate and is never displayed as a percentage with two decimals; the display rounds to whole percent (`proposal`).
  - 4. The plan states that it assumes every planned review is made on its day and answered Good, and that a lapse changes later days without a re-forecast.
  - 5. The screen states that following the plan changes the learner's card schedule, because the reviews are real reviews.
  - 6. A number that comes from the learner's own history carries the review count it rests on, for example "from 412 reviews".
  - 7. No figure is described as a predicted exam score anywhere in the UI copy.
  - 8. When the plan is capacity bound, the assumption block gains a line saying so, with the considered card count.
  - 9. The assumptions are reachable from a link on every screen that shows a recall number, not only the prep screen.
  - 10. Translated copies keep the meaning and keep the numbers as numbers, and the English text stays the source of truth for support.
- **Data:** no table. The strings live in core so all clients share them.
- **API and events:** the plan response carries `assumptions[]` (`[~]`: confirm the field name in `PrepPlan`); no events.
- **UI:** a collapsible assumptions block under the plan, a review-count chip next to each figure, and the same block reused on the readiness screen.
- **Repo placement:** `packages/core/src/exam-prep/model.ts` (`PREP_ASSUMPTIONS`), `packages/core/src/readiness/model.ts` (`READINESS_ASSUMPTIONS`), page `apps/web/app/exam-prep/page.tsx`.
- **Dependencies:** XPR-002, area 13 translation policy.
- **Acceptance:**
  - [ ] The UI shows all seven assumption lines.
  - [ ] No screen shows a recall figure without the review count behind it.
  - [ ] The words "predicted score" appear nowhere in the copy.
  - [ ] A capacity-bound plan adds its line.
  - [ ] The assumptions block is reachable from the readiness screen too.
- **Test plan:** a copy test that greps the built UI strings for forbidden phrases; a snapshot of the block; a check that the API and UI strings are identical.
- **Sources:** the assumptions are the repo's own strings, read in the tree; the honesty rules are our design.
- **Baseline:** `[x]` both assumption lists exist in core; the UI block and the review-count chips are `[ ]`.
- **Arabic and RTL:** The block is right aligned, numbers keep their digits setting, and the translated text keeps sentence order natural rather than mirroring the English clause order.

### XPR-004 Cram mode and the warning it must show

- **Parent / sub-features:** XPR-002. Children XPR-004.1 (cram threshold), XPR-004.2 (warning text), XPR-004.3 (session shape).
- **What it does:** Inside the last week before an exam the app switches to cram guidance: it says plainly that spacing cannot build new memories that fast, points the learner at their weakest skills, and asks for short sessions and sleep.
- **Rules and edge cases:**
  - 1. `examCountdownPlan` sets `cramWarning` when days left is below 7 and not negative, using the same day arithmetic as the countdown.
  - 2. The warning text is `CRAM_WARNING`, shown as written, including its advice against an all-nighter.
  - 3. `optimalGapDays` returns null when the remaining window collapses below two days, and the screen then says the window is too short for spaced study instead of showing an interval.
  - 4. Cram sessions use `SessionMode` `cram`, which ignores due dates and orders by lowest stability (SES-001 rule 5).
  - 5. A cram session is labelled in the log and in the session summary, so it never inflates scheduled-review numbers (SES-008 rule 7).
  - 6. The warning appears once per exam per day, not on every screen, and is dismissible for the day.
  - 7. Cram mode never changes a deck's retention target or weights; it is a session mode, not a settings change.
  - 8. The suggested session length is 25 minutes with breaks, and the focus timer offers that length when the learner starts a cram session (`proposal` wiring to AMB-010).
  - 9. The warning is not shown for a past exam or for one more than a week away.
  - 10. The advice to sleep is presented as advice, never as a rule the app enforces by locking study.
- **Data:** no table; the countdown plan type carries `warning` and `optimalGap`.
- **API and events:** exam-prep handler (exists) returns the countdown plan; events none.
- **UI:** a warning callout on the exam screen and on the planner, a cram session button, and the focus timer pre-filled with 25 minutes.
- **Repo placement:** `packages/core/src/curriculum/pedagogy.ts` (`CRAM_WARNING`, `optimalGapDays`, `examCountdownPlan`, exist), page `apps/web/app/exam-prep/page.tsx`, page `apps/web/app/exam-sim/page.tsx`, tests (`new` for the threshold boundary).
- **Dependencies:** XPR-001, SES-001, AMB-010, PLN-120.
- **Acceptance:**
  - [ ] Six days out shows the warning and seven days out does not.
  - [ ] A one-day window returns null from `optimalGapDays` and the screen says the window is short.
  - [ ] Cram reviews are labelled apart in the session summary.
  - [ ] The warning shows once per day per exam.
  - [ ] Starting a cram session offers a 25 minute timer.
- **Test plan:** boundary tests at 0, 1, 6, 7 and 8 days; a log-labelling test; a UI test for the dismissal per day.
- **Sources:** the threshold and the text are repo values read in `packages/core/src/curriculum/pedagogy.ts`; the sleep advice is the file's own wording. Research `../research/remnote-inventory-02-rems-references-queues.md` mentions an exam mode in another product and is a comparison only.
- **Baseline:** `[x]` the warning, the threshold and the gap helper exist; the callout wiring, the once-per-day rule and the timer link are `[ ]`.
- **Arabic and RTL:** The callout is right aligned with the warning icon on the reading start side; the translated warning keeps its paragraphs, and numbers such as 25 minutes follow the learner's digits.

### XPR-005 Building a mock exam from cards

- **Parent / sub-features:** XPR-001. Children XPR-005.1 (selection), XPR-005.2 (time budget), XPR-005.3 (format fidelity).
- **What it does:** The app assembles a timed mock exam out of the learner's own cards, sized to a minute budget, with the option to keep each question in its original card format.
- **Rules and edge cases:**
  - 1. `buildMockExam` takes cards, an optional `minutes` defaulting to 30, an optional `formatMatch` defaulting to true, and a title.
  - 2. Each format has a minute cost in `FORMAT_MINUTES`: basic 1, cloze 1.25, mcq 1.5, typein 2, proof_step 3, grammar 1.25, matching 1.5, occlusion 1, exercise 2. An unknown format costs 1.5.
  - 3. A question is added only when its cost fits the remaining budget, so a mock exam never exceeds the chosen time.
  - 4. A card that cannot become a question under `formatMatch` is skipped, and the count of skipped cards is returned so the screen can say why the exam is shorter.
  - 5. `formatMatch` false converts what it can into a simpler question form; a card with no convertible form is still skipped rather than guessed.
  - 6. Question order follows the input order; a caller that wants a mixed exam shuffles before calling, and the shuffle is seeded so a retake can reuse or change the order deliberately.
  - 7. The builder is pure and returns the question list with an index per question; it writes nothing.
  - 8. The same cards and minutes produce the same exam, so a saved mock can be reproduced.
  - 9. A budget too small for even one question returns an empty exam with a message naming the smallest workable budget (`proposal`).
  - 10. A mock exam built from a deck never includes suspended cards.
- **Data:** no table. `MockExam` and `MockQuestion` types exist in `pedagogy.ts`; a saved mock would need a table (`proposal`).
- **API and events:** `POST /api/exam-sim/build` (`new`), or the existing exam-prep handler extended. Event `mock.built`.
- **UI:** a build sheet with deck scope, question count and duration, and a preview line showing how many questions fit and what was skipped.
- **Repo placement:** `packages/core/src/curriculum/pedagogy.ts` (`buildMockExam`, `questionFromCard`, `FORMAT_MINUTES`, exist), page `apps/web/app/exam-sim/page.tsx` (exists), tests (`new`).
- **Dependencies:** CRD-001 formats, DKC-001, XPR-006.
- **Acceptance:**
  - [ ] A 30 minute exam never exceeds 30 minutes of format costs.
  - [ ] A proof_step card costs 3 minutes and a basic card 1.
  - [ ] Skipped cards are counted and reported.
  - [ ] The same input returns the same question list.
  - [ ] Suspended cards are absent.
- **Test plan:** unit tests over a fixture with one card of each format and a fixed budget; a determinism test; a skip-count test with `formatMatch` on and off.
- **Sources:** our design; the builder, the costs and the types were read in the tree. Timed test modes in `../research/quizlet-inventory-01-study-modes-srs.md` are an idea input only.
- **Baseline:** `[x]` the builder and the cost table exist; the API route, the saved mock and the skip reporting in the UI are `[ ]`.
- **Arabic and RTL:** The build sheet mirrors; question numbering uses the learner's numerals; a right-to-left question keeps its answer options in reading order rather than reversing them.

### XPR-006 Running an exam simulation

- **Parent / sub-features:** XPR-005. Children XPR-006.1 (timer), XPR-006.2 (no feedback during), XPR-006.3 (results and card creation).
- **What it does:** The learner sits a timed paper made of their own cards. During the run there is no grade, no interval and no hint; at the end there is a per-question report and an offer to turn misses into cards.
- **Rules and edge cases:**
  - 1. The page has two modes, studio and classic (`viewMode`), and both read the same exam object; a mode is a presentation choice and never changes grading.
  - 2. The run uses a countdown (`secondsRemaining`, `timerActive`). Time reaching zero ends the paper and grades what was answered.
  - 3. Questions can be flagged for review during the run, and the flag set is shown on the question strip.
  - 4. Leaving a question unanswered is allowed, and submitting with unanswered questions asks for confirmation with the count (`confirmUnanswered`).
  - 5. No correctness feedback appears during the run, and no interval is shown; a card graded in a simulation is not a scheduled review.
  - 6. Simulation answers are recorded in the simulation's own result object, not written to `revlog` as reviews, so the scheduler is untouched.
  - 7. The result view reports per-question correctness, a score, and the time used, and it never presents the score as a predicted exam grade.
  - 8. A miss offers "make a card from this", which creates a card in a chosen deck with `source` naming the simulation, and the creation is idempotent per question (`cardsAdded` guards a repeat).
  - 9. A simulation run is stored as its own record so the learner can compare runs over time; the record holds the question ids, the answers, the score and the duration (`proposal` table).
  - 10. An interrupted run (reload, crash) offers to resume with the same remaining time only if the run was saved within the last five minutes; otherwise it ends the run and reports partial answers.
  - 11. The page works offline once the questions are loaded, and a run finished offline is saved locally and reported as local until sync.
- **Data:** `proposal` `exam_runs(id, deck_id, exam_id, started_at, finished_at, duration_sec, score, answers JSON, question_ids JSON)`. No such table exists today; `course_exam_attempts` is course-scoped and is not reused for deck simulations.
- **API and events:** `POST /api/exam-sim/start`, `POST /api/exam-sim/finish`, `POST /api/exam-sim/:id/cards` (`new`). Events `sim.started`, `sim.finished`, `sim.cards.created`.
- **UI:** question strip with flags, countdown, answer area per format, submit confirmation with the unanswered count, and a result screen with per-question rows.
- **Repo placement:** page `apps/web/app/exam-sim/page.tsx` (exists), component `apps/web/src/components/AdaptiveExamStudio.tsx` (exists), handlers (`new`), tests (`new`).
- **Dependencies:** XPR-005, CRD-008 grading, SES-003 (grading reuse), HIS offline, area 25 for the phone back button during a run.
- **Acceptance:**
  - [ ] No correctness feedback appears before submission.
  - [ ] A simulation writes no `revlog` rows, proven by a row-count test.
  - [ ] Time reaching zero ends the paper and grades answered questions.
  - [ ] Submitting with unanswered questions asks first and names the count.
  - [ ] "Make a card" is idempotent per question.
  - [ ] An interrupted run resumes only inside the five minute window.
- **Test plan:** UI tests with a fake timer; a write-free test; an idempotency test for card creation; a resume test with a reload; an offline test with the network off.
- **Sources:** our design; the page's own state names were read in `apps/web/app/exam-sim/page.tsx`. Timed test runs in `../research/quizlet-inventory-01-study-modes-srs.md` are an idea input; no vendor scoring rule is adopted.
- **Baseline:** `[~]` the page, its timer, flags and result view exist; the run record, the resume rule and the idempotent card creation are `[ ]`.
- **Arabic and RTL:** The question strip runs in reading order and mirrors; the countdown uses the learner's digits and reads right to left with the unit translated; flagged markers sit on the reading start side.

### XPR-007 Course exam attempts and pass marks

- **Parent / sub-features:** XPR-001. Children XPR-007.1 (attempt record), XPR-007.2 (pass rule), XPR-007.3 (retake).
- **What it does:** A course with a final exam records each attempt as a score fraction, a pass flag and per-question scores, and the course shows the best attempt and the attempts history.
- **Rules and edge cases:**
  - 1. `course_exam_attempts` stores `score` as a fraction from 0 to 1, `passed` as a boolean, `results` as per-question scores in exam order, and `takenAt`.
  - 2. The table is append-only in use: a retake adds a row and never edits an earlier one.
  - 3. The pass rule is a course property, not a global constant, and the value is stored on the course definition rather than derived from the last attempt.
  - 4. A score outside 0 to 1 fails validation; a percentage is converted at the boundary, never stored.
  - 5. The number of results must match the question count of the attempt; a mismatch is refused at write time.
  - 6. The course shows the best passing attempt, and every attempt is listed with its date and score.
  - 7. A retake is allowed by default; a course may limit retakes, and the limit is stated on the course page before the learner starts (`proposal`).
  - 8. Certificate eligibility reads the pass flag, so a course cannot issue a certificate from a failed attempt.
  - 9. Attempts are included in the workspace export and in the per-user export, since they are personal results.
  - 10. An attempt deleted by a course reset is soft-deleted with a tombstone, so sync does not resurrect it.
- **Data:** `course_exam_attempts` (exists), `certificates` (exists), `courses` (exists). A `proposal` `courses.examPassMark` and `courses.maxAttempts` are new columns.
- **API and events:** course exam routes (`[~]`: confirm under `apps/web/src/server/handlers/curriculum/`), events `course.exam.passed`, `course.exam.failed`.
- **UI:** the course page's exam section with the best attempt, the history list and the retake action; the certificate screen reads the pass flag.
- **Repo placement:** repo `packages/db/src/repos/curriculum.ts` (exists), `packages/core/src/curriculum/progress.ts` (`certificateEligibility`, `certificateCode`, exist), page `apps/web/app/courses/exam` (exists), tests `packages/core/tests/curriculum-progress.test.ts`.
- **Dependencies:** CRS entries in `08-courses-and-mastery.md`, XPR-006, area 15 export.
- **Acceptance:**
  - [ ] A score of 1.2 is refused.
  - [ ] A results array whose length differs from the question count is refused.
  - [ ] A retake adds a row and leaves the earlier row unchanged.
  - [ ] A certificate cannot be issued from a failed attempt.
  - [ ] A course reset tombstones its attempts.
- **Test plan:** validation tests at the boundaries; a retake test; a certificate test against a failed attempt; a sync test for the reset.
- **Sources:** our design; the tables and the certificate functions were read in the tree.
- **Baseline:** `[x]` the attempts and certificates tables exist; the pass mark column, the retake limit and the tombstone path are `[ ]`.
- **Arabic and RTL:** Scores render with the learner's digits and the percent sign placed as the locale does; the attempt list mirrors and dates use the learner's calendar.

### XPR-008 After the exam: retrospective and reset

- **Parent / sub-features:** XPR-001. Children XPR-008.1 (retrospective), XPR-008.2 (deck disposition), XPR-008.3 (archive the plan).
- **What it does:** The day after an exam the learner gets a short retrospective: what they studied, what stayed weak, and a choice about the deck. Nothing is deleted automatically.
- **Rules and edge cases:**
  - 1. The retrospective appears on the first open after the exam's day key and shows once, with a dismiss that is remembered.
  - 2. It reports reviews made, distinct cards studied, the weakest three topics by weakness score, and the number of cards never studied in the exam's decks.
  - 3. Weakness figures come from the weakness model over review logs and state the review count behind them (LRN-005 rule).
  - 4. The deck choice offers keep studying, archive the deck (DKC-005), or keep only the cards missed in the last two weeks (`proposal`).
  - 5. The prep plan is archived with the exam, not deleted, and stays readable from the exam row.
  - 6. The retrospective never grades the learner's performance against a predicted score, because no such prediction was ever made (XPR-003 rule 7).
  - 7. If the exam is rescheduled to the future after the retrospective, the retrospective is not shown again for the new date until that date passes.
  - 8. A course with a recorded attempt links the retrospective to that attempt.
  - 9. All figures are read-only; every action is an explicit choice.
  - 10. The retrospective works offline from local rows and marks itself as local until sync.
- **Data:** no new table; reads `revlog`, `cards`, `exam_dates`, `course_exam_attempts`, and the weakness model. A `proposal` `exam_dates.retroDismissedAt` records the dismissal.
- **API and events:** `GET /api/exam-dates/:id/retrospective` (`new`), events `exam.retro.shown`, `exam.retro.dismissed`.
- **UI:** a card on the home screen the day after, with the four figures and the three deck choices; a link to the archived plan.
- **Repo placement:** `packages/core/src/exam-prep/retrospective.ts` (`new`), `packages/core/src/weakness.ts` (exists), handler (`new`), page `apps/web/app/exam-prep/page.tsx`, tests (`new`).
- **Dependencies:** XPR-001, LRN-005, DKC-005, SES-008 (the same log as the source of counts).
- **Acceptance:**
  - [ ] The retrospective appears once and stays dismissed after a reload.
  - [ ] Figures match a direct query on a fixture.
  - [ ] The plan is archived and still readable.
  - [ ] No screen compares the learner to a predicted score.
  - [ ] Rescheduling the exam does not resurface the old retrospective.
- **Test plan:** unit tests for the four figures over a fixture; a dismissal test; a reschedule test; a UI test for the three choices.
- **Sources:** our design. Nothing in this entry comes from a competitor; the weakness model it reads is our own.
- **Baseline:** `[ ]` no retrospective exists; the weakness model and the archive path it would use are `[~]`.
- **Arabic and RTL:** The card mirrors, the three choices keep a fixed order, and the topic names render in their own direction inside the Arabic sentence.
