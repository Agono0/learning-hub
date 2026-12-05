# 20.15 Authoring together, versions and what learners see mid-edit

**Status:** reachable - `packages/core/src/authoring/log.ts` exists and the import graph reaches it; `packages/core/tests/authoring-log.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-020..027 and LMS-060..067. Grounded in the `courses` table (`packages/db/src/schema.ts` line 355: `slug` is documented as the upsert key so re-importing the same slug updates in place, `spec` holds the full validated LHCF document, `updatedAt` marks the last change, and `courses_slug_idx` is unique on `slug`), the `units` and `lessons` tables under it, the authoring workflow in LMS-060..067, co-teachers in LMS-056 and the completion audit in LMS-130. The repo has no draft or version table, so versions here are new work and are marked as such.

### LMS-160 Two authors on one course, and who may publish

- **Parent / sub-features:** LMS-060, area 20. Children LMS-161 (draft), LMS-167 (change log).
- **What it does:** A course can have several authors, each with a stated role, and publishing is a separate right from editing.
- **Rules and edge cases:**
  - 1. Roles are owner, author and reviewer, and each role's rights are listed on the course team screen rather than left to be discovered.
  - 2. An author may edit content and may not publish, and the publish control is absent for them rather than disabled with no explanation.
  - 3. A reviewer may read and comment and may not edit content.
  - 4. Adding an author requires the owner's action, and the added person sees the course on their own list only after accepting.
  - 5. Two authors editing the same lesson at the same time are both shown the other's change before saving, and the second save states that the lesson changed underneath.
  - 6. A lesson edited by one author is not silently overwritten by a save from another author who started earlier; the conflict is surfaced with both versions.
  - 7. Removing an author ends their access on the next request and leaves their past edits attributed to them.
  - 8. A course with one author has no team screen clutter, and the single owner sees the same rights list.
- **Data:** `course_authors` (`new`): course_id, user_id, role (`'owner'`, `'author'`, `'reviewer'`), added_at, accepted_at, removed_at.
- **API and events:** `POST /api/courses/:id/authors`, `DELETE /api/courses/:id/authors/:userId`. Events: `course.author.added`, `course.author.removed` (`new`).
- **UI:** course team screen with the rights list.
- **Repo placement:** `packages/core/src/authoring/team.ts` (`new`).
- **Dependencies:** LMS-060, LMS-056.
- **Acceptance:**
  - [ ] An author cannot publish and the control is absent for them.
  - [ ] A reviewer cannot edit content.
  - [ ] A conflicting save surfaces both versions.
  - [ ] A removed author's past edits stay attributed.
- **Test plan:** a rights matrix test over the three roles; a concurrent-edit test; a removal test.
- **Sources:** our design; the authoring workflow is LMS-060..067 and co-teacher rights are LMS-056.
- **Baseline:** `[ ]` no course team model.
- **Arabic and RTL:** The team screen mirrors; role names are translated words and the rights list reads as sentences.

### LMS-161 A draft that learners never see

- **Parent / sub-features:** LMS-160, LMS-162.
- **What it does:** Edits go into a draft, and a learner sees the published version until the owner publishes the draft.
- **Rules and edge cases:**
  - 1. A course has one published version and at most one open draft, and the draft is visible only to the course team.
  - 2. Every edit writes to the draft, and the published version is unchanged until a publish action.
  - 3. A learner's course page, preview and search result all read the published version.
  - 4. The draft is validated against the LHCF rules before publishing, and an invalid draft cannot be published, with the error located.
  - 5. Publishing replaces the published version in one action, and the previous version is kept as the restore point in LMS-163.
  - 6. A draft open for a long time shows its age to the team (`proposal`: older than 30 days), so a half-finished edit does not linger unnoticed.
  - 7. A course with no published version is not visible in the catalogue and its preview returns not-found, per LMS-145.
  - 8. A test asserts that a draft edit changes no learner-visible payload.
- **Data:** `course_versions` (`new`): id, course_id, version, state (`'draft'` or `'published'`), spec_json, created_at, published_at.
- **API and events:** `POST /api/courses/:id/draft`, `POST /api/courses/:id/publish`. Events: `course.draft.updated`, `course.published` (`new`).
- **UI:** draft editor with a publish action and a version label.
- **Repo placement:** `packages/core/src/authoring/versions.ts` (`new`).
- **Dependencies:** LMS-160, LMS-145.
- **Acceptance:**
  - [ ] Learner surfaces read only the published version.
  - [ ] An invalid draft cannot be published and the error is located.
  - [ ] Publishing keeps the previous version as a restore point.
  - [ ] A draft edit changes no learner payload.
- **Test plan:** a payload test before and after a draft edit; an invalid-draft publish refusal test; a version-count test.
- **Sources:** our design; the LHCF `spec` and `slug` upsert behaviour are read from `packages/db/src/schema.ts` line 355.
- **Baseline:** `[ ]` no draft or version table.
- **Arabic and RTL:** The editor mirrors and the version label stays left-to-right; validation messages are translated.

### LMS-162 What a learner sees while a course is being edited

- **Parent / sub-features:** LMS-161, LMS-041.
- **What it does:** A learner mid-course keeps the version they started with until the owner publishes, and a publish is announced rather than appearing silently.
- **Rules and edge cases:**
  - 1. A published version change does not alter a learner's progress records, which are keyed to lessons by their own identifiers.
  - 2. A lesson removed in the new version keeps the learner's progress row and shows as no longer in the course, with the progress retained.
  - 3. A lesson added in the new version appears for a learner with no progress and is not counted as missed.
  - 4. The learner sees one line stating that the course was updated and on what date, and nothing else changes on their screen.
  - 5. A completion rule that changed in the new version is re-evaluated for a learner only through the audit in LMS-130, not silently on load.
  - 6. A certificate already issued keeps its snapshot, per LMS-131.
  - 7. The update line is shown once per version change and not on every visit.
  - 8. A learner who has not opened the course since the change sees the update line on their next visit, with the date of the change.
- **Data:** no new table; reads `course_versions` and the learner's progress rows.
- **API and events:** `GET /api/courses/:id` returns the published version and the learner's own update marker. Events: `course.update.seen` (`new`).
- **UI:** one update line on the course page.
- **Repo placement:** `packages/core/src/authoring/learner-view.ts` (`new`).
- **Dependencies:** LMS-161, LMS-041, LMS-131.
- **Acceptance:**
  - [ ] Progress rows survive a publish unchanged.
  - [ ] A removed lesson shows as no longer in the course with progress kept.
  - [ ] An added lesson is not counted as missed.
  - [ ] The update line appears once per version change.
- **Test plan:** a publish-with-removed-lesson test; an added-lesson test; an update-line-once test.
- **Sources:** our design; certificates keep their snapshot per LMS-131 and completion re-evaluation is LMS-130.
- **Baseline:** `[ ]` no version model, so nothing to compare against.
- **Arabic and RTL:** The update line is a full sentence in both languages and mirrors; the date uses the learner's format.

### LMS-163 Restoring an earlier version

- **Parent / sub-features:** LMS-161, LMS-162.
- **What it does:** An owner can restore an earlier published version, and the restore is a new version rather than a rewind that erases what came after.
- **Rules and edge cases:**
  - 1. Every published version is kept with its number, its spec and its publish time, and the list is readable by the course team.
  - 2. Restoring an earlier version creates a new version whose content equals the chosen one, and the version numbers keep increasing.
  - 3. The restore records which version was copied and by whom, with the reason if one is given.
  - 4. A restore does not touch learner progress records, and lessons that disappear are handled as in LMS-162.
  - 5. A restore cannot target a draft, and the draft in progress is kept as a draft alongside the restore.
  - 6. A restored version is published only through the publish action, so a restore alone does not change what learners see.
  - 7. A version older than a stated window (`proposal`: 12 months) is still listed, and the restore action states that it is old.
  - 8. A test restores version 2 over version 5 and asserts the content matches version 2 and the version number is 6.
- **Data:** no new table beyond `course_versions`; a `restored_from` column (`new`).
- **API and events:** `POST /api/courses/:id/versions/:version/restore`. Events: `course.version.restored` (`new`).
- **UI:** version list with a restore action.
- **Repo placement:** `packages/core/src/authoring/versions.ts` (`new`).
- **Dependencies:** LMS-162, LMS-167.
- **Acceptance:**
  - [ ] A restore creates a new version and never rewinds numbering.
  - [ ] A restore does not publish by itself.
  - [ ] The draft in progress survives a restore.
  - [ ] Learner progress is untouched by a restore.
- **Test plan:** the version 2 over version 5 case; a draft-survival test; a publish-required test.
- **Sources:** our design; the version list is new work on the `spec` column in `packages/db/src/schema.ts` line 355.
- **Baseline:** `[ ]` no version history.
- **Arabic and RTL:** The version list mirrors; version numbers and dates stay left-to-right.

### LMS-164 A slug that must not change under a learner

- **Parent / sub-features:** LMS-141, LMS-161.
- **What it does:** The slug is the course's stable address, and changing it is refused while the course is published rather than silently breaking links.
- **Rules and edge cases:**
  - 1. The slug is unique, per `courses_slug_idx` in `packages/db/src/schema.ts` line 503, and a duplicate is refused with the existing course named.
  - 2. The slug is set once when the course is first published and is read-only afterwards.
  - 3. A draft may propose a different slug, and publishing it is refused while the course has learners, with the reason stated.
  - 4. An unpublished course with no enrolments may change its slug, and the old slug returns not-found afterwards with no redirect in this release.
  - 5. The slug is used as the import upsert key, so re-importing the same slug updates the same course rather than creating a second one, which is the behaviour the schema comment describes.
  - 6. A slug is lowercase, hyphenated and within a stated length (`proposal`: 60), and the rule is shown beside the field.
  - 7. A slug that would collide with a reserved path is refused, and the reserved list is stated.
  - 8. A test re-imports a document with the same slug and asserts one course row and an updated `updatedAt`.
- **Data:** the existing `courses.slug` column and its unique index; no new table.
- **API and events:** `PATCH /api/courses/:id/slug` (unpublished only). Events: `course.slug.changed` (`new`).
- **UI:** slug field with the rule line, read-only once published.
- **Repo placement:** Real: `slugify` and `uniqueSlugger` in `packages/core/src/curriculum/lhcf/slug.ts`, applied in `packages/core/src/curriculum/lhcf/normalize.ts`; the unique index `courses_slug_idx` is at `packages/db/src/schema.ts` line 503. Not built: a publish-time refusal to change a published slug.
- **Dependencies:** LMS-161, LMS-141.
- **Acceptance:**
  - [ ] A duplicate slug is refused and the existing course is named.
  - [ ] A published course's slug is read-only.
  - [ ] Re-import with the same slug updates one row.
  - [ ] A reserved path is refused with the list stated.
- **Test plan:** a duplicate-slug test; a re-import single-row test; a reserved-path test.
- **Sources:** the slug's upsert role, the unique index and the comment are read from `packages/db/src/schema.ts` lines 446 to 504.
- **Baseline:** `[x]` the slug column and unique index exist. `[ ]` no immutability rule and no reserved list.
- **Arabic and RTL:** The slug field stays left-to-right inside a mirrored form; the rule line is translated.

### LMS-165 Importing an updated document into an existing course

- **Parent / sub-features:** LMS-164, LMS-161.
- **What it does:** An author can import a revised LHCF document into an existing course, and the import shows what it would change before it writes.
- **Rules and edge cases:**
  - 1. The import matches the course by slug, as the schema intends, and reports whether it will create or update.
  - 2. The preview lists added, changed and removed units and lessons with their titles, before anything is written.
  - 3. A removal that would orphan learner progress is flagged in the preview with the number of learners affected.
  - 4. The import writes to the draft, never to the published version, and publishing is the separate action in LMS-161.
  - 5. A document that fails validation is refused whole, with the location of the first error, rather than applied in part.
  - 6. An import that changes the course title is allowed and stated in the preview, because the slug is what keeps the address stable.
  - 7. The import records the document's own version field when present, and states that the field was absent when it is not.
  - 8. A test imports a document that removes one lesson with three learners' progress and asserts the flag and the count.
- **Data:** `imported_documents` (`new`): id, course_id, slug, document_version, imported_at, actor_id, changes_json.
- **API and events:** `POST /api/courses/import/preview`, `POST /api/courses/import`. Events: `course.document.imported` (`new`).
- **UI:** import preview with the three change groups.
- **Repo placement:** `packages/core/src/authoring/import.ts` (`new`).
- **Dependencies:** LMS-164, LMS-161, LMS-162.
- **Acceptance:**
  - [ ] The preview lists added, changed and removed items before writing.
  - [ ] An orphaned-progress removal is flagged with a learner count.
  - [ ] An invalid document is refused whole with the first error located.
  - [ ] Import writes to the draft only.
- **Test plan:** the removal-with-progress case; an invalid-document refusal test; a create-versus-update test.
- **Sources:** the slug upsert behaviour and the `spec` column are read from `packages/db/src/schema.ts` line 355.
- **Baseline:** `[ ]` no import preview or record.
- **Arabic and RTL:** The preview mirrors and unit and lesson titles keep their own direction.

### LMS-166 Removing a lesson that learners have progress on

- **Parent / sub-features:** LMS-162, LMS-165.
- **What it does:** A lesson can be removed from a course, and the app states what happens to the progress records before the removal is saved.
- **Rules and edge cases:**
  - 1. Removal is a draft action, and the effect appears for learners only at publish, per LMS-162.
  - 2. The removal screen states how many learners have progress on the lesson and how many have completed it.
  - 3. Progress rows are kept, not deleted, and the learner sees the lesson as no longer in the course with their record intact.
  - 4. A lesson that counts toward completion is flagged as a completion rule change, and the audit in LMS-130 runs for affected learners after publish.
  - 5. A lesson with a certificate dependency is flagged before removal, and the flag names the certificate rule it affects.
  - 6. Removal is refused while the lesson is the only lesson in its unit, and the refusal suggests removing the unit instead.
  - 7. An owner can restore a removed lesson from an earlier version, per LMS-163, and the progress rows attach again by lesson id.
  - 8. A test removes a lesson with progress, publishes, and asserts the progress rows still exist and the learner sees the removed state.
- **Data:** `lessons.removed_at` (`new` column); no progress deletion.
- **API and events:** `DELETE /api/lessons/:id` (draft only). Events: `lesson.removed` (`new`).
- **UI:** removal confirmation with the two counts and the flags.
- **Repo placement:** `packages/core/src/authoring/removal.ts` (`new`).
- **Dependencies:** LMS-162, LMS-130, LMS-131.
- **Acceptance:**
  - [ ] The counts are shown before the removal is saved.
  - [ ] Progress rows survive and reattach on restore.
  - [ ] A completion or certificate dependency is flagged.
  - [ ] The last lesson in a unit cannot be removed.
- **Test plan:** the removal-and-publish test; a restore-reattach test; a last-lesson refusal test.
- **Sources:** our design; completion and certificate consequences are LMS-130 and LMS-131.
- **Baseline:** `[ ]` no removal state.
- **Arabic and RTL:** The confirmation mirrors and the counts use the user's numerals.

### LMS-167 A change log an author can read

- **Parent / sub-features:** LMS-160, LMS-163.
- **What it does:** Every authoring change leaves one line naming what changed, by whom and when, and the log is readable by the course team.
- **Rules and edge cases:**
  - 1. One row per change, with course, version, actor, action, target (unit or lesson) and time.
  - 2. Rows are append-only, and a correction is a new row rather than an edit.
  - 3. The log groups by version, so a reader can see what a publish contained.
  - 4. It is readable by owner, author and reviewer on that course, and by nobody else.
  - 5. It records content changes and not reads, so opening a lesson does not write a row.
  - 6. The log is exportable as CSV by the owner, with the same fields.
  - 7. Retention follows the course: the log is deleted with the course and kept with a version for as long as the version exists.
  - 8. A test asserts that a failed publish writes no log row and a successful one writes exactly one row per changed item plus one for the publish.
- **Data:** `authoring_log` (`new`): id, course_id, version, actor_id, action, target_kind, target_id, at.
- **API and events:** `GET /api/courses/:id/log`. The log write is part of the change transaction.
- **UI:** log tab grouped by version.
- **Repo placement:** `packages/core/src/authoring/log.ts` (`new`).
- **Dependencies:** LMS-160, LMS-163.
- **Acceptance:**
  - [ ] Rows are append-only and never edited.
  - [ ] The log groups by version.
  - [ ] A failed publish writes no row.
  - [ ] Only the course team can read it.
- **Test plan:** a transaction test for a failed publish; a row-count test per publish; an access test.
- **Sources:** our design; the append-only actor record follows SOC-506 and LMS-136.
- **Baseline:** `[ ]` no authoring log.
- **Arabic and RTL:** The log table mirrors; ids and timestamps stay left-to-right and action names are translated.
