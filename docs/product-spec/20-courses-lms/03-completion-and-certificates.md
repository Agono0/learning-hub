# 20.3 Completion, progress and certificates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `LMS`, range 4xx. The `lesson_progress`, `course_exam_attempts` and `certificates` tables exist and are quoted from `packages/db/src/schema.ts`. Completion rules for lesson types were introduced in LMS-021 and are defined here.

### LMS-040 Completion rules per lesson type

- **Parent / sub-features:** LMS-000 course area. Children LMS-041 (progress), LMS-046 (complete versus pass).
- **What it does:** Each lesson type has one completion rule: reading and video by time or by a manual mark, exercise and quiz by a score threshold, project and capstone by a checklist. The rule is shown on the lesson and in the course settings.
- **Rules and edge cases:**
  - 1. Reading completes on a manual mark, or after a reading time the author sets (`proposal`, default 2 minutes) if they chose time-based completion.
  - 2. Video completes at 90 percent watched (`proposal`) or on a manual mark when the author allowed it. A seek to the end does not complete it.
  - 3. Exercise and quiz complete at or above the author's threshold, default 70 percent (`proposal`). Below the threshold the lesson stays in progress with the best score shown.
  - 4. Project and capstone complete when every checklist item in the stage is ticked (LMS-022).
  - 5. A lesson with no rule chosen uses the manual mark and says so, rather than guessing from the type.
  - 6. Completion is idempotent. Re-completing a completed lesson keeps the first `completedAt` and updates `timeSpentSec`.
  - 7. Un-completing is allowed only for a manual mark and for an author testing the course. A score-based completion is never removed by a later failed attempt, because the pass happened.
  - 8. A completed lesson that the author later edits does not un-complete for anyone. The new content is shown with a note that the lesson changed.
- **Data:** `lesson_progress` (exists: status, startedAt, completedAt, timeSpentSec, attempts, correct, reflections); per-lesson rule fields on `lessons.content` or a new `completionRule` column (`proposal`).
- **API and events:** `POST /api/lessons/:id/complete`, `POST /api/lessons/:id/progress`. Events: lesson.completed, lesson.reopened.
- **UI:** a completion control that matches the rule, and a rule line under the lesson title.
- **Repo placement:** `packages/core/src/curriculum/progress.ts` (exists), handler under `apps/web/src/server/handlers/curriculum` (exists).
- **Dependencies:** LMS-021, LMS-022, LMS-041.
- **Acceptance:**
  - [ ] A video completes at 90 percent and not by seeking to the end.
  - [ ] A quiz below the threshold stays in progress with the best score.
  - [ ] Re-completing keeps the first completion time.
  - [ ] A later failed attempt does not remove a score-based completion.
- **Test plan:** unit tests per rule at the boundary; handler test for idempotence; UI test for the rule line.
- **Sources:** our design; completion rule ideas are compared with `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed).
- **Baseline:** `[~]` `lesson_progress` and `lessons.completedAt` exist; per-type rules and the rule line are `[ ]`.
- **Arabic and RTL:** The rule line is a translated sentence with the threshold inline; percentages use locale digits.

### LMS-041 Course progress: one number, defined once

- **Parent / sub-features:** LMS-040. Children LMS-046.
- **What it does:** Course progress is completed lessons over total lessons, and project stages count as their own line rather than being folded into the lesson number. The definition is stated in the UI so two screens never disagree.
- **Rules and edge cases:**
  - 1. Lesson progress is completed lessons over total lessons in the current edition.
  - 2. Project progress is completed stages over total stages, shown separately, and a course with no projects shows no project line.
  - 3. A lesson deleted by the author leaves the total, and the completed count drops with it. The change is shown once in the course page as a note.
  - 4. Progress is per cohort when the learner is in a cohort (LMS-026), and per course otherwise.
  - 5. Progress is never rounded up for display. 99.5 percent shows as 99 percent, and 100 percent only when every lesson is complete.
  - 6. A course with zero lessons shows no percentage and states that the course has no lessons yet.
  - 7. The number is computed on read from progress rows, so two devices cannot disagree, and the same value appears on the catalog card and the course page.
  - 8. Progress is never derived from time spent, so leaving a lesson open does not move it.
- **Data:** derived from `lesson_progress` and `course_project_stages`; no new table.
- **API and events:** `GET /api/courses/:id/progress`. Events: none.
- **UI:** progress line on the course page and the same number on the catalog card.
- **Repo placement:** `packages/core/src/curriculum/progress.ts` (exists).
- **Dependencies:** LMS-040, LMS-022, LMS-026.
- **Acceptance:**
  - [ ] The catalog card and the course page show the same number for one learner.
  - [ ] 100 percent appears only when every lesson is complete.
  - [ ] A course with no lessons shows no percentage.
  - [ ] Time spent does not change progress.
- **Test plan:** unit tests with fixtures at 0, 99.5 and 100 percent; a UI test comparing the two surfaces.
- **Sources:** our design.
- **Baseline:** `[~]` `progress.ts` exists; the shared definition and the rounding rule are `[ ]`.
- **Arabic and RTL:** Percentages use locale digits and the locale percent position; the line is a translated sentence.

### LMS-042 Final exam attempts, appended and never edited

- **Parent / sub-features:** LMS-040. Children LMS-043 (certificate).
- **What it does:** A course can end in a final exam. Each attempt is a row with a score from 0 to 1, a pass flag, per-question results and a time. Attempts are append-only, so a retake never rewrites history.
- **Rules and edge cases:**
  - 1. `courseExamAttempts` stores score as a 0 to 1 fraction, passed as a boolean, results as an array of per-question scores in exam order, and takenAt (`packages/db/src/schema.ts:551`).
  - 2. The pass mark comes from the course settings (LMS-027), default 60 percent, and is stored on the attempt as the value used, so a later settings change does not reinterpret an old attempt.
  - 3. Attempts are append-only. There is no update and no delete path, and a correction is a new attempt marked as a correction with a reference.
  - 4. The number of attempts is limited by the course, and the count is shown before starting. Unlimited is allowed.
  - 5. The best attempt is the one used for the certificate, and the course page shows the best and the latest separately.
  - 6. A partial attempt (closed mid-exam) is stored with the answers made and marked incomplete, and it does not count as a failed attempt.
  - 7. Per-question results must be the same length as the exam's question list, or the write is refused.
  - 8. An attempt taken offline syncs later with its original time, and the sync order is by that time, not by arrival.
- **Data:** `course_exam_attempts` (exists) plus `passMarkUsed` and `correctionOf` columns (`proposal`).
- **API and events:** `POST /api/courses/:id/exams/:id/attempts`. Events: exam.attempted, exam.passed, exam.failed.
- **UI:** exam page `apps/web/app/courses/exam` (exists) with the attempt counter, and an attempts table on the course page.
- **Repo placement:** `packages/core/src/curriculum/exam.ts` (`new`), page `apps/web/app/courses/exam` (exists), handler `apps/web/src/server/handlers/curriculum` (exists).
- **Dependencies:** LMS-027, LMS-043.
- **Acceptance:**
  - [ ] An attempt stores the pass mark used at the time.
  - [ ] No update or delete path exists for an attempt.
  - [ ] An incomplete attempt does not count as a failed one.
  - [ ] A results array of the wrong length is refused.
- **Test plan:** handler tests for the length check and the incomplete path; db test that no update route exists; offline sync test for the original time.
- **Sources:** repo verified; the table shape is read in the schema.
- **Baseline:** `[x]` the table exists. The pass-mark column and the correction reference are `[ ]`.
- **Arabic and RTL:** Scores use locale digits; the attempts table mirrors; the fraction is shown as a percentage with the locale sign.

### LMS-043 Issuing a certificate

- **Parent / sub-features:** LMS-042. Children LMS-044 (verification), LMS-045 (re-issue).
- **What it does:** When a learner meets the course rule, a certificate is issued with a short code and a snapshot of what was achieved at that moment. One certificate per course, and re-issuing keeps the code.
- **Rules and edge cases:**
  - 1. The rule is lessons complete plus a final exam at or above the certificate threshold (LMS-027). A course with no exam issues on completion alone, and the rule is shown before the learner starts.
  - 2. `certificates` is unique per course (`certificates_course_idx`) and unique per code (`certificates_code_idx`), both in `packages/db/src/schema.ts:569`.
  - 3. The code is short and human-checkable, generated from an unambiguous alphabet, and is not sequential, so a code cannot be guessed from another.
  - 4. The snapshot stores the course title, the hours, the exam score, the issue date and the learner's display name at issue time, so a later rename does not rewrite a printed certificate.
  - 5. A certificate is issued once. Meeting the rule again does not issue a second row; it updates nothing.
  - 6. Issuing is refused when the learner has an unresolved integrity flag on an attempt (`proposal`), and the learner sees that the certificate is pending rather than failed.
  - 7. The certificate page shows the code, the snapshot and a print layout that fits A4 and A5.
  - 8. A course that is later archived keeps its certificates valid, and the verification page says the course is archived.
- **Data:** `certificates` (exists: courseId, code, issuedAt, snapshot JSON).
- **API and events:** `POST /api/courses/:id/certificate` (internal on rule match). Events: certificate.issued.
- **UI:** certificate page `apps/web/app/courses/certificate` (exists) with the print layout.
- **Repo placement:** `packages/core/src/curriculum/certificate.ts` (`new`), page `apps/web/app/courses/certificate` (exists).
- **Dependencies:** LMS-042, LMS-027, LMS-045.
- **Acceptance:**
  - [ ] Meeting the rule twice issues one certificate.
  - [ ] The code is not sequential and uses the unambiguous alphabet.
  - [ ] The snapshot keeps the title and score as at issue time.
  - [ ] A pending certificate is shown as pending, not as failed.
- **Test plan:** handler tests for double issue and the pending path; unit test for code generation; visual test of the print layout at A4 and A5.
- **Sources:** repo verified; the table and both unique indexes are read in the schema.
- **Baseline:** `[x]` the table exists. The issue rule, the pending path and the print layout are `[ ]`.
- **Arabic and RTL:** The certificate renders in the course language and mirrors for RTL, with the code LTR and the name in `dir=auto`.

### LMS-044 Certificate verification page

- **Parent / sub-features:** LMS-043.
- **What it does:** Anyone with a code can check that a certificate exists and see the snapshot. The page shows what it can prove and nothing else, and it never exposes an email or an account id.
- **Rules and edge cases:**
  - 1. Verification takes a code and returns found or not found. A not-found answer is the same for a wrong code and a revoked certificate, so the page does not leak which.
  - 2. The result shows the course title, hours, score, issue date and display name from the snapshot, and nothing else.
  - 3. No account id, email or device identifier appears in the response.
  - 4. The page is reachable without an account and is not indexed by search engines, with a noindex header.
  - 5. Verification is rate limited per address to 30 lookups an hour (`proposal`), because a short code invites guessing.
  - 6. A revoked certificate shows as revoked, with the revocation date and no reason text.
  - 7. The page states that the app confirms the record it issued and does not vouch for the person holding the paper.
  - 8. A code lookup with different case or spacing is normalized before the query.
- **Data:** read only on `certificates`.
- **API and events:** `GET /api/certificates/:code`. Events: certificate.verified (aggregate count only).
- **UI:** a public verification page and a link on the certificate itself.
- **Repo placement:** `packages/core/src/curriculum/verify.ts` (`new`), page under `apps/web/app/verify` (`new`).
- **Dependencies:** LMS-043, LMS-045.
- **Acceptance:**
  - [ ] A wrong code and a revoked certificate give the same not-found answer.
  - [ ] No email or account id appears in the response.
  - [ ] The page carries a noindex header.
  - [ ] The thirty-first lookup in an hour is refused.
- **Test plan:** handler tests for the two not-found paths and the rate limit; a header check; UI test for the revoked state.
- **Sources:** our design; the honest wording follows the same rule as the league limitation statement in SOC-208.
- **Baseline:** `[ ]` no verification page.
- **Arabic and RTL:** The page is translated, the code field is LTR, and the snapshot renders in the course language.

### LMS-045 Re-issue, correction and revocation

- **Parent / sub-features:** LMS-043, LMS-044.
- **What it does:** A certificate can be re-issued with a corrected name, or revoked. Re-issuing keeps the code and adds a version, so an old print still verifies. Revocation is permanent and recorded.
- **Rules and edge cases:**
  - 1. Re-issue is for a name change or a data correction, not for a new achievement, and requires a reason.
  - 2. The code stays the same, the snapshot is replaced, and the previous snapshot is kept as a version with its own date.
  - 3. The verification page shows the current snapshot and states that it was re-issued on a date, without showing the old values.
  - 4. Revocation sets `revokedAt` and a reason code, and the certificate can never be un-revoked. A new certificate would need a new course completion.
  - 5. Revocation is only available to a course owner and a senior moderator, and it is logged (SOC-506 pattern).
  - 6. A revoked certificate still resolves by code and shows revoked, so an old print is answered rather than silently failing.
  - 7. Re-issuing a revoked certificate is refused.
  - 8. The learner is notified of both actions with a link to the verification page.
- **Data:** `certificate_versions` (`new`): certificateId, version, snapshot JSON, at; `certificates.revokedAt`, `revokedReason`.
- **API and events:** `POST /api/certificates/:id/reissue`, `POST /api/certificates/:id/revoke`. Events: certificate.reissued, certificate.revoked.
- **UI:** owner controls on the course page, and a version line on the certificate page.
- **Repo placement:** `packages/core/src/curriculum/certificate.ts` (`new`).
- **Dependencies:** LMS-043, LMS-044, SOC-506.
- **Acceptance:**
  - [ ] Re-issue keeps the code and stores a version.
  - [ ] A revoked certificate cannot be re-issued.
  - [ ] Revocation cannot be undone by any route.
  - [ ] The learner is notified of both actions.
- **Test plan:** handler tests for re-issue, revoke and the refusal; db test that revocation is one-way; UI test for the version line.
- **Sources:** our design.
- **Baseline:** `[ ]` no re-issue or revocation.
- **Arabic and RTL:** The version line is a translated sentence with the date inline; the code stays LTR.

### LMS-046 Complete is not the same as pass

- **Parent / sub-features:** LMS-040, LMS-041.
- **What it does:** Completing every lesson and passing the course are two facts, shown as two labels. A learner can finish all lessons and fail the exam, and the course page says exactly that instead of showing a green tick.
- **Rules and edge cases:**
  - 1. Complete means every lesson and every project stage is done. Pass means the final exam is at or above the pass mark.
  - 2. The four combinations have their own label and their own next action: neither, complete only, pass only (possible when an exam is retaken after a content change), and both.
  - 3. A course with no exam can only be complete, and the label never says passed.
  - 4. The certificate rule is a third fact (LMS-043) and is shown separately, because a pass may be below the certificate threshold.
  - 5. A learner who completed but did not pass sees the retake action and the attempts left.
  - 6. Progress and pass are both visible in the course list, with two small labels rather than one merged state.
  - 7. Nothing about a fail is shared with a group or a league, and a fail never lowers a streak.
  - 8. The words used are complete and passed, never done and failed on the same line, so a person is not labelled by one exam.
- **Data:** derived; no new table.
- **API and events:** none new.
- **UI:** two labels on the course page and the catalog card, with the next action beside them.
- **Repo placement:** `packages/core/src/curriculum/progress.ts` (exists) extended with a course state function.
- **Dependencies:** LMS-040, LMS-042, LMS-043.
- **Acceptance:**
  - [ ] All four combinations render distinct labels and next actions.
  - [ ] A course with no exam never says passed.
  - [ ] A fail appears nowhere outside the learner's own view.
  - [ ] The certificate line is separate from the pass line.
- **Test plan:** unit tests for the four states; UI test of the labels; a check that no fail appears in group or league responses.
- **Sources:** our design.
- **Baseline:** `[ ]` no course state function.
- **Arabic and RTL:** Both labels are single translated words with no concatenation, so Arabic grammar stays correct.

### LMS-047 Sharing a credential outside the app

- **Parent / sub-features:** LMS-043, LMS-044.
- **What it does:** A learner can share a link to their certificate or print it. The link shows the verification page, not a private page, and the learner chooses whether the display name appears.
- **Rules and edge cases:**
  - 1. The share link points at the verification page by code, so it works for someone without an account.
  - 2. The learner can hide their display name on the shared view, and the page then shows the course and score with the name replaced by a neutral label.
  - 3. Hiding the name changes the verification view for everyone, not only for the shared link, and the setting says so.
  - 4. Printing uses the browser print path with a dedicated stylesheet. No PDF library is added as a dependency.
  - 5. The print layout is tested at A4 and A5 and in both directions.
  - 6. A share link never expires, because a credential that stops resolving is worse than one that is public.
  - 7. A revoked certificate makes the shared link show revoked, not an error.
  - 8. The learner can copy the link, and the copy action states that anyone with the link can view the certificate record.
- **Data:** `certificates.hideName` (`proposal`).
- **API and events:** `PATCH /api/certificates/:id/name-visibility`. Events: certificate.share-visibility-changed.
- **UI:** share and print actions on the certificate page, with the visibility toggle.
- **Repo placement:** page `apps/web/app/courses/certificate` (exists), print stylesheet beside `apps/web/app/globals.css` (exists).
- **Dependencies:** LMS-044, LMS-045.
- **Acceptance:**
  - [ ] The share link works without an account.
  - [ ] Hiding the name applies to every view of that certificate.
  - [ ] Printing uses no PDF dependency.
  - [ ] A revoked certificate still resolves through the link.
- **Test plan:** manual share and open in a private window; print preview at both paper sizes; UI test for the toggle.
- **Sources:** our design.
- **Baseline:** `[ ]` no share or print path.
- **Arabic and RTL:** The print stylesheet has an RTL variant; the neutral label replaces the name in the same position.
