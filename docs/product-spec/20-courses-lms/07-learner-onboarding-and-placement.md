# 20.7 Learner onboarding and placement

**Status:** reachable - `apps/web/app/api/onboarding/tips/route.ts` exists and the import graph reaches it; `packages/core/tests/courses-enrollment.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-020..077 and PLN-101..187. The course tree is `courses` (`packages/db/src/schema.ts` line 355), `units` (383), `lessons` (about 400) and `courseProjectStages` (526). Onboarding does not exist in the repo; every entry states what is missing. The rule across this file is that onboarding asks only for what it uses immediately and says what it will do with each answer.

### LMS-080 First run: what is asked and what is skipped

- **Parent / sub-features:** LMS-020 area. Children LMS-081 (placement), LMS-082 (goals).
- **What it does:** A new learner sees at most four questions before any course content, each with a reason, and can skip any of them and still reach a working screen.
- **Rules and edge cases:**
  - 1. The questions are: what to study, when they usually study, how long a session usually runs, and whether they want reminders.
  - 2. Every question has a skip, and skipping uses a stated default that the screen names, so a skipped answer is never a silent zero.
  - 3. The whole first run is at most four screens, and the progress is shown as a count of steps, not a percentage that implies more.
  - 4. No account detail beyond the sign in already made is required, and no email confirmation is asked again.
  - 5. The first run can be left at any step and resumed, and the resumed step is the one left.
  - 6. Answers are editable later in settings, and the settings screen names the same questions.
  - 7. Onboarding never asks for a phone number, a photo or a location.
  - 8. A returning user who has answers never sees the first run again, even on a new device.
- **Data:** `onboarding_state` (`new`): user_id, step, completed_at, skipped (jsonb).
- **API and events:** `POST /api/onboarding/step`, `POST /api/onboarding/finish`. Events: `onboarding.completed` (`new`).
- **UI:** `apps/web/app/onboarding/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/onboarding/flow.ts` (`new`, the step list as data).
- **Dependencies:** LMS-020, PLN-110, SOC-605.
- **Acceptance:**
  - [ ] Every question can be skipped and the default is named.
  - [ ] The flow is at most four steps.
  - [ ] No phone, photo or location is requested.
  - [ ] A completed user never sees the flow again.
- **Test plan:** a flow test that every step has a skip and a named default; a test that the step count is four; a test that a completed user is redirected.
- **Sources:** our design; the onboarding questions are compared with `../research/brilliant-inventory-01.md` (product pages, not tested).
- **Baseline:** not building. Reason: section 6 (ONB-1) built the tips wizard (`apps/web/src/components/OnboardingWizard.tsx`, `apps/web/app/api/onboarding/tips/route.ts`), which teaches the app and holds no placement, goals or learner first-run questions, and nothing references LMS-080. The learner placement flow needs the LMS course bank (LMS-073) and a planner start point, so it waits for the courses section. Revisit then.
- **Arabic and RTL:** Each step reads right to left; the step count uses locale digits; the skip label is translated.

### LMS-081 Placement check and the starting point

- **Parent / sub-features:** LMS-080. Children LMS-082.
- **What it does:** A learner can take a short placement check so the plan starts at the right place instead of at lesson one, and the result states what it measured and what it did not.
- **Rules and edge cases:**
  - 1. The check is offered, never required, and skipping starts the course at its first published lesson.
  - 2. The check is at most 15 items (`proposal`) and takes under 10 minutes at the stated pace.
  - 3. The result places the learner at a unit, not at a mark, and says how many items were right without a grade.
  - 4. The result states that a short check is a rough placement and that the plan will adjust as they work.
  - 5. A learner can retake the check once after 7 days (`proposal`) and the later result replaces the placement, with the earlier one kept in history.
  - 6. The placement affects which lessons the plan schedules first and never locks a lesson; every published lesson stays open.
  - 7. Items in the check are drawn from the course's own bank (LMS-073) and are not reused in a graded quiz in the same course.
  - 8. A learner who skips the check is never shown a placement result later as if they had taken it.
- **Data:** `placement_results` (migration 687, built): id, user_id, course_id, correct_count, item_count, placed_unit_id, per_unit (json), bank_version, created_at. A retake adds a row; the newest row is the placement; a skipped check writes no row.
- **API and events:** `GET` and `POST /api/onboarding/placement` (the check, the submission, the skip), `GET /api/onboarding/placement/result` (newest result and history), built. The handler returns the event `placement.check.completed` (registry names take three parts) for the hub to publish.
- **UI:** `apps/web/app/courses/placement/page.tsx` and `apps/web/src/components/PlacementCheck.tsx` (built). The check lives on its own course page; LMS-080's first-run flow is not built, so nothing links to it from onboarding yet.
- **Repo placement:** `packages/core/src/courses/placement.ts` (rules), `packages/db/src/repos/placement.ts` (storage and grading), `apps/web/src/server/handlers/onboarding/placement/` (routes).
- **Dependencies:** LMS-080, LMS-073, LMS-001..008, PLN-110.
- **Acceptance:**
  - [x] The check is optional and skipping starts at the first lesson.
  - [x] The result places at a unit and shows no grade.
  - [x] Placement never locks a lesson.
  - [x] A skipped check produces no result row.
- **Test plan:** unit tests for the placement calculation over fixture answer sets; a test that no lesson access changes; a test that skipping writes nothing.
- **Sources:** our design; placement ideas compared with `../research/moodle-inventory-01.md` (official docs, not tested).
- **Baseline:** `[x]` built (section 6 slice S6-AN, ONB-1). Items join the check when their bank exercise carries a `placementUnit` key naming a unit slug of the course; only multiple choice, multiple answer and true or false items are drawn, at most 15, spread over the units in course order, and those items are kept out of the course's graded exam (rule 7). The placement is the first unit with items that was not shown (at least 60 percent right, a proposal). The course outline and its plan export (ics and csv) start at the placement through `placeOutline`, which calls `scheduleOrder`; rule 6 holds because nothing locks a lesson. The course page links to the check (`PlacementLink`). Gaps: the event is returned by the handler but the hub registry entry that publishes it is a shared edit, and no first-run screen links to the check because LMS-080 is not building. LMS-080 and LMS-082 stay not building.
- **Arabic and RTL:** Items follow their own direction; the result page reads right to left; counts use locale digits.

### LMS-082 Goals and study preferences, captured once

- **Parent / sub-features:** LMS-080, LMS-081. Children LMS-083.
- **What it does:** The learner states a goal and a study preference in one screen, and those answers become the plan's inputs rather than being asked again on every screen.
- **Rules and edge cases:**
  - 1. The goal is one of: finish a course, pass an exam on a date, keep a daily habit, or no goal, and the last option is allowed.
  - 2. A goal with a date requires the date, and the plan uses it as a soft deadline (PLN-180) unless the learner marks it hard.
  - 3. The preference captures a usual session length from 5, 10, 25 or 50 minutes (`proposal`) and a usual time of day.
  - 4. Answers are written to the same records the planner reads, so no second copy exists to drift.
  - 5. Changing a goal later asks whether to rebuild the plan and shows what would change first.
  - 6. A goal of no goal means the planner makes no daily target and says so, rather than inventing one.
  - 7. The reminder preference only sets an intent; the operating system permission is asked later, at the moment the first reminder would fire (LMS-085).
  - 8. None of these answers is shared with a teacher, a group or a league.
- **Data:** `study_goals` (`new`): user_id, goal_kind, target_date, deadline_kind, session_minutes, usual_hour, updated_at.
- **API and events:** `POST /api/onboarding/goals`. Events: `onboarding.goals_set` (`new`).
- **UI:** goals screen in onboarding and a matching section in settings.
- **Repo placement:** `packages/core/src/onboarding/goals.ts` (`new`).
- **Dependencies:** LMS-080, PLN-110, PLN-180, PLN-142.
- **Acceptance:**
  - [ ] No goal is a valid answer and produces no target.
  - [ ] A goal date becomes a soft deadline unless marked hard.
  - [ ] Answers live in the records the planner reads.
  - [ ] Goals are not visible to a teacher or a group.
- **Test plan:** unit tests for each goal kind's effect on the plan; a test that no duplicate preference record exists; a test that the teacher payload excludes goals.
- **Sources:** our design; the goal kinds are compared with `../research/sunsama-inventory-01-planning.md` (product pages, not tested).
- **Baseline:** not building. Reason: section 6 (ONB-1) built the tips wizard (`apps/web/src/components/OnboardingWizard.tsx`, `apps/web/app/api/onboarding/tips/route.ts`), which teaches the app and holds no placement, goals or learner first-run questions, and nothing references LMS-082. The learner placement flow needs the LMS course bank (LMS-073) and a planner start point, so it waits for the courses section. Revisit then.
- **Arabic and RTL:** The goal screen reads right to left; the date uses the user's date order; session lengths use locale digits.

### LMS-083 Enrolment and who may open a course

- **Parent / sub-features:** LMS-082, LMS-060. Children LMS-084.
- **What it does:** A learner enrols in a published course, and the rules state who can open a course, what enrolment adds, and what a course with a closed enrolment looks like.
- **Rules and edge cases:**
  - 1. Only a published course can be enrolled in, and a draft course is not listed in search.
  - 2. Enrolment is open, by invite, or by teacher approval, and the course page states which before the learner tries.
  - 3. An open course enrols in one action and starts progress at zero.
  - 4. A by approval course records a request with a time and shows the learner its state, and the teacher sees the same state.
  - 5. Enrolment never charges anything; there is no price field and no payment step anywhere in the course path.
  - 6. A learner can leave a course, and leaving keeps their progress readable if they return within 90 days (`proposal`).
  - 7. A course that is archived after enrolment keeps the learner's progress readable and blocks new lessons, matching LMS-065.
  - 8. One learner can be enrolled in many courses, and the enrolment list shows each with its last activity.
- **Data:** `enrollments` (`new`): user_id, course_id, state (active, requested, left), enrolled_at, left_at.
- **API and events:** `POST /api/courses/:id/enroll`, `DELETE /api/courses/:id/enroll`. Events: `course.enrolled`, `course.enrollment_requested` (`new`).
- **UI:** course page with an enrol action and an enrolment list page.
- **Repo placement:** `packages/core/src/courses/enrollment.ts` (`new`).
- **Dependencies:** LMS-060, LMS-065, SOC-605.
- **Acceptance:**
  - [x] A draft course cannot be enrolled in and does not appear in search.
  - [x] The enrolment rule is stated before the action.
  - [x] No price or payment step exists in the course path.
  - [x] Leaving keeps progress readable for 90 days.
- **Test plan:** a matrix test of course state against enrol action; a test that no payment field exists in the enrolment record; a fake clock test for the 90 day window.
- **Sources:** our design; the no-money rule restates SOC-401 and LMS-040 in this spec.
- **Baseline:** `[x]` no enrolment exists.
- **Arabic and RTL:** The course page reads right to left; the enrolment state label is translated; dates use locale digits.

### LMS-084 The learner dashboard, and what it hides

- **Parent / sub-features:** LMS-083, PLN-140. Children LMS-085.
- **What it does:** The dashboard shows what to do next, what was done recently and nothing else, and it hides anything the learner has not opted into seeing.
- **Rules and edge cases:**
  - 1. The dashboard has three parts: next up, this week's count, and the courses enrolled.
  - 2. Next up is the next planned block or the next due review, whichever is sooner, and it is one item, not a list.
  - 3. This week's count is items done and the target, with both numbers, and no percentage alone.
  - 4. A learner with no plan sees a build a plan action instead of an empty dashboard.
  - 5. League standing, guild points and badges appear only if the learner joined those, and each has a switch on the dashboard itself.
  - 6. No comparison with other learners appears anywhere on the dashboard.
  - 7. The dashboard is computed on read and cached for at most 60 seconds (`proposal`), and the cache key includes the user.
  - 8. Nothing on the dashboard shows a predicted grade or a completion date the app cannot support.
- **Data:** none new.
- **API and events:** `GET /api/dashboard`. Events: none.
- **UI:** `apps/web/app/dashboard/page.tsx` (treated as new if it does not exist).
- **Repo placement:** `packages/core/src/dashboard/index.ts` (`new`).
- **Dependencies:** LMS-083, PLN-140, PLN-163, SOC-705.
- **Acceptance:**
  - [ ] Next up is exactly one item.
  - [ ] Weekly counts show both done and target.
  - [ ] Social parts appear only after joining and each has a switch.
  - [ ] No predicted grade or completion date appears.
- **Test plan:** unit tests for the next up selection; a test that a non joined learner gets no social part; a cache test that the key includes the user id.
- **Sources:** our design; dashboard ideas compared with `../research/canvas-inventory-02.md` (official docs, not tested).
- **Baseline:** `[ ]` no dashboard contract exists.
- **Arabic and RTL:** The dashboard reads right to left; counts use locale digits; the three parts stack in reading order on a narrow screen.

### LMS-085 Asking for notification permission at the right moment

- **Parent / sub-features:** LMS-084, PLN-142. Children LMS-086.
- **What it does:** The app asks for the operating system notification permission only when a reminder is about to be useful, and explains why in one line before the system dialog appears.
- **Rules and edge cases:**
  - 1. The permission is never requested on first launch or during onboarding.
  - 2. It is requested when the learner sets a first reminder or starts a first plan with reminders on.
  - 3. The explain line states what will be sent and how often, before the system dialog.
  - 4. A refusal is accepted and stored, and the app does not ask again for 30 days (`proposal`), with a settings link instead.
  - 5. A granted permission is recorded, and the app never assumes it stayed granted; the state is re-read on each launch.
  - 6. A revoked permission turns reminders off in the app with one line, rather than failing silently.
  - 7. In app notices do not need the permission and keep working when it is refused.
  - 8. The permission state is never sent to the server beyond a boolean used for support.
- **Data:** none new; a local flag and a server boolean.
- **API and events:** none new.
- **UI:** the explain sheet in the planner and the session screen.
- **Repo placement:** `apps/web/src/lib/notification-permission.ts` (`new`).
- **Dependencies:** PLN-141, PLN-142, LMS-082.
- **Acceptance:**
  - [ ] No permission request on first launch or in onboarding.
  - [ ] The explain line comes before the system dialog.
  - [ ] A refusal is stored and not re-asked for 30 days.
  - [ ] A revoked permission turns reminders off with a line.
- **Test plan:** a flow test asserting no request before a reminder is set; a test for the 30 day re-ask; a test that in app notices still work when refused.
- **Sources:** our design; the permission timing follows PLN-141 in this spec.
- **Baseline:** `[ ]` no permission handling exists.
- **Arabic and RTL:** The explain sheet reads right to left; the settings link text is translated.

### LMS-086 Language and accessibility choices on first run

- **Parent / sub-features:** LMS-085, PLN-167. Children LMS-087.
- **What it does:** The first run offers a language and states that text size and motion follow the system settings, so a learner does not have to hunt for either.
- **Rules and edge cases:**
  - 1. The language defaults to the device language when the app supports it and to English otherwise, and the choice is shown as a step the learner can change.
  - 2. The step states that text size, contrast and reduced motion come from the system and are honoured without a separate app setting.
  - 3. Changing the language later is available in settings and takes effect without a restart.
  - 4. A course whose language differs from the UI language is marked on the course page, so a learner is not surprised mid lesson.
  - 5. The first run is usable with a screen reader, and the step order is the reading order.
  - 6. Numbers, dates and times use the locale of the chosen language from the first screen.
  - 7. The choice is stored per account and applies on a new device after sign in.
  - 8. No language is offered that the app does not have strings for; a partially translated language is marked as partial with its coverage stated.
- **Data:** none new; the user's locale field.
- **API and events:** none new.
- **UI:** language step in onboarding and a settings row.
- **Repo placement:** `packages/core/src/onboarding/locale.ts` (`new`).
- **Dependencies:** LMS-080, PLN-167, REL-705.
- **Acceptance:**
  - [ ] The device language is used when supported.
  - [ ] The step states that system accessibility settings are honoured.
  - [ ] A course in another language is marked on its page.
  - [ ] A partial language shows its coverage.
- **Test plan:** a test that the default locale follows the device when supported; a screen reader pass on the step; a test that locale formatting applies on the first screen.
- **Sources:** our design; the accessibility rules restate PLN-167 in this spec.
- **Baseline:** `[ ]` no locale step exists.
- **Arabic and RTL:** This entry is the RTL entry point: choosing Arabic flips the flow to right to left from the next screen, and the language list shows each language in its own script.

### LMS-087 Changing your answers later, and what it does to the plan

- **Parent / sub-features:** LMS-086, PLN-182. Children none.
- **What it does:** A learner can revisit every onboarding answer in one place, and a change that affects the plan shows what it will do before it does it.
- **Rules and edge cases:**
  - 1. One settings screen lists every onboarding answer with its current value and a change action.
  - 2. A change to a goal, a session length or a ceiling shows a preview of the plan effect before saving.
  - 3. A change to language or reminders saves at once with no plan effect and says so.
  - 4. A change to a goal date that would move a hard deadline requires the deadline kind to be changed first, and the screen says that.
  - 5. Every change is recorded in the plan history (PLN-186) when it affects the plan, and in a settings log when it does not.
  - 6. Reverting a change is possible from the history entry for 30 days (`proposal`).
  - 7. The screen never shows a raw record id or a field name, only the question the learner answered.
  - 8. Clearing an answer returns it to the stated default and says which default was applied.
- **Data:** none new; reads the onboarding records from LMS-080, LMS-082 and PLN-185.
- **API and events:** `GET /api/settings/onboarding`, `PATCH /api/settings/onboarding`. Events: `settings.onboarding_changed` (`new`).
- **UI:** `apps/web/app/settings/study/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/onboarding/settings.ts` (`new`).
- **Dependencies:** LMS-080, LMS-082, PLN-182, PLN-186.
- **Acceptance:**
  - [ ] Every onboarding answer appears on one screen.
  - [ ] A plan affecting change shows a preview first.
  - [ ] A change that affects the plan writes one history entry.
  - [ ] Clearing an answer names the default applied.
- **Test plan:** unit tests for the preview path and the history write; a test that a non plan change writes no history; a test that clearing returns the default.
- **Sources:** our design; the preview rule restates PLN-182 in this spec.
- **Baseline:** `[ ]` no settings screen for these answers exists.
- **Arabic and RTL:** The screen reads right to left; each question is shown in the UI language with the answer in its own direction where it is free text.
