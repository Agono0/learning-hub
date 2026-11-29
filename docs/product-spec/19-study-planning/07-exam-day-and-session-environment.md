# 19.7 Exam day and the session environment

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-100..156 and LMS-050. Exam dates are a table in the schema (`examDates`, `packages/db/src/schema.ts` line 490) and past attempts are `courseExamAttempts` (line 551). Nothing here claims a notification or a device capability that was not read in the repo.

### PLN-160 Exam day checklist built from the plan

- **Parent / sub-features:** PLN-100 planning area, PLN-120 countdown. Children PLN-161 (last review), PLN-164 (debrief).
- **What it does:** For an exam date the user marked, the planner builds a checklist for the day: the sitting time, the room or link if the user typed one, what to bring, and the last review slot. The checklist is generated from the plan, not typed twice.
- **Rules and edge cases:**
  - 1. The checklist exists only for a date in `examDates` that is today or later in the user's zone.
  - 2. It lists the sitting time and duration when the user entered them, and says the time is unknown when they did not.
  - 3. The last review slot is the one block the planner placed closest before the sitting, and the checklist links to it rather than creating a second block.
  - 4. The bring list is user text, free form, and is stored per exam so a resit reuses it.
  - 5. Items are checkable and the checked state is per user and per date, so the same exam next term starts unchecked.
  - 6. A sitting time that has passed keeps the checklist visible for 24 hours, then it moves to the exam history list.
  - 7. Moving the exam date moves the checklist and the last review slot with it.
  - 8. The checklist is not a calendar event and does not create one without the user pressing add to calendar.
- **Data:** `exam_days` (`new`): exam_date_id, checklist_items (jsonb of label and checked), bring_list (text), updated_at.
- **API and events:** `GET /api/planner/exam-day/:examDateId`, `PATCH /api/planner/exam-day/:examDateId`. Events: none.
- **UI:** `apps/web/app/planner/exam/[examDateId]/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/planner/exam-day.ts` (`new`); schema addition in `packages/db/src/schema.ts`.
- **Dependencies:** PLN-120, CAL-004.
- **Acceptance:**
  - [ ] A checklist appears only for a marked exam date that is today or later.
  - [ ] The last review slot links to the existing block and does not create one.
  - [ ] Checked state resets for a new term on the same exam.
  - [ ] Moving the exam date moves the checklist.
- **Test plan:** unit tests for the checklist builder over fixtures with and without a sitting time; a test that no block is created; UI test for the checked state reset.
- **Sources:** our design; the countdown and exam-date handling restated from PLN-120 in this folder; the checklist idea is compared with `../research/ticktick-inventory-01-task-workflow.md` section 4 (official docs, not tested).
- **Baseline:** `[~]` exam dates and attempts are stored; the checklist, its storage and its page are `[ ]`.
- **Arabic and RTL:** Times use locale digits; the checklist reads right to left with the checkbox on the leading side; free text accepts Arabic and mixes directions correctly.

### PLN-161 Last review sheet for the day before

- **Parent / sub-features:** PLN-160. Children PLN-162 (focus).
- **What it does:** The day before an exam the planner offers one short review built from the cards and lessons the plan marked as weakest, capped so it fits the time the user has.
- **Rules and edge cases:**
  - 1. The sheet is offered from the morning before the sitting, using the user's day boundary from CAL-004.
  - 2. It picks items by the coverage gaps the countdown already tracks (PLN-122), weakest first, and never invents an item that is not in the plan.
  - 3. It is capped by the session card limit (`STUDY_SESSION_LIMITS.maxCards` is 100 in `packages/core/src/study-session/model.ts`) and by the minutes the user has left that day.
  - 4. When the sheet would be empty the page says there is nothing left to review instead of showing an empty session.
  - 5. Running the sheet is a normal session and records progress like any other, so the review counts toward the day target.
  - 6. The sheet is offered once; dismissing it does not offer it again that day.
  - 7. A sheet built for a sitting that moved is rebuilt from the new date, and the old one is dropped.
  - 8. The sheet never shows a new card type for the first time on the day before, because a first exposure is not a review.
- **Data:** none new; reads plan coverage and cards.
- **API and events:** `GET /api/planner/last-review?examDateId=`. Events: `planner.last_review_offered` (`new`).
- **UI:** card on `apps/web/app/planner/page.tsx` and a section on the exam-day page from PLN-160.
- **Repo placement:** `packages/core/src/planner/last-review.ts` (`new`).
- **Dependencies:** PLN-120, PLN-122, PLN-130, LMS-021.
- **Acceptance:**
  - [ ] The sheet is built only from items already in the plan.
  - [ ] It respects the session card cap and the remaining minutes.
  - [ ] A completed sheet records progress like a normal session.
  - [ ] It is offered once per day.
- **Test plan:** unit tests over a fixture plan with known gaps; a test that no new card type is included; a test for the empty case.
- **Sources:** our design; spaced repetition and the weakest-first idea are compared with `../research/brilliant-inventory-01.md` (product pages, not tested).
- **Baseline:** `[ ]` the sheet, its selection rule and its cap are all new.
- **Arabic and RTL:** Card text and answers follow the item direction; the sheet header reads right to left; numerals are locale digits.

### PLN-162 Focus mode and the do-not-disturb handoff

- **Parent / sub-features:** PLN-161, PLN-130. Children PLN-166 (breaks).
- **What it does:** A session can run in a focus view that hides everything but the current card, shows the time left, and asks the operating system for do-not-disturb for the session length where the platform allows it.
- **Rules and edge cases:**
  - 1. Focus mode is a view state, not a separate session; leaving it does not end the session.
  - 2. The request for do-not-disturb is made once at the start and the system prompt is shown, never assumed granted.
  - 3. When the platform refuses or has no such control, the view says so in one line and continues without it.
  - 4. Do-not-disturb is released when the session ends, whether by finishing, by the timer, or by the user leaving focus mode.
  - 5. The view keeps a visible way out and does not trap the user behind a long press.
  - 6. Notifications that would arrive during the session are not suppressed by the app itself; only the system setting is asked for.
  - 7. Focus mode is remembered per device, not per account.
  - 8. Nothing about focus mode is recorded in progress or analytics beyond the session that ran.
- **Data:** none new.
- **API and events:** none; the do-not-disturb request is a client platform call.
- **UI:** `apps/web/app/study/focus/page.tsx` (`new`) plus a focus entry from the session screen.
- **Repo placement:** `packages/core/src/study-session/focus.ts` (`new`, pure state machine); platform calls in `apps/web/src/lib/platform-focus.ts` (`new`).
- **Dependencies:** PLN-130, PLN-131.
- **Acceptance:**
  - [ ] Leaving focus mode does not end the session.
  - [ ] A refused do-not-disturb request is stated in one line and the session continues.
  - [ ] Do-not-disturb is released on every exit path.
  - [ ] There is always a visible way out.
- **Test plan:** unit tests on the focus state machine for each exit path; a UI test with a stubbed refusal; a manual check that the system setting is released (unverified on iOS).
- **Sources:** our design; the focus idea is compared with `../research/pomofocus-inventory-05.md` section 2 (product page, not tested, do-not-disturb behaviour unverified).
- **Baseline:** `[ ]` focus mode is new; the session screen it sits on exists.
- **Arabic and RTL:** The time left and the exit control are on the trailing side in RTL; the card stays in reading order; no text is mirrored.

### PLN-163 Pre-exam readiness summary

- **Parent / sub-features:** PLN-160, PLN-122. Children PLN-164 (debrief).
- **What it does:** One screen answers three questions before an exam: how much of the material is covered, how the recent reviews went, and what is still untouched. It shows the numbers it has and says plainly where it has none.
- **Rules and edge cases:**
  - 1. Coverage is the share of plan items with at least one review, and it names the count behind the percentage.
  - 2. Recent performance is the last 30 days of the course only, with the number of reviews shown next to it.
  - 3. Untouched items are listed by unit, capped at the first 20 with a count of the rest.
  - 4. When there are fewer than 20 reviews the screen says the recent number is too small to read rather than showing a percentage.
  - 5. No score, grade or predicted mark is shown, because the app has no evidence for one.
  - 6. The summary is computed on read from the same tables as the countdown, so it cannot disagree with PLN-120.
  - 7. A course with no plan shows a prompt to build one instead of zeroes.
  - 8. The summary is not sent anywhere and is not part of telemetry.
- **Data:** none new.
- **API and events:** `GET /api/planner/readiness?examDateId=`.
- **UI:** section on the exam-day page (PLN-160) and a link from the countdown card.
- **Repo placement:** `packages/core/src/planner/readiness.ts` (`new`).
- **Dependencies:** PLN-120, PLN-122, LMS-021, REL-101.
- **Acceptance:**
  - [ ] Every percentage shows the count behind it.
  - [ ] Fewer than 20 reviews shows a stated limit, not a percentage.
  - [ ] No predicted grade appears anywhere on the screen.
  - [ ] The numbers match the countdown for the same course.
- **Test plan:** unit tests over fixtures with 0, 5 and 40 reviews; a test that the readiness numbers equal the countdown numbers; a snapshot test of the copy.
- **Sources:** our design; honest-limits rule from PLN-122; coverage ideas compared with `../research/moodle-inventory-02.md` (official docs, not tested).
- **Baseline:** `[ ]` the summary is new.
- **Arabic and RTL:** Percentages use locale digits and the Arabic percent sign; the unit list reads right to left; numbers stay left to right inside Arabic text.

### PLN-164 Post-exam debrief and calibration record

- **Parent / sub-features:** PLN-160, PLN-163. Children PLN-167 (accessibility).
- **What it does:** After a sitting the user can record how it went in three taps: the result if they know it, how the paper compared with the plan, and one free line. The record feeds nothing but the user's own history.
- **Rules and edge cases:**
  - 1. The debrief is offered from the end of the sitting time for 7 days, then from the exam history list.
  - 2. The result is optional and can be a mark, a pass or fail, or left unknown, because most people do not know it at the time.
  - 3. The comparison is one of three: easier than planned, as planned, harder than planned.
  - 4. The free line is capped at 280 characters and is plain text.
  - 5. The record is stored against the attempt row when one exists (`courseExamAttempts`, `packages/db/src/schema.ts` line 551) and against the exam date otherwise.
  - 6. The debrief is never shown to a teacher, a group or a league, and never changes a score.
  - 7. A second debrief for the same sitting edits the first instead of adding another.
  - 8. The history list shows debriefs in date order with the comparison first, because that is the part a user rereads.
- **Data:** `exam_debriefs` (`new`): exam_date_id, attempt_id (nullable), outcome_kind, mark (nullable), comparison, note, created_at, updated_at.
- **API and events:** `POST /api/planner/debrief`, `PATCH /api/planner/debrief/:id`, `GET /api/planner/debriefs`. Events: none.
- **UI:** `apps/web/app/planner/exam/[examDateId]/debrief/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/planner/debrief.ts` (`new`).
- **Dependencies:** PLN-160, LMS-050, SOC-603.
- **Acceptance:**
  - [ ] The result can be left unknown and the record still saves.
  - [ ] A second debrief edits the first.
  - [ ] No debrief text appears in any teacher, group or league view.
  - [ ] The free line is capped and stored as plain text.
- **Test plan:** unit tests for the upsert and the cap; a test that the debrief is absent from teacher analytics queries; UI test for the three-tap flow.
- **Sources:** our design; the honest-limits rule from PLN-122; the calibration idea is compared with `../research/brilliant-inventory-01.md` (product pages, not tested).
- **Baseline:** `[ ]` the debrief is new; attempts are stored.
- **Arabic and RTL:** The three comparison options read right to left; the mark field accepts Arabic-Indic digits; the free line handles mixed direction.

### PLN-165 Where and how you study, kept local

- **Parent / sub-features:** PLN-162. Children PLN-166 (breaks).
- **What it does:** The user can tag a session with a place and a device for their own patterns, for example desk, commute, phone. The tags stay on the device and are never sent to the server.
- **Rules and edge cases:**
  - 1. The feature is off until the user turns it on, and the setting says in one line that the tags stay on this device.
  - 2. Tags are chosen from a fixed short list the user can extend with their own words, capped at 10 tags.
  - 3. A tag is attached to the local session record only; the session synced to the server carries no tag.
  - 4. No location permission is requested for this feature, and no coordinates are stored.
  - 5. The patterns view compares the user's own tags over 30 days and says the sample is small when it is.
  - 6. Turning the feature off deletes the local tags and keeps the sessions.
  - 7. Tags never appear in a shared view, a league, a room or a teacher report.
  - 8. The tag list is exported only when the user exports their data locally (PLN-173).
- **Data:** local only: `session_tags` in the device store (`new`).
- **API and events:** none.
- **UI:** settings section and a small patterns panel on the study screen.
- **Repo placement:** `apps/web/src/lib/local-session-tags.ts` (`new`); no server code.
- **Dependencies:** PLN-130, SOC-605, REL-601.
- **Acceptance:**
  - [ ] The feature is off by default and states that tags stay on the device.
  - [ ] No network request carries a tag; checked by inspecting the request bodies.
  - [ ] No location permission is requested.
  - [ ] Turning it off deletes the tags and keeps sessions.
- **Test plan:** a test that the session sync payload has no tag field; a test that the off switch clears the store; a review of the network calls in a debug build.
- **Sources:** our design; the local-first idea is compared with `../research/obsidian-inventory-13-templates.md` (official docs, not tested).
- **Baseline:** `[ ]` the feature is new.
- **Arabic and RTL:** Tag chips read right to left; user tags in Arabic keep their direction inside an English UI.

### PLN-166 Breaks, caps and the end of a session

- **Parent / sub-features:** PLN-162. Children PLN-167.
- **What it does:** A long session asks for a break at a set interval, ends at a hard cap, and never silently keeps counting after the user walked away.
- **Rules and edge cases:**
  - 1. The break interval defaults to 25 minutes with a 5 minute break, matching the room defaults in `packages/core/src/online/index.ts` (timerMode pomodoro with 25 and 5), and the user can change it.
  - 2. The break prompt offers break or continue, and continuing is one tap, never a modal that blocks the card.
  - 3. A break pauses the timer and the session, so break time is not study time.
  - 4. The hard cap is the session length the user set, and at the cap the session ends with the progress already recorded.
  - 5. Idle detection is local: after 5 minutes without an answer the timer pauses and the screen says it paused, and resuming is one tap.
  - 6. An ended session records what was done, not the elapsed wall clock, so a paused session does not inflate the minutes.
  - 7. Skipping every break is allowed and recorded nowhere as a failure.
  - 8. A session that ends at the cap is not restarted automatically; the user chooses to start another.
- **Data:** session fields already carry counts and duration; a `paused_ms` field (`new`) records paused time so wall clock and study time can be told apart.
- **API and events:** session end already posts; add `pausedMs` to the payload. Events: none new.
- **UI:** break sheet and idle notice on the session screen.
- **Repo placement:** `packages/core/src/study-session/timer.ts` (`new`).
- **Dependencies:** PLN-130, SOC-302, REL-202.
- **Acceptance:**
  - [ ] Break time is not counted as study time.
  - [ ] Idle pause happens after 5 minutes and resumes in one tap.
  - [ ] The cap ends the session and keeps the progress.
  - [ ] Ending a session records answers, not wall clock.
- **Test plan:** unit tests for the timer with fake clocks covering break, idle and cap; a test that paused time is excluded from the recorded duration.
- **Sources:** the 25 and 5 defaults are read from `packages/core/src/online/index.ts`; the break rule is compared with `../research/pomofocus-inventory-05.md` (product page, not tested).
- **Baseline:** `[~]` sessions record counts and duration; pause, break and cap handling are `[ ]`.
- **Arabic and RTL:** The break sheet reads right to left; the countdown uses locale digits; the timer never mirrors its digits.

### PLN-167 Planner accessibility: keyboard, screen reader, contrast, motion

- **Parent / sub-features:** PLN-140, PLN-162. Children none.
- **What it does:** The planner, the session screen and the exam-day pages are usable with a keyboard alone and with a screen reader, and they respect the system contrast and motion settings.
- **Rules and edge cases:**
  - 1. Every planner action is reachable by keyboard in a stated tab order, and the day and week grids expose arrow key movement between cells.
  - 2. Each block and task is one focusable element with a label that says its title, time and state.
  - 3. Moving a block with the keyboard is offered as explicit earlier and later actions, not drag only.
  - 4. Focus is visible at the 3 to 1 contrast the current styles use and is never removed without a replacement.
  - 5. The session card announces the question, the answer state and the result to the screen reader without moving focus unexpectedly.
  - 6. With reduced motion set, transitions are removed and the card changes without animation.
  - 7. Text meets the contrast target already used in the web app; a block's colour is never the only way to tell its kind, and each kind carries a label.
  - 8. A screen reader pass is recorded per page as done or not done, and the file states which pages are still unverified.
- **Data:** none.
- **API and events:** none.
- **UI:** `apps/web/app/planner`, `apps/web/app/study`, exam-day pages.
- **Repo placement:** shared focus and motion utilities in `apps/web/src/lib/a11y.ts` (`new`).
- **Dependencies:** PLN-140, PLN-162, REL-203.
- **Acceptance:**
  - [ ] Every planner action is keyboard reachable with a visible focus.
  - [ ] Arrow keys move between grid cells.
  - [ ] Reduced motion removes transitions.
  - [ ] Block kind is readable without colour.
- **Test plan:** keyboard walkthrough tests in the UI suite; a reduced-motion test with the media query stubbed; screen reader passes recorded per page, with the unverified pages named.
- **Sources:** our design; the accessibility requirement is restated from the web app's existing focus styles, which were read in the repo; no external accessibility audit has been done.
- **Baseline:** `[~]` focus styles exist in the web app; the keyboard grid, the motion setting and the recorded passes are `[ ]`.
- **Arabic and RTL:** Arrow key movement follows the visual direction, so left and right swap in RTL; screen reader labels are read in the UI language; focus order follows the reading order.
