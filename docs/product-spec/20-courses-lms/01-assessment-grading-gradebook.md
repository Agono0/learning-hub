# 20. Courses and LMS: assessment, grading, gradebook, completion

**Status:** reachable - `packages/core/src/argumentation/cer-engine.ts` exists and the import graph reaches it; `packages/core/tests/cer-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Sources are research files only (GPL and AGPL products, ideas only, docs read, nothing executed). Every schema and API here is our design, not a claim about another product's internals. The repo has courses, course exam attempts, course path and exam prep today, and no assignment, submission, grade or gradebook tables (checked in `packages/db/src/schema.ts`). Google Classroom concepts overlap and earn no extra credit, see `../research/classroom-inventory-01-api-contract.md` (default-state doc conflict unresolved).

### LMS-001 Assignment with three separate dates

- **Parent / sub-features:** area 20 course assignments. Children: LMS-002 states, LMS-003 attempts.
- **What it does:** A teacher creates an assignment with an optional open date, due date and cut-off date. Each does one job: open date blocks early submission, due date marks late, cut-off date removes the submit action.
- **Rules and edge cases:**
  1. Open date blocks submitting but the instructions stay readable.
  2. After the due date, a submission is accepted and flagged late.
  3. After the cut-off date, submit is not offered. The page shows the cut-off date so the learner can tell it is closed.
  4. Each date can be empty. No due date shows as 'No due date'.
  5. A grade-by reminder date is for the teacher and appears only once at least one learner has submitted.
  6. All dates are stored as UTC instants and shown in the viewer's time zone (CAL-004).
  7. Dates must be ordered open, due, cut-off. The editor rejects other orders with a message.
- **Data:** `assignments` table (`new`): id, courseId, title, instructions, openAt, dueAt, cutoffAt, gradeByAt, requireSubmit, allowedAttempts. No assignment table exists today (checked in schema.ts).
- **API and events:** `GET/POST /api/assignments`, `PATCH /api/assignments/:id`. Events: assignment.created, assignment.due-changed.
- **UI:** Assignment editor with the three date fields in one row, each clearable, plus a time-zone note.
- **Repo placement:** `packages/core/src/assignments/model.ts` (`new`), repo `packages/db/src/repos/assignments.ts` (`new`), handlers under `apps/web/src/server/handlers/assignments` (`new`), page `apps/web/app/courses` (existing, add a tab). Migration 040 or later in `packages/db/src/migrations/` (`new`); schema in `packages/db/src/schema.ts`.
- **Dependencies:** LMS-020 course model, CAL-004, NTF-003.
- **Acceptance:**
  - [ ] A submission before openAt is rejected and the instructions still render.
  - [ ] A submission between dueAt and cutoffAt is stored with late=true.
  - [ ] After cutoffAt no submit control is rendered and the API returns a clear error.
  - [ ] Saving dates in the wrong order shows an error and saves nothing.
- **Test plan:** Unit tests on a pure `submissionWindow(now, assignment)` function; handler tests; e2e for the editor.
- **Sources:** Moodle assignment settings, see `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown). The page states the three-date split (official docs, not tested). Whether a late flag shows to the learner is not stated there.
- **Baseline:** [ ] Not present. `courses`, `courseExamAttempts`, `courseProjectStages` exist, there is no assignment table.
- **Arabic and RTL:** Dates display in the chosen calendar and numerals (I18N-006, LAN-006). Date row mirrors in RTL.

### LMS-002 Submission states and teacher actions

- **Parent / sub-features:** area 20 course. Parent of LMS-004 grading.
- **What it does:** A submission moves through draft, submitted, locked and reopened. A teacher can lock a submission or revert it to draft, one at a time or in bulk.
- **Rules and edge cases:**
  1. With 'require submit' on, a learner edits a draft freely and cannot edit after submitting.
  2. Revert-to-draft is allowed for a teacher and is refused when the grade is locked.
  3. Every transition writes an event row with actor and time, so history is shown.
  4. Bulk actions return a result per row, so a partial failure is visible.
  5. Revert is idempotent: reverting a draft changes nothing and says so.
  6. Group assignments can require every member to contribute before the group counts as submitted, and the outstanding members are listed.
- **Data:** `submissions` (assignmentId, userId or groupId, state, attemptNo, late, lockedBy) and `submission_events` (`new`). Migration 040 or later in `packages/db/src/migrations/` (`new`); schema in `packages/db/src/schema.ts`.
- **API and events:** `POST /api/submissions/:id/revert-draft`, `POST /api/submissions/bulk`. Events: submission.submitted, submission.reverted.
- **UI:** State chip with the three actions, bulk bar, event history drawer.
- **Repo placement:** `packages/core/src/assignments/states.ts` (`new`), handlers `apps/web/src/server/handlers/assignments`.
- **Dependencies:** LMS-001, HIS-001 for the event pattern.
- **Acceptance:**
  - [ ] Editing a submitted submission is refused until reverted.
  - [ ] Bulk revert on 10 rows with 1 locked returns 9 ok and 1 refused with a reason.
  - [ ] The event history lists every transition in order.
  - [ ] Group quorum keeps the group in draft until the last member contributes.
- **Test plan:** State machine table test; handler tests; manual bulk run.
- **Sources:** Moodle submission and group settings, see `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown) (official docs, not tested). Schema and API are our design.
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Chip text and action labels from the catalog, with direction-aware icons (LAN-004).

### LMS-003 Attempts as a budget with a grant policy

- **Parent / sub-features:** LMS-001.
- **What it does:** An assignment has a cap on attempts. A further attempt is granted manually, after grading, or until the learner passes. The grant policy is stored.
- **Rules and edge cases:**
  1. Unlimited is allowed.
  2. When the cap is reached, the submission cannot be reopened without a grant.
  3. A grant never resets the late flag of an earlier attempt (the source does not say what happens, so this is our choice and is testable).
  4. Each attempt keeps its own files and grade.
  5. The learner sees 'attempt 2 of 3'.
- **Data:** `attemptNo` on submissions, `grantPolicy` on assignments. Same migration as LMS-001.
- **API and events:** `POST /api/submissions/:id/grant-attempt`.
- **UI:** Attempt counter on the learner view, grant button on the teacher view.
- **Repo placement:** `packages/core/src/assignments/attempts.ts` (`new`).
- **Dependencies:** LMS-002.
- **Acceptance:**
  - [ ] Cap of 2 blocks a third attempt until granted.
  - [ ] Policy 'until pass' grants automatically while the grade is below the pass mark.
  - [ ] Late flag of attempt 1 is unchanged after a grant.
- **Test plan:** Unit tests per policy.
- **Sources:** Moodle attempts in `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown). Late-flag behavior on grant is unstated in the source, so it is our decision.
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Counter uses the numeral setting.

### LMS-004 Grading with rubric and marking-guide forms

- **Parent / sub-features:** area 20 course. Children: LMS-005 release.
- **What it does:** A teacher grades with a rubric or a per-criterion marking guide. The form has a status (draft or ready) and a version. Editing a form in use flags existing grades 'needs review' and never rescores silently.
- **Rules and edge cases:**
  1. Only a ready form can grade.
  2. A rubric raw score maps to the activity grade by a stated mapping shown to the grader.
  3. Each grade stores formId and formVersion.
  4. A version mismatch on write returns 'needs review' instead of overwriting.
  5. A form can be copied to a new activity. Site-level sharing is a separate decision.
  6. Feedback has separate channels: comment, inline comment, files, audio. Each is optional.
- **Data:** `grading_forms`, `form_criteria`, `grades` with `formVersion` (`new`). Migration 040 or later in `packages/db/src/migrations/` (`new`); schema in `packages/db/src/schema.ts`.
- **API and events:** `PUT /api/grades/:id` carries `formVersion`.
- **UI:** Rubric grid, status banner above the form, needs-review badge.
- **Repo placement:** `packages/core/src/grading/` (`new`). Existing rubric-like code is under `packages/core/src/argumentation/cer-engine.ts` only, `unknown` whether reusable.
- **Dependencies:** LMS-001, LMS-002.
- **Acceptance:**
  - [ ] A draft form cannot be used to grade.
  - [ ] Editing a used form marks existing grades needs-review and leaves scores unchanged.
  - [ ] Raw 12 on a form mapped to 30 yields the stored grade (mapping test).
- **Test plan:** Unit tests for mapping and version check; e2e grading.
- **Sources:** Moodle grading in `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown) (the vendor worked example is not our validation). Canvas rubric concepts overlap and earn no extra credit, see `../research/canvas-inventory-01-assessment-api.md` (AGPL, ideas only, API contract, unexecuted).
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Rubric grid mirrors in RTL, criteria text uses `dir=auto`.

### LMS-005 Marking workflow and grade release

- **Parent / sub-features:** LMS-004.
- **What it does:** Grades move through states such as not marked, in marking, marking completed, in review, ready for release, released. Learners see a grade only when it is released. With two required markers, each mark is stored apart from the final grade.
- **Rules and edge cases:**
  1. Learners cannot see grades before release.
  2. Changing state on a locked or overridden grade reports no change.
  3. Anonymous marking hides identity and the final grade until reveal.
  4. Bulk release returns one result per row.
  5. Release time is recorded and an event is emitted for notifications (NTF-003).
  6. The source does not say whether learners see a 'marked, not released' state, so the default is: they do not.
- **Data:** `workflowState`, `releasedAt` on grades; `marker_marks` for multi-marker (`new`).
- **API and events:** `POST /api/grades/:id/release`, bulk variant.
- **UI:** Release board with a column per state and an inert locked row.
- **Repo placement:** `packages/core/src/grading/release.ts` (`new`).
- **Dependencies:** LMS-004, NTF-003.
- **Acceptance:**
  - [ ] A marking-completed grade is not returned by the learner API.
  - [ ] Bulk release of 5 with 1 locked returns the right split.
  - [ ] Two markers store two marks and the final grade is separate.
- **Test plan:** Handler tests assert the learner API never leaks unreleased grades.
- **Sources:** Moodle marking workflow in `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown) (official docs, not tested).
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** State names from the glossary (I18N-008).

### LMS-006 Quiz behaviours, attempts and review options

- **Parent / sub-features:** area 20 course. Related: exam-prep.
- **What it does:** A quiz is built from a question bank. Its behaviour (deferred, immediate, interactive with tries, adaptive, certainty-based) changes when feedback and grades appear. Review options control what a learner sees and when.
- **Rules and edge cases:**
  1. Behaviour is a property of the quiz.
  2. Interactive tries equal hints plus one, at least three.
  3. Certainty-based marking can give a negative question score. Our decision: the quiz total is floored at zero, and this is stated in the UI (the source does not say).
  4. An answer after the close time is stored and not graded.
  5. Final grade from several attempts: highest, average, first or last.
  6. The right answer cannot be shown if 'the attempt' is hidden. The editor disables that cell.
  7. A conditional question stays hidden until the earlier one is answered.
- **Data:** `quizzes`, `quiz_attempts`, `quiz_responses` (`new`). `courseExamAttempts` (schema.ts:551) stores score, passed and per-question results as JSON and can stay the exam-side table. Migration 040 or later in `packages/db/src/migrations/` (`new`); schema in `packages/db/src/schema.ts`.
- **API and events:** `POST /api/quizzes/:id/attempts`, `PUT /api/attempts/:id/responses`.
- **UI:** Quiz settings with a small review grid, attempt view, per-question check.
- **Repo placement:** `packages/core/src/exam-prep/` (existing, extend), new `packages/core/src/quiz/` (`new`). Existing UI `apps/web/app/exam-sim`.
- **Dependencies:** LMS-001, card and question types in area 10.
- **Acceptance:**
  - [ ] Switching behaviour changes whether feedback shows during the attempt.
  - [ ] A confident wrong answer in CBM yields the documented negative, total floored at 0.
  - [ ] Highest and Last track the right attempt.
  - [ ] An answer after close is saved and not graded.
- **Test plan:** Unit tests per behaviour; e2e attempt flow.
- **Sources:** Moodle quiz in `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown). The 67% and 80% bands are the vendor's and are not adopted without a decision. Offline attempt limits are noted there.
- **Baseline:** [~] `exam-prep` and `exam-sim` exist with attempts and pass/fail. Behaviours and review grid are [ ].
- **Arabic and RTL:** Question text uses `dir=auto`. Timers follow numerals.

### LMS-007 Completion rules and access restrictions on the same node

- **Parent / sub-features:** area 20 course. Related: course-path.
- **What it does:** Each course item can have completion rules (viewed, score reached, marked by learner) and access restrictions (date, grade, group, another item's completion). The path view shows both on one node.
- **Rules and edge cases:**
  1. Rules combine with all or any.
  2. A restriction reads completion and grade data, it never copies thresholds.
  3. A gated item shows what it needs ('needs: pass quiz 3'). The source does not say whether gated items are hidden or locked, so our default is visible and locked.
  4. A teacher override can complete an item and is recorded as an override.
  5. Many restrictions collapse behind 'show more'.
- **Data:** `completion_rules`, `restriction_rules` typed rows (`new`). The course path module already has `model`, `graph`, `frontier`, `schedule` and `lint` files. Migration 040 or later in `packages/db/src/migrations/` (`new`); schema in `packages/db/src/schema.ts`.
- **API and events:** `GET /api/courses/:id/path` returns each node with `unlocked` and unmet conditions.
- **UI:** Path view node with chips.
- **Repo placement:** `packages/core/src/course-path/` (existing: `frontier.ts` likely owns unlock logic, `unknown`, read it first), `packages/core/src/curriculum/progress.ts`.
- **Dependencies:** LMS-001, LMS-006.
- **Acceptance:**
  - [ ] A node gated on a pass stays locked until the grade is reached.
  - [ ] An override is stored with actor and time.
  - [ ] The API returns the unmet conditions as data.
- **Test plan:** Unit tests on frontier with rule fixtures.
- **Sources:** Moodle completion and restrictions in `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown). Dedup against existing course-path entries is required before any credit.
- **Baseline:** [~] `course-path` has a frontier and graph. Typed rules are [ ].
- **Arabic and RTL:** Condition text and chips from the catalog.

### LMS-008 Gradebook categories, weights and periods

- **Parent / sub-features:** area 20 course.
- **What it does:** A course gradebook groups items in categories with weights and shows a total. Grading periods can limit what counts. When periods are defined but no item falls in any of them, the total covers all items.
- **Rules and edge cases:**
  1. Aggregation methods are explicit and shown to the teacher.
  2. Excluded items do not count.
  3. Changing a weight recalculates totals and records who changed it.
  4. Missing grades follow a stated rule (count as zero or skip). This is a setting, default skip.
  5. A grade change history is kept.
- **Data:** `grade_categories`, `grade_items`, `grade_history` (`new`).
- **API and events:** `GET /api/courses/:id/gradebook`.
- **UI:** Gradebook table with category rows and a weights panel.
- **Repo placement:** `packages/core/src/grading/gradebook.ts` (`new`).
- **Dependencies:** LMS-004.
- **Acceptance:**
  - [x] Weights that do not sum to 100 show a warning and still compute by a stated rule.
  - [x] A weight change appears in grade history.
  - [x] Skip versus zero changes the total as stated.
- **Test plan:** Unit tests with worked examples we compute ourselves.
- **Sources:** Moodle gradebook in `../research/moodle-inventory-02-gradebook-scorm-lti.md` (GPL, ideas only, unexecuted) and Canvas periods in `../research/canvas-inventory-02-gradebook-periods.md` (both AGPL or GPL, ideas only, unexecuted). Vendor worked numbers are not our validation.
- **Baseline:** `[x]` implemented in `packages/core/src/grading/gradebook.ts`.
- **Arabic and RTL:** Numbers follow the numeral setting. Percent formatting is locale-aware.

### LMS-009 Interoperability: SCORM and LTI as a bounded decision

- **Parent / sub-features:** area 20 course.
- **What it does:** Decide whether the app imports SCORM packages or acts as an LTI tool. This entry records the decision, scope and risk. No implementation is assumed.
- **Rules and edge cases:**
  1. Importing third-party packages runs untrusted code, so any import runs in a sandboxed frame with no access to the app origin.
  2. The existing import scanner (`packages/core/src/share/html-scan.ts`) is the starting point for checks.
  3. LTI needs a signing key and a registration flow, so it needs the permissions work in area 11 first.
  4. The decision is made by the product owner. Until then the status is open.
- **Data:** None until decided.
- **API and events:** None until decided.
- **UI:** None until decided.
- **Repo placement:** `packages/core/src/share*/` (existing import and scan code).
- **Dependencies:** area 20 course, area 11 permissions.
- **Acceptance:**
  - [ ] A decision record exists with scope and a threat model.
  - [ ] A sandboxed frame prototype proves a package cannot read the app's storage.
- **Test plan:** Security review before any import ships.
- **Sources:** Moodle SCORM and LTI notes in `../research/moodle-inventory-02-gradebook-scorm-lti.md` (GPL, ideas only, unexecuted) (docs only, unexecuted).
- **Baseline:** [ ] Not present.
- **Arabic and RTL:** Not applicable until decided.
