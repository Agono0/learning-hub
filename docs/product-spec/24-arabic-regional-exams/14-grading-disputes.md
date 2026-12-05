# 24.14 Grading review and disputes (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-166+). Anchors: grading entries ARE-040..059 and attempt storage in folder 24 files 04 and 03; exam-sim interfaces in `apps/web/src/app/[locale]/(app)/tools/exam-sim/page.tsx` (verified).

### ARE-166 Question flag during an exam

- **Parent / sub-features:** ARE-020.
- **What it does:** during a simulation the learner flags a question as unclear, suspected-wrong, or check-later without pausing the timer.
- **Rules and edge cases:**
  1. Flag kinds: unclear wording, suspected wrong key, check later; each is one tap from the question screen.
  2. Flags are visible on the review screen and in the attempt record.
  3. Flagging never changes timing, scoring, or grading.
  4. Flags on teacher-made exams reach the teacher as a list, never as per-learner identity unless the learner chooses to attach their name.
- **Data:** Flag rows on the attempt. New migration, number assigned at implementation.
- **API and events:** Attempt routes.
- **UI:** Flag control; review screen markers.
- **Repo placement:** Exam-sim; attempt storage.
- **Dependencies:** ARE-020, ARE-048.
- **Acceptance:**
  - [ ] Flags persist from exam screen to review screen (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (sim interfaces verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Flag labels are catalog entries.

### ARE-167 Regrade request to a teacher

- **Parent / sub-features:** ARE-048.
- **What it does:** on a teacher-graded exam the learner requests a regrade of specific answers with a short note.
- **Rules and edge cases:**
  1. The request lists the answers in question, each with an optional note; whole-exam regrade is a separate explicit choice.
  2. The teacher sees original score, the request, and the learner's note; the learner sees request state (sent, in review, answered).
  3. A regrade replaces the score only when the teacher publishes a new grade; both versions stay in the audit trail (ARE-170).
  4. The learner can withdraw an unanswered request.
- **Data:** Regrade request rows. New migration, number assigned at implementation.
- **API and events:** Grading routes.
- **UI:** Request sheet; teacher review list.
- **Repo placement:** Grading area; exams area.
- **Dependencies:** ARE-048, ARE-166, ARE-170.
- **Acceptance:**
  - [ ] A withdrawn request disappears from the teacher's list (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-168 Answer-key challenge on self-made exams

- **Parent / sub-features:** ARE-045.
- **What it does:** on the learner's own exams, a suspected wrong key opens a fix flow: see the key, correct it, and choose whether past attempts regrade.
- **Rules and edge cases:**
  1. Correcting a key asks explicitly: regrade affected attempts or leave them.
  2. Regrading replays auto-grading only; manually graded answers stay untouched.
  3. The change and its regrade choice write to the audit trail (ARE-170).
  4. Statistics pages (ARE-142) recompute from the new attempt states and mark the change.
- **Data:** Key change rows; attempt updates.
- **API and events:** Grading routes; stats routes.
- **UI:** Challenge sheet; regrade choice.
- **Repo placement:** Grading area; stats page.
- **Dependencies:** ARE-045, ARE-142, ARE-170.
- **Acceptance:**
  - [ ] Regrading changes only auto-graded answers (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (grading concept).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-169 Appeal window setting for teachers

- **Parent / sub-features:** ARE-167.
- **What it does:** teachers set how long after publishing a grade the learners can request regrades: a number of days or no limit.
- **Rules and edge cases:**
  1. Default 14 days (`proposal`); no-limit is an explicit choice.
  2. The exam's published result shows the deadline in the viewer's zone (CAL-024).
  3. After the window, the request action explains the closed state instead of hiding.
  4. The teacher can extend the window per exam; extensions are logged.
- **Data:** Window field on the exam; extension log.
- **API and events:** Grading routes.
- **UI:** Window setting; request screen states.
- **Repo placement:** Grading area; exams area.
- **Dependencies:** ARE-048, ARE-167, CAL-024.
- **Acceptance:**
  - [ ] A request after the deadline is refused with the closed message (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Deadline strings format per FMT-004.

### ARE-170 Grading audit trail

- **Parent / sub-features:** ARE-048.
- **What it does:** every grading event (auto grade, manual grade, regrade, key change) appends to a per-attempt audit trail.
- **Rules and edge cases:**
  1. Each entry records what changed, who or what changed it, and when (zone-stamped, CAL-024).
  2. The trail is append-only; no edit or delete path exists in the product.
  3. The learner sees the trail for their own attempts; the teacher sees it for their exams.
  4. The trail exports with the statistics export (ARE-149) as a section.
- **Data:** Audit rows per attempt. New migration, number assigned at implementation.
- **API and events:** Attempt routes.
- **UI:** Trail view on the statistics page.
- **Repo placement:** Grading area; stats page.
- **Dependencies:** ARE-048, ARE-149, CAL-024.
- **Acceptance:**
  - [ ] A regrade produces exactly one new trail entry (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Event strings are catalog entries.

### ARE-171 Second-grader workflow

- **Parent / sub-features:** ARE-167.
- **What it does:** a teacher assigns a second grader to an exam; the two grades reconcile through the teacher, never automatically.
- **Rules and edge cases:**
  1. The second grader sees answers without the first grade (blind) unless the teacher unchecks blind.
  2. Disagreements list per answer with both grades; the teacher picks the final per answer or in bulk.
  3. The final pick writes to the audit trail with both inputs referenced (ARE-170).
  4. The learner sees the final grade only, plus that a second review happened when the teacher chooses to show it.
- **Data:** Second-grade rows. New migration, number assigned at implementation.
- **API and events:** Grading routes.
- **UI:** Second-grader queue; reconciliation screen.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-048, ARE-167, ARE-170.
- **Acceptance:**
  - [ ] Blind mode hides the first grade in the second grader's responses (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-172 Score adjustment with reason

- **Parent / sub-features:** ARE-170.
- **What it does:** a teacher adjusts a final score directly (bonus, penalty, correction) with a mandatory reason shown to the learner.
- **Rules and edge cases:**
  1. The adjustment records delta, reason, and author; the original computed score stays visible.
  2. The learner's statistics page shows both computed and final scores with the reason.
  3. Adjustments never change per-answer grades; they sit on top.
  4. The audit trail (ARE-170) carries every adjustment.
- **Data:** Adjustment rows. New migration, number assigned at implementation.
- **API and events:** Grading routes.
- **UI:** Adjustment action; score display.
- **Repo placement:** Grading area; stats page.
- **Dependencies:** ARE-048, ARE-142, ARE-170.
- **Acceptance:**
  - [ ] An adjusted attempt shows both scores (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers per FMT-001.

### ARE-173 Anonymized grading mode

- **Parent / sub-features:** ARE-171.
- **What it does:** teachers grade a whole exam without learner names; names reveal after publishing or per answer by explicit action.
- **Rules and edge cases:**
  1. Anonymized mode shows a per-attempt code instead of the name across the grading queue.
  2. Revealing early is one explicit action per attempt and writes to the audit trail.
  3. The mode is per exam, set before grading starts; switching mid-way is allowed and logged.
  4. Aggregate statistics (ARE-038) work the same in both modes.
- **Data:** Mode flag on the exam; reveal log.
- **API and events:** Grading routes.
- **UI:** Queue in anonymized mode; reveal action.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-038, ARE-048, ARE-170.
- **Acceptance:**
  - [ ] Queue responses contain codes, not names, in anonymized mode (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Codes render per FMT-001 digit rules.
