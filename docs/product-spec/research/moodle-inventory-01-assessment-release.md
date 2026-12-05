> LICENSE AND EVIDENCE: Moodle is GPL, so ideas only, no code, templates or theme assets. Official MoodleDocs, retrieved 2026-11-29. Nothing was executed (26 unexecuted checks). Version 5.3 items are version-gated. Gradebook weighting, course completion, SCORM and LTI were not read yet. Arabic and RTL behavior is unknown. Proposals in the chunk are design, not feature credit, and are mapped to our repo paths in 20-courses-lms.

# A1 - Moodle: assessment, grading and release mechanics

Product: Moodle LMS (MoodleDocs). Family (a), LMS assessment and release. Format: implementation-detail per the peer's spec of 29 Nov 2026.
License: GPL. Source: `https://docs.moodle.org/en/About_Moodle` - "Moodle is provided freely as Open Source software, under the GNU General Public License." Consequence: **ideas only**. No Moodle code, templates or theme markup was read or reused; nothing here is a code recipe.
Retrieved: 29 Nov 2026, 01:25-01:26 EET.

## Evidence status (read this first)

- Documentation only. **I tested nothing.** No account, no install, no sandbox instance, no click-through, no API call. Every behaviour below is what the cited page states, not something I observed.
- [V] = stated by the cited page. [S] = version-gated or dated claim. [U] = not established by anything I read. [INF] = my inference or design proposal, never feature credit.
- Nothing marked [V] is a claim about a live deployment. Where a mechanic would differ between a default install and a configured site, the docs say so and I quote that.
- Dedup limits: this is the first Moodle chunk I have produced. I hold no earlier Moodle file, so I make no "new" or "distinct" claim against peer files.

## 1. Assignment submission lifecycle

Source: `https://docs.moodle.org/en/Assignment_settings` (retrieved 29 Nov 2026).

### Behaviour as stated

Three independent dates with three different effects. The vendor separates "when you may start", "when it counts as late" and "when it becomes impossible".

- Allow submissions from: [V] "This stops students from submitting before the shown date, but it doesn't hide the assignment and any included instructions or materials."
- Due date: [V] "Submissions are still allowed after this date but will be marked as late." [V] With no due date the dashboard shows "No Due Date".
- Cut-off date: [V] "After this date, the submit button will be hidden, and students will not be able to submit."
- Remind me to grade by: [V] the assignment appears on the teacher's Timeline block and Calendar only once at least one student has submitted.
- Time limit: [V] "the time limit does not prevent learners from submitting after the time passed. They can still submit but their submission is marked as submitted after the time limit." [V] Needs an admin switch (`Enable timed assignments`).

Draft and submitted are states, not an edit flag. [V] With "Require students click submit button" at Yes, students "can upload draft versions of the assignment until such time as they are ready to submit"; after submitting they "can no longer edit it and must ask the teacher to revert to draft status". [V] Revert works per student from the Status column or in bulk from the Status menu in the grading screen. [V] With the setting at No, students may change the submission at any time and the teacher stops that per student with "Prevent submission changes".

Attempts are a budget with a grant policy. [V] "Allowed attempts" caps attempts; once reached "the submission can no longer be reopened". [V] Further attempts are granted "Manually (via the Submissions page or Grader page), Automatically (after grading), or Automatically until pass (after grading, until the student achieves the passing grade)."

Group submission has a quorum. [V] "Require all group members submit" keeps the assignment out of "submitted" "until all members of the group have made a contribution", and members can see who is outstanding. [V] Grading is then either one common group grade or individual grades per member.

Submission statement. [V] Admin-defined, must be accepted before submitting; admins may set different statements for individual and group submissions.

### Parameters and limits

| Parameter                   | Type / values                       | Effect stated                                                |
| --------------------------- | ----------------------------------- | ------------------------------------------------------------ |
| `allow_from`                | datetime, nullable                  | blocks submission before it; does not hide the activity      |
| `due_at`                    | datetime, nullable                  | submission allowed after; marked late                        |
| `cutoff_at`                 | datetime, nullable                  | submit control hidden after it                               |
| `grade_by`                  | datetime, nullable                  | controls Timeline/Calendar presence, gated on >=1 submission |
| `time_limit`                | duration, admin-gated               | submission still possible after expiry, flagged late         |
| `require_submit_button`     | yes/no                              | draft-then-submit vs always editable                         |
| `allowed_attempts`          | integer or unlimited                | cap; reopening requires a grant                              |
| `grant_policy`              | manual / after grading / until pass | how the next attempt is granted                              |
| `require_all_group_members` | yes/no, only with submit button on  | quorum rule                                                  |
| `submission_statement`      | admin text, per individual/group    | must be accepted to submit                                   |

### Edge cases

- [V] An early-locked assignment is still readable: instructions and additional files stay visible before `allow_from`.
- [V] Cut-off removes the control rather than rejecting a submission, so a student cannot tell "too late" from "not available" except by the date shown.
- [U] What the student sees for a submission made after the time limit but before cut-off (badge, label or only a teacher-side flag) is not stated on this page.
- [U] Whether a granted extra attempt resets a prior late flag is not stated.
- [V] Group quorum depends on the submit button being required; the setting is absent otherwise.

## 2. Grading and feedback surfaces

Sources: `https://docs.moodle.org/en/Assignment_settings`, `https://docs.moodle.org/en/Advanced_grading_methods` (retrieved 29 Nov 2026).

### Behaviour as stated

Feedback is several independent channels rather than one field [V]:

- Feedback comments, optionally audio or video, per submission.
- Annotate PDF: markup with comments and stamps in the browser; on saving, "the annotated file is made available to the student". Needs admin-enabled Ghostscript plus a document converter. [V] Same for uploaded docx and odt.
- Comment inline: comments directly on an online-text submission.
- Feedback files: marked-up work, completed marking guides, or spoken feedback; enables a Feedback Files column in the grading screen.
- Offline grading worksheet: download the grade list, edit outside, upload, confirm, then "the grades and comments will be transferred over into Moodle's gradebook".
- Submission comments from the student, optionally enabled; under anonymous submissions these display as "Participant 01 etc".

Online text has its own constraints [V]: text is saved automatically at intervals; a word limit can be set, students get a warning on exceeding it, numbers count as words, and contractions count as one word.

Bulk feedback upload has a naming contract [V]: download all submissions, keep file names identical, zip the edited files into a **new** folder (not the original folder re-zipped - "it will not work"), upload, then confirm on a screen listing the feedback files. Mac zips must drop `__MACOSX`.

Two grading forms with different arithmetic [V]: rubric and marking guide. A rubric's raw score is mapped to the activity grade; the docs' worked example maps raw 12 to 30 and raw 6 to 15. A marking guide scores per criterion with a comment.

The form has its own lifecycle, separate from the assignment [V]:

- A new copy of the assessment form is created per activity.
- A form is saved as draft or with "Save and make it ready"; a draft form is not ready for grading.
- Editing a form already in use flags existing assessments "Needs review".
- Shared templates exist only at site level.

### Parameters and limits

| Parameter             | Type / values                      | Effect stated                                        |
| --------------------- | ---------------------------------- | ---------------------------------------------------- |
| `feedback_comments`   | on/off + audio/video               | per-submission comment channel                       |
| `annotate_pdf`        | plugin on/off                      | in-browser annotation saved back to the student      |
| `comment_inline`      | on/off                             | comments inside an online-text submission            |
| `feedback_files`      | on/off                             | adds the Feedback Files column                       |
| `offline_worksheet`   | on/off                             | spreadsheet round-trip into the gradebook            |
| `word_limit`          | integer or none                    | warning only, not a hard block                       |
| `max_upload_size`     | per file, capped by course setting | per-file, not per submission                         |
| `accepted_file_types` | list or blank (all)                | restricted list is shown to the student on rejection |
| `grading_method`      | rubric / marking guide             | raw-score mapping vs per-criterion                   |
| `form_status`         | draft / ready                      | only ready forms grade                               |
| `shared_template`     | site level only                    | no cross-activity reuse by default                   |

### Edge cases

- [V] Annotated files come back to the student only after the teacher saves the annotation.
- [V] Bulk upload matches by file name, so a renamed file is not attached to the right submission. [U] What the confirmation screen does with an unmatched name is not stated.
- [V] Editing a used form does not silently re-score; it flags "Needs review".
- [U] Whether the rubric mapping is recalculated for already-graded work when the form changes is not stated.
- [V] A word limit warns; it does not prevent submission.

## 3. Release control: withholding grades after marking

Source: `https://docs.moodle.org/en/Assignment_settings` (retrieved 29 Nov 2026).

### Behaviour as stated

Marking workflow is a six-state release pipeline. [V] The states in the vendor's words:

> Not marked (the marker has not yet started)
> In marking (the marker has started but not yet finished)
> Marking completed (the marker has finished but might need to go back for checking/corrections)
> In review (the marking is now with the teacher in charge for quality checking)
> Ready for release (the teacher in charge is satisfied with the marking but wait before giving students access to the marking)
> Released (the student can access the grades/feedback)

[V] Its purpose is "to keep grades and feedback hidden until you are ready to release them" and to coordinate several markers.

State changes lose to gradebook locks. [V] "If the student's grade is locked or overridden in the Gradebook, changing the Marking Workflow State has no effect (either on the grading form or as a bulk action on multiple submissions)."

Marking allocation and multiple markers. [V] With workflow on, teachers can be allocated as marker or reviewer for specific students. [S] Moodle 5.3 adds "Number of required markers" and "Number of optional markers": each allocated marker grades independently and their grade "is called a mark (as distinct from the final grade recorded in the gradebook)"; optional marker slots stay off until a teacher enables them per student.

Anonymous submissions interact with release. [V] Names are replaced by randomly generated participant numbers while grading. [V] "students cannot see the final grade until all of the students' names have been revealed. Rubrics will also be hidden from students' view until the names are revealed." [V] Feedback comments appear whether or not names are revealed. [V] By default only managers hold the capability to view identities while anonymous mode is on.

### Parameters and limits

| Parameter               | Type / values                            | Effect stated                                       |
| ----------------------- | ---------------------------------------- | --------------------------------------------------- |
| `workflow_state`        | six states above                         | only Released exposes grades to students            |
| `marking_allocation`    | teacher ids per student, marker/reviewer | requires workflow on                                |
| `required_markers`      | integer (5.3+)                           | independent marks per submission                    |
| `optional_markers`      | integer (5.3+)                           | slots off until enabled per student                 |
| `anonymous_submissions` | on/off                                   | participant numbers replace names                   |
| `reveal_identities`     | action                                   | prerequisite for students seeing grades and rubrics |

### Edge cases

- [V] Locked or overridden gradebook grades make a workflow change a no-op, in single and bulk paths. A UI that reports success here would be lying.
- [V] Anonymous mode withholds the final grade and rubrics even when feedback comments are visible.
- [U] Whether the student sees a "marked but not released" state at all is not stated; the docs only describe what Released does.

## 4. Quiz mechanics

Sources: `https://docs.moodle.org/en/Quiz_activity`, `https://docs.moodle.org/en/Quiz_settings`, `https://docs.moodle.org/en/Question_behaviours`, `https://docs.moodle.org/en/Question_types` (retrieved 29 Nov 2026).

### Behaviour as stated

Questions live in a bank and are attached to quizzes. [V] Questions are "created and stored separately in a Question bank and can be reused in different quizzes"; a quiz can add a new question, pull from the bank, or add a random question from a category.

Standard question types [V]: Calculated, Calculated multi-choice, Calculated simple, Drag and drop into text, Drag and drop markers, Drag and drop onto image, Description, Essay, Matching, Embedded Answers (Cloze), Multiple choice, Ordering, Short Answer, Numerical, Random short-answer matching, Select missing words, True/False. Third-party types can be installed. [V] Calculated types substitute wildcard values per attempt so one authored question yields different numbers; calculated multi-choice allows `{=...}` formulas inside answer choices.

Question behaviour is chosen per quiz and changes the grading model [V]:

- Deferred feedback: answer everything, submit, then grading and feedback.
- Adaptive mode and Adaptive mode (no penalties): several attempts at one question before moving on; requires "Whether correct" during the attempt.
- Manual grading (disabled by default): learners get no result until every question is manually graded.
- Interactive with multiple tries: Check per question, then Try again with hints; "The number of tries the student gets is the number of hints in the question definition plus one, with a minimum of three." Once correct, the response can no longer change.
- Immediate feedback: one response per question, graded at once, no later change.
- Certainty-based marking: the student states confidence. [V] Bands: "not very (less than 67%); fairly (more than 67%) or very (more than 80%)". [V] A correct guess drops from 1 to 0.33; a confident wrong answer goes from 0 to -2.
- Conditional questions: with Interactive or Immediate feedback and free navigation, a question can be hidden until an earlier one is answered; padlock icons mark the dependency.
- Deferred feedback with explanation [S, 2.6+]: an extra box for the student's reasoning, not graded, not required.

Attempts and aggregation [V]: "Attempts allowed" is per quiz and overridable per group or user; final grade from multiple attempts is Highest, Average, First or Last. [V] "Each attempt builds on the last" resumes the same questions in the same order with the same random values and the previous score; set to No for a fresh quiz. [V] That setting is not available in user overrides, so a mixed cohort needs it flipped between launches.

Review visibility [V] is a matrix of items (The attempt, Whether correct, Maximum marks, Marks, Specific feedback, General feedback, Right answer, Overall feedback) crossed with timeframes (during the attempt, immediately after, later while open, after close). [V] "you must have 'The attempt' (the first option in the lists) selected before you can enable the options to show 'Whether correct', 'Specific feedback', 'General feedback', and 'Right answer'." [V] Overall feedback is authored per grade boundary, e.g. 100% and 40% bands with different text.

Quiz-level attempt restrictions [V]: open and close times; answers submitted after close "will be saved but they will not be marked"; require password; require network address (full IP, partial, or CIDR, no domain names); enforced delay between attempts, configurable separately for the second and later attempts; Safe Exam Browser requirement; full-screen pop-up with copy and paste restricted; offline attempts only for deferred-feedback quizzes with no time limit, no network address and no sequential navigation.

### Parameters and limits

| Parameter                     | Type / values                                                                                      | Effect stated                                   |
| ----------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `question_bank`               | shared store, per category                                                                         | reuse across quizzes; random selection per slot |
| `question_type`               | 17 standard types                                                                                  | determines authoring fields and grading         |
| `behaviour`                   | deferred / adaptive / adaptive-no-penalty / manual / interactive-multiple-tries / immediate / +CBM | changes when feedback and grades appear         |
| `hints`                       | per question, n                                                                                    | tries = n + 1, minimum 3                        |
| `certainty`                   | three bands (67%, 80% thresholds)                                                                  | score adjusted, can go negative                 |
| `attempts_allowed`            | integer or unlimited, overridable per user/group                                                   | cap                                             |
| `grading_method`              | highest / average / first / last                                                                   | final grade rule                                |
| `each_attempt_builds`         | yes/no, not per-user                                                                               | resume vs fresh attempt                         |
| `review_matrix`               | 8 items x 4 timeframes                                                                             | what the student sees when                      |
| `open_at` / `close_at`        | datetime, nullable                                                                                 | close saves but does not mark                   |
| `password`, `network_address` | string, IP/partial/CIDR list                                                                       | attempt gating                                  |
| `delay_between_attempts`      | seconds..weeks, 2nd and later separately                                                           | wait enforced between attempts                  |
| `seb_required`                | on/off + config source                                                                             | locked browser during attempt                   |
| `grade_to_pass`               | number                                                                                             | feeds completion and restriction                |

### Edge cases

- [V] An answer after close is stored but ungraded, so a score can be lower than what the student typed.
- [V] CBM can produce a negative question score, so a quiz total can drop below zero unless floored. [U] Whether the quiz total is floored at zero is not stated on these pages.
- [V] Interactive mode's minimum of three tries applies even with no hints authored.
- [V] "Each attempt builds on the last" cannot be set per user, which is a real operational trap the docs acknowledge.
- [V] Review options are interdependent: without "The attempt", the right answer cannot be shown.
- [U] Whether a conditional question's padlock is visible to the student or only in the editor is not stated.
- [V] Offline attempts are refused for time-limited, network-restricted or sequential quizzes.

## 5. Progress and gating

Sources: `https://docs.moodle.org/en/Activity_completion`, `https://docs.moodle.org/en/Restrict_access`, `https://docs.moodle.org/en/Quiz_settings` (retrieved 29 Nov 2026).

### Behaviour as stated

Completion criteria are per activity and plural. [V] "The criterion might be viewing, receiving a certain score or a student marking it as complete." [V] Students see a "To do" dropdown listing what remains; teachers see a Completion dropdown with an Edit conditions link; a teacher with the override capability can mark an activity complete for a student.

Restrict access is the gate. [V] It can "restrict the availability of any activity or even a course section according to certain conditions such as dates, grade obtained, group or activity completion." [V] "If more than one access restriction is set for an activity, students see a Show more/less dropdown."

The two compose into the product's mastery path. [V] A quiz's "Grade to pass" "may be connected with Activity completion and Conditional activities such that a student will not be able to access a follow up activity until they have passed the quiz." Mastery here is not a separate model: it is a grade threshold reused as a gate.

### Parameters and limits

| Parameter                 | Type / values                     | Effect stated                                  |
| ------------------------- | --------------------------------- | ---------------------------------------------- |
| `completion_criteria`     | view / score / manual, combinable | per activity                                   |
| `completion_override`     | capability, on by default         | teacher marks complete for a student           |
| `restriction`             | date / grade / group / completion | on activity or section                         |
| `restriction_combination` | multiple conditions               | student sees Show more/less                    |
| `grade_to_pass`           | number                            | threshold usable by completion and restriction |

### Edge cases

- [V] Multiple restrictions collapse behind a Show more/less control rather than being listed inline.
- [V] A teacher override can complete an activity that the criteria say is incomplete. [U] Whether that override is recorded as an override for reporting is not stated on this page.
- [U] What a student sees for a gated activity (hidden entirely vs visible and locked) is not stated in the pages read.

## 6. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement, not a claim about Moodle's internals (its schema was not read).

Screens:

- **Assignment editor** with three date fields in one row (`allow_from`, `due_at`, `cutoff_at`), each independently clearable, plus a "grade by" reminder date and an attempts block that shows the grant policy inline. Mirrors the vendor's separation of start, late and impossible.
- **Submission panel** showing one state chip (draft / submitted / locked / granted attempt n) with two explicit actions for a teacher: "Prevent changes" and "Revert to draft", both available in a bulk bar. State must come from a stored field, not from "has content".
- **Grading screen** with tabs for comments, annotation, feedback files and the rubric; a form status banner (draft / ready / needs review) above the rubric so a grader sees staleness before scoring.
- **Release board** for a class: rows are students, columns are the six workflow states, drag between states, with a locked-grade row visibly inert rather than silently failing.
- **Quiz attempt view** where the behaviour is a property of the quiz, and the review matrix is a small grid (items x timeframes) with dependent cells disabled when "The attempt" is off.
- **Course path view** where completion criteria and restrictions are shown on the same node, so a gated item displays "needs: pass quiz 3".

Data model (proposal):

- `assignment` (dates nullable, `require_submit`, `allowed_attempts`, `grant_policy`, `quorum`), `submission` (`state`, `attempt_no`, `late`, `locked_by`), `submission_event` (state transitions with actor and time, so "revert to draft" is auditable).
- `grading_form` (`kind` rubric|guide, `status`, `version`), `form_criterion`, `grade` (`raw_score`, `form_id`, `form_version`, `workflow_state`, `released_at`). Versioning is what makes "Needs review" computable instead of a manual flag.
- `quiz` (`behaviour`, `attempts`, `aggregation`, `builds_on_last`, `open_at`, `close_at`), `attempt` (`no`, `score`, `submitted_at`), `response` (`question_id`, `answer`, `certainty`, `score`).
- `completion_rule` and `restriction_rule` as typed rows (`kind`, `target`, `operator`, `value`) combined all/any, evaluated per learner; `restriction_rule` reads `completion_rule` and `grade` rather than duplicating thresholds.

API needs (proposal):

- Idempotent state transitions: `POST /submissions/{id}/revert-draft` returning the new state, or a conflict when the grade is locked.
- `POST /grades/{id}/release` and a bulk variant that returns per-row outcomes, so a partial failure is visible.
- `GET /learners/{id}/path` returning each node with `unlocked` plus the unmet conditions, so the UI can render Show more/less from data.
- Grade writes carry `form_version`; a mismatch returns "needs review" rather than overwriting.

## 7. Acceptance criteria (unexecuted - no test was run)

Grounded in the sections above; each is a statement the cited page supports. I ran none of them.

Submission lifecycle

- [ ] A submission before `allow_from` is blocked while the activity and its files remain readable.
- [ ] A submission after `due_at` and before `cutoff_at` is accepted and flagged late.
- [ ] After `cutoff_at` no submit control is rendered.
- [ ] A submitted submission cannot be edited until a teacher reverts it to draft; the revert works singly and in bulk.
- [ ] With attempts capped, a further attempt requires a grant, and the grant policy (manual / after grading / until pass) is stored with it.
- [ ] With group quorum on, the assignment stays not-submitted until every member contributes, and outstanding members are listed.

Grading

- [ ] A rubric raw score is converted to the activity grade by a stated mapping and the mapping is visible to the grader.
- [ ] A draft form cannot grade; a ready form can.
- [ ] Editing a used form flags affected assessments "Needs review" instead of re-scoring them.
- [ ] Bulk feedback upload attaches files by matching name and reports names that match nothing.
- [ ] Annotating a PDF makes the annotated copy available to the student only after save.

Release

- [ ] A grade in "Marking completed" is not visible to the student.
- [ ] Changing workflow state on a locked or overridden grade reports no change.
- [ ] With two required markers, each mark is stored separately from the final gradebook grade.
- [ ] Under anonymous submissions, grades and rubrics stay hidden until identities are revealed, while feedback comments are visible.

Quiz

- [ ] One wildcard question yields different values per attempt.
- [ ] Changing behaviour changes whether feedback appears during the attempt.
- [ ] Interactive mode offers at least three tries and never fewer than hints plus one.
- [ ] CBM applies the documented adjustment, including a negative score for a confident wrong answer.
- [ ] A conditional question is unreachable until its predecessor is answered.
- [ ] "Highest" tracks the best attempt; "Last" tracks the newest only.
- [ ] The right answer cannot be exposed while "The attempt" is off.
- [ ] An answer submitted after close is stored and not graded.

Progress

- [ ] Completion can be triggered by score, view or manual mark, per activity.
- [ ] An activity gated on a passing grade stays locked until the grade is reached.
- [ ] Multiple restrictions on one item are disclosed via Show more/less.

## 8. Unknowns, limits, counts

- Arabic and RTL: [U] no RTL or Arabic observation in this chunk. The pages read are English; I did not open a language pack or an Arabic interface, so nothing here claims RTL behaviour for dates, grade direction, numeric formatting or the review matrix.
- [U] No live instance was used; all state transitions are the docs' description, not observed behaviour.
- [U] Version drift: pages describe the current release line and flag some items as new in 5.3 ([S]). No version pin is available for anything else; retrieved 29 Nov 2026.
- [U] Not read this pass: gradebook aggregation and category weights, course completion, badges, competencies, SCORM, LTI. Named in the docs navigation only; no claim made.
- Raw counts for this file: 9 top-level sections including this one and the evidence-status header; 6 blockquoted lines (all from the marking-workflow state list); 3 parameter tables; 26 acceptance checkboxes, all unexecuted. These are raw figures for this file only, not a distinct-content count against any other file.
