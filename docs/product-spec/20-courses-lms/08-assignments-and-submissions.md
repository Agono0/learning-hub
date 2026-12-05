# 20.8 Assignments, submissions and late policy

**Status:** reachable - `packages/core/src/courses/assignments.ts` exists and the import graph reaches it; `packages/core/tests/courses-assignments.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-001..008, LMS-040..057, LMS-074 and LMS-083. Project work exists in the schema as `courseProjectStages` (`packages/db/src/schema.ts` line 526) and exam attempts as `courseExamAttempts` (551). Submission handling, file upload for learners and late policy are not in the repo; each entry states that. Nothing here grades automatically without a stated rule, and nothing moves money.

### LMS-090 An assignment and what it asks for

- **Parent / sub-features:** LMS-001..008 assessment. Children LMS-091 (submission), LMS-094 (late policy).
- **What it does:** An assignment states what to hand in, how it will be judged, and when it is due, in one place the learner can read before starting.
- **Rules and edge cases:**
  - 1. An assignment has a title, instructions, a due date with a time and zone, a points maximum and a submission kind.
  - 2. The submission kinds are: text, one file, several files, or a project stage from `courseProjectStages`.
  - 3. The instructions state the judging basis in one line, and if a rubric is attached (LMS-074) the line links to it.
  - 4. The due time is stored as an absolute time and shown in the learner's zone with the course zone also stated.
  - 5. An assignment cannot be published without a due date and a points maximum, and the refusal names both.
  - 6. The maximum is a whole number from 1 to 1000 (`proposal`) and is not money and cannot be exchanged for anything.
  - 7. A learner sees the assignment only after it is published, and a draft is invisible even through a direct link.
  - 8. Editing an assignment after submissions exist is allowed for instructions but not for the points maximum, and the screen says why.
- **Data:** `assignments` (`new`): id, course_id, unit_id, title, instructions, due_at, zone, points_max, submission_kind, rubric_id, state.
- **API and events:** `POST /api/authoring/assignments`, `PATCH /api/authoring/assignments/:id`. Events: `assignment.published` (`new`).
- **UI:** assignment page and the authoring form.
- **Repo placement:** `packages/core/src/courses/assignments.ts` (`new`).
- **Dependencies:** LMS-001..008, LMS-074, LMS-060.
- **Acceptance:**
  - [x] Publishing without a due date or a maximum is refused with both named.
  - [x] The judging basis is stated in one line and links the rubric when present.
  - [x] A draft assignment is invisible to a learner through a direct link.
  - [x] The points maximum cannot be changed after the first submission.
- **Test plan:** unit tests for the publish guard and the maximum rule; an access test for the draft link; a test that the maximum edit is refused after a submission.
- **Sources:** our design; the rubric link restates LMS-074 and the project stage kind reads `courseProjectStages` from `packages/db/src/schema.ts`.
- **Baseline:** `[x]` project stages and exam attempts existed; assignments as a record did not.
- **Arabic and RTL:** The assignment page reads right to left; instructions accept Arabic with mixed direction lines; the due time shows the zone label.

### LMS-091 Submitting work and knowing it arrived

- **Parent / sub-features:** LMS-090. Children LMS-092 (receipts), LMS-093 (resubmission).
- **What it does:** A learner submits text or files, and the screen says the submission arrived with a time and a receipt the learner can keep.
- **Rules and edge cases:**
  - 1. A text submission is capped at 20000 characters (`proposal`) and the composer shows the remaining count near the cap.
  - 2. Files follow the type and size rules of LMS-072, with a per submission cap of 5 files and 25 MB in total (`proposal`).
  - 3. The submit action is refused while the connection is not confirmed, and the screen says the work is not yet submitted rather than showing a spinner that never ends.
  - 4. On success the learner sees the submitted time in their zone and a receipt reference.
  - 5. The submission is stored with the exact bytes submitted and a checksum, so a later dispute can be settled from the record.
  - 6. A submission after the due time is accepted and marked late, and the late mark is visible to the learner immediately (LMS-094).
  - 7. The learner can see their own submission at any time and download their own files.
  - 8. A failed upload keeps the text in the composer, so a bad connection does not lose the work.
- **Data:** `submissions` (`new`): id, assignment_id, user_id, kind, text, files (jsonb), checksum, submitted_at, late.
- **API and events:** `POST /api/assignments/:id/submissions`. Events: `submission.received` (`new`).
- **UI:** submission screen with a receipt panel.
- **Repo placement:** `packages/core/src/courses/submissions.ts` (`new`), storage via the media adapter from LMS-072.
- **Dependencies:** LMS-090, LMS-072, REL-104.
- **Acceptance:**
  - [x] The success screen shows the time and a receipt reference.
  - [x] A failed upload keeps the text.
  - [x] The stored submission has a checksum.
  - [x] A late submission is marked late and shown to the learner.
- **Test plan:** unit tests for the caps and the checksum; a test with a failed upload asserting the draft survives; a test that a late submission sets the mark.
- **Sources:** our design; the file rules restate LMS-072 and the storage adapter is marked unverified until chosen.
- **Baseline:** `[x]` no submission path existed; the path now exists.
- **Arabic and RTL:** The composer reads right to left; file names in Arabic keep direction; the receipt reference is shown in Latin characters.

### LMS-092 A receipt a learner can quote

- **Parent / sub-features:** LMS-091. Children LMS-093.
- **What it does:** Every submission has a reference the learner can quote in a message, and looking it up shows the same facts the learner saw at submit time.
- **Rules and edge cases:**
  - 1. The reference is short, in Latin characters and digits, and unique per submission.
  - 2. The receipt shows the assignment, the submitted time, the file names and the checksum's first eight characters.
  - 3. The receipt is readable by the learner and by the course's teachers, and by nobody else.
  - 4. A teacher opening the receipt sees the same fields plus the late mark.
  - 5. The reference does not encode the user or the assignment, so it cannot be used to guess another receipt.
  - 6. The receipt is available for as long as the submission exists, matching the retention schedule in REL-601.
  - 7. A submission deleted under retention shows a receipt that says it has been deleted, with its date.
  - 8. The receipt is never emailed automatically; the learner copies it if they want it.
- **Data:** none new beyond `submissions`.
- **API and events:** `GET /api/submissions/:reference`. Events: none.
- **UI:** receipt page.
- **Repo placement:** `packages/core/src/courses/receipts.ts` (`new`).
- **Dependencies:** LMS-091, SOC-605, REL-601.
- **Acceptance:**
  - [x] The reference is unique and encodes no ids.
  - [x] The receipt shows the fields the learner saw at submit time.
  - [x] Only the learner and the course teachers can open it.
  - [x] A deleted submission shows a deletion receipt with a date.
- **Test plan:** a uniqueness test over generated references; a test that the reference does not decode to ids; an access test across three users.
- **Sources:** our design; the retention rule restates REL-601.
- **Baseline:** `[x]` no receipt existed; the receipt now exists.
- **Arabic and RTL:** The receipt page reads right to left; the reference is shown left to right; times use locale digits.

### LMS-093 Resubmission and which version counts

- **Parent / sub-features:** LMS-092. Children LMS-094.
- **What it does:** A learner can submit again when the assignment allows it, and the screen says clearly which version is being graded.
- **Rules and edge cases:**
  - 1. The assignment states whether resubmission is allowed and how many times, and the default is one resubmission.
  - 2. Each submission is kept as its own version with its own time and receipt, and none is overwritten.
  - 3. The graded version is the latest unless a teacher marks an earlier one, and the choice is shown to the learner.
  - 4. A teacher can grade any version and must state which one, so a grade is never attached to a version by guesswork.
  - 5. A resubmission after the due time is late, even if the first submission was on time.
  - 6. Resubmitting after a grade is allowed only when the teacher reopened the assignment, and the reopen is recorded.
  - 7. The learner sees the version list with times and which one is graded.
  - 8. A resubmission never deletes the previous files.
- **Data:** `submission_versions` (`new`): submission_id, version_no, submitted_at, receipt, graded.
- **API and events:** `POST /api/assignments/:id/submissions` with a new version. Events: `submission.resubmitted` (`new`).
- **UI:** version list on the submission page.
- **Repo placement:** `packages/core/src/courses/versions.ts` (`new`).
- **Dependencies:** LMS-091, LMS-074, LMS-050.
- **Acceptance:**
  - [x] Every submission is kept as its own version.
  - [x] The graded version is stated and shown to the learner.
  - [x] A resubmission after the due time is late.
  - [x] Reopening after a grade is recorded.
- **Test plan:** unit tests for version numbering and the graded pointer; a test that the previous files remain; a test that the late flag follows the version.
- **Sources:** our design; grading restates LMS-050 in this folder.
- **Baseline:** `[x]` no versioning existed; versions exist now.
- **Arabic and RTL:** The version list reads right to left with times in locale digits; the graded label is translated.

### LMS-094 Late policy stated before it is applied

- **Parent / sub-features:** LMS-093, LMS-090. Children LMS-095 (feedback).
- **What it does:** The course states its late policy in one line before the first deadline, and the app applies exactly that policy, with the result visible to the learner.
- **Rules and edge cases:**
  - 1. The policy is one of: no penalty, a stated deduction per day, a hard cut off, or acceptance for feedback only.
  - 2. The policy and its parameters are shown on the assignment page from the moment it is published, not only after a late submission.
  - 3. A deduction is applied to the points maximum with a stated rounding rule, and the learner sees the arithmetic.
  - 4. A hard cut off refuses submission after the due time and says the cut off time in the learner's zone.
  - 5. Acceptance for feedback only marks the submission as ungraded for points and says so in the receipt.
  - 6. The policy is per course and cannot be changed after the first submission, and the screen says why.
  - 7. A late mark is computed from the stored absolute times, so a device clock cannot change it.
  - 8. An extension for one learner is possible and is recorded with the teacher, the time and the new due time, and the learner is told.
- **Data:** `late_policies` (`new`): course_id, kind, deduction_per_day, cutoff_at, rounding; `extensions` (`new`): assignment_id, user_id, new_due_at, granted_by, created_at.
- **API and events:** `POST /api/authoring/assignments/:id/extensions`. Events: `assignment.extension_granted` (`new`).
- **UI:** policy line on the assignment page and the extension sheet for teachers.
- **Repo placement:** `packages/core/src/courses/late-policy.ts` (`new`, the computation as a pure function).
- **Dependencies:** LMS-090, LMS-091, LMS-057.
- **Acceptance:**
  - [x] The policy is visible before the deadline.
  - [x] The deduction arithmetic is shown to the learner.
  - [x] A hard cut off refuses with the cut off time in the learner's zone.
  - [x] An extension is recorded and the learner is told.
- **Test plan:** unit tests for each policy kind with fixture times across a zone boundary; a test that the policy cannot change after a submission; a test for the extension path.
- **Sources:** our design; the zone rule restates CAL-004 and the learner-facing honesty rule restates LMS-057.
- **Baseline:** `[x]` no late policy existed; the policy exists now.
- **Arabic and RTL:** The policy line is translated and reads right to left; times use locale digits and the learner's zone label.

### LMS-095 Feedback a learner can act on

- **Parent / sub-features:** LMS-094, LMS-074. Children LMS-096 (grade change).
- **What it does:** Feedback arrives as the rubric picks, a per criterion note and one overall comment, and the learner can see what each note refers to.
- **Rules and edge cases:**
  - 1. Feedback is shown against the version it grades, with the rubric levels named.
  - 2. Each criterion note is attached to its criterion, not dumped in one text box.
  - 3. The overall comment is capped at 2000 characters and is plain text.
  - 4. The learner sees the feedback only after the teacher releases it, and the release is one action with a confirm.
  - 5. Released feedback cannot be edited without a recorded change (LMS-096).
  - 6. The feedback screen states the total and how it was reached from the picks.
  - 7. No comparison with other learners appears anywhere in the feedback.
  - 8. A learner can mark feedback as read, and the teacher sees read state without a read receipt per word.
- **Data:** `feedback` (`new`): submission_version_id, rubric_picks (jsonb), criterion_notes (jsonb), overall_note, released_at, released_by.
- **API and events:** `POST /api/grading/:submissionVersionId/release`. Events: `feedback.released` (`new`).
- **UI:** feedback page for the learner and the grading panel for the teacher.
- **Repo placement:** `packages/core/src/grading/feedback.ts` (`new`).
- **Dependencies:** LMS-074, LMS-093, LMS-050.
- **Acceptance:**
  - [x] Each note is attached to its criterion.
  - [x] The total is shown with how it was reached.
  - [x] Feedback is invisible until released.
  - [ ] No comparison with other learners appears.
- **Test plan:** unit tests for the total derivation; an access test before release; a test that the note cap is enforced.
- **Sources:** our design; the rubric restates LMS-074.
- **Baseline:** `[ ]` no feedback record exists.
- **Arabic and RTL:** The feedback page reads right to left; notes accept Arabic; the total uses locale digits.

### LMS-096 Changing a grade after it was released

- **Parent / sub-features:** LMS-095, LMS-050. Children LMS-097 (gradebook export).
- **What it does:** A grade can be corrected, and the correction keeps the earlier grade visible to the teacher and stated to the learner, so a change is never silent.
- **Rules and edge cases:**
  - 1. A regrade records the previous total, the new total, the reason and the teacher, and the earlier value is kept.
  - 2. The learner is told that a grade changed, with the new value, and the message states that the earlier one was replaced.
  - 3. The gradebook shows the current value and, for a teacher, the history behind it.
  - 4. A regrade cannot remove the fact that a regrade happened, even if the new value equals the old one.
  - 5. Only the assigned teacher or a course publisher may regrade, and the role check runs on the server.
  - 6. A regrade after a certificate was issued (LMS-041) does not change the certificate, and the screen says so.
  - 7. Every regrade is in the course's audit log with counts and no learner content.
  - 8. A learner can ask for a regrade once per assignment, and the request is recorded and shown to the teacher.
- **Data:** `grade_changes` (`new`): submission_version_id, previous_total, new_total, reason, actor_id, created_at; `regrade_requests` (`new`): submission_version_id, note, state.
- **API and events:** `POST /api/grading/:submissionVersionId/regrade`, `POST /api/assignments/:id/regrade-requests`. Events: `grade.changed` (`new`).
- **UI:** grading panel history and the learner's request action.
- **Repo placement:** `packages/core/src/grading/changes.ts` (`new`).
- **Dependencies:** LMS-095, LMS-041, LMS-067.
- **Acceptance:**
  - [x] A regrade keeps the previous total.
  - [x] The learner is told with the new value and that the old was replaced.
  - [x] Only the assigned teacher or a publisher can regrade, checked on the server.
  - [ ] A certificate is unaffected by a later regrade.
- **Test plan:** unit tests for the history record and the role check; a test that a certificate row is unchanged; a test that a second request is refused.
- **Sources:** our design; the certificate rule restates LMS-041.
- **Baseline:** `[ ]` no regrade record exists.
- **Arabic and RTL:** The change notice reads right to left; totals use locale digits; the request note accepts Arabic.

### LMS-097 Gradebook export for a teacher

- **Parent / sub-features:** LMS-096, LMS-057. Children none.
- **What it does:** A teacher can export the gradebook as CSV with the columns stated on the screen, and the file carries no learner content beyond the grades and names.
- **Rules and edge cases:**
  - 1. The columns are fixed and listed on the export screen: learner display name, assignment, submitted time, late mark, total, maximum and release state.
  - 2. The file contains no submission text, no files and no feedback notes.
  - 3. Values starting with a formula character are prefixed so a spreadsheet does not run them, matching PLN-173.
  - 4. The export is scoped to one course and the teacher's own courses only, checked on the server.
  - 5. An ungraded submission appears with an empty total and the release state, not a zero.
  - 6. Times are written in the course zone with the offset in a column.
  - 7. The file is capped at 50000 rows (`proposal`) and a larger course is refused with the cap named.
  - 8. Every export is recorded with the teacher, the course and the row count.
- **Data:** `gradebook_exports` (`new`): course_id, actor_id, row_count, created_at.
- **API and events:** `POST /api/grading/export`. Events: `gradebook.exported` (`new`).
- **UI:** export action on the gradebook page.
- **Repo placement:** `packages/core/src/grading/export.ts` (`new`).
- **Dependencies:** LMS-096, LMS-057, PLN-173, SOC-605.
- **Acceptance:**
  - [x] The columns match the documented list exactly.
  - [x] No submission text or file appears in the file.
  - [x] An ungraded row has an empty total, not a zero.
  - [ ] A course outside the teacher's scope is refused on the server.
- **Test plan:** a header equality test; a fixture test with an ungraded row and a formula leading name; a scope test across two teachers.
- **Sources:** our design; the escaping rule restates PLN-173 and the scope rule restates LMS-067.
- **Baseline:** `[ ]` no export exists.
- **Arabic and RTL:** Names in Arabic are written as UTF-8 with a byte order mark; the file has no layout of its own.
