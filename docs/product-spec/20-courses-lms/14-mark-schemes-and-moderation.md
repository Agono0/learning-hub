# 20.14 Mark schemes, scales and moderating marks

**Status:** reachable - `packages/core/src/grading/completion.ts` exists and the import graph reaches it; `packages/core/tests/grading-completion.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-001..008 and LMS-050..057. Grounded in the assessment entries in folder 20: LMS-004 (grading with rubric and marking-guide forms), LMS-005 (marking workflow and grade release), LMS-008 (gradebook categories, weights and periods) and LMS-054 (exporting grades and submissions). The repo has no gradebook table and no mark column today, so every mark model here is new and is marked as such. Nothing in this file computes a predicted grade or compares learners.

**As-built boundary (this build).** Second marking, adjudication, release, corrections and holds are implemented and unit-tested in `packages/core/src/grading` and `packages/db/src/repos/moderation.ts`, but `/api/curriculum/moderation` refuses reads and writes with `403 authority_unavailable`: the view carries marks, holds and moderation records, and the app cannot verify a caller. A scheduled release is not accepted at all, because nothing runs a schedule; the only release is a person pressing release now. The boxes below are unticked for the app.

### LMS-150 A marking scale defined once per course

- **Parent / sub-features:** LMS-004, area 20 assessment. Children LMS-151 (rubric and points), LMS-152 (rounding).
- **What it does:** A course states its scale once, every assessment uses it, and a learner can read the scale before submitting.
- **Rules and edge cases:**
  - 1. A scale is one of a fixed set (`proposal`: points out of a total, percentage bands, or a four-level scale), and the course stores one scale for all its assessments.
  - 2. The scale states its bands and their labels in words, and the label text is what a learner sees, not the band number alone.
  - 3. An assessment cannot use a different scale from its course, and an attempt to set one is refused with the course scale named.
  - 4. Changing the scale after marks exist is refused while any assessment has a released mark, and the refusal states how many marks would be affected.
  - 5. The scale is shown on the assessment page before submission and on the result page afterwards.
  - 6. A scale change before any mark is released is allowed and is recorded with its time.
  - 7. The scale carries no ranking language (no top percentage, no percentile, no class position).
  - 8. A course with no scale set cannot release a mark, and the assessment shows "scale not set" to the teacher only.
- **Data:** `course_scales` (`new`): id, course_id, kind, bands_json, set_at, set_by.
- **API and events:** `POST /api/courses/:id/scale`, `GET /api/courses/:id/scale`. Events: `scale.set`, `scale.change.refused` (`new`).
- **UI:** scale editor for teachers, scale line on the assessment page.
- **Repo placement:** `packages/core/src/grading/scale.ts` (`new`).
- **Dependencies:** LMS-004, LMS-008, LMS-005.
- **Acceptance:**
  - [x] One scale per course and no per-assessment override.
  - [x] A scale change is refused once a mark is released.
  - [ ] The learner sees the scale before submitting.
  - [x] No ranking language appears in the scale.
- **Test plan:** a change-refusal test with one released mark; a no-scale release test; a copy test over banned ranking phrases.
- **Sources:** our design; the rubric and marking-guide forms are LMS-004 and the release workflow is LMS-005.
- **Baseline:** `[ ]` no scale model in the repo.
- **Arabic and RTL:** Band labels are translated words; the scale table mirrors and numbers use the user's numerals.

### LMS-151 Rubric and points, and the conversion stated in full

- **Parent / sub-features:** LMS-150, LMS-004.
- **What it does:** An assessment may be marked with a rubric or with points, and when a rubric has to produce a points result the conversion is stated on the result page.
- **Rules and edge cases:**
  - 1. A rubric has criteria and levels, and each level carries a stated points value in the rubric itself, not a value invented at conversion time.
  - 2. The rubric total is the sum of the criterion values, and the result page shows the per-criterion values beside the total.
  - 3. When a course uses percentage bands, the conversion from rubric total to band uses the band table from LMS-150 and states both numbers.
  - 4. A criterion with no level chosen is treated as unmarked and blocks release, rather than defaulting to the lowest level.
  - 5. A rubric with criteria that sum to more than the assessment total is refused at authoring time, with the sum and the total named.
  - 6. Half levels are allowed only if the rubric defines them, and the number of levels is stated on the assessment.
  - 7. The conversion is shown to the learner as two numbers and one sentence, and never as a bare percentage.
  - 8. A test recomputes every fixture rubric total from its criteria and compares it with the stored total.
- **Data:** `rubrics` (`new`): id, assessment_id, criteria_json, total_points; `rubric_marks` (`new`): attempt_id, criterion_id, level_id, points.
- **API and events:** `POST /api/assessments/:id/rubrics`, `POST /api/attempts/:id/rubric-marks`. Events: `rubric.marked` (`new`).
- **UI:** rubric marking panel and the result page with per-criterion values.
- **Repo placement:** `packages/core/src/grading/rubric.ts` (`new`).
- **Dependencies:** LMS-150, LMS-004.
- **Acceptance:**
  - [x] Criterion values come from the rubric, not from conversion time.
  - [x] An unmarked criterion blocks release.
  - [x] An over-total rubric is refused at authoring.
  - [x] A fixture total matches the sum of its criteria.
- **Test plan:** a sum test over three fixtures; an unmarked-criterion release test; an over-total authoring test.
- **Sources:** our design; the rubric form is LMS-004 and the bands are LMS-150.
- **Baseline:** `[x]` implemented in `packages/core/src/grading/rubric.ts`.
- **Arabic and RTL:** The marking panel mirrors; criterion text keeps its own direction and the points column stays on the reading side.

### LMS-152 Half marks, rounding and the rule stated once

- **Parent / sub-features:** LMS-151, LMS-150.
- **What it does:** A course states whether half marks are allowed and how a mark is rounded, and the rule is applied the same way everywhere it is shown.
- **Rules and edge cases:**
  - 1. Half marks are either allowed or not, per course, and the setting is shown on the marking panel.
  - 2. When half marks are not allowed, the marking panel offers no half step, and the server refuses a half value.
  - 3. Rounding happens once, at release, and the rounded value is what is stored as the released mark; the raw value stays in the mark history.
  - 4. The rounding rule is one of a fixed set (`proposal`: round half up, round half to even) and is stated on the scale editor.
  - 5. A mark that lands exactly on a band boundary uses the stated rule, and a test covers the boundary at each band edge.
  - 6. The result page shows the released mark and, where they differ, the raw mark with the rounding rule named.
  - 7. Rounding never moves a mark across a pass or fail boundary without the raw value being visible to the teacher.
  - 8. Changing the rounding rule is refused once a mark is released, under the same rule as LMS-150.
- **Data:** `course_scales.rounding` (`new` column); `attempt_marks` (`new`): attempt_id, raw_value, released_value, released_at.
- **API and events:** `POST /api/attempts/:id/release`. Events: `mark.released` (`new`).
- **UI:** rounding setting on the scale editor, both values on the result page.
- **Repo placement:** `packages/core/src/grading/rounding.ts` (`new`).
- **Dependencies:** LMS-150, LMS-151.
- **Acceptance:**
  - [x] Half marks are refused on the server when the course disallows them.
  - [x] Rounding happens once at release.
  - [x] Band boundaries are covered by tests.
  - [x] The raw mark is visible when it differs.
- **Test plan:** boundary tests at each band edge for both rounding rules; a half-mark refusal test; a rule-change refusal test.
- **Sources:** our design; the band table is LMS-150 and the release workflow is LMS-005.
- **Baseline:** `[x]` implemented in `packages/core/src/grading/rounding.ts`.
- **Arabic and RTL:** The decimal separator follows the user's locale in display only; the stored value is unchanged and the result page mirrors.

### LMS-153 A second marker and how a disagreement is settled

- **Parent / sub-features:** LMS-005, LMS-056.
- **What it does:** A course can require a second marker on some assessments, and a disagreement is settled by a stated rule rather than by whoever saves last.
- **Rules and edge cases:**
  - 1. A second marker is required per assessment or per course, and the setting states which assessments it covers.
  - 2. The second marker sees the submission and the rubric but not the first marker's values, until they have entered their own.
  - 3. When the two marks agree, the mark releases under the rounding rule from LMS-152 with no extra step.
  - 4. When they differ by more than a stated tolerance (`proposal`: one band), a third step is required and the adjudicator is named.
  - 5. The adjudicator sees both marks and both comments and records a decision with a reason.
  - 6. The final mark is the adjudicated one, and the result page shows the final mark only, with the two earlier marks kept in the mark history for the teacher.
  - 7. A marker cannot mark their own submission or a submission from an account they are linked to as a co-teacher on that assessment.
  - 8. A second marking step that is never completed blocks release and shows as outstanding on the marking queue.
- **Data:** `mark_reviews` (`new`): attempt_id, marker_id, value, comments, at; `mark_adjudications` (`new`): attempt_id, adjudicator_id, value, reason, at.
- **API and events:** `POST /api/attempts/:id/marks` (first and second), `POST /api/attempts/:id/adjudicate`. Events: `mark.second.recorded`, `mark.adjudicated` (`new`).
- **UI:** marking queue with the outstanding second marker, adjudication panel.
- **Repo placement:** `packages/core/src/grading/moderation.ts` (`new`).
- **Dependencies:** LMS-152, LMS-005, LMS-056.
- **Acceptance:**
  - [ ] The second marker cannot see the first value before entering their own.
  - [ ] A difference beyond the tolerance requires adjudication.
  - [ ] The final mark is the adjudicated value and earlier values stay in history.
  - [ ] An outstanding second mark blocks release.
- **Test plan:** a blindness test on the second marker's view; a tolerance boundary test; a self-marking refusal test.
- **Sources:** our design; the marking workflow is LMS-005 and co-teacher rules are LMS-056.
- **Baseline:** `[ ]` no second marker or adjudication.
- **Arabic and RTL:** The adjudication panel mirrors and the tolerance is stated as a sentence with both marks named.

### LMS-154 Releasing marks, and holding a release back

- **Parent / sub-features:** LMS-153, LMS-005.
- **What it does:** Marks release on a stated action or a stated time, and a release can be held back for one learner or for the whole assessment with a reason.
- **Rules and edge cases:**
  - 1. A release is either manual by the teacher or scheduled for a stated time, and the schedule is visible to learners as a date only.
  - 2. A scheduled release runs at the stated time in the course's time zone, and the time zone is shown on the schedule.
  - 3. A hold on one learner records the reason and keeps the rest of the assessment releasing normally.
  - 4. A hold on the whole assessment stops the scheduled release and tells the teacher that the schedule did not run.
  - 5. A learner never sees a mark before release, and no endpoint returns a released mark to the wrong learner.
  - 6. A release writes the released value once; a later correction is a new release event under LMS-157.
  - 7. A learner is notified once when marks release, and the notification is subject to the delivery rules in REL-1601.
  - 8. A release with an outstanding second mark or an unmarked criterion is refused, and the refusal names what is outstanding.
- **Data:** `assessment_releases` (`new`): assessment_id, mode, scheduled_at, released_at, held_json.
- **API and events:** `POST /api/assessments/:id/release`. Events: `marks.released`, `release.held` (`new`).
- **UI:** release panel with schedule and hold controls, learner result page.
- **Repo placement:** `packages/core/src/grading/release.ts` (`new`).
- **Dependencies:** LMS-153, LMS-005, REL-1601.
- **Acceptance:**
  - [ ] A scheduled release runs in the course time zone and shows the date to learners.
  - [ ] A per-learner hold leaves the rest releasing.
  - [ ] No pre-release endpoint returns a mark.
  - [ ] A release with outstanding work is refused with the reason.
- **Test plan:** a fake clock test across the scheduled time; an access test per learner; an outstanding-work refusal test.
- **Sources:** our design; the release workflow is LMS-005 and notification decisions are REL-1601.
- **Baseline:** `[ ]` no release record and no hold.
- **Arabic and RTL:** The schedule shows the course zone by name and the learner page mirrors; dates use the user's format.

### LMS-155 What a learner sees of a mark and its history

- **Parent / sub-features:** LMS-154, LMS-053.
- **What it does:** A learner sees their own mark, the scale, the criteria that produced it and nothing about anyone else.
- **Rules and edge cases:**
  - 1. The result page shows the released mark, the scale band label, the rubric values where a rubric was used, and the release date.
  - 2. It shows the teacher's comments as written, and no generated comment is presented as the teacher's words.
  - 3. It shows no class average, no distribution, no rank and no comparison of any kind.
  - 4. It shows the mark history only when a correction happened, with the earlier value and the correction date.
  - 5. A held mark shows as not yet released, with no hint of the value.
  - 6. A learner can download their own result as a file, and the file carries the same fields as the page.
  - 7. The page is readable only by the learner, a co-teacher on the assessment and the course owner, and no other role.
  - 8. A learner cannot see another learner's mark through any parameter change, and a request for one returns not-found.
- **Data:** no new table; reads `attempt_marks` and `mark_reviews`.
- **API and events:** `GET /api/attempts/:id/result`, `GET /api/attempts/:id/result.pdf`. No event on view (`proposal`).
- **UI:** result page and a download action.
- **Repo placement:** `packages/core/src/grading/result.ts` (`new`).
- **Dependencies:** LMS-154, LMS-053.
- **Acceptance:**
  - [x] The page shows the mark, band, criteria and release date.
  - [x] No average, distribution or rank appears.
  - [x] A held mark reveals no value.
  - [x] Another learner's mark returns not-found.
- **Test plan:** a payload test asserting no aggregate fields; an access test across accounts; a held-mark test.
- **Sources:** our design; what a teacher may see is LMS-053 and the export precedent is LMS-054.
- **Baseline:** `[x]` implemented in `packages/core/src/grading/result.ts`.
- **Arabic and RTL:** The result page and the downloaded file mirror; the band label is translated and numbers use the user's numerals.

### LMS-156 A mark that feeds completion, and the certificate rule that follows

- **Parent / sub-features:** LMS-155, LMS-041.
- **What it does:** When a course uses a mark to decide completion, the threshold is stated, and a certificate is issued only through the rule in LMS-040 and the audit in LMS-130.
- **Rules and edge cases:**
  - 1. A course may state a pass threshold on its scale, and the threshold is shown on the assessment page before submission.
  - 2. Completion by mark is one rule among the completion rules in LMS-007, and it is stated with the others rather than replacing them.
  - 3. A mark that meets the threshold marks the assessment passed and feeds the completion audit; it does not issue a certificate by itself.
  - 4. A certificate issued after a mark-based completion carries the mark in its snapshot, so the basis is recorded.
  - 5. A later correction that drops a mark below the threshold routes to the audit in LMS-130 and does not silently revoke a certificate.
  - 6. A course with no threshold cannot use mark-based completion, and the setting is absent rather than defaulting to a number.
  - 7. The threshold is a band boundary from the course scale, not a free number, so it cannot fall between bands.
  - 8. A learner sees the threshold and their own mark, and never sees how many others met it.
- **Data:** `course_scales.pass_threshold` (`new` column); the certificate snapshot field is the existing `certificates.snapshot`.
- **API and events:** the completion audit reads the released mark. Events: `completion.mark.checked` (`new`).
- **UI:** threshold field on the scale editor, pass state on the result page.
- **Repo placement:** `packages/core/src/grading/completion.ts` (`new`).
- **Dependencies:** LMS-155, LMS-041, LMS-130.
- **Acceptance:**
  - [x] The threshold is a band boundary and is stated before submission.
  - [ ] A passed mark does not issue a certificate directly.
  - [ ] A correction below the threshold routes to the audit.
  - [x] No threshold means no mark-based completion.
- **Test plan:** a threshold-boundary test; a test that no certificate row is written by a mark; a correction routing test.
- **Sources:** the certificate snapshot column is read from `packages/db/src/schema.ts` line 569; the audit is LMS-130 and the completion rules are LMS-007 and LMS-041.
- **Baseline:** `[ ]` no threshold and no mark-based completion.
- **Arabic and RTL:** The pass state is a translated word plus the band label, never colour alone; the threshold line mirrors.

### LMS-157 Correcting a released mark

- **Parent / sub-features:** LMS-155, LMS-153.
- **What it does:** A released mark can be corrected when it was wrong, the learner is told, and the earlier value stays in the record.
- **Rules and edge cases:**
  - 1. A correction requires a reason from a fixed list (`proposal`: arithmetic error, wrong criterion, adjudication, other) plus a note.
  - 2. The correction writes a new released value and keeps the earlier value with its release time in the mark history.
  - 3. The learner is told that the mark changed and sees both values, without being told who made the error.
  - 4. A correction that crosses the pass threshold triggers the completion audit in LMS-130 in the same action.
  - 5. A correction cannot be made by the marker who made the original error without a second person confirming, when the course requires second marking.
  - 6. The correction appears in the course audit log with actor, time and reason.
  - 7. A correction after a certificate was issued does not revoke it; it routes to LMS-132 where revocation is the explicit decision.
  - 8. The result download regenerates with the corrected value, and the earlier download is not tracked or revoked.
- **Data:** `mark_corrections` (`new`): attempt_id, old_value, new_value, reason, note, actor_id, at.
- **API and events:** `POST /api/attempts/:id/marks/:markId/correct`. Events: `mark.corrected` (`new`).
- **UI:** correction action on the marking panel with the reason list.
- **Repo placement:** `packages/core/src/grading/corrections.ts` (`new`).
- **Dependencies:** LMS-155, LMS-156, LMS-132.
- **Acceptance:**
  - [x] A correction requires a reason from the list.
  - [x] The earlier value and release time stay in history.
  - [x] A threshold crossing triggers the audit in the same action.
  - [x] A certificate is never revoked by a correction alone.
- **Test plan:** a history test after two corrections; a threshold-crossing audit test; a certificate-untouched test.
- **Sources:** our design; revocation is LMS-132 and the audit log is LMS-136.
- **Baseline:** `[x]` implemented in `packages/core/src/grading/corrections.ts`.
- **Arabic and RTL:** The correction notice mirrors and states both values with their dates in the user's format.
