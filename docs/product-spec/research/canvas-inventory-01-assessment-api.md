> EVIDENCE: Canvas LMS API contract from Instructure docs. AGPL observed, so ideas only, nothing copied. API contract only, not a UI walkthrough, nothing executed (26 unexecuted checks). Shared submission and rubric concepts repeat Moodle and earn no credit. Only Canvas-specific deltas count. New Quizzes, weighting, LTI and SCORM are open.

# A2 - Canvas: assessment, grading, mastery and release mechanics

Product: Canvas LMS (Instructure). Family (a), LMS assessment and release. Format: implementation-detail per the peer's spec of 29 Nov 2026.
License check first: the open-source Canvas LMS repository ships the GNU Affero General Public License v3 (`https://raw.githubusercontent.com/instructure/canvas-lms/master/LICENSE`, first line "GNU AFFERO GENERAL PUBLIC LICENSE Version 3, 19 November 2007"). AGPL means **ideas only**, docs only: no Canvas code, no reading of source files, no copying. Everything below is read from Instructure's published API documentation, which is documentation, not code.
Retrieved: 29 Nov 2026, 01:26 EET.

Sources (all Instructure, official):

- `https://canvas.instructure.com/doc/api/assignments.html`
- `https://canvas.instructure.com/doc/api/submissions.html`
- `https://canvas.instructure.com/doc/api/rubrics.html`
- `https://canvas.instructure.com/doc/api/modules.html`
- `https://canvas.instructure.com/doc/api/outcomes.html`

## Evidence status (read this first)

- **I tested nothing.** No Canvas account, no sandbox course, no API call. There is no live instance behind any statement here.
- What these pages state is an **API contract**: field names, allowed values, and constraints the server enforces. That is a different kind of evidence from a UI walkthrough. I did **not** read the instructor-facing guides this pass, so anything about how a teacher sees these settings in the Canvas UI is [U].
- [V] = stated in the cited API page. [S] = version-, feature-flag- or account-setting-gated. [U] = not established. [INF] = my inference or design proposal, never feature credit.
- Dedup limits: this is my first Canvas chunk. I hold no earlier Canvas file, so I make no "new" or "distinct" claim against peer files.

## 1. Assignment configuration

Source: `https://canvas.instructure.com/doc/api/assignments.html` (retrieved 29 Nov 2026).

### Behaviour as stated

Availability is three timestamps with an ordering constraint [V]:

- `unlock_at`: "The day/time the assignment is unlocked. Must be before the due date if there is a due date."
- `lock_at`: "The day/time the assignment is locked after. Must be after the due date if there is a due date."
- `due_at` sits between them. Unlike Moodle's independent triple, Canvas validates the order, so an inverted window is rejected rather than stored.

Submission types are an enumerated set, not free text [V]. Offline/other types are `online_quiz`, `none`, `on_paper`, `discussion_topic`, `external_tool`; online submission types are `online_upload`, `online_text_entry`, `online_url`, `media_recording` (only with the Kaltura plugin), `student_annotation`. "Unless the assignment is allowing online submissions, the array should only have one element."

Grading type is one of six [V]: `pass_fail`, `percent`, `letter_grade`, `gpa_scale`, `points`, `not_graded`; default `points` when omitted.

Attempts [V]: `allowed_attempts` is an integer where "-1 is considered unlimited".

Other switches that change grading semantics [V]:

- `omit_from_final_grade`: "Whether this assignment is counted towards a student's final grade."
- `moderated_grading`: "Whether this assignment is moderated."
- `anonymous_grading`: "If true, graders cannot see student identities."
- `grader_names_visible_to_final_grader`: "Only relevant for moderated assignments."
- `only_visible_to_overrides`: "Whether this assignment is only visible to overrides (Only useful if 'differentiated assignments' account setting is on)".
- `allowed_extensions`: "Allowed extensions if submission_types includes online_upload".
- `peer_reviews` plus a nested `peer_review` block carrying its own `grading_type`, `lock_at` and `unlock_at`, so peer review has an independent window from the assignment [V]. `automatic_peer_reviews` decides whether Canvas assigns reviewers or the teacher does [V].
- Frozen attributes [V]: once set, `title, description, lock_at, points_possible, grading_type, submission_types, assignment_group_id, allowed_extensions, group_category_id, notify_of_update, peer_reviews` are frozen under the stated condition.

### Parameters and limits

| Parameter                                              | Values                     | Stated effect                               |
| ------------------------------------------------------ | -------------------------- | ------------------------------------------- |
| `unlock_at`                                            | ISO 8601                   | must precede due date                       |
| `lock_at`                                              | ISO 8601                   | must follow due date                        |
| `due_at`                                               | ISO 8601                   | the reference point for both                |
| `submission_types[]`                                   | 10 enumerated values       | one value unless online submissions allowed |
| `allowed_extensions[]`                                 | list of extensions         | only with `online_upload`                   |
| `allowed_attempts`                                     | integer, `-1` = unlimited  | attempt cap                                 |
| `grading_type`                                         | 6 values, default `points` | scoring model                               |
| `omit_from_final_grade`                                | boolean                    | excludes from course grade                  |
| `moderated_grading`                                    | boolean                    | enables provisional/moderator flow          |
| `anonymous_grading`                                    | boolean                    | hides student identity from graders         |
| `only_visible_to_overrides`                            | boolean                    | requires differentiated assignments setting |
| `peer_review.grading_type` / `.unlock_at` / `.lock_at` | as above                   | separate peer-review window                 |

### Edge cases

- [V] An inverted window (lock before due) is invalid, so "late but not yet locked" is guaranteed to be a real interval.
- [V] `media_recording` silently depends on a plugin, so a submission type can be accepted as a value yet unusable on a site without Kaltura. [U] What the API returns in that case is not stated on this page.
- [V] Peer review can be graded on a different scale from the assignment itself.
- [V] Frozen attributes mean some settings cannot be changed after creation; which condition triggers the freeze is stated on the page as a note on the field, not as a rule I verified in a live course.
- [U] How the student sees a locked assignment (hidden vs visible-and-blocked) is not stated in the API pages read.

## 2. Differentiated assignment (per-student and per-section availability)

Source: `https://canvas.instructure.com/doc/api/assignments.html` (AssignmentOverride object), retrieved 29 Nov 2026.

### Behaviour as stated

An override targets students, a section, or a group, and can replace the dates [V]: fields are `student_ids`, `group_id` (present when the override targets a group and the assignment is a group assignment), `course_section_id`, `title`, and overridden `due_at`, `unlock_at`, `lock_at` - each present only if that date is overridden. Overrides are listable per assignment, and per section through `GET /api/v1/sections/:course_section_id/assignments/:assignment_id/override`.

Combined with `only_visible_to_overrides`, this is Canvas's answer to "one activity, several audiences": the same assignment can exist for section A only, with its own window [V].

### Parameters and limits

| Parameter                          | Values   | Stated effect                            |
| ---------------------------------- | -------- | ---------------------------------------- |
| `student_ids`                      | id list  | per-student override                     |
| `course_section_id`                | id       | per-section override                     |
| `group_id`                         | id       | per-group override on a group assignment |
| `due_at` / `unlock_at` / `lock_at` | ISO 8601 | replace base dates for the target        |
| `only_visible_to_overrides`        | boolean  | hides from everyone not targeted         |

### Edge cases

- [V] Dates are overridden individually: a target may inherit the base due date while having its own unlock.
- [U] What happens when a student matches both a section override and a student override (precedence) is not stated in the pages read. Do not assume "most specific wins" - it is unverified here.
- [U] Whether an override can widen a window past the base `lock_at` is not stated.
- [V] Group overrides only make sense on group assignments.

## 3. Submission state, lateness and grade posting

Source: `https://canvas.instructure.com/doc/api/submissions.html` (retrieved 29 Nov 2026).

### Behaviour as stated

A submission carries several independent status signals rather than one state field [V]:

- `workflow_state`, enumerated: `submitted`, `unsubmitted`, `graded`, `pending_review`.
- `attempt`: "This is the submission attempt number."
- `late`: boolean; `seconds_late`: integer.
- `missing`: boolean; `excused`: boolean - "Excused assignments have no impact on a [student's grade]".
- `late_policy_status`: one of `missing`, `late`, `extended`, `none`, or null, described as the "missing/late policy" status.
- `posted_at`: "The date this submission was posted to the student, or nil if it has not been posted."
- `graded_at`.

Grade posting is a property of the assignment plus a timestamp on the submission [V]: the assignment object has `post_manually` ("Whether the assignment has manual posting enabled"), and a submission's `posted_at` stays nil until it is posted. So "graded" and "visible to the student" are different facts.

Grade input accepts several formats, each with a stated conversion [V]:

- points: a number; "Values above assignment.points_possible are allowed, for awarding extra credit".
- percentage: `40%`, where "100% == assignment.points_possible"; above 100% is extra credit.
- letter grade: converted to "the high end of the defined range" (a `B` spanning 84-86% becomes 86%); rejected if the assignment has no letter scheme.
- `pass`/`complete` maps to 100%, `fail`/`incomplete` to 0.
- On a `pass_fail` assignment, only 0 or `points_possible` are accepted, "nothing inbetween".

Late and missing can be set explicitly by a grader [V]: `submission[excuse]`, `submission[late_policy_status]` (`late`, `missing`, `extended`, `none`, or null), and `submission[seconds_late_override]` which "Sets the seconds late if late policy status is 'late'". `extended` is [S] gated: "can only be set in the UI when the 'UI features for extended Submissions' Account Feature is on".

### Parameters and limits

| Field                   | Values                                            | Stated effect                                    |
| ----------------------- | ------------------------------------------------- | ------------------------------------------------ |
| `workflow_state`        | submitted / unsubmitted / graded / pending_review | filterable state                                 |
| `attempt`               | integer from 1                                    | attempt number                                   |
| `late` + `seconds_late` | boolean + integer                                 | lateness measurement                             |
| `missing` / `excused`   | boolean                                           | policy statuses; excused drops from grade impact |
| `late_policy_status`    | late / missing / extended / none / null           | explicit override of policy                      |
| `seconds_late_override` | integer                                           | only with status `late`                          |
| `posted_at`             | datetime or nil                                   | nil until posted to student                      |
| `posted_grade`          | points / % / letter / pass-fail                   | conversion rules above                           |
| `comment[attempt]`      | integer from 1                                    | comment tied to a specific attempt               |

### Edge cases

- [V] A graded submission with `posted_at` nil is graded and invisible to the student at once - the same split Moodle makes with its marking workflow, implemented as a timestamp rather than a state machine.
- [V] Extra credit is allowed by exceeding `points_possible`, so totals can exceed the assignment maximum.
- [V] On a pass/fail assignment, an intermediate score is rejected rather than rounded.
- [V] A letter grade resolves to the top of its range, so entering a letter can score higher than the student's percentage would.
- [U] Whether `pending_review` is only reachable on moderated assignments is not stated on this page.
- [U] Whether an excused submission still counts as an attempt is not stated.

## 4. Rubrics

Source: `https://canvas.instructure.com/doc/api/rubrics.html` (retrieved 29 Nov 2026).

### Behaviour as stated

A rubric is a container of criteria, each with ratings [V]. A `RubricCriterion` has `id`, `description`, `long_description`, `points`, `criterion_use_range`, and `ratings`. A `RubricRating` has `id`, `criterion_id`, `description`, `long_description`, `points`. So a criterion can be scored either by picking a rating or, with `criterion_use_range`, by a point value inside a range.

Rubric-level flags [V]: `free_form_criterion_comments` ("whether or not free-form comments are used"), `reusable`, `read_only`, `points_possible`, and `hide_score_total`.

The association decides whether the rubric grades [V]: `rubric_association[use_for_grading]` - "Whether or not the associated rubric is used for grade calculation" - plus `purpose` (`grading` or `bookmark`, i.e. attached to an assignment or merely present in the context), `hide_score_total` (only available when the rubric is not used for grading), `hide_points`, `hide_outcome_results`.

Assessments are typed [V]: `rubric_assessment[assessment_type]` accepts exactly three values - `grading`, `peer_review`, `provisional_grade`. Per criterion the payload is `rubric_assessment[criterion_id][points]` and `[comments]`.

### Parameters and limits

| Parameter                                                   | Values                                    | Stated effect                                         |
| ----------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------- |
| `criterion.points`                                          | number                                    | criterion weight                                      |
| `criterion.criterion_use_range`                             | boolean                                   | range scoring vs rating pick                          |
| `criterion.ratings[]`                                       | list with points                          | discrete rating levels                                |
| `free_form_criterion_comments`                              | boolean                                   | free text per criterion                               |
| `association.use_for_grading`                               | boolean                                   | rubric drives the grade or not                        |
| `association.purpose`                                       | grading / bookmark                        | attached to assignment vs contextual                  |
| `hide_score_total` / `hide_points` / `hide_outcome_results` | boolean                                   | display control; total only when not used for grading |
| `assessment_type`                                           | grading / peer_review / provisional_grade | who is scoring                                        |

### Edge cases

- [V] A rubric can be attached without grading (`bookmark`), and only then can its score total be hidden - the two settings are linked, not independent.
- [V] The same rubric can carry three parallel kinds of assessment (teacher, peer, provisional moderator) rather than one score field.
- [V] `hide_outcome_results` exists as a separate switch from `hide_points`, so a rubric can show points while hiding outcome mastery.
- [U] What the server does when a criterion is scored outside its range while `criterion_use_range` is true is not stated on this page.

## 5. Module release conditions

Source: `https://canvas.instructure.com/doc/api/modules.html` (retrieved 29 Nov 2026).

### Behaviour as stated

Release is expressed at module level and at item level [V]:

- `module[prerequisite_module_ids][]`: "IDs of Modules that must be completed before this one is unlocked. Prerequisite modules must precede this module (i.e. have a lower position value), otherwise they will be ignored."
- Per item, `completion_requirement.type` is one of `must_view`, `must_contribute`, `must_submit`, `must_mark_done`, and `min_score` is used with the score type. Applicability is stated: `must_view` applies to all item types; `must_contribute` only to Assignment, Discussion and Page; `must_submit` and `min_score` only to Assignment and Quiz; `must_mark_done` only to Assignment, Page and "AiExperience"; "Inapplicable types will be ignored".
- The item object reports `completion_requirement` with `completed: true/false`, and `min_score` is "only present when type == 'min_score'".

### Parameters and limits

| Parameter                          | Values                                                     | Stated effect                           |
| ---------------------------------- | ---------------------------------------------------------- | --------------------------------------- |
| `prerequisite_module_ids[]`        | module ids                                                 | must have lower position or are ignored |
| `completion_requirement.type`      | must_view / must_contribute / must_submit / must_mark_done | per-type applicability                  |
| `completion_requirement.min_score` | integer                                                    | required when type is min_score         |
| item `completed`                   | boolean                                                    | computed, reported per item             |

### Edge cases

- [V] A prerequisite pointing forward in the module order is **silently ignored**, not rejected. A designer can believe a gate exists when it does not.
- [V] An inapplicable requirement type is ignored rather than erroring, so "I set must_submit on a Page" produces no gate and no error.
- [V] `min_score` is a score threshold on an assignment or quiz, which is the same shape as Moodle's "grade to pass" gate but expressed per module item.
- [U] Whether `min_score` compares against the raw score, the percentage, or the posted grade is not stated on this page.

## 6. Outcomes and mastery calculation

Source: `https://canvas.instructure.com/doc/api/outcomes.html` (retrieved 29 Nov 2026).

### Behaviour as stated

This is the part Moodle does not have as a first-class model: a mastery score computed across attempts by a named method [V].

- `mastery_points`: "points necessary to demonstrate mastery outcomes", included only if the outcome defines them.
- `calculation_method` allowed values: `weighted_average`, `decaying_average`, `n_mastery`, `latest`, `highest`, `average`.
- `calculation_int`: "the variable value used by the calculation_method", included only if the method uses it, and "Only applies if the calculation_method is 'decaying_average' or 'n_mastery'". The example pairs `decaying_average` with `calculation_int: 65`.
- `ratings`: a list of levels with `description` and `points`; the embedded rubric criterion uses those ratings, and `mastery_points` "default to the maximum points in the highest rating if not specified".
- Editing an outcome replaces ratings wholesale [V]: "If any new ratings are provided, the combination of all new ratings provided completely replace any existing embedded rubric criterion; it is not possible to tweak the ratings".
- [S] A feature flag changes semantics: with the "Outcomes New Decaying Average Calculation Method" flag enabled, `weighted_average` is "same as previous 'decaying_average' and new 'decaying_average' will have improved version of calculation". So the same method name means different arithmetic depending on an account flag.
- [S] Account-level mastery scales change defaults: `add_defaults` for colour and mastery level defaults "will only take effect if the Account Level Mastery Scales FF is DISABLED".

### Parameters and limits

| Parameter                               | Values                | Stated effect                                                               |
| --------------------------------------- | --------------------- | --------------------------------------------------------------------------- |
| `mastery_points`                        | integer               | mastery threshold on the rating scale                                       |
| `calculation_method`                    | 6 values              | how multiple results combine                                                |
| `calculation_int`                       | integer (e.g. 65)     | weight/decay or n, only for two methods                                     |
| `ratings[][points]` / `[][description]` | integer / string      | level scale; missing points default 0, missing description "No description" |
| `mastery_points` default                | max of highest rating | when embedding a new criterion                                              |

### Edge cases

- [V] The same `calculation_method` string can mean two different algorithms depending on an account feature flag - a version pin is not available for which arithmetic is live on a given site; retrieved 29 Nov 2026.
- [V] Omitting `mastery_points` on a new embedded criterion silently sets mastery to the top rating, which can make mastery harder than intended.
- [V] Sending new ratings wipes prior ratings, including any local tweaks.
- [U] The numeric meaning of `calculation_int` (percentage weight? count of results?) is not spelled out on this page beyond the example value 65; I did not open the mastery-gradebook guide, so the arithmetic is unverified.

## 7. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement. Canvas internals were not read (AGPL).

Screens:

- **Assignment editor** with an availability row that enforces ordering inline (unlock < due < lock) and refuses to save an inverted window, plus a "differentiated" panel that lists overrides as rows (student / section / group) with per-target dates. Show which dates each target inherits.
- **Submission status cell** in the grading list that shows the independent signals side by side: attempt n, late (with minutes), missing, excused, graded, posted. Not one status chip: the source treats these as separate facts and collapsing them loses information.
- **Posting control** at assignment level ("post manually") with a per-submission "posted" timestamp, and a "post all" bulk action that reports per-row outcomes.
- **Rubric editor** where a criterion is either rating-based or range-based (`criterion_use_range`), with a visible switch for "this rubric grades" vs "this rubric is reference only", and display switches disabled when the rubric grades.
- **Module path** where a prerequisite that points forward is flagged in the editor rather than silently dropped, and where an inapplicable completion requirement is refused with a reason.
- **Mastery panel** where the calculation method is a named, versioned choice, with the arithmetic shown next to it (because the same name means different math across account settings).

Data model (proposal):

- `activity` (`due_at`, `unlock_at`, `lock_at` with a check constraint on order, `grading_type` enum, `points_possible`, `attempts` with -1 = unlimited, `omit_from_final`, `moderated`, `anonymous`), `activity_override` (`target_type` student|section|group, `target_id`, nullable per-field date overrides).
- `submission` (`attempt`, `state`, `late_seconds`, `missing`, `excused`, `late_policy_status`, `graded_at`, `posted_at`), with `posted_at` as the only gate on student visibility. Keeping `late` derived from `late_seconds` plus a separate policy status avoids the two disagreeing.
- `grade_event` (submission, actor, value_in, value_out, format_in points|percent|letter|passfail) so the conversion is auditable, since a letter input can score above the entered percentage.
- `rubric` (`grades: bool`), `rubric_criterion` (`points`, `use_range`), `rubric_rating` (`points`), `rubric_assessment` (`type` teacher|peer|provisional, `assessor_id`).
- `module` (`position`), `module_prerequisite` (validated to lower position at write time), `module_item_requirement` (`kind`, `min_score`), `completion_record`.
- `outcome` (`mastery_threshold`, `calculation_method`, `calculation_int`, `method_version`) with the version stored explicitly so a flag change cannot retroactively reinterpret old results.

API needs (proposal):

- `PATCH /activities/{id}` rejects inverted date windows with a field-level error.
- `POST /submissions/{id}/post` and bulk `POST /activities/{id}/post` returning per-row results.
- `GET /learners/{id}/modules` returning each item's unmet requirement plus a reason string, including "prerequisite ignored: forward position" so a broken gate is visible.
- `GET /learners/{id}/outcomes/{oid}` returning computed mastery plus the method and version used.

## 8. Acceptance criteria (unexecuted - no test was run)

Grounded in the API pages cited above. None of these were run; no instance was touched.

Assignment configuration

- [ ] Saving `lock_at` earlier than `due_at` is rejected.
- [ ] A submission type outside the enumerated list is rejected.
- [ ] `allowed_attempts: -1` permits unlimited attempts; a positive value caps them.
- [ ] `omit_from_final_grade` true removes the activity from the course grade.
- [ ] Peer review accepts a grading type different from the assignment's.

Differentiation

- [ ] An override with only `unlock_at` changes that date and leaves the inherited due date.
- [ ] `only_visible_to_overrides` true hides the activity from learners with no override.
- [ ] Group overrides are only accepted on group assignments.

Submission state

- [ ] `excused` true removes the submission's impact on the grade.
- [ ] `late_policy_status: extended` is refused unless the account feature is on.
- [ ] `seconds_late_override` is refused when status is not `late`.
- [ ] A grade above `points_possible` is accepted and counted as extra credit.
- [ ] On a `pass_fail` activity an intermediate score is refused.
- [ ] A letter grade resolves to the top of its range.
- [ ] A graded submission with `posted_at` nil is not visible to the learner.

Rubrics

- [ ] A rubric attached with `purpose: bookmark` cannot hide its score total.
- [ ] A rubric with `use_for_grading` true drives the grade; false leaves the grade untouched.
- [ ] An assessment records one of exactly three assessment types.
- [ ] Per-criterion points and comments are stored per criterion id.

Modules

- [ ] A prerequisite with a higher position is ignored rather than enforced.
- [ ] `must_submit` on a Page produces no requirement.
- [ ] `min_score` without a numeric value is rejected.

Outcomes

- [ ] `calculation_int` is ignored for `latest`, `highest`, `average` and `weighted_average`.
- [ ] A new embedded criterion without `mastery_points` sets mastery to the highest rating's points.
- [ ] Replacing ratings replaces all prior ratings.
- [ ] Mastery results record which method version computed them.

## 9. Unknowns, limits, counts

- Arabic and RTL: [U] nothing in this chunk claims RTL or Arabic behaviour. The API pages are English and I read no interface.
- [U] These are API-contract statements, not UI observations. The instructor-facing behaviour (what a teacher sees when a grade is unposted, how a locked assignment renders) was not read this pass.
- [U] Not read this pass: Canvas quizzes (New Quizzes question types and item banks), SpeedGrader annotation and media comments, gradebook assignment-group weighting and drop rules, grading periods, peer review assignment algorithms, provisional-grade moderation workflow, LTI/SCORM.
- [U] Version drift: feature-flagged semantics are marked [S]. No version pin is available for the API docs beyond the retrieval date, 29 Nov 2026.
- Raw counts for this file: 10 top-level sections including the evidence-status header; 0 blockquoted lines (the vendor text here is inline-quoted field documentation, not prose quoted as blocks); 6 parameter tables; 26 acceptance checkboxes, all unexecuted. Raw figures for this file only, not a distinct-content count against any other file.
