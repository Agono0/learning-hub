# 24.18 Exam integrity, light touch (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-196+). These entries cover honest-exam mechanics the teacher controls. No surveillance: no camera, no screen recording, no keylogging. Anchors: exam-sim page (verified), attempt storage (existing concept).

### ARE-196 Attempt lockdown options per exam

- **Parent / sub-features:** ARE-020.
- **What it does:** the teacher chooses per exam: allow leaving the app (default), warn on leave, or end the attempt on leave.
- **Rules and edge cases:**
  1. Warn-on-leave logs each leave event with duration into the attempt record (ARE-170 trail).
  2. End-on-leave shows the rule before start and requires an explicit acknowledgment.
  3. Leaving means losing app focus for more than 5 seconds (`proposal`); brief notifications do not count.
  4. The learner always sees the active mode on the pre-start screen.
- **Data:** Mode field per exam; leave events per attempt.
- **API and events:** Attempt routes.
- **UI:** Pre-start rule line; leave warnings.
- **Repo placement:** Exam-sim; attempt storage.
- **Dependencies:** ARE-020, ARE-170.
- **Acceptance:**
  - [ ] Each mode behaves as specified on a simulated leave (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rule strings are catalog entries.

### ARE-197 Question and option shuffling

- **Parent / sub-features:** ARE-010.
- **What it does:** the teacher sets shuffling per exam: question order, option order, both, or none; each attempt gets its own seed.
- **Rules and edge cases:**
  1. The seed stores with the attempt, so review shows exactly what the learner saw.
  2. Shuffling never splits a passage from its questions (ARE-010 passage rule wins).
  3. Option shuffle keeps the key mapping correct through grading (ARE-045).
  4. Printed exports (ARE-149) print the learner's seen order when exporting an attempt.
- **Data:** Seed field per attempt (existing concept).
- **API and events:** Attempt routes; grading routes.
- **UI:** Shuffle settings in exam setup.
- **Repo placement:** Exam-sim; grading area.
- **Dependencies:** ARE-010, ARE-045, ARE-149.
- **Acceptance:**
  - [ ] Same seed reproduces the same order (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (sim interfaces verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No direction-specific behavior.

### ARE-198 Time-boxed sections

- **Parent / sub-features:** ARE-020.
- **What it does:** sections can carry their own time limits inside a timed exam; the screen shows per-section time and moves on when it ends.
- **Rules and edge cases:**
  1. A section time end locks that section's answers and opens the next; the overall timer keeps running.
  2. The learner sees per-section time remaining; warnings follow ARE-123 thresholds.
  3. Unanswered questions in a locked section grade as unanswered, never as wrong.
  4. Teachers see per-section time use in results (ARE-145).
- **Data:** Section time fields; answer lock states.
- **API and events:** Attempt routes.
- **UI:** Section timer; lock transition.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-020, ARE-123, ARE-145.
- **Acceptance:**
  - [ ] Locked section answers cannot change after its time ends (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Timer digits per FMT-001 choice.

### ARE-199 One-attempt and multi-attempt policies

- **Parent / sub-features:** ARE-020.
- **What it does:** the teacher sets attempt policy: single attempt, N attempts, or unlimited, plus which attempt counts (last, best, first).
- **Rules and edge cases:**
  1. The exam row shows attempts remaining and the counting rule before start.
  2. Single-attempt exams warn explicitly on the pre-start screen.
  3. The counting rule applies to statistics (ARE-146) and aggregates (ARE-038) consistently.
  4. Teachers can grant an extra attempt per member; grants are logged (ARE-170).
- **Data:** Policy fields; grant rows.
- **API and events:** Attempt routes; stats routes.
- **UI:** Policy settings; attempts line.
- **Repo placement:** Exam setup; exams area.
- **Dependencies:** ARE-020, ARE-038, ARE-146, ARE-170.
- **Acceptance:**
  - [ ] Each counting rule computes the displayed score as specified (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-200 Answer review embargo

- **Parent / sub-features:** ARE-048.
- **What it does:** the teacher delays answer review until a date or until all members finish, so early finishers cannot leak keys.
- **Rules and edge cases:**
  1. Embargo choices: until date, until all submitted, or none; the learner sees which applies after submitting.
  2. During embargo the result screen shows score only, no per-answer review.
  3. Lifting the embargo notifies members (ARE-159 area).
  4. The audit trail records embargo lifts (ARE-170).
- **Data:** Embargo fields per exam; lift events.
- **API and events:** Attempt routes.
- **UI:** Result screen embargo state.
- **Repo placement:** Grading area; exam-sim.
- **Dependencies:** ARE-048, ARE-159, ARE-170.
- **Acceptance:**
  - [ ] Embargoed attempts hide per-answer data in API responses (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries; dates per CAL-024.

### ARE-201 Integrity summary for teachers

- **Parent / sub-features:** ARE-196.
- **What it does:** the teacher's result view includes an integrity summary: leave events, time anomalies, and answer-pattern flags, presented as facts to review, never as verdicts.
- **Rules and edge cases:**
  1. Each flag shows its evidence (timestamps, durations) with a dismiss-with-note action.
  2. Flags never change grades automatically; only the teacher acts (ARE-172).
  3. The summary states plainly that flags are signals, not proof.
  4. Dismissed flags stay visible with the teacher's note in the audit trail.
- **Data:** Flag rows per attempt.
- **API and events:** Attempt routes; grading routes.
- **UI:** Integrity panel; dismiss action.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-170, ARE-172, ARE-196, ARE-198.
- **Acceptance:**
  - [ ] Flags never alter scores without a teacher action (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Panel strings are catalog entries.

### ARE-202 Learner integrity statement

- **Parent / sub-features:** ARE-196.
- **What it does:** where a teacher requires it, the pre-start screen shows a short honesty statement the learner acknowledges per attempt.
- **Rules and edge cases:**
  1. The statement text is the teacher's own (free text, `[unverified]` content) with a plain default provided.
  2. Acknowledgment records with the attempt (ARE-170).
  3. The statement never claims monitoring capabilities the app does not have.
  4. Requiring it is per exam; self-study exams never show it.
- **Data:** Statement text; acknowledgment rows.
- **API and events:** Attempt routes.
- **UI:** Pre-start acknowledgment.
- **Repo placement:** Exam-sim; exam setup.
- **Dependencies:** ARE-170, ARE-196.
- **Acceptance:**
  - [ ] An attempt stores its acknowledgment (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Default statement ships in the catalog with Arabic translation.
