# 20.6 Content import, export and media

**Status:** reachable - `packages/core/src/authoring/link-check.ts` exists and the import graph reaches it; `packages/core/tests/publish-link-check.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-020..067. The course tree is `courses` (`packages/db/src/schema.ts` line 355), `units` (383), `lessons` (about 400) and `courseProjectStages` (526). No import, export or media pipeline exists in the repo today; every entry here marks what has no code behind it. Nothing in this file uses a paid service.

### LMS-070 Import a course from a text bundle

- **Parent / sub-features:** LMS-020 course model. Children LMS-071 (export), LMS-072 (media).
- **What it does:** An author can bring a course in from a folder of markdown and a manifest, and the import shows exactly what it will create before it creates anything.
- **Rules and edge cases:**
  - 1. The bundle is a manifest file plus markdown files, and the manifest names the course, its units in order and the lessons in each unit.
  - 2. The preview lists every unit and lesson it will create, with counts, and nothing is written until the author confirms that list.
  - 3. A file named in the manifest but missing from the bundle stops the import with the file name, rather than importing a partial course.
  - 4. A markdown file not named in the manifest is ignored and counted in the preview as skipped.
  - 5. Imported lessons arrive as drafts (LMS-060), never published, whatever the bundle says.
  - 6. The import is one transaction, so a failure at lesson 40 leaves nothing behind.
  - 7. The bundle cap is 500 lessons and 20 MB (`proposal`), and a larger bundle is refused with the cap named.
  - 8. Front matter in a markdown file may set a title and a duration, and any other key is ignored and listed as ignored in the preview.
- **Data:** `import_batches` reused from PLN-174 if present, otherwise `course_imports` (`new`): id, author_id, manifest_name, unit_count, lesson_count, created_at.
- **API and events:** `POST /api/authoring/import/preview`, `POST /api/authoring/import/commit`. Events: `course.imported` (`new`).
- **UI:** import screen in the authoring area.
- **Repo placement:** `packages/core/src/authoring/import-bundle.ts` (`new`, parser and planner with tests).
- **Dependencies:** LMS-020, LMS-060, LMS-072.
- **Acceptance:**
  - [ ] The preview lists units and lessons before any write.
  - [ ] A missing manifest file stops the import with the name.
  - [ ] Imported lessons are drafts.
  - [ ] A failure leaves nothing behind.
- **Test plan:** unit tests over fixture bundles covering missing file, extra file and bad front matter; a rollback test with an injected failure at a middle lesson; a test at the cap.
- **Sources:** our design; the bundle shape is ours and is not claimed to match any existing exchange format. The markdown idea is compared with `../research/obsidian-inventory-13-templates.md` (official docs, not tested).
- **Baseline:** `[ ]` no import path exists.
- **Arabic and RTL:** The preview reads right to left; Arabic lesson titles keep direction; the manifest itself is plain text with no layout.

### LMS-071 Export a course as a portable bundle

- **Parent / sub-features:** LMS-070. Children LMS-076 (localisation).
- **What it does:** A course can be exported as the same bundle shape it can be imported from, so an author is never locked in, and the export says what it left out.
- **Rules and edge cases:**
  - 1. The export contains the manifest and one markdown file per lesson, plus media files under a media folder with their names unchanged.
  - 2. It exports the last published revision by default, with an option for the current draft, and the choice is shown on the export screen.
  - 3. Learner data, progress, answers and certificates are never in the bundle, and the screen says so.
  - 4. Media that cannot be read at export time is listed as missing with the lesson that references it, and the export still completes.
  - 5. The bundle is a zip with a stable internal layout, and the same course exported twice produces the same file names.
  - 6. An export over 200 MB (`proposal`) runs as a job and the author is told when it is ready.
  - 7. The bundle records the schema version it was written with, so a later import can refuse an older shape instead of guessing.
  - 8. Exporting is available to any author with a role on the course (LMS-067), not only the owner.
- **Data:** none new.
- **API and events:** `POST /api/authoring/export`, `GET /api/authoring/export/:jobId`. Events: `course.exported` (`new`).
- **UI:** export action on the course page.
- **Repo placement:** `packages/core/src/authoring/export-bundle.ts` (`new`), job in `apps/worker/src/course-export.ts` (`new`).
- **Dependencies:** LMS-070, LMS-067, REL-202.
- **Acceptance:**
  - [ ] The bundle imports back into a new course with the same tree.
  - [ ] No learner data appears anywhere in the bundle.
  - [ ] A missing media file is listed and the export still finishes.
  - [ ] The schema version is in the bundle.
- **Test plan:** a round trip test, export then import, comparing the tree; a test that no progress or answer row reaches the bundle; a test with a missing media fixture.
- **Sources:** our design; the bundle shape is restated from LMS-070 so the two cannot drift.
- **Baseline:** `[ ]` no export path exists.
- **Arabic and RTL:** The export screen reads right to left; file names are ASCII slugs with the Arabic title inside the manifest.

### LMS-072 Media in lessons: limits and ownership

- **Parent / sub-features:** LMS-070. Children LMS-077 (link checks).
- **What it does:** A lesson can carry images and audio, and the app states the size and type limits, stores the file once per course and never lets an author delete a file a published lesson uses.
- **Rules and edge cases:**
  - 1. Allowed types are images in the web formats the app already renders and audio in one common format; a type outside the list is refused with the list.
  - 2. A single file is capped at 10 MB (`proposal`) and a course at 500 MB, and the upload screen shows both.
  - 3. Files are stored once per course and referenced by lessons, so two lessons using the same image do not store it twice.
  - 4. Deleting a file that a published lesson uses is refused and the refusal names the lessons.
  - 5. An uploaded file keeps its original name in the record and gets an opaque storage key, so a rename does not break a reference.
  - 6. Images are served with the type they were uploaded as, never guessed from the extension.
  - 7. Uploads are scanned for the file actually being the type it claims, and a mismatch is refused.
  - 8. A learner download is served through the app, so a file is never reachable by a guessable public link.
- **Data:** `course_media` (`new`): id, course_id, original_name, storage_key, mime_type, byte_size, uploaded_by, created_at; `lesson_media` (`new`): lesson_id, media_id, position.
- **API and events:** `POST /api/authoring/media`, `DELETE /api/authoring/media/:id`. Events: `media.uploaded` (`new`).
- **UI:** media panel in the lesson editor.
- **Repo placement:** `packages/core/src/authoring/media.ts` (`new`); storage adapter in `apps/worker/src/storage.ts` (`new`).
- **Dependencies:** LMS-060, LMS-067, REL-101.
- **Acceptance:**
  - [ ] An unlisted type is refused with the allowed list.
  - [ ] The per file and per course caps are enforced on the server.
  - [ ] Deleting a file used by a published lesson is refused with the lesson names.
  - [ ] A file is not reachable by a public guessable link.
- **Test plan:** unit tests for the type and size guards; a test for the delete refusal; an upload test with a renamed file of the wrong type; a request test that a direct storage key returns nothing without a session.
- **Sources:** our design; no media pipeline exists in the repo, and the storage adapter is marked unverified until it is chosen.
- **Baseline:** `[ ]` no media storage exists.
- **Arabic and RTL:** The media panel reads right to left; file names in Arabic are shown in their direction and stored with a slug key.

### LMS-073 A question bank shared across courses

- **Parent / sub-features:** LMS-001..008 assessment. Children LMS-074 (rubrics).
- **What it does:** Questions live in a bank that any course can draw from, and a course that draws a question keeps its own copy so a later bank edit does not change a published quiz.
- **Rules and edge cases:**
  - 1. A bank question has a kind, a prompt, answers, an explanation and tags, and the kinds match the ones the app already grades.
  - 2. Drawing a question into a course creates a copy linked to its source, and the copy is what the course grades.
  - 3. Editing the source never changes a copy, and the source shows how many copies exist.
  - 4. A bank edit that would remove an answer used by a copy is allowed and does not affect the copy.
  - 5. The bank is searched by tag and text, and a course can be limited to its own tags.
  - 6. A question in use cannot be deleted from the bank, only archived, and the archive says how many copies remain.
  - 7. Bank access is per role (LMS-067), and a reviewer can read but not edit.
  - 8. Every copy records the source id and the version it was copied at, so an author can see how far behind a copy is.
- **Data:** `bank_questions` (`new`): id, kind, prompt, answers (jsonb), explanation, tags, version, archived_at; `lesson_questions` gains `bank_source_id` and `bank_version` (`new` columns).
- **API and events:** `POST /api/bank/questions`, `POST /api/authoring/lessons/:id/draw`, `POST /api/bank/questions/:id/archive`. Events: `bank.question_copied` (`new`).
- **UI:** bank browser inside the lesson editor.
- **Repo placement:** `packages/core/src/authoring/question-bank.ts` (`new`).
- **Dependencies:** LMS-001..008, LMS-067, LMS-020.
- **Acceptance:**
  - [ ] A drawn question is a copy and grading uses the copy.
  - [ ] Editing the source does not change a copy.
  - [ ] A question in use cannot be deleted, only archived.
  - [ ] Each copy records its source version.
- **Test plan:** unit tests for the copy and the source edit isolation; a test that grading reads the copy; a test for the delete refusal.
- **Sources:** our design; the question kinds are restated from LMS-001..008 in this folder, and the bank idea is compared with `../research/moodle-inventory-01.md` (official docs, not tested).
- **Baseline:** `[ ]` no question bank exists.
- **Arabic and RTL:** Prompts and answers follow their own direction; the browser reads right to left; tags in Arabic keep direction.

### LMS-074 Rubrics and structured feedback

- **Parent / sub-features:** LMS-073, LMS-050. Children none.
- **What it does:** A project or a written answer can be graded against a rubric with stated levels, so feedback is a set of choices rather than a free number a teacher has to invent.
- **Rules and edge cases:**
  - 1. A rubric has criteria, and each criterion has levels with a point value and a description.
  - 2. The rubric total must equal the assignment's maximum points, and a mismatch is refused at save with both numbers.
  - 3. Grading picks one level per criterion, and the score is the sum, not a separate field the teacher can override silently.
  - 4. A teacher may add a note per criterion and one overall comment, capped at 2000 characters each.
  - 5. The learner sees the levels, the descriptions and the notes, and never sees another learner's rubric result.
  - 6. Regrading keeps the previous result with its time, so a change is visible to the teacher and stated to the learner.
  - 7. A rubric can be reused across assignments in the same course, and editing a reused rubric does not change results already given.
  - 8. A rubric with no criteria cannot be attached, and the refusal names the reason.
- **Data:** `rubrics` (`new`): id, course_id, title, criteria (jsonb), max_points; `rubric_results` (`new`): submission_id, rubric_id, picks (jsonb), total, grader_id, created_at.
- **API and events:** `POST /api/authoring/rubrics`, `POST /api/grading/rubric/:submissionId`. Events: `rubric.result_recorded` (`new`).
- **UI:** rubric editor and the grading panel.
- **Repo placement:** `packages/core/src/grading/rubric.ts` (`new`, scoring as a pure function).
- **Dependencies:** LMS-001..008, LMS-050, LMS-057.
- **Acceptance:**
  - [ ] A rubric total must equal the assignment maximum.
  - [ ] The score is the sum of the picks.
  - [ ] A learner sees only their own rubric result.
  - [ ] Editing a reused rubric leaves existing results unchanged.
- **Test plan:** unit tests for the sum and the mismatch refusal; an access test across two learners; a test that a reused rubric edit does not rewrite a stored result.
- **Sources:** our design; the rubric idea is compared with `../research/canvas-inventory-01.md` (official docs, not tested).
- **Baseline:** `[ ]` no rubric exists.
- **Arabic and RTL:** Criteria and level descriptions follow their own direction; the grading panel reads right to left; totals use locale digits.

### LMS-075 Course templates and duplication

- **Parent / sub-features:** LMS-020, LMS-070. Children none.
- **What it does:** An author can start from a template or duplicate an existing course, and the copy comes across as drafts with no learner data and no dates carried over.
- **Rules and edge cases:**
  - 1. A template is a course tree with no learners and no dates, and duplicating it produces drafts.
  - 2. Duplication copies units, lessons, questions, rubrics and media references, and copies no progress, no submissions and no certificates.
  - 3. Dates and deadlines are cleared in the copy, and the copy screen says so, because a copied deadline in the past is a trap.
  - 4. Media is referenced, not duplicated in storage, so a copy does not double the course's storage use.
  - 5. The copy name defaults to the original plus a suffix and is editable before the copy is made.
  - 6. The copy is one transaction and the author is taken to the new course on success.
  - 7. A course over the lesson cap in LMS-070 cannot be duplicated, and the refusal names the cap.
  - 8. Only a course owner or a publisher may duplicate, and the copy's roles start with the duplicating user as owner.
- **Data:** none new beyond the existing tree; `courses.template_of` (`new` nullable column) records the source.
- **API and events:** `POST /api/authoring/courses/:id/duplicate`, `POST /api/authoring/courses/:id/template`. Events: `course.duplicated` (`new`).
- **UI:** duplicate action on the course page and a template picker on create.
- **Repo placement:** `packages/core/src/authoring/duplicate.ts` (`new`).
- **Dependencies:** LMS-020, LMS-067, LMS-070, LMS-072.
- **Acceptance:**
  - [ ] A copy contains no progress, submission or certificate.
  - [ ] Dates are cleared in the copy and the screen says so.
  - [ ] Media is referenced, not copied.
  - [ ] The copy is one transaction.
- **Test plan:** unit tests comparing a duplicated tree against its source; a test that progress rows are absent; a storage test that media count does not double.
- **Sources:** our design; duplication behaviour is compared with `../research/moodle-inventory-02.md` (official docs, not tested).
- **Baseline:** `[ ]` no duplication exists.
- **Arabic and RTL:** The copy dialog reads right to left; the default name keeps the Arabic title and appends a translated suffix.

### LMS-076 Authoring in Arabic and right to left

- **Parent / sub-features:** LMS-071, LMS-072. Children none.
- **What it does:** A course can be authored in Arabic, with right to left editing, correct numbering and correct handling of mixed Latin text, so an Arabic course is not an English editor with Arabic words in it.
- **Rules and edge cases:**
  - 1. The editor has a direction control per lesson, defaulting to the course language tag from LMS-062.
  - 2. Lists and numbering follow the lesson direction, and a Latin block inside an Arabic lesson keeps its own direction per line.
  - 3. Question prompts, answers and explanations each carry their own direction, so an Arabic prompt can have a Latin answer.
  - 4. A duration, a score and a question count use locale digits in the rendered lesson and plain digits in the stored value.
  - 5. Media captions follow the direction of their caption text, not of the lesson.
  - 6. The bundle in LMS-070 and LMS-071 records direction per lesson and per block, so a round trip keeps it.
  - 7. The editor's keyboard shortcuts use the same keys in both directions, and the arrow keys follow the visual direction.
  - 8. A lesson whose direction is unset renders left to right and the editor marks it as unset rather than guessing from the text.
- **Data:** `lessons.direction` and a direction field per block (`new` columns).
- **API and events:** none new.
- **UI:** direction control in the lesson editor and the block toolbar.
- **Repo placement:** `packages/core/src/authoring/direction.ts` (`new`), plus renderer changes where lessons render.
- **Dependencies:** LMS-062, LMS-070, LMS-071, PLN-167.
- **Acceptance:**
  - [ ] A lesson's direction is explicit and stored.
  - [ ] Mixed direction lines render correctly in the lesson and in the editor.
  - [ ] Numbers render with locale digits in Arabic lessons.
  - [ ] A direction survives an export and import round trip.
- **Test plan:** render tests with Arabic, Latin and mixed fixtures; a round trip test asserting direction survives; a test that an unset direction renders left to right and is marked.
- **Sources:** our design; the RTL requirements follow the Arabic and RTL lines used across this spec, and no external standard was fetched.
- **Baseline:** `[ ]` no direction field exists on a lesson.
- **Arabic and RTL:** This entry is the RTL work itself: editor chrome mirrors, the block toolbar sits on the trailing side, and shortcuts are documented for both directions.

### LMS-077 Broken links and missing media checks

- **Parent / sub-features:** LMS-072. Children none.
- **What it does:** Before publishing, the app checks that every link and every media reference in a lesson resolves, and the report names the lesson and the exact item.
- **Rules and edge cases:**
  - 1. Internal links to another lesson or unit are checked against the course tree and must resolve inside the same course.
  - 2. External links are checked by a request with a short timeout, and a timeout is reported as unverified rather than broken, because a slow host is not a dead one.
  - 3. Media references are checked against `course_media`, and a missing reference fails the check with the lesson name.
  - 4. The check runs as part of the publish checklist (LMS-062) and on demand from the editor.
  - 5. The report groups by lesson and lists each failing item with its kind and its target.
  - 6. An external link check is capped at 200 links per run (`proposal`), and beyond that the run reports the count it did not check.
  - 7. The check never follows a redirect chain more than five hops and reports a loop as a loop.
  - 8. A failing external link does not block publishing by itself; it is reported, and the author decides, because the outside web changes without notice.
- **Data:** `link_checks` (`new`): revision_id, target, kind, result, checked_at.
- **API and events:** `POST /api/authoring/lessons/:id/link-check`. Events: none.
- **UI:** check panel in the editor and a line in the publish checklist.
- **Repo placement:** `packages/core/src/authoring/link-check.ts` (`new`).
- **Dependencies:** LMS-062, LMS-072, REL-102.
- **Acceptance:**
  - [ ] An internal link that does not resolve fails the check with its target.
  - [ ] A timeout is reported as unverified, not broken.
  - [ ] The report names the lesson and the item.
  - [ ] The link cap reports what it did not check.
- **Test plan:** unit tests with fixture HTML covering an internal miss, a timeout, a redirect loop and a missing media reference; a test at the cap.
- **Sources:** our design; the unverified timeout rule follows the honesty rule used across this spec.
- **Baseline:** `[ ]` no link check exists.
- **Arabic and RTL:** The report reads right to left; URLs are shown left to right inside Arabic text; lesson names keep their direction.
