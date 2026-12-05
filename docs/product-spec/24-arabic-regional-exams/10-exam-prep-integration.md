# 24.10 Exam prep planner integration (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-134+). Anchors: `packages/core/src/exam-prep/model.ts` and `plan.ts` (verified: `planExamPrep`, `PREP_DEFAULTS`, `PREP_ASSUMPTIONS`, perDay 30, minGain 0.01, maxReviewsPerCard 3, maxCards 4000 with ceiling 8000, maxHorizonDays 366, maxCardDays 300000). Folder 19 owns general study planning; this file covers the exam-specific planner behavior.

### ARE-134 Prep plan from a profile

- **Parent / sub-features:** ARE-037.
- **What it does:** an exam date with a linked profile builds its prep plan from the profile's decks, not the whole collection, so the plan matches what the exam covers.
- **Rules and edge cases:**
  1. The candidate pool is the union of the profile sections' source decks and topics (ARE-002), capped by maxCards (verified 4000, ceiling 8000).
  2. When the pool truncates, the plan says so through the existing `truncated` flag (verified) and names the count considered.
  3. A profile with passages or oral questions plans only the reviewable card part and lists what the plan cannot cover.
  4. Plan assumptions render from `PREP_ASSUMPTIONS` (verified) in the UI locale.
- **Data:** Prep plan request gains profileId; pool resolution reads the profile snapshot.
- **API and events:** Prep plan route (existing) with the profile parameter.
- **UI:** Plan page per exam date; the not-covered list.
- **Repo placement:** `packages/core/src/exam-prep/` (existing) with pool resolution (new).
- **Dependencies:** ARE-002, ARE-037.
- **Acceptance:**
  - [ ] A plan over a profile touches only its decks (unit test).
  - [ ] Truncation shows the count (UI test).
- **Test plan:** Unit; handler; UI.
- **Sources:** Repo code (verified flags and assumptions).
- **Baseline:** [~] planner exists; profile-scoped pools are new.
- **Arabic and RTL:** Assumption strings are catalog entries.

### ARE-135 Horizon and capacity guardrails

- **Parent / sub-features:** ARE-134.
- **What it does:** the planner's existing guardrails become user-visible states instead of silent limits.
- **Rules and edge cases:**
  1. An exam more than 366 days away (verified maxHorizonDays) refuses with a plain message, never a silently shortened plan (verified intent).
  2. When days times cards would exceed maxCardDays (verified 300000), the planner reduces the pool to the weakest cards and says so, matching the `truncated` semantics.
  3. A past or same-day exam shows the `expired` state (verified flag) with a same-day cram offer instead of a plan.
  4. Per-day caps (perDay default 30, maxPerDay 500, verified) are user-adjustable within bounds and show the unit (reviews per day).
- **Data:** Plan options (verified `PrepOptions`).
- **API and events:** Prep plan route returns the guardrail states.
- **UI:** Plan page states for each guardrail.
- **Repo placement:** Exam-prep module (existing); plan UI.
- **Dependencies:** ARE-134.
- **Acceptance:**
  - [ ] Each guardrail has a test hitting its exact boundary.
- **Test plan:** Unit boundary tests; UI states.
- **Sources:** Repo code (verified constants).
- **Baseline:** [x] guardrails exist in code; [ ] their UI states.
- **Arabic and RTL:** State strings are catalog entries with plural forms.

### ARE-136 Rest days and weekly rhythm

- **Parent / sub-features:** ARE-134.
- **What it does:** the plan respects rest weekdays and the user's week start, so a plan never silently schedules onto days the learner keeps free.
- **Rules and edge cases:**
  1. restWeekdays (verified) mark no-review days; the plan page shows them as rest (verified PlanDay.rest).
  2. Rest weekday choice is per exam date, defaulting from the user's weekend setting (CAL-002).
  3. The planner never moves a review from a rest day onto an adjacent day without saying so; the day list shows the redistribution.
  4. Week boundaries in the plan view follow CAL-001.
- **Data:** Plan options restWeekdays (verified).
- **API and events:** Prep plan route.
- **UI:** Plan day list with rest markers.
- **Repo placement:** Exam-prep module; plan UI.
- **Dependencies:** CAL-001, CAL-002, ARE-134.
- **Acceptance:**
  - [ ] A plan with Friday rest shows zero reviews on Fridays (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified fields).
- **Baseline:** [x] rest days exist in the model; [ ] settings link.
- **Arabic and RTL:** Day names from CLDR; rest markers are text, not color only (ACC-003).

### ARE-137 Readiness estimate display

- **Parent / sub-features:** ARE-134.
- **What it does:** the plan page shows predicted exam-day recall with its confidence and assumptions, labeled as an estimate, never as a predicted score.
- **Rules and edge cases:**
  1. Baseline and planned mean recall (verified PrepSummary fields) show side by side with the gain.
  2. The confidence level (verified ReadinessConfidence) shows in plain words with the reason (little history versus solid history).
  3. belowTarget (verified) names how many seen cards stay under target after the plan.
  4. Every figure links the assumptions text (ARE-134 rule 4); no figure appears without the estimate label.
- **Data:** PrepSummary (verified).
- **API and events:** Prep plan route.
- **UI:** Plan summary card.
- **Repo placement:** Plan UI.
- **Dependencies:** ARE-134.
- **Acceptance:**
  - [ ] The summary renders every verified field with labels (UI test).
- **Test plan:** UI; unit formatting (FMT-001).
- **Sources:** Repo code (verified).
- **Baseline:** [x] model exists; [ ] display rules.
- **Arabic and RTL:** Percent formatting per FMT-001; labels are catalog entries.

### ARE-138 Plan adherence and drift

- **Parent / sub-features:** ARE-134.
- **What it does:** as days pass, the plan compares done versus planned and restates the forecast, without rewriting history.
- **Rules and edge cases:**
  1. Each plan day records planned versus completed reviews; missed reviews roll into the remaining days with the gain rule (minGain, verified) reapplied.
  2. A drift banner appears when completion falls under 70 percent of planned over the last 7 days (`proposal`), offering to rescale perDay.
  3. Replanning creates a new forecast from today; past days keep their original numbers.
  4. The plan never shames: copy states facts and options.
- **Data:** Plan adherence rows (new). New migration, number assigned at implementation.
- **API and events:** Prep plan route with adherence state.
- **UI:** Drift banner; day list states.
- **Repo placement:** Exam-prep module; plan UI.
- **Dependencies:** ARE-134, ARE-135.
- **Acceptance:**
  - [ ] Rolling missed reviews keeps maxReviewsPerCard (verified 3) (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified constants); drift rule is a proposal.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner strings are catalog entries.

### ARE-139 Cram mode for the final days

- **Parent / sub-features:** ARE-134.
- **What it does:** inside a chosen window before the exam (default 3 days, `proposal`) the learner can switch to cram: higher per-day caps, all weakest cards, no new cards.
- **Rules and edge cases:**
  1. Cram raises perDay to a chosen value within maxPerDay (verified 500) and sets draw to weakest_first (ARE-013).
  2. Cram ignores the daily review cap setting (SET-030) and says so, per that setting's session rule.
  3. Cram sessions are ordinary reviews under the hood: they write normal review state through the scheduler.
  4. The cram banner shows days left in the user's zone (CAL-024).
- **Data:** Cram flag on the plan session; no new tables.
- **API and events:** Prep plan route with the cram option.
- **UI:** Cram toggle on the plan page inside the window.
- **Repo placement:** Exam-prep module; review flow (folder 10 owns).
- **Dependencies:** ARE-013, ARE-134, SET-030.
- **Acceptance:**
  - [ ] Cram pool orders weakest first (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified bounds).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Days-left string is plural-sensitive (I18N-005).

### ARE-140 Plan sharing for teachers

- **Parent / sub-features:** ARE-008.
- **What it does:** a teacher shares the exam date and its plan parameters into the workspace so members get the same countdown and structure, with their own card state.
- **Rules and edge cases:**
  1. Sharing copies the date, profile version and plan options; each member's plan computes from their own recall state.
  2. Members can adjust their perDay and rest days locally; the teacher's structure (exam date, pool) stays fixed.
  3. The teacher sees aggregate adherence (ARE-038 thresholds apply), never per-member review contents.
  4. Unsharing leaves member plans running with the copied parameters.
- **Data:** Share rows (ARE-008 mechanism).
- **API and events:** Share routes; prep plan route per member.
- **UI:** Share action on the exam date; member plan pages.
- **Repo placement:** Exam handlers; exam-prep module.
- **Dependencies:** ARE-008, ARE-038, ARE-134.
- **Acceptance:**
  - [ ] Two members get different plans from the same share (handler test with fixtures).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-141 Post-exam plan wind-down

- **Parent / sub-features:** ARE-134.
- **What it does:** when the exam date passes, the plan closes: leftover planned reviews return to normal scheduling and the exam row archives (ARE-082).
- **Rules and edge cases:**
  1. Reviews not done by the exam day re-enter the normal queue per the scheduler, not as a backlog lump.
  2. The plan page switches to a retrospective: planned versus done, readiness estimate versus the recorded outcome when one exists (ARE-084).
  3. The retrospective states that estimates are recall model outputs, not score predictions (PREP_ASSUMPTIONS wording, verified).
  4. Reactivating the same exam (a resit) creates a fresh plan with a new date.
- **Data:** Plan state field (active, closed).
- **API and events:** Prep plan route.
- **UI:** Retrospective page; resit action.
- **Repo placement:** Exam-prep module; exams area.
- **Dependencies:** ARE-082, ARE-084, ARE-134.
- **Acceptance:**
  - [ ] Leftover reviews appear in the normal queue the next day (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (assumptions verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Retrospective strings are catalog entries.
