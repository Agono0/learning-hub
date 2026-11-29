# 19.13 Practice exams and timing

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..217 and LMS-001..008. Grounded in `packages/core/src/exam-prep/model.ts` (`perDay` 30, `maxPerDay` 500, `minGain` 0.01, `maxReviewsPerCard` 3, `maxCards` 4000 and 8000, `maxHorizonDays` 366) and `packages/core/src/study-session/model.ts` (`maxCards` 100). A practice exam is a timed run of the course's own items; it does not predict a real result, and every entry says so where it matters.

### PLN-220 A timed practice run

- **Parent / sub-features:** PLN-120. Children PLN-221 (scoring).
- **What it does:** A user can run a timed practice paper built from the course's own items, with a stated count, a stated time and a countdown the user can see.
- **Rules and edge cases:**
  - 1. The paper is built from the course's published items, and a paper with fewer items than asked for is offered at the count available, stated before starting.
  - 2. The time limit is set by the user or defaults to one minute per item (`proposal`), and the default is stated on the setup screen.
  - 3. The run counts down in the app and the remaining time is visible without hovering.
  - 4. At the time limit the run ends, unanswered items are recorded as unanswered, and the answers already given are kept.
  - 5. A run can be abandoned, and an abandoned run records what was answered and is marked abandoned rather than scored as a fail.
  - 6. The item cap is the session cap of 100 (`STUDY_SESSION_LIMITS.maxCards`) and a longer paper is refused with the cap named.
  - 7. A practice run does not change a card's review schedule; it is a separate record from a review, and the screen says so.
  - 8. The run works offline on downloaded items, and the queue rules in PLN-212 apply to the answers.
- **Data:** `practice_runs` (`new`): id, user_id, course_id, item_count, time_limit_seconds, started_at, ended_at, state.
- **API and events:** `POST /api/practice/runs`, `POST /api/practice/runs/:id/end`. Events: `practice.started`, `practice.ended` (`new`).
- **UI:** setup screen and the timed run screen.
- **Repo placement:** `packages/core/src/practice/run.ts` (`new`).
- **Dependencies:** PLN-120, LMS-001..008, PLN-211.
- **Acceptance:**
  - [ ] A short paper is offered at the available count and stated before starting.
  - [ ] At the time limit unanswered items are recorded as unanswered.
  - [ ] An abandoned run is marked abandoned, not failed.
  - [ ] A practice run does not change a review schedule.
- **Test plan:** a fake clock test for the time limit; a test that an abandoned run keeps answers; a test that no schedule field changes.
- **Sources:** the caps are read from `packages/core/src/study-session/model.ts` and `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[ ]` no practice run exists.
- **Arabic and RTL:** The countdown uses locale digits and never mirrors; the run screen reads right to left; item text follows its own direction.

### PLN-221 Scoring a practice run, and what the score is not

- **Parent / sub-features:** PLN-220. Children PLN-222 (review of the run).
- **What it does:** The run is scored by the course's own item rules, the working is shown, and the screen states that the score is about this paper and not a predicted mark.
- **Rules and edge cases:**
  - 1. The score is correct answers over items asked, and unanswered items count as not correct, which is stated on the result.
  - 2. Partial credit applies only where the item kind already supports it, and the rule used is named on each such item.
  - 3. The result shows the score, the time used and the per unit breakdown, with counts rather than a grade letter.
  - 4. The screen states in one line that this is a practice score from this paper and not a predicted exam mark.
  - 5. No grade is written to the course gradebook; a practice run is never a submission and the screen says so.
  - 6. The result never changes a streak, badge, league figure or certificate.
  - 7. The score is stored with the item set used, so a later change to an item does not silently change an old result.
  - 8. A run with fewer than 5 answered items shows the count and no percentage, because a percentage over three items is noise.
- **Data:** `practice_results` (`new`): run_id, correct, asked, answered, seconds_used, unit_breakdown (jsonb), item_set_hash.
- **API and events:** none new beyond the run end.
- **UI:** result screen.
- **Repo placement:** `packages/core/src/practice/score.ts` (`new`).
- **Dependencies:** PLN-220, LMS-001..008, LMS-050.
- **Acceptance:**
  - [ ] Unanswered items count as not correct and this is stated.
  - [ ] No grade is written to the gradebook.
  - [ ] Fewer than 5 answered items shows no percentage.
  - [ ] The item set hash is stored with the result.
- **Test plan:** unit tests for the scoring rules per item kind; a test that no gradebook row is written; a test at the 5 item threshold.
- **Sources:** our design; the gradebook rule restates LMS-050 and LMS-090.
- **Baseline:** `[ ]` no practice scoring exists.
- **Arabic and RTL:** The result reads right to left; the breakdown table mirrors; counts and times use locale digits.

### PLN-222 Reviewing a practice run

- **Parent / sub-features:** PLN-221. Children PLN-223 (weak areas).
- **What it does:** After a run the user can go through the items they got wrong, one by one, with the explanation, and mark each to add to the plan.
- **Rules and edge cases:**
  - 1. The review lists wrong and unanswered items first, then correct ones, and the order is stated.
  - 2. Each item shows the prompt, the user's answer, the correct answer and the explanation where the item has one.
  - 3. The user can add an item to the plan, which schedules it as a review without changing its schedule history beyond a normal review.
  - 4. Adding to the plan is one action per item and one action for all wrong items, and the count is shown before the bulk action.
  - 5. An item with no explanation shows the correct answer and says there is no explanation, rather than showing an empty box.
  - 6. The review is available for 30 days (`proposal`) after the run and then only the score remains.
  - 7. Reviewing never re-scores the run; the result stays as recorded.
  - 8. The review screen shows no comparison with other users.
- **Data:** none new; `practice_results` plus the item references.
- **API and events:** `POST /api/practice/runs/:id/plan`. Events: none.
- **UI:** review screen.
- **Repo placement:** `packages/core/src/practice/review.ts` (`new`).
- **Dependencies:** PLN-221, PLN-130, LMS-021.
- **Acceptance:**
  - [ ] Wrong and unanswered items come first and the order is stated.
  - [ ] The bulk action shows the count before applying.
  - [ ] An item without an explanation says so.
  - [ ] Reviewing never re-scores the run.
- **Test plan:** unit tests for the order and the bulk count; a test for the missing explanation case; a test that the score row is unchanged.
- **Sources:** our design; the review scheduling restates PLN-130.
- **Baseline:** `[ ]` no run review exists.
- **Arabic and RTL:** The review reads right to left; answers follow their own direction; the explanation block is labelled.

### PLN-223 Where the run says the user is weak, and how weakly

- **Parent / sub-features:** PLN-222, PLN-163. Children PLN-224 (timing).
- **What it does:** The run reports the units where the user missed most items, with the counts, and says plainly that one run is a small sample.
- **Rules and edge cases:**
  - 1. The report lists units ordered by missed items, with asked and missed counts for each.
  - 2. A unit with fewer than 3 items in the run is listed as too small to read rather than ranked.
  - 3. The screen states that one run is a small sample and that a pattern needs several runs, with the count of runs so far.
  - 4. No percentage appears without its base count, matching the rule in PLN-163.
  - 5. The report links to the plan action for the weakest unit, which schedules its items as reviews.
  - 6. The report never names a unit as failed or as a weakness of the learner; it states missed counts.
  - 7. The report is per course and is not shared with a teacher, a buddy or a group.
  - 8. The figures come from the stored result and not from a fresh scoring pass, so they cannot disagree with the result screen.
- **Data:** none new.
- **API and events:** `GET /api/practice/runs/:id/weakness`. Events: none.
- **UI:** weakness panel on the result screen.
- **Repo placement:** `packages/core/src/practice/weakness.ts` (`new`).
- **Dependencies:** PLN-222, PLN-163, LMS-020.
- **Acceptance:**
  - [ ] A unit under 3 items is marked too small to read.
  - [ ] No percentage appears without a base count.
  - [ ] The report states the number of runs so far.
  - [ ] No unit is described as failed.
- **Test plan:** unit tests over fixture results with a small unit; a copy test asserting no failure wording; a test that the figures come from the stored result.
- **Sources:** our design; the small sample rule restates PLN-163.
- **Baseline:** `[ ]` no weakness report exists.
- **Arabic and RTL:** The panel reads right to left; counts use locale digits; unit names keep direction.

### PLN-224 Timing per item and where the time went

- **Parent / sub-features:** PLN-223. Children PLN-225 (plan feed).
- **What it does:** The run records how long each item took, and the result shows the slowest items and the total time used against the limit.
- **Rules and edge cases:**
  - 1. Each answer records its own elapsed time, capped at the remaining run time.
  - 2. The result shows the total used against the limit and the median time per item.
  - 3. The slowest five items are listed with their times, and an item taking over 5 minutes (`proposal`) is flagged as a possible mis-tap or a very hard item.
  - 4. Timing is recorded only for a timed run; an untimed practice session records no per item time.
  - 5. The timings are per user and never aggregated into a comparison with others.
  - 6. A device that was backgrounded during an item is recorded with a flag, because the time is not a study time, matching the idle rule in PLN-166.
  - 7. The timing figure never changes a card's schedule.
  - 8. The timings are deleted with the run under the retention rule in PLN-222.
- **Data:** `practice_item_times` (`new`): run_id, item_id, elapsed_ms, backgrounded.
- **API and events:** none new.
- **UI:** timing panel on the result.
- **Repo placement:** `packages/core/src/practice/timing.ts` (`new`).
- **Dependencies:** PLN-220, PLN-166, PLN-193.
- **Acceptance:**
  - [ ] Every answer records its elapsed time within the run limit.
  - [ ] The slowest five items are listed with times.
  - [ ] A backgrounded item is flagged.
  - [ ] Timing never changes a card's schedule.
- **Test plan:** unit tests for the cap and the background flag; a test that an untimed run records no times; a test that no schedule field changes.
- **Sources:** our design; the idle flag restates PLN-166.
- **Baseline:** `[ ]` no per item timing exists.
- **Arabic and RTL:** Times use locale digits and a short unit label; the panel reads right to left.

### PLN-225 Feeding the plan from practice results

- **Parent / sub-features:** PLN-224, PLN-195. Children PLN-226.
- **What it does:** Missed items from a practice run can raise their review priority, and the plan says so in its own history rather than changing quietly.
- **Rules and edge cases:**
  - 1. An item missed in a practice run is scheduled as a review within the next 3 days (`proposal`), not immediately, so a run does not become a cram session.
  - 2. The scheduling respects the daily ceiling (PLN-185) and the review cap (PLN-191).
  - 3. The change is recorded in the plan history as one entry per run with the count of items added, matching PLN-186.
  - 4. A user can turn the automatic scheduling off and the setting is on the practice setup screen, off by default.
  - 5. A missed item that is already scheduled within the 3 days is not scheduled twice.
  - 6. The automatic scheduling never moves a hard deadline and never exceeds the model cap of 500 per day.
  - 7. A run taken offline feeds the plan when the queue is sent, and the plan history entry carries the run's answered time.
  - 8. Turning the feature off after it ran does not remove the items it already added, and the screen says so.
- **Data:** none new; reads results and writes plan entries.
- **API and events:** `POST /api/practice/runs/:id/feed-plan`. Events: `practice.plan_fed` (`new`).
- **UI:** the setting on the setup screen and the history entry on the planner.
- **Repo placement:** `packages/core/src/practice/plan-feed.ts` (`new`).
- **Dependencies:** PLN-224, PLN-185, PLN-186, PLN-195.
- **Acceptance:**
  - [ ] A missed item is scheduled within 3 days and not immediately.
  - [ ] The change is one history entry with a count.
  - [ ] The feature is off by default.
  - [ ] No hard deadline moves.
- **Test plan:** fake clock tests for the 3 day window; a test that an already scheduled item is not doubled; a test that the history gets one entry.
- **Sources:** our design; the caps and history rules restate PLN-185 and PLN-186.
- **Baseline:** `[ ]` no plan feed exists.
- **Arabic and RTL:** The setting reads right to left; the history entry is translated; counts use locale digits.

### PLN-226 A practice run the day before an exam

- **Parent / sub-features:** PLN-225, PLN-161. Children PLN-227.
- **What it does:** The app allows a full practice run the day before a sitting but says what it is for, and it does not schedule new material from it.
- **Rules and edge cases:**
  - 1. On the day before a marked exam date the setup screen offers a short run capped at 30 items (`proposal`), matching the per day default in `packages/core/src/exam-prep/model.ts`.
  - 2. The screen states that this run is for timing and confidence, not for learning new material.
  - 3. Items the user has never reviewed are excluded from that day's run.
  - 4. Missed items from that run are scheduled after the exam date, not before it.
  - 5. The run is offered once; dismissing it does not offer it again that day, matching the last review rule in PLN-161.
  - 6. The result screen for that run states that a low score the day before is not a reason to change the plan.
  - 7. Nothing from that run changes the readiness summary in PLN-163 except the run count.
  - 8. The run is available offline, so a user without a connection the night before can still use it.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the offer on the planner and the exam day page.
- **Repo placement:** `packages/core/src/practice/pre-exam.ts` (`new`).
- **Dependencies:** PLN-225, PLN-161, PLN-163.
- **Acceptance:**
  - [ ] The pre-exam run is capped at 30 items.
  - [ ] Unreviewed items are excluded.
  - [ ] Missed items are scheduled after the exam date.
  - [ ] The offer appears once per day.
- **Test plan:** unit tests for the cap and the exclusion; a test that the scheduling lands after the exam date; a test for the once per day rule.
- **Sources:** the per day default is read from `packages/core/src/exam-prep/model.ts`; the once per day rule restates PLN-161.
- **Baseline:** `[ ]` no pre-exam run exists.
- **Arabic and RTL:** The offer reads right to left; the cap uses locale digits; the reassurance line is translated.

### PLN-227 What a practice score can never be used for

- **Parent / sub-features:** PLN-226, LMS-041. Children none.
- **What it does:** One page states that a practice score is not a grade, not a certificate, not a league result and not something a teacher sees, so nobody relies on it as more than it is.
- **Rules and edge cases:**
  - 1. The page is linked from the result screen and from the practice setup, and it is one screen long.
  - 2. It states that a practice run is not a submission and never enters a gradebook.
  - 3. It states that a practice score never contributes to a certificate or a completion.
  - 4. It states that a practice score never counts toward a league, a guild or a badge.
  - 5. It states that a teacher, a buddy and a group cannot see a practice score.
  - 6. It states that the app does not predict an exam mark from practice runs, and that no such prediction exists anywhere in the product.
  - 7. Every claim on the page is checked by a test against the payloads it names, so the copy cannot drift from the code.
  - 8. The page version is recorded with each run so a later change is visible.
- **Data:** none new.
- **API and events:** none.
- **UI:** `apps/web/app/practice/limits/page.tsx` (`new`).
- **Repo placement:** copy with the practice pages; the assertion tests live with the practice module.
- **Dependencies:** PLN-221, LMS-041, SOC-705, LMS-057.
- **Acceptance:**
  - [ ] The gradebook, certificate, league and badge claims are each asserted by a test.
  - [ ] A teacher, buddy and group payload carries no practice score.
  - [ ] No prediction field exists anywhere, enforced by a key scan.
  - [ ] The page version is recorded with each run.
- **Test plan:** payload tests for the four named surfaces; a key scan for a prediction field; a copy review against the seven points.
- **Sources:** our design; the honesty rules restate PLN-187 and LMS-057.
- **Baseline:** `[ ]` no such page exists.
- **Arabic and RTL:** The page reads right to left and is written in the UI language.
