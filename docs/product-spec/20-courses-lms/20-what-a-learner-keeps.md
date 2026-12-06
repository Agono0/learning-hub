# 20.20 What a learner keeps after a course

**Status:** reachable - `packages/core/src/courses/certificates.ts` exists and the import graph reaches it; `packages/core/tests/courses-certificates.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-130..137 (audits and the audit log), LMS-140..147 (enrolment and withdrawal), LMS-043..047 (certificates) and LMS-176..183 (retirement). Grounded in `packages/db/src/schema.ts` (`certificates` at line 569 with a unique index on course and learner, a unique code index and a JSON snapshot; `courseExamAttempts` at line 551 appended and never edited; `courses.spec` holding the validated document), the export path in LMS-136, and the deletion registry in REL-1902. The point of this file is the question a learner asks two years later: what of mine is still here, and what did the course take with it.

### LMS-200 Your own work, after the course closes

- **Parent / sub-features:** LMS-136, area 20. Children LMS-201 (certificate), LMS-203 (export).
- **What it does:** A learner can still reach their own submissions, marks and feedback after a course ends or is retired, and the screen states for how long.
- **Rules and edge cases:**
  - 1. A learner's own submissions, marks and feedback stay readable after the course ends, after it is retired, and after they withdraw, per LMS-144.
  - 2. Readable means the learner can open their own work and the teacher's feedback, and not the course's lessons if access ended.
  - 3. The retention window is stated on the course page and in the learner's record, and it is generated from the same configuration the deletion run uses.
  - 4. A learner can download their own work at any time inside the window, per LMS-203.
  - 5. A teacher cannot remove a learner's own copy by deleting their submission, and a deletion removes it from the course view rather than from the learner's record.
  - 6. A mark that was corrected later shows the correction history to the learner, per LMS-155.
  - 7. When the window ends, the record is deleted by a job and the learner is told once before it happens.
  - 8. A test withdraws a learner, ends the course and asserts the learner can still open a submission and its feedback.
- **Data:** the existing submission and mark tables; no new table.
- **API and events:** `GET /api/me/course-record/:courseId`. Events: `learner.record.expiring` (`new`).
- **UI:** the learner's record page.
- **Repo placement:** `packages/core/src/courses/learner-record.ts` (`new`).
- **Dependencies:** LMS-136, LMS-144.
- **Acceptance:**
  - [ ] Own work stays readable after the course ends.
  - [ ] The window is stated and generated from configuration.
  - [ ] A teacher's deletion does not remove the learner's copy.
  - [ ] The learner is told once before the window ends.
- **Test plan:** the withdraw-and-end test; a window-from-configuration test; a teacher-delete test.
- **Sources:** LMS-136, LMS-144, REL-1902 (the registry).
- **Baseline:** `[~]` built: `packages/core/src/courses/learner-record.ts` (`retentionExpiry`, `retentionState`, `windowStatement` with a stated default of 365 days and a 30-day warning) with `apps/web/src/components/LearnerRecordPanel.tsx`, `learner-record-api.test.ts` and `learner-record-panel.test.ts`. The window is a default in code, not yet an author setting.
- **Arabic and RTL:** The record page mirrors and the window is stated as a date with the zone named.

### LMS-201 A certificate that outlives the course

- **Parent / sub-features:** LMS-200, LMS-043.
- **What it does:** A certificate stays checkable after the course is retired or the learner leaves, and the page states exactly what it proves.
- **Rules and edge cases:**
  - 1. The certificate row keeps its JSON snapshot, so a later course edit does not change what was issued, per LMS-132.
  - 2. The verification page keeps working for a retired course, per LMS-181, and states the course language, per LMS-191.
  - 3. Revocation is visible on the verification page with the date, per LMS-045, and the reason is not published.
  - 4. The certificate states what it proves: that the completion rules of the course were met on a date, and nothing about skill or employment.
  - 5. A certificate is not deleted when a learner's account is deleted, per REL-1902's kept set, and the learner is told that before confirming a deletion.
  - 6. A certificate is never reissued with a different name, and a name change is a correction with its own record, per LMS-045.
  - 7. The verification page states that the code proves the record and not the person's identity, per LMS-133.
  - 8. A test retires the course, deletes the learner's account and asserts the verification page still resolves with the snapshot values and the revocation state.
- **Data:** `certificates` (exists).
- **API and events:** the existing verification route. Events: none.
- **UI:** the certificate and its verification page.
- **Repo placement:** `packages/core/src/courses/certificates.ts` (`new` around the existing table).
- **Dependencies:** LMS-200, LMS-043, REL-1902.
- **Acceptance:**
  - [ ] The snapshot is what the page shows.
  - [ ] Verification works after retirement.
  - [ ] What it proves is stated.
  - [ ] A deletion does not remove it and the learner is told.
- **Test plan:** the retire-and-delete test; a revocation test; a proof-wording test.
- **Sources:** `packages/db/src/schema.ts:569` (`certificates`), LMS-045, LMS-133.
- **Baseline:** `[~]` the table and snapshot exist; the proof wording does not.
- **Arabic and RTL:** The page mirrors its labels and keeps a Latin name's direction inside an Arabic layout.

### LMS-202 A course document you can keep

- **Parent / sub-features:** LMS-200, LMS-071.
- **What it does:** A learner who wants the course material itself can export what they are allowed to keep, and the export states what is left out.
- **Rules and edge cases:**
  - 1. A learner can export the lessons they had access to as a readable document, and the export names the course and the date.
  - 2. The export excludes anything the author marked as not shareable, and the file states what was excluded rather than silently omitting it.
  - 3. A teacher's own material is not redistributed by a learner's export beyond what the course already showed them, and the export carries a plain note about that.
  - 4. An export of a course the learner no longer has access to is refused with the reason named, per LMS-144.
  - 5. Media is referenced rather than embedded in this release, per LMS-072, and the export says so.
  - 6. The export is generated locally from stored content, not fetched from the author's device.
  - 7. The file is a document, not the course bundle format of LMS-071, so a learner cannot re-import it as a course with its structure intact.
  - 8. A test exports a course with one excluded lesson and asserts the lesson is absent and the exclusion is stated.
- **Data:** none.
- **API and events:** `POST /api/courses/:id/export-for-learner`. Events: `course.learner.export` (`new`).
- **UI:** the export action on the course page.
- **Repo placement:** `packages/core/src/courses/learner-export.ts` (`new`).
- **Dependencies:** LMS-200, LMS-071, LMS-072.
- **Acceptance:**
  - [ ] The export is a readable document.
  - [ ] Exclusions are stated.
  - [ ] No access means a refusal with a reason.
  - [ ] Media is referenced, not embedded.
- **Test plan:** the excluded-lesson test; a no-access refusal test; a media-reference test.
- **Sources:** `packages/db/src/schema.ts:355` (`spec`), LMS-071, LMS-072.
- **Baseline:** `[~]` built: `packages/core/src/courses/learner-export.ts` (`renderLearnerExport`, `EXPORT_EXCLUSIONS`, the format and copy notes) with `apps/web/src/server/handlers/curriculum/learner-export/route.ts`, `LearnerExportPanel.tsx`, `learner-export.test.ts`, `learner-export-api.test.ts` and `learner-export-panel.test.ts`.
- **Arabic and RTL:** The document is produced in the course language and reads right to left when the course is Arabic.

### LMS-203 One export of everything you have

- **Parent / sub-features:** LMS-200, LMS-202.
- **What it does:** A learner can export their whole record in one action, and the export is complete enough that they do not need to ask support for the rest.
- **Rules and edge cases:**
  - 1. The export holds their profile, enrolments, submissions, marks, feedback, certificates and their own notes, per LMS-136.
  - 2. It excludes other people's content: a classmate's submission, a teacher's private note and a discussion post by someone else.
  - 3. It states what it excludes and why, in the file itself, not only on the screen that started it.
  - 4. The format is stated on the screen before the export runs, and it is readable without the app.
  - 5. A large export is generated as a job and the learner is told when it is ready, rather than the screen waiting.
  - 6. The file is downloadable for a stated period (`proposal`: 7 days) and then deleted from the server.
  - 7. The export is a copy, not a transfer, and the learner's account keeps everything after it.
  - 8. A test exports a record with a classmate's submission in scope and asserts it is absent and the exclusion is stated.
- **Data:** an export job row (`new`): user_id, requested_at, ready_at, expires_at, state.
- **API and events:** `POST /api/me/export`. Events: `learner.export.ready` (`new`).
- **UI:** the export action in the record page.
- **Repo placement:** `packages/core/src/courses/learner-export.ts` (`new`).
- **Dependencies:** LMS-202, LMS-136.
- **Acceptance:**
  - [ ] The export covers the stated set.
  - [ ] Other people's content is excluded and the exclusion is stated in the file.
  - [ ] A large export is a job with a ready message.
  - [ ] The download expires.
- **Test plan:** the classmate-exclusion test; a job-flow test; an expiry test with a fake clock.
- **Sources:** LMS-136, LMS-203 (this entry).
- **Baseline:** `[ ]` no full export.
- **Arabic and RTL:** The export keeps each item in the language it was written in and states the language of each section.

### LMS-204 A classmate's work that is not yours to keep

- **Parent / sub-features:** LMS-203, LMS-113.
- **What it does:** Shared work stays with the person who made it, and a learner's export or a teacher's download cannot carry someone else's submission.
- **Rules and edge cases:**
  - 1. A submission belongs to the learner who made it, and a peer review sees only what the assignment asked to share.
  - 2. A teacher's download of submissions is scoped to their course and states the scope in the file, per LMS-054.
  - 3. A group submission is owned by its named members, and a member's export includes the group work they took part in with the other members named.
  - 4. A peer's comment on a learner's work belongs to the learner's record as feedback, and the peer's own copy is not affected.
  - 5. A deleted account's shared work stays with a replaced identifier, per REL-1904.
  - 6. A teacher leaving a course does not take the submissions with them, and their download history is in the audit log, per LMS-056.
  - 7. No export path accepts another person's id as a parameter, and a test sends one and asserts a refusal.
  - 8. A test exports a learner's record in a course with peer review and asserts the peer's name appears only where the learner's own feedback carries it.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/courses/learner-export.ts` (`new`).
- **Dependencies:** LMS-203, LMS-113, REL-1904.
- **Acceptance:**
  - [ ] A submission belongs to its author.
  - [ ] A teacher download states its scope.
  - [ ] No export takes another person's id.
  - [ ] Shared work survives an account deletion with a replaced identifier.
- **Test plan:** the peer-name test; an id-parameter refusal test; a group-submission export test.
- **Sources:** LMS-054, LMS-056, REL-1904.
- **Baseline:** `[~]` `EXPORT_EXCLUSIONS` in `learner-export.ts` now states what an export leaves out and why, which is the statement this entry asked for; whether every classmate-owned thing is covered by it was not verified.
- **Arabic and RTL:** Not applicable to ownership; any name shown follows the script it was written in.

### LMS-205 A record that survives the teacher leaving

- **Parent / sub-features:** LMS-204, LMS-117.
- **What it does:** When a teacher leaves a course, the learners' records stay complete, and the course says who is teaching it now.
- **Rules and edge cases:**
  - 1. A teacher leaving does not delete a submission, a mark or a comment, and the author of each stays attached by alias.
  - 2. The course shows a teaching line with current teachers, and a departed teacher is not listed as current.
  - 3. A mark given by a departed teacher stays valid, and the record shows who gave it.
  - 4. A course with no teacher left is marked as unstaffed on the course page and in the catalogue, per LMS-141, and new enrolments are paused.
  - 5. A learner can still see their own record in an unstaffed course, per LMS-200.
  - 6. A returning teacher is added back through the ordinary co-teacher path, per LMS-056, and the audit log records it.
  - 7. No mark is attributed to a generic "staff" label, because a learner may need to know who decided.
  - 8. A test removes the only teacher and asserts the course is marked unstaffed, enrolment is paused, and a learner's marks are unchanged.
- **Data:** none beyond the existing membership tables.
- **API and events:** the existing teacher membership path. Events: `course.unstaffed` (`new`).
- **UI:** the teaching line and the unstaffed marker.
- **Repo placement:** `packages/core/src/courses/learner-record.ts` (`new`).
- **Dependencies:** LMS-204, LMS-117, LMS-056.
- **Acceptance:**
  - [ ] Leaving deletes nothing.
  - [ ] Departed teachers are not shown as current.
  - [ ] An unstaffed course pauses enrolment and keeps records.
  - [ ] No mark is attributed to a generic label.
- **Test plan:** the only-teacher-removed test; a mark-attribution test; a re-add test.
- **Sources:** LMS-056, LMS-117.
- **Baseline:** `[ ]` no unstaffed state.
- **Arabic and RTL:** The teaching line mirrors and states a role in words rather than an icon.

### LMS-206 What a course never keeps about you

- **Parent / sub-features:** LMS-205, LMS-053.
- **What it does:** The file lists the things the course does not record, so a learner is not surprised by a record they did not expect.
- **Rules and edge cases:**
  - 1. No reading time per lesson, no time-on-page and no scroll depth are recorded.
  - 2. No clickstream is stored, and a lesson view is a completion event, not a session recording.
  - 3. No device fingerprint, no IP address history and no location are attached to a learner's record.
  - 4. No prediction of a learner's ability is stored or shown to a teacher, per LMS-116.
  - 5. No comparison between learners is computed, per LMS-112.
  - 6. A teacher sees submissions, marks, participation the learner made visible and completion state, and nothing else.
  - 7. The list is stated on the course page in one short section, not in a policy page behind a link.
  - 8. A test asserts no timing or clickstream field exists on the lesson completion record, and a test asserts no per-learner prediction field exists.
- **Data:** none.
- **API and events:** none.
- **UI:** the short section on the course page.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** LMS-205, LMS-053.
- **Acceptance:**
  - [ ] No time-on-page or clickstream is recorded.
  - [ ] No device or location data is attached.
  - [ ] No prediction is stored.
  - [ ] The list is short and on the course page.
- **Test plan:** the no-timing-field test; a no-prediction-field test; a copy review.
- **Sources:** LMS-053, LMS-116, LMS-112.
- **Baseline:** `[~]` the statement exists as data and copy keys: `MINIMISATION_LINES` and `TRACKING_FIELD_NAMES` in `packages/core/src/courses/minimisation.ts`, with `carriesTracking` and `trackingFieldOf` enforcing it on a stored value, and `courses-minimisation.test.ts` behind it. What is still open is where the lines are shown to a learner, which this pass did not check.
- **Arabic and RTL:** The section is written in both languages and reads as sentences rather than a table.

### LMS-207 The record a teacher keeps when they leave

- **Parent / sub-features:** LMS-206, LMS-117.
- **What it does:** A teacher who leaves a course keeps their own material and loses access to learners' work, and the boundary is stated before they leave.
- **Rules and edge cases:**
  - 1. A teacher keeps their own authored lessons and their drafts, and can copy them into another course they teach, per LMS-177.
  - 2. They lose access to learner submissions, marks and discussions on the course they left, from the moment they leave.
  - 3. Their marks and comments remain on the course, attributed to them, per LMS-205.
  - 4. They cannot download learner work after leaving, and any download taken before leaving is their responsibility under the course's own rules.
  - 5. The leave screen states all four points before confirming, in one screen.
  - 6. A teacher who was the only teacher cannot leave without handing the course over, per LMS-205's unstaffed rule and SOC-1805's pattern.
  - 7. A rejoin restores access through the co-teacher path, and the gap is visible in the audit log.
  - 8. A test has a teacher leave, then asserts they can open their own lesson and cannot open a submission.
- **Data:** none.
- **API and events:** the existing teacher membership path. Events: `teacher.left.course` (`new`).
- **UI:** the leave screen with the four points.
- **Repo placement:** `packages/core/src/courses/learner-record.ts` (`new`).
- **Dependencies:** LMS-206, LMS-117, LMS-177.
- **Acceptance:**
  - [ ] Own material is kept and copyable.
  - [ ] Learner work is lost on leaving.
  - [ ] Marks stay attributed.
  - [ ] The four points are stated before confirming.
- **Test plan:** the leave-then-open tests; a download-after-leaving refusal test; a rejoin test.
- **Sources:** LMS-117, LMS-177, SOC-1805.
- **Baseline:** `[~]` the rules are built in `learner-record.ts` (`afterTeacherDelete`, `mayDeleteRecord`, `recordAfterTeacherLeave`) and `packages/core/src/courses/teaching-roster.ts` (`DepartedTeacher`, `teachingRoleKey`) with `courses-teaching-roster.test.ts`; a dedicated leave screen was not found, so the entry stays open.
- **Arabic and RTL:** The screen mirrors and each point reads as one sentence.
