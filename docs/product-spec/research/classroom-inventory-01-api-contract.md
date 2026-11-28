> EVIDENCE: Google Classroom API contract, unexecuted (18 checks). The default-state doc conflict is unresolved, preview fields are gated, UI, Drive permissions and Arabic are unknown. Ignore the header claims about repository and reuse license (unsupported negatives). Shared concepts repeat Moodle and Canvas. The release-model contrast is a candidate synthesis.

# A3 - Google Classroom: coursework, submissions, grading and publish mechanics

Product: Google Classroom (Google Workspace for Education). Family (a), LMS assessment and release. Format: implementation-detail per the peer's spec of 29 Nov 2026.
License check first: Classroom is proprietary Google software. There is no open-source repository to read and no license that would let us reuse anything, so this is documentation-only by construction: I read Google's published API reference and guide pages, no client code, no reverse engineering.
Retrieved: 29 Nov 2026, 01:27 EET.

Sources (all Google, official):

- `https://developers.google.com/classroom/reference/rest/v1/courses.courseWork`
- `https://developers.google.com/classroom/reference/rest/v1/courses.courseWork.studentSubmissions`
- `https://developers.google.com/classroom/reference/rest/v1/courses.courseWork.rubrics`
- `https://developers.google.com/classroom/guides/manage-coursework`

## Evidence status (read this first)

- **I tested nothing.** No Classroom account, no Workspace domain, no API credentials, no OAuth flow. There is no live course behind any statement here.
- The evidence is an **API contract**: field names, enum values and the constraints Google documents. I did not read the teacher-facing UI guides this pass, so anything about how these settings render for a teacher or student is [U].
- [V] = stated in the cited page. [S] = preview/gated feature. [U] = not established. [INF] = my inference or design proposal, never feature credit.
- Dedup limits: first Google Classroom chunk I have produced; I hold no earlier Classroom file and make no "new" or "distinct" claim against peer files.

## 1. Coursework lifecycle: draft, publish, schedule, delete

Source: `https://developers.google.com/classroom/reference/rest/v1/courses.courseWork` and `https://developers.google.com/classroom/guides/manage-coursework` (retrieved 29 Nov 2026).

### Behaviour as stated

Coursework has an explicit three-value lifecycle [V]:

> DRAFT: Status for work that is not yet published. Work in this state is visible only to course teachers and domain administrators.
> PUBLISHED: Status for work that has been published. This is the default state.
> DELETED: Status for work that was published but is now deleted. Work in this state is visible only to course teachers and domain administrators. Work in this state is deleted after some time.

Note the internal contradiction in the vendor's own text, worth flagging rather than smoothing over: the field description says "If unspecified, the default state is DRAFT", while the enum says PUBLISHED "is the default state". [V] The guide resolves the practical case: "If `state` is unspecified, the `CourseWork` is created in a draft state." I would treat draft-on-create as the real behaviour and the enum line as a documentation error, but that is [INF], not verified.

Publication can be scheduled [V]: `scheduledTime` is a timestamp "when this course work is scheduled to be published", RFC 3339, offsets other than Z accepted. The link to the web UI is populated only when published [V]: "`alternateLink` ... is only populated if `state` is `PUBLISHED`."

Deletion is soft-then-eventual [V]: a DELETED item stays visible to teachers and admins, and "is deleted after some time" - no retention period is stated.

### Parameters and limits

| Field                         | Type / values               | Stated effect                         |
| ----------------------------- | --------------------------- | ------------------------------------- |
| `state`                       | DRAFT / PUBLISHED / DELETED | audience: teachers+admins vs everyone |
| `scheduledTime`               | RFC 3339 timestamp          | publish in the future                 |
| `alternateLink`               | string, read-only           | present only when PUBLISHED           |
| `creationTime` / `updateTime` | timestamps, read-only       | audit                                 |
| `creatorUserId`               | string                      | author                                |
| `topicId`                     | string                      | grouping under a topic                |

### Edge cases

- [V] A draft is invisible to students but fully visible to teachers and domain admins, so "draft" is an audience state, not a hidden-from-everyone state.
- [V] Scheduled publication is a timestamp on a draft; the item is not merely "pending" - it flips to published at that time.
- [U] What happens to a scheduled publish if the item is edited or deleted before the time arrives is not stated in the pages read.
- [U] The retention period behind "deleted after some time" is not stated.
- [U] Whether a student can see a DELETED item they had already submitted to is not stated.

## 2. Work subtypes and what each supports

Sources: `https://developers.google.com/classroom/guides/manage-coursework`, `.../courses.courseWork` (retrieved 29 Nov 2026).

### Behaviour as stated

There are four subtypes of coursework and the API exposes three [V]: "There are four subtypes of `CourseWork`: assignments, quiz assignments, short answer questions, and multiple-choice questions. The Classroom API supports three of these subtypes: assignments, short answer questions, and multiple-choice questions." The type is carried in `workType` [V], with `ASSIGNMENT` as the one used in the guide's creation sample.

Type changes what a submission can carry [V]: "You can only attach `Materials` if the `CourseWorkType` of the `StudentSubmission` is `ASSIGNMENT`."

Question types carry their own payload [V]: `multipleChoiceQuestion.choices[]` is a string list; `assignment.studentWorkFolder` is a Drive folder where attachments from student submissions are placed, "only populated for course teachers and administrators".

### Parameters and limits

| Field                              | Values                                                                                               | Stated effect                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `workType`                         | ASSIGNMENT / SHORT_ANSWER_QUESTION / MULTIPLE_CHOICE_QUESTION (API), plus quiz assignments in the UI | determines allowed submission content |
| `multipleChoiceQuestion.choices[]` | string list                                                                                          | the answer options                    |
| `assignment.studentWorkFolder`     | Drive folder, teachers only                                                                          | where student attachments land        |
| `materials[]`                      | Material objects                                                                                     | resources attached to the work item   |

### Edge cases

- [V] Attachments are refused on a non-assignment submission type, so the API enforces the type boundary rather than ignoring it.
- [V] Quiz assignments exist in the product but are not creatable through the API. [U] Whether they are readable through it is not stated on the pages read.
- [U] Whether a multiple-choice question is auto-scored, and on what rule, is not stated in these reference pages. Do not assume auto-grading.
- [V] The student work folder is exposed only to teachers and admins, so the attachment location is not part of the student's view of the API.

## 3. Dates, grading scale and audience

Source: `https://developers.google.com/classroom/reference/rest/v1/courses.courseWork` (retrieved 29 Nov 2026).

### Behaviour as stated

Due date is a pair with a dependency [V]: `dueDate` "must be specified if `dueTime` is specified" and `dueTime` "must be specified if `dueDate` is specified", both in UTC. So a date without a time is allowed; a time without a date is not.

`maxPoints` [V]: "Maximum grade for this course work. If zero or unspecified, this assignment is considered ungraded. This must be a non-negative integer value." Zero means ungraded, not "worth nothing".

Audience is a mode plus a list [V]: `assigneeMode` defaults to `ALL_STUDENTS`; `individualStudentsOptions` "is set only if `assigneeMode` is `INDIVIDUAL_STUDENTS`", and then "only students specified in this field are assigned the coursework". There is a dedicated method `modifyAssignees` to change this after creation [V].

Gradebook attachment [V]: `gradeCategory` is "the category that this coursework's grade contributes to ... May be used in calculating the overall grade. Read-only." `gradingPeriodId` is derived: "At creation, if unspecified, the grading period ID will be set based on the `dueDate` (or `scheduledTime` if no `dueDate` is set). To indicate no association to any grading period, set this field to an empty string."

### Parameters and limits

| Field                        | Values                                       | Stated effect                            |
| ---------------------------- | -------------------------------------------- | ---------------------------------------- |
| `dueDate`                    | Date, UTC                                    | required if dueTime set                  |
| `dueTime`                    | TimeOfDay, UTC                               | required if dueDate set                  |
| `maxPoints`                  | non-negative integer                         | 0 or unset = ungraded                    |
| `assigneeMode`               | ALL_STUDENTS (default) / INDIVIDUAL_STUDENTS | audience                                 |
| `individualStudentsOptions`  | student id list                              | only with INDIVIDUAL_STUDENTS            |
| `gradeCategory`              | read-only object                             | contributes to overall grade             |
| `gradingPeriodId`            | string, "" = none                            | derived from dueDate, else scheduledTime |
| `submissionModificationMode` | MODIFIABLE_UNTIL_TURNED_IN / MODIFIABLE      | whether students can still edit          |

### Edge cases

- [V] A time-only due setting is rejected; date-only is legal, which means a due date can be a whole day.
- [V] `maxPoints: 0` silently makes the item ungraded. That is a trap: an author who sets zero intending "worth nothing" gets "not graded" instead.
- [V] The grading period is inferred from `dueDate`, falling back to `scheduledTime` when there is no due date. An item with neither has no period unless explicitly cleared with "".
- [V] Individual-student assignment is a mode plus a list; changing the list requires `modifyAssignees`, not a plain patch of the options object. [U] Whether the list and the mode can be patched independently is not stated.
- [U] What a non-assigned student sees (nothing, or a greyed item) is not stated.

## 4. Submission states, unsubmit and lateness

Source: `https://developers.google.com/classroom/reference/rest/v1/courses.courseWork.studentSubmissions` (retrieved 29 Nov 2026).

### Behaviour as stated

Six submission states [V]:

> CREATED: The Submission has been created.
> TURNED_IN: The student has turned in an assigned document, which may or may not be a template.
> RETURNED: The teacher has returned the assigned document to the student.
> RECLAIMED_BY_STUDENT: The student turned in the assigned document, and then chose to "unsubmit" the assignment, giving the student control again as the owner.
> STUDENT_EDITED_AFTER_TURN_IN: The student edited their submission after turning it in. Currently, only used by Questions, when the student edits their answer.

Lateness is computed, not set [V]: `late` is a read-only boolean, "Whether this submission is late." There is no writable late field, unlike Canvas's `late_policy_status` or Moodle's late flag.

Every state change is attributed [V]: the submission carries a `StateHistory` of entries with `state`, `stateTimestamp` and `actorUserId`, so "who turned this in / returned it / unsubmitted it, and when" is recorded per transition. There is also a `GradeHistory` for grade changes [V].

Editability is a setting on the coursework, not a per-submission switch [V]: `SubmissionModificationMode` is either `MODIFIABLE_UNTIL_TURNED_IN` ("Submissions can be modified before being turned in") or `MODIFIABLE` ("Submissions can be modified at any time").

### Parameters and limits

| Field                        | Values                                                                               | Stated effect                       |
| ---------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------- |
| `state`                      | CREATED / TURNED_IN / RETURNED / RECLAIMED_BY_STUDENT / STUDENT_EDITED_AFTER_TURN_IN | current state, read-only            |
| `stateHistory[]`             | state, stateTimestamp, actorUserId                                                   | per-transition audit                |
| `late`                       | boolean, read-only                                                                   | server-computed lateness            |
| `submissionModificationMode` | MODIFIABLE_UNTIL_TURNED_IN / MODIFIABLE                                              | editability rule for the whole item |
| attachments                  | Materials                                                                            | only on ASSIGNMENT submissions      |

### Edge cases

- [V] Unsubmit is a first-class state (`RECLAIMED_BY_STUDENT`) that returns ownership to the student, not a deletion.
- [V] `STUDENT_EDITED_AFTER_TURN_IN` exists only for question types today, so an assignment cannot express "edited after turn-in" as a state.
- [V] Lateness has no override path in the API: a teacher cannot mark an item late or not-late. [U] Whether the UI allows it is not stated.
- [V] Editability is a property of the coursework, so a teacher cannot reopen one student's submission without changing the mode for the item.
- [U] Whether returning work re-opens editing is not stated.

## 5. Two-stage grading and rubrics

Sources: `.../courses.courseWork.studentSubmissions`, `.../courses.courseWork.rubrics` (retrieved 29 Nov 2026).

### Behaviour as stated

Grades exist twice per submission [V]:

- `draftGrade`: "Optional pending grade ... This is only visible to and modifiable by course teachers." Decimals allowed, "rounded to two decimal places".
- `assignedGrade`: "Optional grade ... This may be modified only by course teachers."

That is Classroom's release mechanism: a teacher can record a draft grade that students never see, and assign it when ready. It is the same problem Moodle solves with six workflow states and Canvas with a `posted_at` timestamp, solved here with two fields.

Rubric grades mirror the split exactly [V]: `draftRubricGrades` ("Pending rubric grades") and `assignedRubricGrades` ("Assigned rubric grades"), both maps keyed by criterion ID, both "only populated for grades that have been set", both read-only in the API.

Rubric structure [V]: a rubric holds `criteria[]`, "Each criterion is a dimension on which performance is rated", with `id`, `title`, `description`, `levels[]`, and an optional `learningGoal` [S: "Developer Preview ... `V1_20260316_PREVIEW` and later"]. A `Level` has `id`, `title`, `description`, `points`, where points are optional but constrained: "If set, all levels within the rubric must specify points and the value must be distinct across all levels within a single criterion. 0 is distinct from no points."

Rubric identity is not stable [V]: `rubricId` "reflects the currently active rubric; it changes if teachers delete and recreate the rubric."

### Parameters and limits

| Field                                        | Values                         | Stated effect                                  |
| -------------------------------------------- | ------------------------------ | ---------------------------------------------- |
| `draftGrade`                                 | number >= 0, 2dp               | teacher-only pending grade                     |
| `assignedGrade`                              | number >= 0, 2dp               | the grade of record                            |
| `draftRubricGrades` / `assignedRubricGrades` | map criterionId -> RubricGrade | per-criterion pending vs assigned              |
| `rubricId`                                   | string, "" when none           | changes on delete+recreate                     |
| `criteria[].levels[].points`                 | number, optional               | all-or-nothing and distinct within a criterion |
| `criteria[].learningGoal`                    | preview only                   | links a criterion to a learning goal           |
| `sourceSpreadsheetId`                        | string                         | rubric imported from a spreadsheet             |

### Edge cases

- [V] "0 is distinct from no points": a zero-point level is not the same as an unscored level, so the scale can contain a real zero.
- [V] Points are all-or-nothing across a criterion's levels; a mixed rubric is invalid.
- [V] Recreating a rubric changes `rubricId`, so previously stored rubric grades can be orphaned from the live rubric. The vendor states the ID change but not what happens to the old grades - that part is [U].
- [V] A draft grade is invisible to the student while the assigned grade is not, so "graded" and "returned to the student" are separate facts here too.
- [U] Whether `assignedGrade` is visible before `RETURNED` is not stated in the reference pages.
- [U] How a rubric total relates to `maxPoints` is not stated: there is no documented mapping from criteria to the assignment score in these pages.

## 6. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement.

Screens:

- **Coursework composer** with a Save-as-draft / Publish / Schedule split, showing the audience of each state explicitly ("draft: teachers only"), and a scheduled item that renders its publish time in the author's timezone.
- **Submission list** with a per-row state chip plus an expandable history (state, actor, timestamp) because the source records attribution per transition and that is the audit trail a teacher actually needs.
- **Grading panel** with two visible layers per student: Draft (teacher-only) and Assigned. The student view must read only the assigned layer. Same split for rubric criteria.
- **Rubric editor** that enforces "all levels have points or none do" and "points distinct within a criterion", and warns when a criterion is unscored rather than silently treating it as zero.
- **Audience control** on the composer: everyone vs specific students, with the assignee list editable after publish (the source exposes a dedicated modify-assignees operation, which implies it is a common need).

Data model (proposal):

- `coursework` (`state` draft|published|deleted, `publish_at`, `due_date`, `due_time`, `max_points` nullable with 0 meaning ungraded, `modification_mode`, `assignee_mode`, `grading_period_id`).
- `coursework_assignee` (coursework_id, student_id) — a join table, not a JSON list, since it is edited after publish.
- `submission` (`state`, `late` computed, `returned_at`), `submission_state_event` (`state`, `actor_id`, `at`) — mirrors the documented state history.
- `grade` (`submission_id`, `layer` draft|assigned, `value` numeric(2dp)), and `rubric_grade` (`submission_id`, `layer`, `criterion_id`, `level_id`, `points`). One table with a `layer` column makes the draft/assigned split impossible to forget.
- `rubric` with a content hash or immutable version, so a delete-and-recreate cannot silently re-attach old criterion grades; store `criterion_id` and `level_id` with the rubric version.

API needs (proposal):

- `POST /coursework` defaults to draft and requires an explicit publish action; `POST /coursework/{id}/publish` and `PATCH /coursework/{id}` with `publish_at`.
- `POST /coursework/{id}/assignees` as its own operation returning the resulting audience.
- `PATCH /submissions/{id}/grade` requires `layer` in the body; the response returns both layers so the caller can show what the student will see.
- `POST /submissions/{id}/return` and `POST /submissions/{id}/unsubmit` as explicit transitions that append to the state history.
- Rubric reads return the rubric version with the grades so stale criteria are detectable.

## 7. Acceptance criteria (unexecuted - no test was run)

Grounded in the API pages cited above. None were run.

Lifecycle

- [ ] Coursework created without a state is a draft, invisible to students.
- [ ] A published item exposes its web link; a draft does not.
- [ ] A deleted item stays visible to teachers and is not visible to students.
- [ ] A scheduled item publishes at `scheduledTime` without further action.

Types and scale

- [ ] Attaching materials to a non-ASSIGNMENT submission is refused.
- [ ] `dueTime` without `dueDate` is refused; `dueDate` alone is accepted.
- [ ] `maxPoints: 0` makes the item ungraded rather than zero-weighted.
- [ ] `assigneeMode: INDIVIDUAL_STUDENTS` without options assigns nobody.
- [ ] `gradingPeriodId` is derived from `dueDate`, else `scheduledTime`, and "" clears it.

Submissions

- [ ] Unsubmit moves the submission to `RECLAIMED_BY_STUDENT` and returns ownership to the student.
- [ ] Each state change records state, timestamp and actor.
- [ ] `late` cannot be written through the API.
- [ ] With `MODIFIABLE_UNTIL_TURNED_IN`, a turned-in submission cannot be edited; with `MODIFIABLE`, it can.

Grading

- [ ] A `draftGrade` is not visible to the student; the `assignedGrade` is.
- [ ] Draft and assigned rubric grades are stored separately per criterion.
- [ ] A rubric with points on some levels and not others is refused.
- [ ] Two levels with the same points in one criterion are refused.
- [ ] Recreating a rubric changes `rubricId` and does not silently carry old criterion grades forward.

## 8. Unknowns, limits, counts

- Arabic and RTL: [U] nothing here claims RTL or Arabic behaviour. The API pages are English; no interface was read.
- [U] API contract only. Teacher and student UI behaviour (what a student sees for a draft, a locked item, or an ungraded zero-point item) was not read this pass.
- [U] Not read this pass: Classroom grading periods and overall grade calculation, grade categories in depth, originality reports, add-ons, guardians, announcements, practice sets, quiz assignment auto-grading, Drive permissions on student work.
- [S] The `learningGoal` field on rubric criteria is a Developer Preview feature gated to `V1_20260316_PREVIEW` and later; it is not generally available.
- [V] Vendor text self-contradiction noted in section 1 (draft vs published as "default"); I flagged it rather than resolving it silently. No version pin is available beyond the retrieval date, 29 Nov 2026.
- Raw counts for this file: 9 top-level sections including the evidence-status header; 8 blockquoted lines (six of them from the two enum lists); 5 parameter tables; 18 acceptance checkboxes, all unexecuted. Raw figures for this file only, not a distinct-content count against any other file.
