# 20.17 A course that ends: retiring, copying and reusing

**Status:** reachable - `apps/web/src/server/authority.ts` exists and the import graph reaches it; `packages/core/tests/courses-lifecycle.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-101..175. Grounded in `packages/db/src/schema.ts` (`courses` at line 355 with `slug` as the upsert key and `courses_slug_idx` unique at line 378, `units` at line 383 with `units_course_idx`, `courseExamAttempts` at line 551, `certificates` at line 569 with a unique index on course and learner and a JSON snapshot), in the discovery and enrolment entries in this folder (LMS-150..157), and in the completion and certificate entries (LMS-120..135). The repo has no archive column on `courses`, no copy or duplicate path for a course, and no bulk delete; those absences are stated as findings rather than papered over. The habit table's `archived` flag at line 637 is a different table and is not a precedent this file leans on.

**As-built boundary (this build).** Every lifecycle change is implemented and unit-tested in `packages/core/src/courses/lifecycle.ts` and `packages/db/src/repos/lifecycle.ts`, but the app has no account flow, so `/api/curriculum/course-lifecycle` cannot verify who is asking and refuses each privileged change with `403 authority_unavailable` (`apps/web/src/server/authority.ts`). The panel is read-only and says so. The boxes below are unticked for the app: the rules hold in the modules, not through the UI. Publishing a draft stays available, because it is the supported activation path and it carries the language guard.

### LMS-176 Retiring a course instead of deleting it

- **Parent / sub-features:** LMS-120, area 20. Children LMS-177 (copying), LMS-180 (enrolled learners).
- **What it does:** A teacher can retire a course so it stops taking new learners while everything already recorded stays intact.
- **Rules and edge cases:**
  - 1. Retiring is a state change with a stated reason and a date, and it does not delete a row.
  - 2. A retired course accepts no new enrolment, and an enrolment attempt says the course is retired rather than failing silently.
  - 3. A learner already enrolled keeps access until their own end date or their certificate, whichever comes first, per LMS-180.
  - 4. A retired course is not returned by discovery search, and a direct link to it shows the course with a retired line rather than a 404.
  - 5. Retiring a course does not retire its track or its units, and the track keeps its order with the retired course marked.
  - 6. A retired course can be un-retired by the same role that retired it, and un-retiring restores discovery and enrolment.
  - 7. A teacher sees who retired a course and when, in the change log from LMS-167.
  - 8. A test retires a course and asserts discovery omits it, the direct link renders, and an enrolled learner still reaches their next lesson.
- **Data:** a retired state on `courses` (`new` column: `retired_at`, `retired_reason`), since the table has none today.
- **API and events:** `POST /api/courses/:id/retire`, `POST /api/courses/:id/unretire`. Events: `course.retired`, `course.unretired` (`new`).
- **UI:** a retire action in the teacher workspace, with the reason.
- **Repo placement:** `packages/core/src/courses/lifecycle.ts` (`new`).
- **Dependencies:** LMS-120, LMS-167, LMS-180.
- **Acceptance:**
  - [ ] Retiring keeps the row and records a reason and date.
  - [ ] New enrolment is refused with a plain message.
  - [ ] A direct link renders with a retired line.
  - [ ] Un-retiring restores discovery and enrolment.
- **Test plan:** a discovery-omission test; a direct-link test; a re-enrolment-refusal test; an un-retire test.
- **Sources:** `packages/db/src/schema.ts:355` (no retired column), `:378`; discovery is LMS-150..157.
- **Baseline:** `[ ]` no retired state on a course.
- **Arabic and RTL:** The retired line and the reason field mirror; the date is shown in the user's format with the zone named.

### LMS-177 Copying a course to run it again

- **Parent / sub-features:** LMS-176, LMS-165. Children LMS-179 (slug).
- **What it does:** A teacher can start a new run of a course from an existing one, and the copy states exactly what comes across and what does not.
- **Rules and edge cases:**
  - 1. A copy brings the units, lessons, objectives, exercise cards and mark schemes as they stood at the moment of copying.
  - 2. A copy never brings learner progress, submissions, marks, exam attempts or certificates, and the copy screen states this in one line.
  - 3. A copy creates a new deck for its exercise cards rather than sharing the original, so an edit in one run does not change the other.
  - 4. The copy starts as a draft with no learners and no discovery entry, per LMS-140.
  - 5. The copy records which course it came from, and the source course shows how many copies exist.
  - 6. Copying a retired course is allowed and produces an active draft, which is the main way a course is run again.
  - 7. A copy of a course with certificates does not copy the certificate template's learner snapshot, only its shape.
  - 8. A test copies a course with three learners and asserts the copy has zero learners, zero submissions, and the same number of lessons and cards.
- **Data:** `courses.copied_from_id` (`new` column); the new deck is a row in the existing deck table.
- **API and events:** `POST /api/courses/:id/copy`. Events: `course.copied` (`new`).
- **UI:** a copy action and a copy screen that lists what comes across.
- **Repo placement:** `packages/core/src/courses/copy.ts` (`new`).
- **Dependencies:** LMS-176, LMS-165, LMS-140.
- **Acceptance:**
  - [ ] Structure and cards come across as they stood.
  - [ ] Learner records never come across, and the screen says so.
  - [ ] A copy gets its own deck.
  - [ ] The copy starts as a draft with no learners.
- **Test plan:** a three-learner copy test; a deck-separation test; a retired-source copy test.
- **Sources:** `packages/db/src/schema.ts:355` (no copy column today), `:383`; versioning is LMS-165.
- **Baseline:** `[ ]` no copy path.
- **Arabic and RTL:** The copy screen's two lists mirror and read as sentences with the outcome named.

### LMS-178 A track when one of its courses is retired

- **Parent / sub-features:** LMS-176, LMS-110.
- **What it does:** A track that holds a retired course keeps a sensible order and does not present a gap as a requirement.
- **Rules and edge cases:**
  - 1. The track shows the retired course in its original position with a retired marker, so the order of the rest does not shift under a learner mid-track.
  - 2. A learner who has not started the retired course can skip it, and the skip is recorded so completion maths stays honest.
  - 3. A prerequisite that points at a retired course is satisfied by a skip or by the learner's recorded completion, never by an impossible requirement.
  - 4. Track completion counts a skipped retired course as satisfied and states the skip in the completion summary.
  - 5. A certificate issued for the track keeps its snapshot, per LMS-132, and a later retirement does not change an issued certificate.
  - 6. A track with every course retired is itself shown as retired in discovery and cannot be started.
  - 7. The teacher sees which learners skipped and when, in the course report.
  - 8. A test retires the middle course of a three-course track and asserts the order holds, the skip is recorded, and a track certificate already issued is unchanged.
- **Data:** a skip record (`new`): track_id, course_id, user_id, skipped_at.
- **API and events:** `POST /api/tracks/:id/skip-course`. Events: `track.course.skipped` (`new`).
- **UI:** the retired marker and a skip action.
- **Repo placement:** `packages/core/src/courses/lifecycle.ts` (`new`).
- **Dependencies:** LMS-176, LMS-110, LMS-132.
- **Acceptance:**
  - [ ] A retired course keeps its position with a marker.
  - [ ] A skip is recorded and satisfies a prerequisite.
  - [ ] Track completion states the skip.
  - [ ] An issued certificate is unchanged.
- **Test plan:** the three-course track test; a prerequisite-skip test; an issued-certificate-immutability test.
- **Sources:** `packages/db/src/schema.ts:355`, `:383`; certificates at `:569`.
- **Baseline:** `[ ]` no retired state and no skip record.
- **Arabic and RTL:** The marker and skip action mirror; the skip is stated as a sentence, not as an icon alone.

### LMS-179 A slug after a course is retired or copied

- **Parent / sub-features:** LMS-177, LMS-164.
- **What it does:** A slug stays with its course, and a copy or a retirement gets a stated new slug rather than silently taking a URL that already works.
- **Rules and edge cases:**
  - 1. A slug is unique across all courses, which `courses_slug_idx` already enforces, so a copy cannot reuse the source slug.
  - 2. A copy gets a generated slug from its title plus a stated suffix (`proposal`: `-2`, `-3`), and the teacher can edit it before publishing.
  - 3. Retiring a course never frees its slug for another course, so a link that worked yesterday does not point at a different course today.
  - 4. A course imported by slug, per LMS-164, that matches a retired course updates the retired course rather than creating a second one.
  - 5. A slug edit on a published course keeps the old slug as a redirect, per LMS-164, and a retired course's redirects keep working.
  - 6. A slug change is refused when the new value collides, and the refusal names the course that holds it.
  - 7. A test copies a course and asserts the new slug differs, both courses resolve, and the old URL still reaches the source course.
  - 8. A test attempts a slug change to a taken value and asserts the refusal names the holder.
- **Data:** no new table; the unique index is `courses_slug_idx`.
- **API and events:** the existing import and publish paths. Events: `course.slug.changed` (exists in the import path).
- **UI:** the slug field with the collision message.
- **Repo placement:** `packages/core/src/courses/lifecycle.ts` (`new`) using the import path in `packages/core/src/` (exists).
- **Dependencies:** LMS-177, LMS-164.
- **Acceptance:**
  - [ ] A copy gets a new slug and the old URL still works.
  - [ ] Retirement does not free the slug.
  - [ ] A collision is refused with the holder named.
  - [ ] An import matching a retired slug updates it rather than duplicating.
- **Test plan:** a copy-slug test; a collision test; a retired-slug-import test.
- **Sources:** `packages/db/src/schema.ts:378` (`courses_slug_idx`), `:359` (slug upsert comment).
- **Baseline:** `[~]` the unique index and the upsert exist; copy slug generation does not.
- **Arabic and RTL:** Slugs stay Latin; the surrounding field label and message mirror.

### LMS-180 Learners who are mid-course when it is retired

- **Parent / sub-features:** LMS-176. Children LMS-172 (extension interplay).
- **What it does:** A learner already enrolled is told what changes and what does not, and nothing they had access to disappears without a date.
- **Rules and edge cases:**
  - 1. A learner enrolled before the retirement keeps access to every lesson they had, and the course page states the retirement date.
  - 2. An extension granted under LMS-168 keeps its own date even when it runs past the course's retirement, and the extension wins.
  - 3. A learner who has not finished by the retirement date keeps read access to the material and loses submission and exam attempts, and both facts are stated in advance.
  - 4. A certificate already issued stays valid and verifiable, per LMS-132.
  - 5. A learner who had not started is not enrolled by the retirement and is not counted as having started.
  - 6. The teacher can grant a late extension on a retired course, and the grant is recorded in the same log as any other, per LMS-174.
  - 7. A learner can export their own submissions and marks before and after the retirement date, per LMS-136.
  - 8. A test retires a course with one finished and one unfinished learner and asserts the finished one keeps a certificate and the unfinished one keeps read access and loses submission.
- **Data:** no new table; the retirement date is `courses.retired_at`.
- **API and events:** events `course.access.reduced` (`new`) sent to enrolled learners at the retirement date.
- **UI:** the retirement line on the course page and the notice.
- **Repo placement:** `packages/core/src/courses/lifecycle.ts` (`new`).
- **Dependencies:** LMS-176, LMS-168, LMS-132, LMS-136.
- **Acceptance:**
  - [ ] Access before retirement is kept and the date is stated.
  - [ ] An extension wins over the retirement date.
  - [ ] Read access survives and submission does not, both stated in advance.
  - [ ] An issued certificate is untouched.
- **Test plan:** the finished-and-unfinished case; an extension-past-retirement test; an export-after-retirement test.
- **Sources:** `packages/db/src/schema.ts:569` (certificates), `:551` (exam attempts).
- **Baseline:** `[ ]` no retirement and no notice.
- **Arabic and RTL:** The notice is written in both languages and the date uses the user's format with the zone named.

### LMS-181 A retired course in search, links and shared material

- **Parent / sub-features:** LMS-180, LMS-150.
- **What it does:** Everywhere a course can appear, a retired course behaves the same way, and no surface offers an action it cannot complete.
- **Rules and edge cases:**
  - 1. Discovery search omits a retired course and a retired track, per LMS-178.
  - 2. A direct link renders the course with a retired line and an enrol action replaced by a plain statement.
  - 3. A card or share that points at a retired course renders with the retired line rather than a broken card.
  - 4. A notification already scheduled for the course is not sent after retirement, and a pending one is cancelled with a stated reason in the notification log.
  - 5. A learner's own copy of a shared plan or deck, per PLN-236, is unaffected by the course's retirement.
  - 6. The course's certificate verification page keeps working, per LMS-132, because verification is about the certificate, not the course's current state.
  - 7. A search result that matched only the retired course's text does not appear, and a saved search does not silently change its count without saying so.
  - 8. A test shares a link to a course, retires the course, and asserts the card renders with the retired line and no enrol action.
- **Data:** none.
- **API and events:** none beyond the retirement event.
- **UI:** the retired line across surfaces.
- **Repo placement:** `packages/core/src/courses/lifecycle.ts` (`new`).
- **Dependencies:** LMS-180, LMS-150.
- **Acceptance:**
  - [ ] Search omits retired courses and tracks.
  - [ ] A link renders with the retired line and no enrol action.
  - [ ] A pending notification is cancelled with a logged reason.
  - [ ] Certificate verification still works.
- **Test plan:** a share-link test; a pending-notification test; a verification-after-retirement test.
- **Sources:** discovery is LMS-150..157; certificates at `packages/db/src/schema.ts:569`.
- **Baseline:** `[ ]` no retired state.
- **Arabic and RTL:** The retired line is one short sentence in both languages; the card mirrors.

### LMS-182 A teacher's list of courses, with retired ones kept

- **Parent / sub-features:** LMS-181, LMS-101.
- **What it does:** A teacher who has run a course for years sees current, draft and retired work in one list with honest counts.
- **Rules and edge cases:**
  - 1. The list groups courses by state: draft, active, retired, and each group shows a count.
  - 2. A retired course keeps its report numbers, per LMS-104, and a report states the period it covers rather than implying the course is still running.
  - 3. The list shows how many copies exist for a course, per LMS-177, so a teacher can find the current run.
  - 4. A retired course's row offers un-retire and copy, and does not offer actions that need an active course.
  - 5. The list is sorted by last change by default and a teacher can sort by learners or by retirement date.
  - 6. A course retired by someone else is visible with who retired it, per LMS-167.
  - 7. The list states when it was last refreshed, so a teacher does not read a stale count as current.
  - 8. A test builds a workspace with one draft, one active and one retired course and asserts the three groups, the counts and the available actions.
- **Data:** none.
- **API and events:** none.
- **UI:** the teacher workspace course list.
- **Repo placement:** `apps/web/src/` (new work); the workspace baseline is LMS-101.
- **Dependencies:** LMS-181, LMS-104.
- **Acceptance:**
  - [ ] Courses are grouped by state with counts.
  - [ ] A report states its period.
  - [ ] A retired row offers only un-retire and copy.
  - [ ] The refresh time is shown.
- **Test plan:** the three-state list test; a sort test; an actions-per-state test.
- **Sources:** the teacher workspace is LMS-101..104; retirement is LMS-176.
- **Baseline:** `[ ]` no retired state in the list.
- **Arabic and RTL:** The list mirrors; counts use the user's numerals and the refresh time names the zone.

### LMS-183 What the app does not do with a finished course

- **Parent / sub-features:** LMS-182.
- **What it does:** The file states the operations the product does not offer, so a teacher does not look for a delete button that does not exist and nobody assumes data is being cleaned up on their behalf.
- **Rules and edge cases:**
  - 1. There is no delete for a course that has a certificate, a submission or an exam attempt, and the absence is stated on the course settings page rather than only here.
  - 2. There is no bulk delete or bulk retire across courses, and no path takes a list of course ids.
  - 3. There is no automatic retirement by date in this release, and a course does not retire itself when its end date passes.
  - 4. There is no archive tier for courses, and the habit table's `archived` flag at line 637 is not a course archive.
  - 5. There is no transfer of a course between accounts beyond the co-author rule in REL-1904.
  - 6. Deleting a whole account is REL-1901..1908, and that path handles courses under the shared-ownership rules, not here.
  - 7. A course with no learners, no submissions and no certificates can be deleted by its owner, and the deletion is confirmed with a count of what goes.
  - 8. A test attempts a delete on a course with a certificate and asserts the refusal names the reason, and a delete on an empty course and asserts it succeeds.
- **Data:** none.
- **API and events:** `DELETE /api/courses/:id` with the stated guard.
- **UI:** the settings page states the limits.
- **Repo placement:** `packages/core/src/courses/lifecycle.ts` (`new`).
- **Dependencies:** LMS-176, REL-1904.
- **Acceptance:**
  - [ ] A guarded delete refuses with the reason named.
  - [ ] An empty course deletes with a confirmation.
  - [ ] No bulk path exists.
  - [ ] No automatic retirement exists.
- **Test plan:** a guarded-delete test; an empty-course delete test; a route-list test asserting no bulk endpoint.
- **Sources:** `packages/db/src/schema.ts:637` (the habit archive flag, a different table), `:355`, `:569`.
- **Baseline:** `[ ]` no delete path and no stated limits.
- **Arabic and RTL:** The limits text is written in both languages and reads as sentences rather than a table of symbols.
