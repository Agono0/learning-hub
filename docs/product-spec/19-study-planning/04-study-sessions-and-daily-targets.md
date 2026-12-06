# 19.4 Study sessions, daily targets and the study day

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/catch-up.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..127. Session selection exists in `packages/core/src/study-session/`; the daily target and the study day close-out are new. Constants quoted as repo values were read in the tree.

### PLN-130 Daily study target from the weekly template

- **Parent / sub-features:** area 19 planning. Children PLN-131 (breaks), PLN-134 (close-out), PLN-135 (missed sessions).
- **What it does:** The weekly plan already divides available minutes across courses. The daily target turns that template into today's number: minutes of lessons, minutes of review, and a single progress ring on the planner. It never adds up to more than the capacity in PLN-126.
- **Rules and edge cases:**
  - 1. Lesson minutes for today are the sum of the blocks whose weekday is today, using the rest day exclusion in `buildStudyPlan`.
  - 2. Review minutes are separate and come from the review forecast for today, not from the lesson template.
  - 3. The target has a floor of 30 weekly minutes, the same minimum `buildStudyPlan` applies to its weekly argument, so a tiny setting never produces a zero target.
  - 4. When the review forecast alone exceeds capacity, the target shows lessons at zero and review at capacity, and says why.
  - 5. Completing a block early does not raise the target for the day. Unfinished minutes stay visible until the day ends.
  - 6. The target is recomputed on every read from stored inputs. It is not written to a table, so two devices cannot disagree.
  - 7. A day with no plan blocks and no due reviews shows an explicit rest state, not a zero target that looks like failure.
- **Data:** none new. Reads the plan inputs (courses, estimates, progress, weekly minutes, rest day) and the review forecast.
- **API and events:** `GET /api/planner/today` (`new`) or an added field on `apps/web/src/server/handlers/study-plan/route.ts` (exists). Events: none.
- **UI:** progress ring on `apps/web/app/planner/page.tsx` (exists) with lesson and review parts, plus a rest-day state.
- **Repo placement:** pure function `packages/core/src/planner/daily-target.ts` (`new`), reusing `packages/core/src/study-plan.ts` (`buildStudyPlan`) and the forecast in `packages/core/src/workload.ts` (`forecastWorkload`).
- **Dependencies:** PLN-126, PLN-121, PLN-113.
- **Acceptance:**
  - [ ] Today's lesson minutes equal the blocks for today's weekday and exclude the rest day.
  - [ ] A review forecast above capacity zeroes lessons and states the reason.
  - [ ] A rest day with nothing due shows the rest state.
  - [ ] Two reads with unchanged inputs return identical numbers.
- **Test plan:** unit table tests over weekday and rest-day fixtures; handler test; UI snapshot for the three states.
- **Sources:** our design, using the verified spacing rules in `packages/core/src/study-plan.ts` (minutes spread over as many days as possible, rest day excluded).
- **Baseline:** `[~]` `buildStudyPlan` produces a weekly template and `forecastWorkload` produces a day forecast; no combined daily target exists.
- **Arabic and RTL:** The ring's numbers use locale digits and the label is a translated phrase, not two concatenated words.

### PLN-131 Break rules inside a study session

- **Parent / sub-features:** PLN-130. Children PLN-132 (session start), PLN-137 (focus mode).
- **What it does:** A study session runs in work intervals with breaks between them. The user picks a preset or sets the two lengths. The app counts intervals per day and never runs a break in the middle of a card.
- **Rules and edge cases:**
  - 1. Defaults are a 25 minute work interval and a 5 minute break, both editable, and both shown before the session starts.
  - 2. A break never starts while a card is being answered. It waits for the card to be graded.
  - 3. A long break replaces the short break after a number of intervals the user sets (`proposal`, default 4), and the number is visible in the preset editor.
  - 4. Skipping a break is allowed and recorded. Skipping a work interval is not offered, because a half interval has no meaning for the review log.
  - 4a. The break length a session was started with is stored on the session row (`study_sessions.break_minutes`, written once at start). A session that offered no break, and one started before the column existed, both read NULL.
  - 5. Leaving the session during a break keeps the interval count. Leaving during a work interval asks whether to keep or discard that interval.
  - 6. Breaks never count toward study time in `packages/core/src/tasks/time-tracking.ts`.
  - 7. The timer pauses when the device reports the app is backgrounded on a platform that cannot keep it running, and says so when the user returns.
- **Data:** session settings in `user_settings` (`proposal`), interval counts in the session record.
- **API and events:** local timer only, no server call per tick. Event on completion: session.interval-completed.
- **UI:** timer bar inside `apps/web/src/components/study-session/StudySessionStudio.tsx` (exists, confirm the timer surface) with preset editor.
- **Repo placement:** `packages/core/src/session-timer/breaks.ts` (`new`), component beside the existing studio component.
- **Dependencies:** PLN-130, area 8 focus timer.
- **Acceptance:**
  - [ ] A break cannot start while a card is ungraded.
  - [ ] Skipping a break is recorded and the next work interval starts.
  - [ ] Break time is absent from tracked study time.
  - [ ] Returning from a background pause shows a notice naming the paused interval.
- **Test plan:** fake-timer unit tests for the state machine; UI test for the preset editor; manual run with a backgrounded tab.
- **Sources:** the 25 and 5 minute defaults and the plan, focus, reflect framing come from `../research/pomofocus-inventory-05.md` (official page quoting the method, nothing tested). Long-break cadence is not stated there and is our proposal.
- **Baseline:** `[ ]` no break state machine.
- **Arabic and RTL:** The countdown uses locale digits; the timer bar mirrors so the elapsed part grows from the right.

### PLN-132 Starting a session from a plan block

- **Parent / sub-features:** PLN-130.
- **What it does:** Tapping a block on the planner starts a session scoped to that course and length, so the user does not pick the same things twice.
- **Rules and edge cases:**
  - 1. The session inherits the block's course, its remaining minutes and its deck, when the course has one.
  - 2. The session selector caps at 100 cards (`STUDY_SESSION_LIMITS.maxCards`) and refuses rather than truncating, so the block never silently studies fewer cards than it says.
  - 3. A block with 10 minutes left starts a 10 minute session with no break, because a break longer than a fifth of the work is noise.
  - 4. Starting a second session for the same block asks whether to resume the first and keeps both time records if the user starts again.
  - 5. A block already complete does not offer start. It offers a new session with no block link.
  - 6. The session records the block id so time tracking and the plan agree.
  - 7. Starting from a review queue instead of a block keeps the queue order and does not adopt the block's course.
- **Data:** `study_sessions` (`proposal`): id, blockId, courseId, startedAt, endedAt, minutes, cardsDone, intervalCount.
- **API and events:** `POST /api/study-sessions` (`new`). Events: session.started, session.ended.
- **UI:** start action on the planner block and a resume prompt when a session for that block is open.
- **Repo placement:** `packages/core/src/study-session/start.ts` (`new`), page `apps/web/app/study-session/page.tsx` (exists), component `apps/web/src/components/study-session/StudySessionStudio.tsx` (exists).
- **Dependencies:** PLN-130, PLN-131, PLN-113.
- **Acceptance:**
  - [ ] A 10 minute block starts a session with no break.
  - [ ] A request above 100 cards is refused with the limit named.
  - [ ] The session row carries the block id and appears in time tracking.
  - [ ] A completed block offers a new session without a block link.
- **Test plan:** handler tests for the three start paths; unit test on the break suppression rule; UI test for the resume prompt.
- **Sources:** our design; limits verified in `packages/core/src/study-session/model.ts`.
- **Baseline:** `[ ]` the study session page exists but has no link to a plan block.
- **Arabic and RTL:** Buttons and prompts are translated strings; the duration shows in the user's numerals and time format.

### PLN-133 Correcting tracked study time

- **Parent / sub-features:** PLN-130. Related PLN-113.
- **What it does:** Tracked time is editable, because a forgotten timer is common. A correction keeps an audit row so the weekly report can say how much of its total was corrected.
- **Rules and edge cases:**
  - 1. A correction sets a new start and end for one session, or deletes it, with a reason from a short list plus an optional note.
  - 2. A corrected session keeps its original values in the audit row. Nothing is overwritten in place without a copy.
  - 3. Overlapping sessions are allowed only when the user enabled parallel work; otherwise saving an overlap shows the two sessions and refuses.
  - 4. Corrections never touch review logs or card scheduling. Time and recall are separate records.
  - 5. A correction older than the current week still updates the week it belongs to, and the weekly report recomputes on read.
  - 6. Bulk correction is offered for one day at most (`proposal`), so a mistaken global edit cannot rewrite months.
  - 7. The weekly report shows a corrected-minutes figure beside the total (`proposal`).
- **Data:** `study_sessions` plus `study_session_edits` (`proposal`): id, sessionId, before JSON, after JSON, reason, at.
- **API and events:** `PATCH /api/study-sessions/:id`, `DELETE /api/study-sessions/:id`. Events: session.corrected, session.deleted.
- **UI:** time tracking panel with edit and delete, an overlap warning naming both sessions, and the corrected figure in the weekly report.
- **Repo placement:** `packages/core/src/tasks/time-tracking.ts` (exists), `packages/core/src/weekly.ts` (`computeWeeklyReportMetrics`, exists), handlers under `apps/web/src/server/handlers/tasks-time` (exists).
- **Dependencies:** PLN-132, PLN-113, HIS-001.
- **Acceptance:**
  - [ ] A correction writes an audit row with before and after values.
  - [ ] An overlap is refused when parallel work is off and names both sessions.
  - [ ] Deleting a session removes its minutes from the week total on the next read.
  - [ ] A correction never changes a card's due date.
- **Test plan:** handler tests for edit, delete and overlap; unit test for the weekly recompute; manual correction of a forgotten timer.
- **Sources:** our design; parallel work and planned versus actual are compared with `../research/sunsama-inventory-01-planning.md` (official help, nothing tested).
- **Baseline:** `[~]` time tracking exists (`packages/core/src/tasks/time-tracking.ts`); no audit row and no overlap rule found.
- **Arabic and RTL:** The reason list is translated; the note field follows its own text direction.

### PLN-134 Study day close-out

- **Parent / sub-features:** PLN-130. Children PLN-135 (missed sessions).
- **What it does:** At the end of a study day the app shows what was planned, what was done and what moves to tomorrow, and asks one question about the day. It takes under a minute and can be skipped.
- **Rules and edge cases:**
  - 1. The close-out appears only after the user's day boundary from CAL-004, and only when there was at least one block or one review that day.
  - 2. It lists three numbers: planned minutes, done minutes, reviews done. No score, no grade, no streak threat.
  - 3. Unfinished blocks are offered as move to tomorrow, drop, or keep for the same weekday next week, one action each.
  - 4. The single question is chosen from a short rotating set (`proposal`, 5 prompts) and is optional.
  - 5. Skipping writes nothing but the skip time, so the next close-out does not repeat the same prompt immediately.
  - 6. A day with a missed target by a wide margin does not change the plan automatically. The offer to rebalance comes the next morning.
  - 7. The close-out never changes the review schedule. Cards due today stay due.
- **Data:** `study_days` (`proposal`): dayKey, plannedMinutes, doneMinutes, reviewsDone, promptId, answer, skippedAt.
- **API and events:** `POST /api/planner/close-out`. Events: day.closed, day.skipped.
- **UI:** a card on the planner after the day boundary, and a close-out entry in the journal (`apps/web/app/journal`, exists) so answers are not stranded.
- **Repo placement:** `packages/core/src/planner/close-out.ts` (`new`), page `apps/web/app/planner/page.tsx` (exists), journal page (exists).
- **Dependencies:** PLN-130, PLN-135, CAL-004, area 8 session journal.
- **Acceptance:**
  - [ ] The close-out does not appear before the day boundary.
  - [ ] Moving an unfinished block to tomorrow updates the block and keeps the original in history.
  - [ ] Skipping writes a skip time and the next close-out uses a different prompt.
  - [ ] Card due dates are unchanged by any close-out action.
- **Test plan:** unit tests over the day boundary with a DST fixture; handler tests for the three move actions; UI test for the skip path.
- **Sources:** our design. Shutdown and end of study day are compared with `../research/sunsama-inventory-01-planning.md` (official help, nothing tested).
- **Baseline:** `[ ]` no close-out. The journal page exists as a separate surface.
- **Arabic and RTL:** Numbers use locale digits; the prompt set is written as full translated strings so no sentence is assembled from fragments.

### PLN-135 Missed study days and catch-up

- **Parent / sub-features:** PLN-134, PLN-130.
- **What it does:** When the user misses days, the planner offers a catch-up that spreads the backlog instead of stacking it on one day, and it says how long the backlog will take to clear at the current pace.
- **Rules and edge cases:**
  - 1. The backlog is the sum of unfinished minutes since the last closed day, capped at 14 days (`proposal`), because older minutes are history, not work.
  - 2. Catch-up spreads backlog minutes over the next days up to capacity and never above the per-day capacity in PLN-126.
  - 3. The offer names the clearing date at the current capacity and at a raised capacity the user can pick.
  - 4. Dropping the backlog is a first-class action, with no guilt copy and no confirmation loop.
  - 5. Catch-up never moves review cards; it moves lesson minutes only.
  - 6. Three or more missed days in a row triggers one offer per week, not one per day (`proposal`).
  - 7. A course with an exam inside the catch-up window is filled first, and the offer says so.
- **Data:** reads `study_days` and blocks; writes blocks only.
- **API and events:** `POST /api/planner/catch-up`. Events: catchup.offered, catchup.accepted, catchup.dropped.
- **UI:** one card with the three options and the clearing date, dismissible for the week.
- **Repo placement:** `packages/core/src/planner/catch-up.ts` (`new`), reusing `packages/core/src/workload.ts` (`catchUpBacklog`, exists).
- **Dependencies:** PLN-126, PLN-134, PLN-121.
- **Acceptance:**
  - [ ] Backlog older than 14 days is excluded and the exclusion is stated.
  - [ ] Catch-up never exceeds per-day capacity.
  - [ ] The clearing date is shown for both capacities.
  - [ ] Dropping the backlog writes no blocks and no cards change.
- **Test plan:** unit tests over a fixture of 20 missed days; handler tests for accept and drop; UI test for the weekly dismissal.
- **Sources:** our design; `catchUpBacklog` exists in `packages/core/src/workload.ts` and is the basis for the spread.
- **Baseline:** `[~]` `catchUpBacklog` exists; nothing schedules the result and no offer surface exists.
- **Arabic and RTL:** The clearing date uses the user's calendar and numerals; the three actions are translated verbs of similar length so the row does not wrap unevenly.

### PLN-136 What a session studies, and in what order

- **Parent / sub-features:** PLN-130. Related area 10 review.
- **What it does:** A session is a filtered, sorted set of cards chosen before it starts, with the reason for each filter visible. The selector refuses impossible requests instead of sampling, so the session never quietly differs from the plan.
- **Rules and edge cases:**
  - 1. Filters are deck, tag, state, lapses, due window and estimated recall, matching the existing filter shape in `packages/core/src/study-session/model.ts`.
  - 2. Sorting is one of most overdue, lowest recall, most lapses or newest, the four `SESSION_SORTS` values.
  - 3. The card count is capped at 100 and the scan at 50000 cards; past the scan cap the request is refused with the cap named.
  - 4. At most 50 decks and 10 tags per session, and tag length is capped at 60 characters.
  - 5. A due window beyond 365 days or a lapse count beyond 1000 is rejected as invalid input, not clamped silently.
  - 6. The chosen set is fingerprinted so a resumed session continues on the same cards instead of re-selecting.
  - 7. Cards added to a deck after the session starts are not inserted mid-session.
  - 8. The session shows how many cards matched each filter, so an empty result names the filter that emptied it.
- **Data:** none new; the filter is stored on the session row (`proposal`).
- **API and events:** existing selection handler under `apps/web/src/server/handlers/study-session` (`unknown`: confirm route name). Event: session.selected.
- **UI:** the filter panel in `apps/web/src/components/study-session/StudySessionStudio.tsx` with per-filter match counts.
- **Repo placement:** `packages/core/src/study-session/select.ts` (`selectStudySession`, exists), `packages/core/src/study-session/model.ts` (`STUDY_SESSION_LIMITS`, exists).
- **Dependencies:** area 10 review engine, PLN-132.
- **Acceptance:**
  - [ ] A request over the scan cap is refused and names the cap.
  - [ ] An impossible due window is rejected as invalid, not clamped.
  - [ ] A resumed session uses the same fingerprint.
  - [ ] An empty result names the filter that emptied it.
- **Test plan:** unit tests per limit boundary; handler tests for refusal paths; UI test for the match counts.
- **Sources:** our design; every limit verified in `packages/core/src/study-session/model.ts`.
- **Baseline:** `[x]` selector, limits and sorts exist. Per-filter match counts are `[ ]`.
- **Arabic and RTL:** Sort names are translated; tag chips follow their own direction and are separated by a neutral character so mixed Arabic and Latin tags do not merge.

### PLN-137 Entering focus mode from a session, and what it blocks

- **Parent / sub-features:** PLN-131. Related area 8 focus lock.
- **What it does:** A session can start in focus mode, which hides everything except the current card and a timer, and can hold the app behind a lock the user set up. It ends when the session ends or the user unlocks.
- **Rules and edge cases:**
  - 1. Focus mode hides navigation, notifications and the planner, and keeps one visible way out.
  - 2. The lock, when the user turned it on, uses the existing focus lock in `packages/core/src/focus-lock` (exists) and never invents a second passcode.
  - 3. An incoming call or a system dialog is never blocked. Only in-app surfaces are.
  - 4. The session records focus minutes separately from session minutes, so a user who leaves focus early still has honest time.
  - 5. A break exits focus mode unless the user chose to keep breaks inside it.
  - 6. Finishing the card set ends focus mode automatically and shows the day summary, not a new empty card.
  - 7. Accessibility: every control in focus mode is reachable by keyboard, and the timer is announced at interval changes only, never every second.
- **Data:** `study_sessions.focusMinutes` (`proposal`); lock settings exist in focus lock storage.
- **API and events:** local only. Events: focus.entered, focus.exited.
- **UI:** full screen card surface with timer, one exit control and an unlock dialog.
- **Repo placement:** `packages/core/src/study-session/focus.ts` (`new`), page `apps/web/app/focus/page.tsx` (exists), lock module `packages/core/src/focus-lock/pin.ts` (exists).
- **Dependencies:** PLN-131, area 8 focus lock, area 16 accessibility.
- **Acceptance:**
  - [ ] Navigation is hidden and one exit control is visible.
  - [ ] The lock reuses the existing passcode and never asks for a new one.
  - [ ] A system dialog is not blocked.
  - [ ] Interval changes are announced once each.
- **Test plan:** UI tests for the exit path and the unlock; accessibility test with a screen reader; manual run with a call arriving.
- **Sources:** our design; the lock module is verified in the tree.
- **Baseline:** `[~]` focus lock and a focus page exist; no link from a session and no separate focus minutes.
- **Arabic and RTL:** The card surface follows card direction, the timer stays LTR numeric, and the exit control sits on the leading side in both directions.
