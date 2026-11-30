# 24.24 Exam session recovery (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-236+). Anchors: exam-sim (verified), sync modules (verified), offline packs (ARE-086 block).

### ARE-236 Autosave during attempts

- **Parent / sub-features:** ARE-020.
- **What it does:** every answer saves locally the moment it changes; an attempt never loses more than the current keystroke.
- **Rules and edge cases:**
  1. Saves are local-first and immediate; sync happens in the background per SYN-001.
  2. The save state shows subtly (saved, saving) without stealing focus (ACC-024).
  3. Draft answers (typed but not committed) restore on resume.
  4. Autosave never blocks answering, even when storage is slow; it queues.
- **Data:** Attempt answer rows; local queue.
- **API and events:** Attempt routes; local store.
- **UI:** Save state indicator.
- **Repo placement:** Exam-sim; sync layer.
- **Dependencies:** ARE-020, ACC-024, SYN-001.
- **Acceptance:**
  - [ ] Killing the app mid-attempt loses at most the uncommitted keystroke (crash test).
- **Test plan:** Crash test; unit.
- **Sources:** Repo code (sync verified).
- **Baseline:** [ ] not built for exams.
- **Arabic and RTL:** Indicator strings are catalog entries.

### ARE-237 Crash and restart recovery

- **Parent / sub-features:** ARE-236.
- **What it does:** after a crash or forced close, reopening the app offers to resume the attempt exactly where it stopped, timer state intact.
- **Rules and edge cases:**
  1. Resume restores question position, answers and the timer's remaining value at the moment of the last save.
  2. The learner can also discard the attempt; discard asks once and logs the reason option.
  3. Timed exams state plainly that the timer kept conceptually running only if the teacher set real-time mode; otherwise it resumes paused.
  4. The resume offer shows once per attempt; dismissing it does not delete data.
- **Data:** Attempt state snapshot (existing concept).
- **API and events:** Attempt routes.
- **UI:** Resume sheet; discard flow.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-020, ARE-198, ARE-236.
- **Acceptance:**
  - [ ] A fixture crash state resumes with identical answers and timer (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sheet strings are catalog entries.

### ARE-238 Network loss during an exam

- **Parent / sub-features:** ARE-236.
- **What it does:** an attempt continues fully offline; results queue and submit when the network returns.
- **Rules and edge cases:**
  1. The exam screen shows a slim offline state, never a blocking modal (ARE-208).
  2. Submission queues locally with a visible pending state on the exam row.
  3. Teacher-graded exams timestamp answers locally; the audit trail (ARE-170) notes the offline window.
  4. Attempts started from offline packs (ARE-086) need no network at any point.
- **Data:** Pending submission rows.
- **API and events:** Attempt routes; sync layer.
- **UI:** Offline state; pending submission.
- **Repo placement:** Exam-sim; sync layer.
- **Dependencies:** ARE-086, ARE-170, ARE-208, ARE-236.
- **Acceptance:**
  - [ ] A full attempt completes with network off and submits on reconnect (integration test).
- **Test plan:** Integration; handler.
- **Sources:** Repo code (sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-239 Device switch mid-attempt

- **Parent / sub-features:** ARE-236.
- **What it does:** a learner can continue an in-progress attempt on another device where the exam policy allows it.
- **Rules and edge cases:**
  1. The policy is per exam (ARE-196 area): allow, allow once, or never; default never for teacher exams.
  2. Switching locks the first device's session; the audit trail records both devices.
  3. Timer state transfers as-of the last synced save; the screen shows that time on resume.
  4. Offline-pack attempts (ARE-086) never switch devices.
- **Data:** Attempt session rows with device binding.
- **API and events:** Attempt routes; sync layer.
- **UI:** Switch policy; resume on new device.
- **Repo placement:** Exam-sim; sync layer.
- **Dependencies:** ARE-086, ARE-170, ARE-196, ARE-236.
- **Acceptance:**
  - [ ] A locked first device cannot continue after the switch (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-240 Clock skew handling

- **Parent / sub-features:** ARE-237.
- **What it does:** timer integrity does not depend on the device clock being right: durations compute from monotonic intervals, wall time only stamps events.
- **Rules and edge cases:**
  1. Remaining time derives from elapsed monotonic time; changing the device clock mid-exam changes nothing.
  2. Event stamps record wall time plus the device's zone; anomalies note in the audit trail (ARE-170).
  3. Server-side submissions re-stamp on arrival; both times store.
  4. The learner sees only the countdown; skew details stay in the trail.
- **Data:** Attempt timing fields.
- **API and events:** Attempt routes.
- **UI:** None beyond the timer.
- **Repo placement:** Exam-sim; grading area.
- **Dependencies:** ARE-123, ARE-170, ARE-237.
- **Acceptance:**
  - [ ] A simulated clock jump does not change remaining time (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No user-facing strings.

### ARE-241 Attempt abandonment rules

- **Parent / sub-features:** ARE-237.
- **What it does:** an attempt left untouched past a policy window (default 48 hours for untimed, `proposal`) closes as abandoned with its answers preserved.
- **Rules and edge cases:**
  1. Abandoned attempts keep all answers and show their state; they never grade unless the teacher grades manually.
  2. Timed exams abandoned past their window close at the timer's end state.
  3. The window is per exam policy; the learner sees it on the resume screen (ARE-237).
  4. Abandonment writes to the audit trail and notifies only when the exam requires it (ARE-161 area).
- **Data:** Attempt state fields; policy window.
- **API and events:** Attempt routes; local job.
- **UI:** Abandoned state on the exam row.
- **Repo placement:** Exam-sim; grading area.
- **Dependencies:** ARE-048, ARE-170, ARE-237.
- **Acceptance:**
  - [ ] A fixture attempt past the window closes abandoned with answers intact (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.
