# 20.2 Course model, structure and catalog

**Status:** reachable - `apps/web/app/course-authoring/page.tsx` exists and the import graph reaches it; `packages/core/tests/authoring-analysis.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Every table and column named here was read in `packages/db/src/schema.ts`. Entries in `01-assessment-grading-gradebook.md` (LMS-001..009) build on this model. Migration numbers are placeholders; new migrations start at 040.

### LMS-020 Course, track, unit, lesson hierarchy

- **Parent / sub-features:** area 20 course. Children LMS-021 (lesson types), LMS-022 (project stages), LMS-023 (ordering and prerequisites).
- **What it does:** Content is a four-level tree: a track groups courses, a course groups units, a unit groups lessons. The learner sees the tree, the course shows progress over it, and the planner reads lesson estimates from it.
- **Rules and edge cases:**
  - 1. A course belongs to exactly one track (`courses.trackId` is not null, `packages/db/src/schema.ts:365`).
  - 2. A unit belongs to one course and a lesson to one unit. Deleting a parent cascades, so a deleted course takes its units and lessons with it.
  - 3. `order` exists on all three levels and is an integer. Two siblings with the same order are allowed by the database and sorted by id, and the UI offers a repair action that renumbers them.
  - 4. `slug` is unique per course, per unit within its course, and per lesson within its course, so an import can update in place.
  - 5. A lesson without an `objective` is allowed but flagged in the authoring view as missing a measurable goal.
  - 6. A course with zero units renders an empty state with one action, add the first unit. It is never shown as complete.
  - 7. Moving a lesson between units keeps its progress row, because progress is keyed by lesson id.
  - 8. A track with no courses is hidden from the catalog and visible in the authoring list.
- **Data:** `tracks` (schema.ts:338), `courses` (schema.ts:355), `units` (schema.ts:383), `lessons` (schema.ts:400 area: type, objective, bloomVerb, content, skillId, order, completedAt, slug, estMinutes). All exist.
- **API and events:** `GET /api/curriculum/tree`, `POST /api/courses`, `POST /api/units`, `POST /api/lessons` (`unknown`: confirm against `apps/web/src/server/handlers/curriculum`). Events: course.created, unit.created, lesson.created, lesson.moved.
- **UI:** course tree page `apps/web/app/courses/page.tsx` and `apps/web/app/courses/course` (both exist), authoring page `apps/web/app/course-authoring/page.tsx` (exists).
- **Repo placement:** `packages/core/src/curriculum/` (exists: authoring, pedagogy, progress, lhcf), db schema `packages/db/src/schema.ts`, handlers under `apps/web/src/server/handlers/curriculum` (exists).
- **Dependencies:** none for the model; LMS-021, LMS-023, PLN-121 read it.
- **Acceptance:**
  - [ ] Deleting a course removes its units and lessons in one transaction.
  - [ ] Two lessons with the same order sort deterministically by id.
  - [ ] A lesson moved to another unit keeps its progress row.
  - [ ] A course with no units shows the empty state and is not marked complete.
  - [ ] A duplicate slug inside one course is rejected with a message naming the slug.
- **Test plan:** db tests for cascade and unique constraints; handler tests for create and move; UI test for the empty state and the order repair action.
- **Sources:** repo verified. Course activity ideas are compared with `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown).
- **Baseline:** `[x]` all four tables and the pages exist. Order repair and the missing-objective flag are `[ ]`.
- **Arabic and RTL:** Titles and descriptions are stored as entered and rendered with `dir=auto`. The tree indents from the leading side, so Arabic trees nest to the right.

### LMS-021 Lesson types and the content payload

- **Parent / sub-features:** LMS-020. Children LMS-040 (completion rules).
- **What it does:** A lesson declares what kind of thing it is: concept, reading, video, exercise, quiz, project or capstone. The type drives which editor opens, which completion rule applies and how the lesson appears in the tree.
- **Rules and edge cases:**
  - 1. `lessons.type` defaults to concept and accepts only the seven values above; an unknown value is rejected at write time.
  - 2. `lessons.content` is a JSON column typed `LessonContent`. The authoring view validates against the shape for the chosen type before saving.
  - 3. A video lesson stores a URL and optional captions. It never stores a copied video file.
  - 4. A quiz lesson must reference at least one question at save time, or the save is refused with the count shown.
  - 5. A project lesson must reference a project stage (LMS-022) or carry its own checklist.
  - 6. Changing a lesson type keeps the old content in a `previousContent` field for one revision, so a mis-click is recoverable.
  - 7. Completion for reading and video is manual or time based, for exercise and quiz it is score based, and for project and capstone it is checklist based. The rule is shown on the lesson, not only in settings.
  - 8. A lesson with no content still opens and shows an authoring notice to the owner and a plain message to a learner.
- **Data:** `lessons.type`, `lessons.content`, plus `lesson_progress` rows (`packages/db/src/schema.ts`: status, startedAt, completedAt, timeSpentSec, attempts, correct, reflections).
- **API and events:** `PATCH /api/lessons/:id`. Events: lesson.type-changed, lesson.content-saved.
- **UI:** lesson editor per type, and a type badge in the tree.
- **Repo placement:** `packages/core/src/curriculum/authoring.ts` (exists), types in `packages/core/src/curriculum/lhcf` (exists), page `apps/web/app/courses/lesson` (exists).
- **Dependencies:** LMS-020, LMS-022, LMS-040.
- **Acceptance:**
  - [ ] An unknown type value is rejected at the API with a field error.
  - [ ] A quiz lesson with zero questions cannot be saved.
  - [ ] Changing type keeps the previous content for one revision.
  - [ ] The completion rule for each type is displayed on the lesson.
- **Test plan:** schema validation tests per type; handler tests for the quiz refusal; UI test for the type switch and the notice.
- **Sources:** our design. Activity types are compared with `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed, Arabic unknown).
- **Baseline:** `[~]` the column and the page exist; per-type validation and the previous-content field are `[ ]`.
- **Arabic and RTL:** Content blocks render with their own direction. A video player's controls are the platform's own and are not restyled.

### LMS-022 Course project stages with checklists

- **Parent / sub-features:** LMS-020. Children LMS-050 (certificates).
- **What it does:** A course can carry one or more projects, each split into stages with a checklist. A stage is complete when every item is ticked, and the course shows project progress beside lesson progress.
- **Rules and edge cases:**
  - 1. `courseProjectStages` is keyed by course, project slug and stage slug, so re-importing a project updates stages instead of duplicating them (`packages/db/src/schema.ts:526`).
  - 2. `checklist` and `checked` are parallel arrays. A save that changes the checklist length rewrites `checked` and warns that ticks were reset.
  - 3. A stage is complete only when every item is ticked and the stage has at least one item.
  - 4. Unticking an item after completion clears `completedAt`, and the project progress drops on the next read.
  - 5. Stage order is an integer per course and project; two stages with the same order sort by id.
  - 6. A project with no stages does not appear in the course progress total.
  - 7. A stage description is required and is never empty, so a checklist item always has context.
  - 8. Projects are optional. A course with no project shows only lesson progress.
- **Data:** `course_project_stages` (exists: projectSlug, projectTitle, stageSlug, title, description, checklist, checked, order, completedAt).
- **API and events:** `POST /api/courses/:id/projects`, `PATCH /api/project-stages/:id`. Events: stage.completed, stage.reopened.
- **UI:** project panel on the course page with stages, checklists and a progress bar.
- **Repo placement:** `packages/core/src/curriculum/progress.ts` (exists), page `apps/web/app/courses/course` (exists), handler `apps/web/src/server/handlers/curriculum` (exists).
- **Dependencies:** LMS-020, LMS-050.
- **Acceptance:**
  - [ ] Re-importing a project with the same slugs updates rows instead of adding them.
  - [ ] Shortening a checklist warns that ticks will reset before saving.
  - [ ] A stage with an empty checklist is never complete.
  - [ ] Unticking clears completion and lowers the progress bar.
- **Test plan:** db tests for the unique key; handler tests for checklist length changes; UI test for the warning and the bar.
- **Sources:** our design; the table is verified in the schema.
- **Baseline:** `[x]` table and course page panel exist. The reset warning is `[ ]`.
- **Arabic and RTL:** Checklist items render with `dir=auto` per item, and the check glyph sits on the leading side.

### LMS-023 Prerequisites and lesson unlock inside a course

- **Parent / sub-features:** LMS-020. Related LMS-007 completion rules.
- **What it does:** An author can require one lesson or stage before another. A locked lesson is visible with its title and objective and a reason, and its content is not served until the requirement is met.
- **Rules and edge cases:**
  - 1. A prerequisite is a directed edge between two lessons in the same course. Cross-course prerequisites need an explicit flag (`proposal`).
  - 2. Cycles are rejected at save time with the cycle path named.
  - 3. A locked lesson shows the requirement and the requirement's own state, so the learner knows what to do next.
  - 4. The API refuses to return locked lesson content, not only the UI hiding it.
  - 5. An author who adds a prerequisite that locks already completed lessons does not un-complete them; the lock applies to new opens only.
  - 6. A prerequisite on a deleted lesson is dropped, and the affected lessons are listed in the authoring view.
  - 7. Skipping is allowed for the course owner and for any learner the owner grants an override, and an override writes an audit row.
  - 8. The unlock check is one query per tree read, not one per lesson, so a 200 lesson course opens in one round trip.
- **Data:** `lesson_prereqs` (`new`): id, lessonId, requiresLessonId, courseOnly. Migration 040 or later.
- **API and events:** `POST /api/lessons/:id/prereqs`; `GET /api/lessons/:id` returns a `locked` field with a reason. Events: lesson.locked, lesson.unlocked.
- **UI:** lock badge in the tree, reason line on the lesson page, override action for the owner.
- **Repo placement:** `packages/core/src/curriculum/prereqs.ts` (`new`), page `apps/web/app/courses/lesson` (exists), handler `apps/web/src/server/handlers/curriculum` (exists).
- **Dependencies:** LMS-020, LMS-007, LMS-040.
- **Acceptance:**
  - [ ] A cycle is refused and the path is named.
  - [ ] The API returns no content for a locked lesson.
  - [ ] An override writes an audit row with actor and time.
  - [ ] A 200 lesson course loads its tree in one query.
- **Test plan:** unit tests for cycle detection; handler tests for the locked response; a query count test; UI test for the reason line.
- **Sources:** our design. Access restrictions are compared with `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed).
- **Baseline:** `[ ]` no prerequisite table.
- **Arabic and RTL:** The reason line is a translated sentence with the requirement title inline, so the title keeps its own direction inside Arabic text.

### LMS-024 Catalog browse, filters and search

- **Parent / sub-features:** LMS-020. Children LMS-026.
- **What it does:** The catalog lists tracks and courses with level, language, estimated hours and progress. Filters combine, and the result count is stated before the list.
- **Rules and edge cases:**
  - 1. Filters are track, level, language, estimated hours range and completion state. Empty filters mean everything.
  - 2. The result count appears above the list and updates with every filter change.
  - 3. Search matches course title, subtitle and track title, with Arabic diacritics and alef variants folded (ARB-001).
  - 4. A course with no `estHours` sorts last under an hours filter and is labelled as unestimated.
  - 5. Level values are beginner, intermediate and advanced; a course with no level is shown as unset, never guessed.
  - 6. Language is a course property and does not follow the interface language. An Arabic interface can list English courses.
  - 7. Progress on a card is lessons completed over lessons total, and a course with no lessons shows no progress ring.
  - 8. The list is paginated at 24 cards (`proposal`) and the count is the total, not the page.
- **Data:** reads `courses.level`, `courses.language`, `courses.estHours`, `courses.subtitle`, `lessons.completedAt`.
- **API and events:** `GET /api/courses?track=&level=&language=&minHours=&maxHours=&state=&q=&page=`.
- **UI:** `apps/web/app/courses/page.tsx` (exists) with a filter bar and a count line.
- **Repo placement:** `packages/core/src/curriculum/catalog.ts` (`new`), page exists.
- **Dependencies:** LMS-020, ARB-001, area 4 search.
- **Acceptance:**
  - [ ] Two filters combine and the count matches the list.
  - [ ] Arabic search finds a title typed without diacritics.
  - [ ] An unestimated course is labelled and sorts last under an hours filter.
  - [ ] The count shows the total across pages.
- **Test plan:** unit tests for the filter combination and the Arabic folding; UI test for the count line; manual browse at phone width.
- **Sources:** our design.
- **Baseline:** `[~]` the page lists courses; filters and counts are `[ ]`.
- **Arabic and RTL:** The filter bar wraps from the leading side; level names are translated; the count sentence uses the correct Arabic plural category for 0, 1, 2, 3 to 10 and above.

### LMS-025 Course editions and safe content updates

- **Parent / sub-features:** LMS-020. Children LMS-026.
- **What it does:** A published course can be updated without breaking the learners already in it. An update creates a new edition, and a cohort stays on the edition it started.
- **Rules and edge cases:**
  - 1. An edition is a snapshot of the tree at a version number. `courses.spec` holds the full validated LHCF document, which is the snapshot source.
  - 2. A cohort pins an edition. A learner in a cohort sees that edition until the owner moves the cohort.
  - 3. Moving a cohort to a newer edition lists the lessons added, removed and renamed, and requires an explicit confirmation.
  - 4. A removed lesson keeps its progress rows so a report can still name what was studied.
  - 5. An edition never changes under a cohort in place. The snapshot is written before the tree is edited.
  - 6. A draft course has one working edition that may be edited freely; the first publish writes edition 1.
  - 7. Deleting an edition that a cohort pins is refused with the cohort names.
  - 8. The course page shows the edition number and, for the owner, the difference from the previous edition.
- **Data:** `course_editions` (`new`): id, courseId, version, spec JSON, publishedAt, publishedBy. Migration 040 or later.
- **API and events:** `POST /api/courses/:id/publish`, `POST /api/cohorts/:id/edition`. Events: edition.published, cohort.moved-edition.
- **UI:** publish dialog with the diff summary; edition badge on the course page.
- **Repo placement:** `packages/core/src/curriculum/editions.ts` (`new`), `packages/core/src/curriculum/lhcf` (exists, validates the document), handler `apps/web/src/server/handlers/curriculum` (exists).
- **Dependencies:** LMS-020, LMS-026, LMS-040.
- **Acceptance:**
  - [ ] Publishing writes an edition snapshot before any tree edit.
  - [ ] A cohort on edition 1 does not see edition 2 content.
  - [ ] Moving a cohort lists added, removed and renamed lessons.
  - [ ] Deleting a pinned edition is refused with cohort names.
- **Test plan:** handler tests for publish and move; unit test on the diff; UI test for the confirmation list.
- **Sources:** our design; LHCF documents are validated in `packages/core/src/curriculum/lhcf` (exists).
- **Baseline:** `[~]` `courses.spec` stores the document and re-import by slug updates in place; no edition table and no cohort pin.
- **Arabic and RTL:** Diff lists show titles in their own direction and label the change in the interface language.

### LMS-026 Cohorts as a time-boxed run of a course

- **Parent / sub-features:** LMS-025. Children LMS-040 (enrollment), LMS-060 (teacher dashboard).
- **What it does:** A cohort is one run of a course with a start date, an end date and its own roster. Assignments and grades belong to the cohort, so two runs of the same course keep separate gradebooks.
- **Rules and edge cases:**
  - 1. A cohort has a name, a course edition, a start date, an end date and an optional capacity.
  - 2. Dates are local dates of the cohort's own time zone, stored with that zone, so a cohort in Cairo and one in Berlin keep their own due times.
  - 3. A self-paced course may have a cohort with no end date, marked open-ended.
  - 4. Capacity is a soft limit: joining past capacity is refused with the number, unless the owner enabled a waitlist.
  - 5. A cohort with no roster still exists and is visible to its owner.
  - 6. Archiving a cohort makes it read-only and keeps every grade and submission.
  - 7. A learner may be in several cohorts of the same course, and progress is per cohort so a repeat run does not inherit the first run's grades.
  - 8. Deleting a cohort is refused when it has submissions or grades, and archiving is offered instead.
- **Data:** `cohorts` (`new`): id, courseId, editionId, name, startsOn, endsOn, timeZone, capacity, waitlist, archivedAt. Migration 040 or later.
- **API and events:** `POST /api/cohorts`, `PATCH /api/cohorts/:id`, `POST /api/cohorts/:id/archive`. Events: cohort.created, cohort.archived, cohort.full.
- **UI:** cohort list on the course page, roster tab, and a join card for learners.
- **Repo placement:** `packages/core/src/cohorts/model.ts` (`new`), repo `packages/db/src/repos/cohorts.ts` (`new`), handlers under `apps/web/src/server/handlers/cohorts` (`new`).
- **Dependencies:** LMS-025, LMS-040, CAL-004.
- **Acceptance:**
  - [ ] Two cohorts of one course keep separate gradebooks.
  - [ ] Joining a full cohort without a waitlist is refused with the capacity.
  - [ ] Archiving keeps grades readable and blocks writes.
  - [ ] Deleting a cohort with grades is refused and archiving is offered.
- **Test plan:** handler tests for join, archive and delete; db test for the per-cohort grade key; UI test for the join card states.
- **Sources:** our design. Enrollment and sections are compared with `../research/canvas-inventory-01-assessment-api.md` (open license, ideas only, docs only, nothing executed).
- **Baseline:** `[ ]` no cohort table. Courses are single runs today.
- **Arabic and RTL:** Cohort dates use the cohort time zone and the user's calendar choice; roster tables mirror column order in RTL.

### LMS-027 Course settings that change grading and visibility

- **Parent / sub-features:** LMS-020. Children LMS-050 (certificates).
- **What it does:** Each course carries the settings that decide how it grades and who sees it: grading scheme, pass mark, certificate threshold, visibility and language. The settings page states the effect of each one in a sentence.
- **Rules and edge cases:**
  - 1. Grading scheme is points or weighted categories (LMS-008). Changing it after grades exist requires a preview of the recomputed totals before saving.
  - 2. The pass mark is a percentage with two decimals, default 60 (`proposal`), and is shown on the certificate rule.
  - 3. The certificate threshold is separate from the pass mark and may be higher. A course can pass learners without issuing certificates.
  - 4. Visibility is private, unlisted or catalog. Unlisted means link access only, and the link does not appear in search.
  - 5. Course language is independent of the interface language and is used by search and by the catalog filter.
  - 6. The course time zone is the default for assignment dates in cohorts that do not set their own.
  - 7. Changing the pass mark after certificates exist never re-issues or revokes a certificate automatically; the owner sees the count of affected certificates and must act.
  - 8. Every setting change writes an audit row with the before and after value.
- **Data:** `courses` gains settings columns or a `settings` JSON column (`proposal`); `course_settings_audit` (`new`). Migration 040 or later.
- **API and events:** `PATCH /api/courses/:id/settings`. Events: course.settings-changed.
- **UI:** settings tab on the course page with an effect sentence under each field.
- **Repo placement:** `packages/core/src/curriculum/settings.ts` (`new`), page `apps/web/app/courses/course` (exists).
- **Dependencies:** LMS-008, LMS-050, LMS-025.
- **Acceptance:**
  - [ ] Changing the grading scheme with grades present shows recomputed totals first.
  - [ ] An unlisted course is absent from catalog search.
  - [ ] Changing the pass mark lists the affected certificate count and changes nothing else.
  - [ ] Each change writes an audit row with both values.
- **Test plan:** handler tests for the scheme preview and the certificate count; unit test for visibility filtering; UI test for the effect sentences.
- **Sources:** our design; weighted categories are LMS-008 and are compared with `../research/moodle-inventory-02-gradebook-scorm-lti.md` (GPL, ideas only, docs only, nothing executed).
- **Baseline:** `[~]` course columns for title, level, language and hours exist; no grading scheme, pass mark or visibility column.
- **Arabic and RTL:** Percentages and marks use locale digits and the locale percent sign; effect sentences are full translated strings.
