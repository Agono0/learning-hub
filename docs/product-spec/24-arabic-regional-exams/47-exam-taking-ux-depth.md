# 24.47 Exam-taking UX depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-387+). Anchors: exam-sim page (verified interfaces), autosave ARE-279, navigator ARE-281, accessibility ARE-320 block.

### ARE-387 Question surface layout

- **Parent / sub-features:** ARE-281.
- **What it does:** the question screen fixes its layout: stimulus top, question, options, action bar bottom; nothing moves between questions.
- **Rules and edge cases:**
  1. The action bar holds flag, navigator, and next-previous; its contents never shift position per question type.
  2. Long stimuli collapse behind an expander with a visible line count.
  3. The layout passes the accessibility checks (ARE-321, ARE-323) at all text scales (ARE-325).
  4. RTL mirrors the layout fully; action icons mirror where directional.
  5. The layout renders within the performance budget (DSH-005) per question change.
- **Data:** None.
- **API and events:** Local rendering.
- **UI:** Question screen.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-281, ARE-321, ARE-323, ARE-325, DSH-005.
- **Acceptance:**
  - [ ] No layout shift across question types (UI test).
  - [ ] Budget met on question change (CI test).
- **Test plan:** UI; CI.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Full mirroring verified on fixtures.

### ARE-388 Answer confidence marking

- **Parent / sub-features:** ARE-387.
- **What it does:** the learner optionally marks confidence (sure, unsure) per question; confidence shows in review and practice targeting.
- **Rules and edge cases:**
  1. Confidence is optional per question and never affects scoring.
  2. Unsure-but-correct questions feed targeted practice (ARE-316) as weak evidence, marked as such.
  3. The control is two taps maximum and keyboard accessible (ARE-324).
  4. Confidence shows on the navigator (ARE-281) with a distinct marker.
  5. Teachers never see confidence marks; the scope (ARE-289) says so.
- **Data:** Confidence flag per answer.
- **API and events:** Attempt routes.
- **UI:** Confidence control; navigator marker.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-281, ARE-289, ARE-316, ARE-324, ARE-387.
- **Acceptance:**
  - [ ] Scoring ignores confidence (unit test).
  - [ ] Scope excludes confidence (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Markers are direction-neutral.

### ARE-389 Question scratchpad

- **Parent / sub-features:** ARE-387.
- **What it does:** each question has a per-question scratchpad for notes during the attempt, saved with the attempt and visible in review.
- **Rules and edge cases:**
  1. Scratchpad content autosaves like answers (ARE-279).
  2. Teachers never see scratchpads; the scope statement (ARE-289) lists this exclusion.
  3. The scratchpad is plain text, sanitized like all content (verified validateCardContent).
  4. In review mode the scratchpad shows read-only next to the question.
  5. Scratchpads export with the learner's own attempt export (ARE-291).
- **Data:** Scratchpad text per question-attempt.
- **API and events:** Attempt routes.
- **UI:** Scratchpad panel.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-279, ARE-289, ARE-291, ARE-387.
- **Acceptance:**
  - [ ] Scratchpad persists through recovery (handler test).
  - [ ] Scope excludes scratchpads (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (cards validation verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bidi-safe editing.

### ARE-390 Break handling in long exams

- **Parent / sub-features:** ARE-155.
- **What it does:** exams with sections allow scheduled breaks between sections where the teacher enables them; timers pause per the exam's rules.
- **Rules and edge cases:**
  1. The exam definition states break positions and durations; learners see them before starting.
  2. Break screens show remaining break time and the resume action; no question content shows during breaks.
  3. Unscheduled pauses follow the attempt-pause rules (ARE-279 block) with their limits stated.
  4. Breaks never extend the total window (ARE-350); the math shows on the pre-start screen.
  5. Offline packets (ARE-301) carry break definitions.
- **Data:** Break definitions per exam; break events on attempts.
- **API and events:** Attempt routes.
- **UI:** Break screen.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-155, ARE-279, ARE-301, ARE-350.
- **Acceptance:**
  - [ ] Timer math matches definition (unit test).
  - [ ] No content visible during break (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-391 Attempt end-of-exam review pass

- **Parent / sub-features:** ARE-387.
- **What it does:** before final submit, a review pass lists unanswered, unsure (ARE-388) and flagged questions with jump-back.
- **Rules and edge cases:**
  1. The pass shows counts per category with direct jumps.
  2. Submitting with unanswered questions asks once with the count; the choice is remembered per exam.
  3. The pass is always available, even when the teacher disabled mid-exam navigation (ARE-196 options).
  4. Timer keeps running during the pass; the pass header shows remaining time.
  5. The pass works offline identically.
- **Data:** Computed from attempt state.
- **API and events:** Attempt routes.
- **UI:** Review pass screen.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-196, ARE-281, ARE-387, ARE-388.
- **Acceptance:**
  - [ ] Counts match attempt state (unit test).
  - [ ] Timer visible and running (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-392 Post-submit confirmation and receipt

- **Parent / sub-features:** ARE-391.
- **What it does:** after submit, a confirmation screen shows a receipt: submitted time, question count, sync state, and what happens next.
- **Rules and edge cases:**
  1. The receipt lists next steps factually (grading queue, publish timing if the teacher stated it).
  2. Offline submits show queued-for-sync state and update in place when sync completes (OFF-003 pattern).
  3. The receipt is reachable later from the attempt detail.
  4. No score hints appear on the receipt before publish.
  5. The receipt exists in both locales from day one.
- **Data:** Receipt rows per attempt.
- **API and events:** Attempt routes.
- **UI:** Receipt screen.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-217, ARE-391, OFF-003.
- **Acceptance:**
  - [ ] Receipt reachable later (UI test).
  - [ ] Queued state updates on sync (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship together.
