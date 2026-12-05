# 20.5 Authoring and publishing workflow

**Status:** reachable - `packages/core/src/authoring/publish-check.ts` exists and the import graph reaches it; `packages/core/tests/courses-lesson-revisions.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-020..057. The course tree exists in the schema: `courses` (`packages/db/src/schema.ts` line 355), `units` (383), `lessons` (about 400) and `courseProjectStages` (526). The entries below add the states a lesson moves through before a learner sees it. Where a state has no code today the baseline says so.

### LMS-060 Draft, review and published states for a lesson

- **Parent / sub-features:** LMS-020 course model. Children LMS-061 (versions), LMS-062 (checklist).
- **What it does:** A lesson is in one of four states: draft, in review, published, archived. Only published lessons reach a learner, and the state is one field with stated transitions, not a set of booleans.
- **Rules and edge cases:**
  - 1. The states are draft, in review, published and archived, and the only transitions are draft to in review, in review back to draft, in review to published, published to archived, and archived back to draft.
  - 2. Every other transition is refused with the reason, including archived to published, which must pass through draft.
  - 3. A learner query filters to published only, and a draft is invisible to a learner even when it is linked from a published unit.
  - 4. Publishing requires the checklist in LMS-062 to pass; the refusal names every failing item.
  - 5. Each transition records who did it and when, and the record keeps no lesson body.
  - 6. A published lesson cannot be edited in place; editing creates a draft revision (LMS-061) while the published text keeps serving.
  - 7. Archiving a lesson with learners in progress keeps their progress readable and stops new starts, and the archive confirm says both.
  - 8. A unit is published only when every lesson in it is published, and the unit page lists which lessons block it.
- **Data:** `lessons.status` enum (`new` column) with the four values; `lesson_state_changes` (`new`): lesson_id, from_state, to_state, actor_id, created_at.
- **API and events:** `POST /api/authoring/lessons/:id/transition`, `GET /api/authoring/lessons?state=`. Events: `lesson.state_changed` (`new`).
- **UI:** `apps/web/app/authoring/lessons/[lessonId]/page.tsx` (`new`) with a state bar.
- **Repo placement:** `packages/core/src/authoring/state.ts` (`new`, a table of allowed transitions with tests); schema addition in `packages/db/src/schema.ts`.
- **Dependencies:** LMS-020, LMS-021, LMS-062.
- **Acceptance:**
  - [ ] Only the five listed transitions succeed.
  - [ ] A draft is never returned to a learner query, including through a unit link.
  - [ ] Publishing fails with the failing checklist items named.
  - [ ] A published lesson keeps serving while its revision is drafted.
- **Test plan:** unit tests over every state pair, including the refused ones; a query test that a learner never sees a non published lesson; an API test that the refusal lists items.
- **Sources:** our design; the review workflow is compared with `../research/moodle-inventory-01.md` and `canvas-inventory-01.md` (official docs, not tested).
- **Baseline:** `[~]` the course tree exists; lesson states, transitions and the state log are `[ ]`.
- **Arabic and RTL:** The state bar reads right to left; state names are translated; the failing item list keeps lesson titles in their own direction.

### LMS-061 Lesson revisions and history

- **Parent / sub-features:** LMS-060. Children LMS-065 (unpublish).
- **What it does:** Each published version of a lesson is kept as a revision, so a learner who started on version 3 finishes on version 3 and an author can see what changed and who changed it.
- **Rules and edge cases:**
  - 1. A revision is immutable once published, and editing creates the next revision number for that lesson.
  - 2. A learner's progress row points at the revision it was made against, so a change to the lesson does not reinterpret old progress.
  - 3. The history view lists revisions newest first with author, time and a plain word count change, and opens a read only view of any revision.
  - 4. Two revisions can be compared line by line, and the comparison is text only, not a rendered page diff.
  - 5. Restoring an old revision creates a new revision with the old content; it never rewrites history.
  - 6. The retention of revisions is 50 per lesson (`proposal`), and beyond that the oldest draft revision is dropped while published ones are kept.
  - 7. A revision delete is not offered, because a learner may depend on it.
  - 8. The revision number is shown to authors only and never to learners.
- **Data:** `lesson_revisions` (`new`): id, lesson_id, revision_no, body (jsonb), author_id, created_at, published_at. `lesson_progress` gains `revision_id` (`new` column).
- **API and events:** `GET /api/authoring/lessons/:id/revisions`, `GET /api/authoring/revisions/:a/diff/:b`, `POST /api/authoring/lessons/:id/restore`. Events: `lesson.revision_created` (`new`).
- **UI:** history panel on the lesson editor.
- **Repo placement:** `packages/core/src/authoring/revisions.ts` (`new`).
- **Dependencies:** LMS-060, LMS-040, REL-202.
- **Acceptance:**
  - [ ] A published revision cannot be modified.
  - [ ] Old progress keeps pointing at the revision it was made on.
  - [ ] Restore creates a new revision instead of rewriting one.
  - [ ] The revision number is absent from every learner response.
- **Test plan:** unit tests for numbering and restore; a test that editing a published revision is refused; an API test that learner responses carry no revision number.
- **Sources:** our design; versioning ideas compared with `../research/notion-inventory-03-templates.md` (official docs, not tested).
- **Baseline:** `[ ]` no revision storage exists.
- **Arabic and RTL:** The diff view reads right to left with the added and removed markers on the leading side; body text keeps its own direction.

### LMS-062 Publishing checklist

- **Parent / sub-features:** LMS-060. Children LMS-063 (co-authoring).
- **What it does:** Before a lesson can publish, a fixed checklist runs and blocks on anything missing. The list is the same for every author and its items are named, not summarised.
- **Rules and edge cases:**
  - 1. The checklist has these items: a title, at least one learning objective, at least one item or exercise, an estimated duration, a language tag, and no unresolved placeholder text.
  - 2. Every item is checked by code, not by an author ticking a box, except the placeholder check which is a text scan for the placeholder marker.
  - 3. The result lists each item as pass or fail with the reason, and the publish action is disabled while any fails.
  - 4. The duration must be between 1 and 240 minutes (`proposal`), because a lesson longer than four hours cannot be one lesson.
  - 5. The language tag must be one of the app's supported languages, and a lesson with mixed languages says so in the tag rather than picking one silently.
  - 6. An exercise must have at least one correct answer defined, and a free text exercise is exempt and says so.
  - 7. The checklist runs on publish and on a manual recheck, and the result is stored with the revision it was run against.
  - 8. A failed checklist never blocks saving a draft, only publishing.
- **Data:** `publish_checks` (`new`): revision_id, passed, results (jsonb of item and reason), checked_at.
- **API and events:** `POST /api/authoring/lessons/:id/check`. Events: none.
- **UI:** checklist panel next to the publish action.
- **Repo placement:** `packages/core/src/authoring/publish-check.ts` (`new`, one function per item).
- **Dependencies:** LMS-060, LMS-021, LMS-001..008.
- **Acceptance:**
  - [ ] Every checklist item is computed by code except the placeholder scan.
  - [ ] A failing item names its reason.
  - [ ] Publish is disabled while any item fails.
  - [ ] Saving a draft is never blocked by the checklist.
- **Test plan:** one unit test per item with a passing and a failing fixture; a test that the duration bounds are enforced; an API test that publish is refused while a check fails.
- **Sources:** our design; the checklist idea is compared with `../research/classroom-inventory-01.md` (official docs, not tested).
- **Baseline:** `[ ]` no checklist exists.
- **Arabic and RTL:** The checklist reads right to left with the state on the leading side; reasons are in the UI language; a placeholder inside Arabic text is still found.

### LMS-063 Co-authoring and edit locks

- **Parent / sub-features:** LMS-062. Children LMS-067 (roles).
- **What it does:** Two authors can work on the same course at once, and the app stops them from overwriting each other without locking a whole course.
- **Rules and edge cases:**
  - 1. The lock is per lesson revision, not per course, so two authors can edit different lessons at the same time.
  - 2. A lock is taken when the editor opens and released when it closes, and it expires after 15 minutes (`proposal`) without a save.
  - 3. A second author opening a locked lesson gets a read only view with who holds the lock and since when.
  - 4. The lock holder is shown in the lesson list so an author can pick a free lesson.
  - 5. A save from an author who no longer holds the lock is refused with a comparison against the current text, not silently merged.
  - 6. The lock never blocks a learner, because learners read published revisions.
  - 7. Losing the connection does not hold a lock past its expiry, and the next holder sees the last saved text.
  - 8. An admin can release a lock, and the release is recorded with the admin and the time.
- **Data:** `lesson_locks` (`new`): lesson_id, revision_id, holder_id, taken_at, expires_at.
- **API and events:** `POST /api/authoring/locks`, `DELETE /api/authoring/locks/:lessonId`. Events: `lesson.lock_taken`, `lesson.lock_released` (`new`).
- **UI:** lock badge in the lesson list and the read only notice in the editor.
- **Repo placement:** `packages/core/src/authoring/locks.ts` (`new`).
- **Dependencies:** LMS-061, LMS-067, REL-104.
- **Acceptance:**
  - [ ] Two authors can edit two different lessons at once.
  - [ ] A stale save is refused with a comparison.
  - [ ] A lock expires after the stated time without a save.
  - [ ] An admin release is recorded.
- **Test plan:** unit tests for take, expiry and stale save; a concurrency test with two simulated holders; an API test for the read only response.
- **Sources:** our design; locking compared with `../research/moodle-inventory-02.md` (official docs, not tested).
- **Baseline:** `[ ]` no locking exists.
- **Arabic and RTL:** The lock badge reads right to left; holder names in Arabic keep direction; the comparison view mirrors.

### LMS-064 Scheduling a publish time

- **Parent / sub-features:** LMS-060. Children LMS-065.
- **What it does:** An author can set a lesson or a unit to publish at a future time, and it publishes without anyone present, in the author's time zone.
- **Rules and edge cases:**
  - 1. A scheduled publish stores the absolute time and the zone the author chose, and shows both.
  - 2. The checklist must pass at scheduling time and runs again at publish time; a failure at publish time leaves the lesson in review and notifies the author.
  - 3. A scheduled time in the past is refused at save.
  - 4. Cancelling a schedule returns the lesson to review and is allowed until the moment it publishes.
  - 5. Publishing is done by the worker at the stored time, and a missed run publishes late with the actual time recorded rather than skipping.
  - 6. A scheduled publish is shown on the course page as a pending item with its time.
  - 7. A unit schedule publishes the whole unit or nothing; a lesson failing its recheck blocks the unit and names the lesson.
  - 8. A learner never sees a scheduled lesson before its time, including through a direct link.
- **Data:** `publish_schedules` (`new`): target_kind, target_id, publish_at, zone, created_by, state.
- **API and events:** `POST /api/authoring/schedules`, `DELETE /api/authoring/schedules/:id`. Events: `publish.scheduled`, `publish.done`, `publish.failed` (`new`).
- **UI:** schedule control beside publish, and a pending list on the course page.
- **Repo placement:** `packages/core/src/authoring/schedule.ts` (`new`), worker job in `apps/worker/src/publish.ts` (`new`).
- **Dependencies:** LMS-060, LMS-062, REL-401.
- **Acceptance:**
  - [ ] A past time is refused.
  - [ ] A recheck failure at publish time leaves the lesson in review and notifies.
  - [ ] A late run publishes and records the actual time.
  - [ ] A learner cannot open a lesson before its publish time.
- **Test plan:** unit tests for the schedule state machine; a worker test with a fake clock covering on time, late and failing runs; an access test before the publish time.
- **Sources:** our design; the scheduling pattern is restated from REL-401 in this spec.
- **Baseline:** `[ ]` no scheduling exists.
- **Arabic and RTL:** Times show the zone and use locale digits; the pending list reads right to left.

### LMS-065 Unpublish and archive with a learner impact notice

- **Parent / sub-features:** LMS-064, LMS-060. Children LMS-066.
- **What it does:** Taking a lesson down shows what it does to learners before it happens, because the count of people mid-course is the part an author cannot guess.
- **Rules and edge cases:**
  - 1. Unpublishing shows the count of learners with progress on the lesson, and the count of those who have not finished it.
  - 2. Unpublishing keeps existing progress readable and hides the lesson from new starts, matching the archive rule in LMS-060.
  - 3. Deleting a lesson is separate from unpublishing, is refused while any learner has progress, and offers archive instead.
  - 4. A learner who is mid-lesson when it is unpublished finishes the session and then sees the lesson as archived, with the reason if the author typed one.
  - 5. The impact count is computed at the moment of the action, not cached, and the confirm shows the number it will act on.
  - 6. Every unpublish records the actor, the time and the counts, and the record keeps no learner identifiers.
  - 7. A certificate already issued from the lesson is unaffected (LMS-041).
  - 8. Re-publishing restores the lesson at its last published revision and does not resurrect a draft that was never published.
- **Data:** none new; reads `lesson_progress` and `certificates`.
- **API and events:** `POST /api/authoring/lessons/:id/unpublish`, `GET /api/authoring/lessons/:id/impact`. Events: `lesson.unpublished` (`new`).
- **UI:** confirm sheet with the two counts on the lesson editor.
- **Repo placement:** `packages/core/src/authoring/impact.ts` (`new`).
- **Dependencies:** LMS-060, LMS-061, LMS-041.
- **Acceptance:**
  - [ ] The confirm shows the affected learner count before acting.
  - [ ] Deleting with progress is refused and archive is offered.
  - [ ] An issued certificate is unaffected.
  - [ ] Re-publishing restores the last published revision.
- **Test plan:** unit tests for the impact query and the delete refusal; a test that a certificate row is unchanged after unpublish; a test that re-publish picks the published revision.
- **Sources:** our design; the impact notice idea comes from the owner's request for honest counts, restated in LMS-057 in this folder.
- **Baseline:** `[ ]` no unpublish path exists.
- **Arabic and RTL:** Counts use locale digits; the confirm text reads right to left; the reason field accepts Arabic.

### LMS-066 Bulk operations across a course tree

- **Parent / sub-features:** LMS-065, LMS-063. Children none.
- **What it does:** An author can act on many lessons at once, with a preview of exactly which ones and what will change, because a bulk action that guesses is how courses break.
- **Rules and edge cases:**
  - 1. The bulk actions are: move to a unit, change language tag, add a tag, schedule publish, archive, and assign a co-author.
  - 2. Every bulk action starts with a preview listing each affected lesson and the change, and nothing runs until the user confirms that list.
  - 3. A lesson that cannot take the action is listed as skipped with the reason, and the run proceeds on the rest.
  - 4. The cap is 200 lessons per run (`proposal`), and a larger selection is refused with the cap named.
  - 5. Moving lessons into a unit keeps their order as it was and appends them at the end of the target unit.
  - 6. Archive in bulk shows the combined learner impact count from LMS-065.
  - 7. The run is one transaction, so a failure leaves nothing changed, and the result reports the counts that were applied.
  - 8. Every run is recorded with the actor, the action, the lesson ids and the counts, and the record is kept for a year.
- **Data:** `bulk_runs` (`new`): id, actor_id, action, lesson_ids, applied_count, skipped_count, created_at.
- **API and events:** `POST /api/authoring/bulk/preview`, `POST /api/authoring/bulk/commit`. Events: `authoring.bulk_applied` (`new`).
- **UI:** selection mode in the course tree with a preview panel.
- **Repo placement:** `packages/core/src/authoring/bulk.ts` (`new`).
- **Dependencies:** LMS-060, LMS-063, LMS-065.
- **Acceptance:**
  - [ ] Every bulk action shows its preview before running.
  - [ ] Skipped lessons are listed with reasons.
  - [ ] The run is one transaction.
  - [ ] The cap refusal names the cap.
- **Test plan:** unit tests per action with a mixed fixture of applicable and non applicable lessons; a rollback test with an injected failure; a test at the cap boundary.
- **Sources:** our design; bulk editing compared with `../research/canvas-inventory-02.md` (official docs, not tested).
- **Baseline:** `[ ]` no bulk path exists.
- **Arabic and RTL:** The preview table reads right to left; lesson titles keep direction; counts use locale digits.

### LMS-067 Authoring roles and who may publish

- **Parent / sub-features:** LMS-063, LMS-060. Children none.
- **What it does:** Four authoring roles decide who may edit, who may review and who may publish, so a course can be written by a team without giving everyone the publish button.
- **Rules and edge cases:**
  - 1. The roles are author, reviewer, publisher and course owner, and each is granted per course, not per account globally.
  - 2. An author edits drafts and submits for review, and cannot publish or archive.
  - 3. A reviewer moves a lesson between review and draft and may leave a note, and cannot edit the body.
  - 4. A publisher publishes and archives, and cannot edit the body, so the person who approves is not the person who wrote it.
  - 5. The course owner grants and revokes roles, and the last owner cannot be removed while the course exists.
  - 6. Every role change is recorded with the actor, the target and the time, and the target is notified in app.
  - 7. A role check runs on the server for every authoring action, and the UI hiding a button is never the only guard.
  - 8. A user with no role on a course sees the course only as a learner would, with no authoring surface.
- **Data:** `course_roles` (`new`): course_id, user_id, role, granted_by, created_at.
- **API and events:** `POST /api/authoring/courses/:id/roles`, `DELETE /api/authoring/courses/:id/roles/:userId`. Events: `authoring.role_changed` (`new`).
- **UI:** roles panel on the course settings page.
- **Repo placement:** `packages/core/src/authoring/roles.ts` (`new`, one predicate per action).
- **Dependencies:** LMS-060, SOC-101, SOC-605.
- **Acceptance:**
  - [ ] An author cannot publish, checked on the server.
  - [ ] A publisher cannot edit a body.
  - [ ] The last course owner cannot be removed.
  - [ ] A user with no role sees no authoring surface.
- **Test plan:** a matrix test of role against action with the server check, not the UI; a test for the last owner rule; a test that role changes are recorded.
- **Sources:** our design; the separation of write and approve follows the same reasoning as SOC-503 in this spec.
- **Baseline:** `[ ]` no authoring roles exist.
- **Arabic and RTL:** The roles panel reads right to left; role names are translated; the notification text keeps names in their direction.
