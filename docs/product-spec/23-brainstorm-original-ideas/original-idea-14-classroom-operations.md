> ORIGINAL IDEAS (proposals, separate count). Child-data rules and re-identification are unresolved. Dedup against channels and leagues.

# Original idea lane, chunk 14: classroom and teacher operations

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN. Child-data rules are OPEN, not solved.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-Z1 (original idea) Assignments as scoped goals, not as shared decks

**Problem.** A teacher assigning work usually shares a deck and a due date. That gives every student the same cards at the same pace, ignores what each student already knows, and makes the teacher's view a list of completion rather than of learning. It also leaks the whole deck, including answers, to students who have not studied it yet.

**Proposed behavior.**

- An assignment is a scope plus a target: a set of topics or a query over the class's shared bank, a due date, and a per-student goal expressed as coverage or mastery, not as a card count.
- Each student gets a personal selection from the scope, so a student who already knows half the items is not forced through them.
- The teacher sees per-student progress against the goal, and can see the scope's items without seeing which items a student has not yet reached.
- The assignment can require a check (a short assessment) before the due date, with the check drawn from the scope.
- Students can request more time, and the request is a visible item for the teacher rather than a private message that gets lost.

**Data.**

- `assignment(id, class_id, scope_query, goal_metric, due_at, check_policy)`.
- `assignment_student(assignment_id, student_id, selection_ref, goal_target, status)`.
- `extension_request(assignment_id, student_id, reason, status)`.

**UI.**

- A teacher page with the class as rows and goal progress as a bar, sortable by risk.
- A student view with the goal in plain words and the days remaining.

**API.**

- `POST /classes/{id}/assignments` and `GET /assignments/{id}/progress`.
- `POST /assignments/{id}/extension-requests`.

**Risks and unresolved choices.**

- Goal metrics differ by subject and by teacher. A coverage goal and a mastery goal produce different behavior, and the app must not silently convert one to the other.
- Per-student selection makes the class experience uneven, which some teachers dislike. The design should allow a "same set for everyone" mode.
- Extension requests can become a queue nobody answers. Without a deadline policy, the feature adds work.

**Grounding.**

- None needed for the mechanic. The pedagogical effect of personalized selection is not established here (UNCERTAIN).

---

## OI-Z2 (original idea) Class analytics that inform the teacher without ranking students publicly

**Problem.** Dashboards default to leaderboards because they are easy to compute. In a classroom, a public ranking of students by accuracy or streak is a social weapon, and it measures compliance more than learning. At the same time, a teacher needs to know who is falling behind and which topics the class as a whole has not learned.

**Proposed behavior.**

- Analytics have two layers: a private teacher layer with per-student detail, and a class layer with aggregates only, no names.
- The teacher sees risk indicators (a student who has not reviewed in N days, a student whose accuracy dropped after a content change) rather than a ranking.
- Topic-level aggregates show where the class is weak, with a count of students below a threshold, and a link to the items involved.
- Any view that could be shown to students is a separate, opt-in surface, and it shows the student their own progress against their own past, never against peers.
- Export produces aggregates by default, with per-student data behind an explicit action and a logged reason.

**Data.**

- `class_metric(class_id, topic, students_below_threshold, median_accuracy, window)`.
- `student_risk(class_id, student_id, signal, severity, computed_at)`.
- `export_event(class_id, scope, requested_by, reason, ts)`.

**UI.**

- A class heat map by topic, and a risk list sorted by severity.
- An export dialog that states what is included.

**API.**

- `GET /classes/{id}/analytics?layer=class|teacher`.
- `POST /classes/{id}/exports` with a reason.

**Risks and unresolved choices.**

- Aggregates can still identify individuals in a small class. A minimum group size is needed, and the app must suppress a cell rather than show it.
- Risk signals can be wrong and can stigmatize a student. The teacher should see the evidence, not only the label.
- Teachers will ask for rankings anyway. The product can offer a private ranking, but should not put it on a shared screen by default.

**Grounding.**

- None needed for the mechanic. This is a privacy and ethics design choice, not a technical constraint.

---

## OI-Z3 (original idea) A minimal guardian report, with child-data rules left open

**Problem.** Parents and guardians want to know that study is happening and how it is going. The obvious report, a full activity feed with accuracy and timestamps, is a surveillance tool, and for minors it is a data-protection problem that varies by country. Many products solve it by exporting everything, which is the wrong default.

**Proposed behavior.**

- A guardian report contains a small, fixed set of facts: sessions completed in the period, topics covered, and one line on what the student is working on next. No per-item accuracy, no timestamps, no comparison to other students.
- The student sees the report before it is sent and can add a note. The report is not a secret channel.
- The guardian can request more detail, and the request goes to the student and the teacher, not directly to the data.
- Reports are opt-in per guardian, with a stated retention period and a delete action.
- The app records who viewed what, so a data request can be answered.

**Data.**

- `guardian_link(student_id, guardian_id, status, consent_ref)`.
- `guardian_report(student_id, period, facts_json, student_note, sent_at)`.
- `access_log(viewer_id, subject_id, scope, ts)`.

**UI.**

- A one-page report with three sections and a note field for the student.
- A guardian settings page with the retention period and the delete control.

**API.**

- `POST /guardian-reports` (draft), `POST /guardian-reports/{id}/send`.
- `GET /students/{id}/access-log`.

**Risks and unresolved choices.**

- Child-data rules differ by jurisdiction, and this file does not evaluate any of them (OPEN). Age thresholds, verifiable consent, and deletion rights need a legal review before this ships anywhere.
- A minimal report may not satisfy a guardian who wants detail, and the pressure will be to expand it. The product needs a stated limit, not a configurable one.
- The student's ability to see and annotate the report is a safeguard, but it can also create family conflict the app is not equipped to handle.

**Grounding.**

- None cited. This entry deliberately leaves the legal question open rather than asserting a rule.

---

## OI-Z4 (original idea) Co-teacher permissions with an audit trail

**Problem.** A class rarely has one teacher. A co-teacher, a substitute, or a teaching assistant needs access, and the usual options are too much (full admin) or too little (nothing). When content changes, nobody can tell who changed what, and when a substitute takes over, they inherit a class with invisible edits.

**Proposed behavior.**

- Roles are scoped: view class, edit content, publish assignments, view analytics, manage rosters. A person can hold several scopes without becoming an admin.
- Every change to class content or assignments records the actor, the time, and the diff, in a log the class owner can read.
- Access expires by default: a substitute's grant carries an end date, and the app reminds the owner before it lapses.
- A co-teacher cannot delete content the owner authored; they can propose changes, which the owner accepts.
- Removing a person revokes their scopes immediately and keeps their audit entries.

**Data.**

- `class_grant(class_id, user_id, scopes[], granted_by, expires_at)`.
- `audit_entry(class_id, actor, action, target, diff_ref, ts)`.

**UI.**

- A people page with scope checkboxes and an expiry date.
- An audit feed filtered by actor and by target.

**API.**

- `POST /classes/{id}/grants` and `DELETE /classes/{id}/grants/{grant_id}`.
- `GET /classes/{id}/audit?actor=&since=`.

**Risks and unresolved choices.**

- Scope design is easy to get wrong: an "edit content" scope that also allows publishing is a hidden escalation. Each scope needs a written definition and a test.
- Audit logs are personal data and grow. Retention and access to the log itself need rules.
- Small schools will not manage expiry dates. Defaults must be safe without maintenance.

**Grounding.**

- None needed for the mechanic.

---

## OI-Z5 (original idea) A classroom session that works with no connection

**Problem.** Classrooms often have unreliable connectivity, and a lesson that depends on a live service fails at the worst moment. A teacher with thirty students cannot troubleshoot logins and sync errors while teaching.

**Proposed behavior.**

- A class session can run fully offline: the teacher's device holds the session's items and the roster, students join over a local connection or by scanning a code, and results sync when a connection returns.
- The session is designed for a shared moment: one prompt on the board, individual answers on devices, and a results summary for the teacher at the end.
- If a student's device never syncs, their answers stay on the device and are attributed when it does, with the session id preserved.
- The teacher can export the session results to a file at the end, so the lesson is not lost if sync fails entirely.
- Conflicts (a student answered twice, or the teacher edited an item mid-session) are resolved by a stated rule and shown in the session log.

**Data.**

- `offline_session(session_id, class_id, item_ids[], roster[], started_at, closed_at)`.
- `session_answer(session_id, student_id, item_id, answer, answered_at, synced_at)`.
- `session_conflict(session_id, student_id, item_id, resolution, ts)`.

**UI.**

- A teacher control with one big start and one big end, and a status line showing how many devices have reported.
- A per-student row that shows "not reported" rather than a zero.

**API.**

- `POST /offline-sessions` to create and `POST /offline-sessions/{id}/answers` for batched sync.
- `GET /offline-sessions/{id}/export` for a file.

**Risks and unresolved choices.**

- Local networking is a platform problem: discovery, permissions, and captive portals all interfere. The simplest reliable path may be a QR code carrying the session key plus a shared network the teacher controls, and that has to be tested in real classrooms.
- Attribution without a live identity check is spoofable. For low-stakes classwork that may be acceptable; for graded work it is not.
- Offline sessions create a second source of truth for a class. Merging it with online data needs an explicit rule, not an implicit one.

**Grounding.**

- None needed for the mechanic. Connectivity conditions in any specific school are UNKNOWN here.
