> EVIDENCE: Canvas gradebook periods. AGPL observed, ideas only. Docs only, no tests.

# A6 - Canvas: assignment groups, weighting, drop rules and grading periods

Product: Canvas LMS (Instructure). Family (a), the Canvas gradebook gaps named in A2.
License: AGPLv3, observed in the Canvas LMS repository LICENSE file I fetched (`https://raw.githubusercontent.com/instructure/canvas-lms/master/LICENSE`, first line "GNU AFFERO GENERAL PUBLIC LICENSE Version 3, 19 November 2007"). **Ideas only**, docs only: no source files read.
Retrieved: 29 Nov 2026, 01:30-01:31 EET.

Sources (all Instructure, official API documentation):

- `https://canvas.instructure.com/doc/api/assignment_groups.html`
- `https://canvas.instructure.com/doc/api/grading_periods.html`
- `https://canvas.instructure.com/doc/api/grading_period_sets.html`

## Evidence status (read this first)

- **I tested nothing.** No Canvas account, no course, no API call.
- The evidence is an **API contract**: field names, types and the vendor's one-line descriptions. Arithmetic is not documented on these pages, so I do not state any formula as verified - where I would need one, it is [U].
- [V] = stated on the cited page. [S] = gated by an account or course setting. [U] = not established. [INF] = my inference or design proposal, never feature credit.
- Dedup: A2 covered assignment configuration, submission state, rubrics, module release and outcome mastery. This chunk covers only grouping, weighting, drop rules and periods; nothing repeats A2.

## 1. Assignment groups as weighted buckets

Source: `https://canvas.instructure.com/doc/api/assignment_groups.html` (retrieved 29 Nov 2026).

### Behaviour as stated

An assignment group has `id`, `name`, `position`, `group_weight`, `sis_source_id`, `integration_data`, its `assignments`, and `rules` [V].

Weight is a percentage of the course grade [V]: `group_weight` is "The percent of the total grade that this assignment group represents", settable on create and on update.

Membership is by assignment [V]: the group object lists its assignments, and A2 already recorded that `assignment_group_id` is one of the frozen attributes on an assignment, so the group a graded item belongs to cannot be changed once the assignment is created under the stated freeze condition.

`position` orders groups [V]. `sis_source_id` and `integration_data` exist for SIS and integration mapping [V].

### Parameters and limits

| Field              | Type                | Stated effect                                                      |
| ------------------ | ------------------- | ------------------------------------------------------------------ |
| `group_weight`     | number              | "percent of the total grade that this assignment group represents" |
| `position`         | integer             | ordering of groups                                                 |
| `rules`            | GradingRules object | drop rules, see section 2                                          |
| `assignments[]`    | assignment list     | membership                                                         |
| `sis_source_id`    | string              | SIS mapping                                                        |
| `integration_data` | object              | integration mapping                                                |

### Edge cases

- [V] Weight is a percentage, not a fraction or a point value, so a course mixing weights and raw points has to reconcile the two somewhere.
- [U] Whether group weights must sum to 100, and what happens if they do not, is not stated on these pages.
- [U] How a group with no graded assignments contributes to the total is not stated.
- [V] Group membership is fixed at assignment creation under the frozen-attribute rule recorded in A2, so re-balancing a course means recreating assignments rather than moving them.

## 2. Drop rules

Source: `https://canvas.instructure.com/doc/api/assignment_groups.html` (GradingRules object), retrieved 29 Nov 2026.

### Behaviour as stated

Rules are three fields on the group [V]:

- `drop_lowest`: "Number of lowest scores to be dropped for each user."
- `drop_highest`: "Number of highest scores to be dropped for each user."
- `never_drop`: "Assignment IDs that should never be dropped."

Rules are set through the group's `rules` parameter on edit [V]: "The grading rules that are applied within this assignment group".

The three fields coexist in one object, which is a structural difference from Moodle's grade categories where drop-lowest and keep-highest are mutually exclusive (A5 section 1) [V for the field set here; the behavioural difference is [INF] because Canvas does not state exclusivity either way].

### Parameters and limits

| Field          | Type                    | Stated effect                     |
| -------------- | ----------------------- | --------------------------------- |
| `drop_lowest`  | integer                 | n lowest scores dropped per user  |
| `drop_highest` | integer                 | n highest scores dropped per user |
| `never_drop`   | array of assignment ids | exemptions from dropping          |

### Edge cases

- [V] `never_drop` is expressed in assignment ids, so the exemption follows the assignment, not the score.
- [U] What happens when `never_drop` covers more assignments than the drop count leaves room for is not stated. This is the most likely place for a rule to fail silently.
- [U] Whether "lowest" is judged on raw score or percentage is not stated; with items of different point values the two give different drops.
- [U] Whether an ungraded assignment counts as a candidate for dropping is not stated.
- [U] Whether `drop_lowest` and `drop_highest` can both be in force at once, and in what order they apply, is not stated.
- [U] How a drop rule interacts with a grading period boundary (an item dropped inside one period but counted in the course total) is not stated.

## 3. Grading periods

Source: `https://canvas.instructure.com/doc/api/grading_periods.html` (retrieved 29 Nov 2026).

### Behaviour as stated

A grading period has `id`, `title`, `start_date`, `end_date`, `close_date`, `weight`, and a computed `is_closed` [V].

The close date is a lock, separate from the end date [V]: `close_date` is documented as "Grades can only be changed before the close date of the grading period", and `is_closed` is "If true, the grading period's close_date has passed." The batch-update parameter description repeats it: "The date after which grades can no longer be changed for a grading period."

Weight is relative to the set [V]: `weight` is "A weight value that contributes to the overall weight of a grading period set which is used to calculate how much assignments in this period contribute to the total grade."

Periods are managed per course and per account [V], with list, show, update, delete and two batch-update routes: `PATCH /api/v1/courses/:course_id/grading_periods/batch_update` and `PATCH /api/v1/grading_period_sets/:set_id/grading_periods/batch_update`.

Batch update has create-or-update semantics [V]: "If the id parameter does not exist, a new grading period will be created", and while `title`, `start_date`, `end_date` and `close_date` are "required for creating a new grading period", they are "not for updating an existing grading period".

### Parameters and limits

| Field        | Type              | Stated effect                                     |
| ------------ | ----------------- | ------------------------------------------------- |
| `title`      | string            | required on create                                |
| `start_date` | date              | required on create                                |
| `end_date`   | date              | required on create                                |
| `close_date` | date              | required on create; after it grades cannot change |
| `weight`     | number            | share of the period set's total grade             |
| `is_closed`  | boolean, computed | true once close_date has passed                   |
| batch `id`   | string            | present = update, absent = create                 |

### Edge cases

- [V] End date and close date are different gates: a period can have ended while grades remain editable until the close date. That gap is the grading window.
- [V] Once `is_closed` is true, grades in that period are locked, which means a late correction needs the period reopened rather than an ordinary grade edit.
- [V] Batch update creates when the id is missing, so a partial payload with a typo in an id can create a new period instead of editing one.
- [U] How an assignment is assigned to a period (due date, submission date, or an explicit field) is not stated on these pages.
- [U] Whether weights across a set must sum to 100 is not stated.
- [U] What happens to a submission graded after `close_date` (rejected, queued, or accepted with an audit entry) is not stated.

## 4. Grading period sets

Source: `https://canvas.instructure.com/doc/api/grading_period_sets.html` (retrieved 29 Nov 2026).

### Behaviour as stated

A set carries two switches [V]: `weighted` - "If true, the grading periods in the set are weighted" - and `display_totals_for_all_grading_periods` - "If true, the totals for all grading periods in the set are displayed". Sets are listed per account, which places their ownership above the course [V].

### Parameters and limits

| Field                                    | Type    | Stated effect                       |
| ---------------------------------------- | ------- | ----------------------------------- |
| `title`                                  | string  | set name                            |
| `weighted`                               | boolean | whether period weights apply        |
| `display_totals_for_all_grading_periods` | boolean | whether all-period totals are shown |

### Edge cases

- [V] Weighting is a property of the set, not of an individual period, so the same period can be weighted in one set and unweighted in another.
- [V] `display_totals_for_all_grading_periods` is a display switch, so totals can exist and be hidden.
- [U] Whether a course can use more than one set at a time is not stated on these pages.
- [U] How the account-level set interacts with a course-level period list is not stated.

## 5. Proposed place in our app (design only)

[INF] Design proposal. Not source fact, not authority to implement. Canvas internals were not read (AGPL).

Screens:

- **Gradebook setup** with groups as weighted rows and, next to each, its rule as a sentence: "drop the lowest 1, never drop Final exam". The source stores ids; a teacher needs the sentence.
- **Rule preview** that shows, for a sample learner, which items would be dropped before saving, because "lowest" is ambiguous across items with different point values.
- **Grading period timeline** drawing start, end and close as three distinct marks per period, with a shaded grading window between end and close, and a lock icon once closed.
- **Period set panel** with the weighted switch and the "show totals for all periods" switch side by side, since weighting is a set-level decision.
- **Correction path** for a closed period: an explicit reopen action with a reason, rather than an edit that silently fails.

Data model (proposal):

- `assignment_group` (`position`, `weight_percent`, `drop_lowest`, `drop_highest`), `assignment_group_exemption` (`group_id`, `assignment_id`) - `never_drop` as rows, so it can be validated against the drop count.
- `grading_period` (`set_id`, `title`, `starts_at`, `ends_at`, `closes_at`, `weight`), `grading_period_set` (`weighted`, `display_totals_for_all_periods`).
- `grade_lock` (`period_id`, `learner_id`, `locked_at`, `reason`) so a post-close change is an explicit, auditable unlock rather than a silent write.
- `drop_decision` (`group_id`, `learner_id`, `assignment_id`, `dropped`, `computed_at`, `basis` raw|percent) - recording the basis is what makes the drop reproducible.

API needs (proposal):

- `PATCH /assignment_groups/{id}` validating that `drop_lowest + drop_highest` never exceeds the number of droppable items and that `never_drop` leaves enough candidates; return the computed droppable set.
- `GET /assignment_groups/{id}/preview_drops?learner_id=` returning the items that would drop and the resulting total.
- `POST /grading_periods/batch` requiring explicit `mode: create|update` instead of inferring from id presence.
- `POST /grading_periods/{id}/reopen` with a reason, and grade writes against a closed period returning a typed `period_closed` error.

## 6. Acceptance criteria (unexecuted - no test was run)

Grounded in the pages cited. None were run.

Groups

- [ ] `group_weight` is stored and returned as a percentage of the total grade.
- [ ] Reordering `position` changes group order without changing membership.
- [ ] An assignment's group cannot be changed after creation where the frozen-attribute rule applies.

Drop rules

- [ ] `drop_lowest: 1` drops one lowest score per learner in that group.
- [ ] `drop_highest: 1` drops one highest score per learner.
- [ ] An assignment listed in `never_drop` is never dropped even when it is the lowest.
- [ ] A rule with more drops than droppable items is refused or reported rather than silently ignored.

Periods

- [ ] Grades remain editable between `end_date` and `close_date`.
- [ ] After `close_date`, `is_closed` is true and grade changes are refused.
- [ ] `weight` on a period contributes to the set's total only when the set is `weighted`.
- [ ] Batch update without an `id` creates a period; with an `id` it updates.
- [ ] `display_totals_for_all_grading_periods` false hides totals without deleting them.

## 7. Unknowns, limits, counts

- Arabic and RTL: [U] nothing here claims RTL or Arabic behaviour. Pages are English; no interface opened.
- [U] API contract only; no arithmetic is documented on these pages, so no formula is asserted. Every "what the math does" question is marked [U].
- [U] Not read this pass: the gradebook's overall total calculation, assignment-to-period assignment rules, late and missing policy effects on totals, the gradebook history, SpeedGrader, New Quizzes.
- No version pin available beyond the retrieval date, 29 Nov 2026.
- Raw counts for this file: 8 top-level sections including the evidence-status header; 0 blockquoted lines; 5 parameter tables; 12 acceptance checkboxes, all unexecuted. Raw figures for this file only, not a distinct-content count against any other file.
