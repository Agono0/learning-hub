# 24.90 Oral exam scheduling slots depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-648+). Anchors: oral rubrics ARE-68-file, windows ARE-226, accommodations ARE-452, notifications ARE-426.

### ARE-648 Slot model for oral exams

- **Parent / sub-features:** ARE-226.
- **What it does:** oral exams schedule as slots: a window contains per-learner time slots with duration and buffer, assigned by the teacher or chosen by learners.
- **Rules and edge cases:**
  1. Slots carry start, duration and buffer; the slot plan validates against the window bounds.
  2. Assignment modes: teacher-assigned, learner-chosen from open slots, or mixed; the mode states on the window.
  3. Slot times render per ARE-606 dual-zone contract.
  4. A learner holds at most one slot per oral exam; changes log.
  5. The slot plan is visible to enrolled learners with their own slot highlighted; other learners' slots show as busy blocks without names, per ARE-585.
- **Data:** Slot rows per window.
- **API and events:** Exam routes.
- **UI:** Slot plan surfaces.
- **Repo placement:** Exam library; workspaces.
- **Dependencies:** ARE-226, ARE-585, ARE-606.
- **Acceptance:**
  - [ ] Bounds validation (unit test).
  - [ ] Busy-block anonymity (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-649 Learner slot selection flow

- **Parent / sub-features:** ARE-648.
- **What it does:** in learner-chosen mode, slots open for selection at a stated time; the selection flow is first-come with an immediate confirmation.
- **Rules and edge cases:**
  1. The opening time renders with the ARE-606 contract and a countdown on the window.
  2. Selection confirms immediately with a summary; the learner can change to an open slot until a stated cutoff.
  3. Failed selections (slot taken concurrently) offer the nearest open alternatives, stated plainly.
  4. The flow works offline-queueable: a selection made offline confirms or fails on reconnect with the outcome shown, documented.
  5. Cutoff and change rules state before selection opens.
- **Data:** Selection rows with state.
- **API and events:** Exam routes.
- **UI:** Slot selection flow.
- **Repo placement:** Exam library; notifications.
- **Dependencies:** ARE-141, ARE-648, OFF-001.
- **Acceptance:**
  - [ ] Concurrent-take handling (handler test).
  - [ ] Offline queue outcome (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-650 Slot reminders and preparation notes

- **Parent / sub-features:** ARE-648.
- **What it does:** learners get slot reminders with teacher-authored preparation notes attached to the slot.
- **Rules and edge cases:**
  1. Reminders follow ARE-426 rules and learner settings; default reminders at 24 hours and 1 hour `proposal`.
  2. Preparation notes attach per slot or per exam; they render in the reminder and the slot view.
  3. Notes are teacher content in the exam's languages; language tags apply (ARE-480).
  4. Reminders state the slot in the learner's timezone with the home zone alongside.
  5. Missed-slot handling states on the slot view (contact the teacher; makeup per 78-file).
- **Data:** Reminder schedule rows; note attachments.
- **API and events:** Exam routes; notifications.
- **UI:** Reminder content; slot views.
- **Repo placement:** Notifications; exam library.
- **Dependencies:** ARE-426, ARE-480, ARE-576, ARE-648, NCH-001.
- **Acceptance:**
  - [ ] Reminder content accuracy (unit test).
  - [ ] Dual-zone rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes localize per ARE-485.

### ARE-651 Slot accommodations

- **Parent / sub-features:** ARE-648.
- **What it does:** accommodations (ARE-452) apply to slots: extended duration slots mark distinctly in the plan without disclosing the accommodation reason.
- **Rules and edge cases:**
  1. Extended slots compute from the learner's approved accommodation, never manual teacher guesses.
  2. The slot plan shows duration without reason labels; privacy states in the docs.
  3. Accommodated slots count toward the window bounds validation equally.
  4. The learner sees their accommodation applied, with the approval reference (ARE-654).
  5. Teachers see which slots carry accommodations without reasons on the plan view.
- **Data:** Slot rows with accommodation refs.
- **API and events:** Exam routes.
- **UI:** Slot plan surfaces.
- **Repo placement:** Exam library; workspaces.
- **Dependencies:** ARE-452, ARE-648, ARE-654.
- **Acceptance:**
  - [ ] Reason-free display (UI test).
  - [ ] Approval reference linkage (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-652 Oral session conduct record

- **Parent / sub-features:** ARE-648.
- **What it does:** each oral slot produces a conduct record: scheduled time, actual start, duration, rubric used; the record is factual, no behavior scoring.
- **Rules and edge cases:**
  1. The record fills from session events, teacher-confirmed at close.
  2. Deviations (late start, overrun) record factually with optional teacher note.
  3. The record feeds the attempt bundle (ARE-468).
  4. Learners see their own conduct record in their history.
  5. The record excludes any content capture; recordings are out of scope unless proctoring consent (ARE-540) applies, stated.
- **Data:** Conduct rows per slot.
- **API and events:** Exam routes.
- **UI:** Conduct record surfaces.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-468, ARE-540, ARE-648.
- **Acceptance:**
  - [ ] Teacher confirmation step (handler test).
  - [ ] No content capture (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-653 Slot plan export for teachers

- **Parent / sub-features:** ARE-648.
- **What it does:** the slot plan exports as a schedule document (per day, per examiner where multiple), with learner names per workspace policy.
- **Rules and edge cases:**
  1. The export format lists slots in time order with durations and buffers.
  2. Learner names include per the workspace's export policy (ARE-476 rules); anonymized exports use codes.
  3. The document renders print-ready (69-file rules) in the workspace locale.
  4. Multi-examiner plans group by examiner with handoff gaps marked.
  5. The export carries the plan version and generation time.
- **Data:** Export documents.
- **API and events:** Exam routes.
- **UI:** Export action.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-476, ARE-648.
- **Acceptance:**
  - [ ] Policy-scoped naming (unit test).
  - [ ] Print layout (visual check).
- **Test plan:** Unit; visual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic print layout follows ARE-037.
