# 19.10 Review scheduling and recall quality

**Status:** reachable - `packages/core/src/doctor.ts` exists and the import graph reaches it; `packages/core/tests/doctor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-130..187 and LMS-021. Grounded in `packages/core/src/exam-prep/model.ts` (`perDay` 30, `maxPerDay` 500, `minGain` 0.01, `maxReviewsPerCard` 3, `maxCards` 4000 and 8000, `maxHorizonDays` 366) and `packages/core/src/study-session/model.ts` (`maxCards` 100, `maxDueDays` 365, `maxLapses` 1000). The scheduler itself is not in these folders' scope to change; these entries state what the planner must do around it and what it must not claim.

### PLN-190 Due reviews come before new material

- **Parent / sub-features:** PLN-130. Children PLN-191 (caps), PLN-192 (leech handling).
- **What it does:** A session fills its time with due reviews first and only adds new cards when the due queue is short, so the plan does not bury the user in new material while reviews pile up.
- **Rules and edge cases:**
  - 1. The order is due reviews, then cards that lapsed recently, then new cards, and the order is stated on the session screen.
  - 2. New cards are added only when the due queue is under half the session's card budget (`proposal`).
  - 3. A session never exceeds the card cap of 100 (`STUDY_SESSION_LIMITS.maxCards`).
  - 4. When the due queue alone exceeds the session budget, the session shows the count it could not reach and offers a second session, instead of silently truncating.
  - 5. The screen shows the three counts before the first card, so the user knows what the session will be.
  - 6. The ordering is computed on the server from the same query the count uses, so the count and the queue cannot disagree.
  - 7. A card that is due but suspended is excluded from the count and from the queue.
  - 8. The order is never changed by a league, a guild bonus or a room session.
- **Data:** none new; reads the scheduler's due queue.
- **API and events:** `GET /api/session/queue?deckId=`. Events: none.
- **UI:** the pre-session summary and the session screen.
- **Repo placement:** `packages/core/src/study-session/queue.ts` (`new`), reading the existing scheduler.
- **Dependencies:** PLN-130, LMS-021, REL-202.
- **Acceptance:**
  - [ ] Due reviews come before new cards.
  - [ ] New cards are added only under the stated threshold.
  - [ ] The session never exceeds 100 cards.
  - [ ] An over budget due queue is reported, not truncated silently.
- **Test plan:** unit tests over fixture queues at the threshold and above the cap; a test that the count and the queue come from one query; a test that a suspended card is excluded.
- **Sources:** the caps are read from `packages/core/src/study-session/model.ts` and `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[~]` the scheduler and its limits exist; the ordering rule and the summary are `[ ]`.
- **Arabic and RTL:** The three counts use locale digits; the summary reads right to left; the card itself follows its own direction.

### PLN-191 A review cap the user sets, and what happens at it

- **Parent / sub-features:** PLN-190. Children PLN-192.
- **What it does:** The user sets how many reviews a day they will accept, and at the cap the session ends with a stated message rather than offering more.
- **Rules and edge cases:**
  - 1. The cap is per day and defaults to the plan's `perDay` of 30 from `packages/core/src/exam-prep/model.ts`.
  - 2. The cap can never exceed 500 (`maxPerDay`) and the screen says so when the user tries.
  - 3. Reaching the cap ends the session with a message that names the count and the tomorrow count, if known.
  - 4. The cap counts reviews, not new cards, and new cards do not consume it.
  - 5. A user can raise the cap for one day only, and that override is not remembered.
  - 6. The cap is enforced on the server, so a client cannot post reviews past it.
  - 7. A review that arrives from a room session counts toward the same cap, because it is the same work.
  - 8. The cap never applies to a placement check or a quiz, which are not reviews.
- **Data:** `review_caps` (`new`): user_id, daily_cap, updated_at; `review_cap_overrides` (`new`): user_id, on_date, cap.
- **API and events:** `PATCH /api/session/cap`. Events: none.
- **UI:** cap field in study settings and the end of session message.
- **Repo placement:** `packages/core/src/study-session/cap.ts` (`new`).
- **Dependencies:** PLN-190, PLN-130, SOC-302.
- **Acceptance:**
  - [ ] The cap defaults to 30 and cannot exceed 500.
  - [ ] Reaching it ends the session with the counts named.
  - [ ] A one day override is not remembered.
  - [ ] The cap is enforced on the server.
- **Test plan:** unit tests for the default, the ceiling and the override; an API test that a post past the cap is refused; a test that a room session counts.
- **Sources:** the defaults and ceilings are read from `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[~]` the plan's per day figure exists; a user set cap is `[ ]`.
- **Arabic and RTL:** The cap field uses locale digits; the end message reads right to left.

### PLN-192 Leeches and what the app says about a hard card

- **Parent / sub-features:** PLN-191. Children PLN-193 (recall quality).
- **What it does:** A card the user keeps failing is marked a leech at the threshold the app already uses, and the app offers a stated set of actions instead of repeating it forever.
- **Rules and edge cases:**
  - 1. A card is a leech at 8 lapses, matching `LEECH_LAPSE_THRESHOLD` in `packages/core/src/doctor.ts`.
  - 2. The actions offered are the ones the doctor already defines: rewrite the card, split it, add a hint, or suspend it.
  - 3. The app never applies an action on its own; every action is the user's choice and is recorded.
  - 4. A suspended card stays out of the queue and is listed in a suspended view with the date it was suspended.
  - 5. The leech notice appears once per card and not on every lapse after the threshold.
  - 6. The notice states the lapse count and the last three grades, because that is what makes the choice informed.
  - 7. A leech that the user rewrites and passes three times in a row loses the mark, and the reset is recorded.
  - 8. The lapse count is capped at 1000 (`STUDY_SESSION_LIMITS.maxLapses`) and the counter never wraps.
- **Data:** existing lapse counters and `leech_actions` (`new`): card_id, action, applied_at, reset_at.
- **API and events:** `POST /api/cards/:id/leech-action`. Events: `card.leech_flagged` (`new`).
- **UI:** leech notice in the session and a suspended cards view.
- **Repo placement:** `packages/core/src/study-session/leech.ts` (`new`), reusing the doctor's threshold and actions.
- **Dependencies:** PLN-190, LMS-021, REL-101.
- **Acceptance:**
  - [ ] The threshold is 8 lapses, read from the doctor constant.
  - [ ] No action is applied without the user choosing it.
  - [ ] The notice appears once per card.
  - [ ] The lapse counter is capped and never wraps.
- **Test plan:** unit tests at the threshold and after; a test that no automatic action is taken; a test that the reset happens after three passes.
- **Sources:** `LEECH_LAPSE_THRESHOLD`, `diagnoseDeck` and `applyDoctorAction` are read from `packages/core/src/doctor.ts`; the lapse cap is from `packages/core/src/study-session/model.ts`.
- **Baseline:** `[~]` the doctor diagnosis and actions exist; the leech notice, the record and the reset rule are `[ ]`.
- **Arabic and RTL:** The notice reads right to left; grades are shown as short labels, not colours only; the lapse count uses locale digits.

### PLN-193 Recall quality: what can be measured and what cannot

- **Parent / sub-features:** PLN-192. Children PLN-194 (forgetting curve).
- **What it does:** The app reports what it can measure from grades over time and states plainly what it cannot, so a recall figure is never presented as a prediction of an exam.
- **Rules and edge cases:**
  - 1. Measurable: reviews done, the share answered right first time, and the share that lapsed within 30 days.
  - 2. Not measurable: whether the user knew the answer before seeing it, whether they were distracted, and how the exam will ask it.
  - 3. The screen shows each measured figure with its base count and the period it covers.
  - 4. A figure with fewer than 20 reviews in the period is shown as too few to read, not as a percentage.
  - 5. The screen states in one line that these are counts from the user's own reviews and not a prediction.
  - 6. The figures are computed on read from the same tables as the plan, so a change in one shows in the other.
  - 7. Nothing on the screen compares the user with other users.
  - 8. The figures are never included in a teacher report, a league score or a guild bonus.
- **Data:** none new.
- **API and events:** `GET /api/study/recall?deckId=&period=`. Events: none.
- **UI:** recall section on the deck page.
- **Repo placement:** `packages/core/src/study-session/recall.ts` (`new`).
- **Dependencies:** PLN-192, PLN-163, SOC-605.
- **Acceptance:**
  - [ ] Each figure shows its base count and period.
  - [ ] Fewer than 20 reviews shows a stated limit.
  - [ ] The screen states it is not a prediction.
  - [ ] No figure appears in a teacher or league view.
- **Test plan:** unit tests over fixtures with 0, 10 and 60 reviews; an API test that the teacher payload excludes recall figures; a copy review for the prediction line.
- **Sources:** our design; the honesty rules restate PLN-122 and PLN-163 in this folder.
- **Baseline:** `[ ]` no recall figures exist.
- **Arabic and RTL:** Figures use locale digits; the section reads right to left; periods are shown as dates in the user's order.

### PLN-194 What a forgetting curve can and cannot say

- **Parent / sub-features:** PLN-193. Children PLN-195 (plan feedback).
- **What it does:** Where the scheduler holds an interval and a stability estimate, the app may show them as estimates with their basis; where it does not, it shows nothing rather than inventing a curve.
- **Rules and edge cases:**
  - 1. The screen shows an estimate only for a card with at least 3 reviews, because fewer cannot support one.
  - 2. Every estimate is labelled as an estimate and the number of reviews behind it is shown.
  - 3. The screen does not draw a curve for a deck as a whole, because a deck average hides cards that are far off.
  - 4. No estimate is shown as a date for a review that the scheduler has not actually scheduled.
  - 5. A card with no stability estimate shows its next due date and nothing else.
  - 6. The estimates are read from the scheduler and never computed a second time in the UI, so two surfaces cannot disagree.
  - 7. The screen states in one line that the estimate is the app's model, not a measurement of the user's memory.
  - 8. Nothing on the screen is used in the plan's pace figure, which comes from recorded sessions only.
- **Data:** none new; reads the scheduler's stored stability and interval.
- **API and events:** `GET /api/cards/:id/schedule`. Events: none.
- **UI:** card detail sheet.
- **Repo placement:** `packages/core/src/study-session/estimate.ts` (`new`, a read only projection).
- **Dependencies:** PLN-193, LMS-021, PLN-122.
- **Acceptance:**
  - [ ] No estimate appears under 3 reviews.
  - [ ] Every estimate is labelled and shows its review count.
  - [ ] No deck wide curve is drawn.
  - [ ] The values come from the scheduler, not a second computation.
- **Test plan:** unit tests at 2 and 3 reviews; a test that the projection reads the scheduler's stored values; a test that no deck aggregate exists.
- **Sources:** our design; the scheduler's stored values are read from `packages/core/src/study-session/model.ts` and its surrounding module.
- **Baseline:** `[~]` the scheduler stores intervals; the labelled projection is `[ ]`.
- **Arabic and RTL:** The sheet reads right to left; dates use locale digits and the user's order.

### PLN-195 Feeding the plan from real review outcomes

- **Parent / sub-features:** PLN-194, PLN-182. Children PLN-196.
- **What it does:** The plan's pace estimate comes from the user's own recorded reviews, and a change in their accuracy changes the plan with a stated reason.
- **Rules and edge cases:**
  - 1. The pace input is reviews per active day over the last 14 days (`proposal`), not the target.
  - 2. A change in accuracy of more than 10 points over a week changes the plan's suggested per day figure, and the change is shown with both figures.
  - 3. The change never moves a hard deadline and never exceeds the cap of 500.
  - 4. The plan states which inputs it used and when they were read, so a stale plan is visible.
  - 5. A user with fewer than 10 active days in the window gets no automatic change, and the screen says the sample is small.
  - 6. Every automatic change is recorded in the plan history as one entry with the reason (PLN-186).
  - 7. The change is proposed, not applied, unless the user has turned on automatic rebalancing, and that setting is off by default.
  - 8. The accuracy figure used is the first time right share from PLN-193, not a grade average of any kind.
- **Data:** none new; reads sessions and the plan.
- **API and events:** `GET /api/planner/pace`. Events: `planner.pace_changed` (`new`).
- **UI:** pace line on the planner and a preview before any automatic change.
- **Repo placement:** `packages/core/src/planner/pace.ts` (`new`).
- **Dependencies:** PLN-193, PLN-182, PLN-186.
- **Acceptance:**
  - [ ] The pace input is reviews per active day, not the target.
  - [ ] A change shows both the old and new figure.
  - [ ] A hard deadline never moves.
  - [ ] Automatic rebalancing is off by default.
- **Test plan:** unit tests over fixture session histories; a test that a hard deadline is untouched; a test that the default setting is off.
- **Sources:** our design; the caps are read from `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[ ]` no pace calculation exists.
- **Arabic and RTL:** Both figures use locale digits; the line reads right to left.

### PLN-196 A study plan for a course with no exam date

- **Parent / sub-features:** PLN-195, PLN-110. Children PLN-197.
- **What it does:** A user who is studying without a deadline gets a plan built from the course's own order and their own pace, with no invented end date.
- **Rules and edge cases:**
  - 1. The plan follows the course tree order from `courses` to `units` to `lessons`, and never reorders a published course on its own.
  - 2. The per day figure comes from the user's stated session length, not from a deadline calculation.
  - 3. No completion date is shown, because without a deadline the honest answer is a pace, not a date.
  - 4. The plan shows lessons ahead and reviews due, and states which is which.
  - 5. A user can add a deadline later and the plan then uses the deadline path in PLN-120.
  - 6. The plan respects the daily ceiling (PLN-185) and the review cap (PLN-191).
  - 7. An archived lesson (LMS-065) is skipped by the plan and the skip is stated in the plan view.
  - 8. The plan states in one line that it is a suggested order and the user can study anything in the course at any time.
- **Data:** none new.
- **API and events:** `POST /api/planner/build?mode=open`. Events: none.
- **UI:** planner in open mode.
- **Repo placement:** `packages/core/src/planner/open-plan.ts` (`new`).
- **Dependencies:** PLN-110, PLN-185, PLN-191, LMS-020.
- **Acceptance:**
  - [ ] No completion date appears without a deadline.
  - [ ] The order follows the course tree.
  - [ ] The plan respects the ceiling and the review cap.
  - [ ] An archived lesson is skipped and the skip is stated.
- **Test plan:** unit tests over a fixture course with an archived lesson; a test that no date is produced; a test at both caps.
- **Sources:** our design; the tree tables are read from `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` no open plan mode exists.
- **Arabic and RTL:** The plan view reads right to left; lesson titles keep direction; counts use locale digits.

### PLN-197 What the plan does when the user stops using it

- **Parent / sub-features:** PLN-196, PLN-156. Children none.
- **What it does:** A plan that has not been touched for a while is not silently abandoned; the app says it is paused, keeps the work, and offers one way back.
- **Rules and edge cases:**
  - 1. A plan with no recorded session for 14 days (`proposal`) is marked paused and the planner says so on open.
  - 2. Nothing is deleted while paused, and the due queue is not cleared.
  - 3. The paused view offers exactly two actions: resume with a rebuilt plan, or archive the plan.
  - 4. Resuming rebuilds from the current date and shows the diff before applying it (PLN-182).
  - 5. Archiving keeps the course progress readable and stops scheduling, and the confirm says both.
  - 6. The app sends at most one notice about a paused plan and then stays quiet.
  - 7. A paused plan does not count as a missed deadline anywhere and produces no slippage warning (PLN-181).
  - 8. The paused state is recorded with its date, so a resumed plan's history shows the gap.
- **Data:** `plan_state` (`new`): user_id, course_id, state (active, paused, archived), paused_at.
- **API and events:** `POST /api/planner/resume`, `POST /api/planner/archive`. Events: `planner.paused`, `planner.resumed` (`new`).
- **UI:** paused banner and the two actions.
- **Repo placement:** `packages/core/src/planner/lifecycle.ts` (`new`).
- **Dependencies:** PLN-196, PLN-181, PLN-186.
- **Acceptance:**
  - [ ] A plan is paused after 14 days without a session.
  - [ ] Nothing is deleted while paused.
  - [ ] Exactly two actions are offered.
  - [ ] A paused plan produces no slippage warning.
- **Test plan:** fake clock tests for the 14 day threshold; a test that the queue is intact; a test that the slippage function skips a paused plan.
- **Sources:** our design; the slippage rule restates PLN-181.
- **Baseline:** `[ ]` no plan state exists.
- **Arabic and RTL:** The paused banner reads right to left; the two actions are labelled in words; the date uses locale digits.
