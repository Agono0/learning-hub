# 10.8 Courses, skill mastery and certificates

**Status:** reachable - `apps/web/app/courses/page.tsx` exists and the import graph reaches it; `packages/core/tests/bkt.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the course tree, the skill graph behind it, the mastery model, lesson progress, course pacing and certificates. Curriculum authoring and the LHCF document are in `09-curriculum-authoring.md`. Exam dates and prep are in `07-exam-prep-and-mock-exams.md`.

Read in the tree before writing:

- Tables in `packages/db/src/schema.ts`: `tracks` (slug unique), `courses` (trackId cascade, slug unique, `spec` JSON holding the validated LHCF document, `estHours`, `deckId`, `level`, `language`), `units`, `lessons` (unitId cascade, `type` default `concept` with concept, reading, video, exercise, quiz, project, capstone, `objective`, `bloomVerb`, `content` JSON, `skillId`, `slug`, `estMinutes`, `completedAt`), `skills` (name unique), `skill_edges` (from and to skill, unique pair), `mastery` (per skill `pKnown` default 0.1, `attempts`, `correct`, `elo` default 1000), `lesson_progress` (status in progress or completed, `timeSpentSec`, `attempts`, `correct`, `reflections`), `course_project_stages` (checklist and checked arrays, unique per course, project and stage), `course_exam_attempts`, `certificates` (one per course, unique code, `snapshot` JSON).
- `packages/core/src/curriculum/progress.ts`: `PREREQ_MASTERY_THRESHOLD`, `LessonStatus`, `LessonFacts`, `PrereqMap`, `lockedSkills`, `isLessonLocked`, `nextLessonId`, `CourseProgress`, `courseProgress`, `CertificateInput`, `certificateEligibility`, `certificateCode`.
- `packages/core/src/curriculum/pedagogy.ts`: `BLOOM_VERBS`, `unlockedSkills`, `masteryLevel`, `MasteryState`, `applyReviewToMastery`, `SkillRecommendation`, `recommendNextSkills`, `BackwardDesignSkeleton`, `backwardDesign`.
- `packages/core/src/course-path/`: `model.ts` (`DEFAULT_LESSON_MINUTES`, `buildCourseModel`, `masteryById`, `statusOf`), `schedule.ts` (`planCourse`, `PlanEntry`, `UnmetPrerequisite`), `frontier.ts`, `graph.ts`, `lint.ts`.
- `packages/core/src/bkt.ts` for the knowledge tracing parameters.

### CRS-001 Track, course, unit, lesson

- **Parent / sub-features:** root of 10.8. Children CRS-002 (lesson types), CRS-003 (skills), CRS-005 (progress). Related LMS entries in area 20.
- **What it does:** Learning content is a four-level tree: a track groups courses, a course groups units, a unit groups lessons. Every level has an order, and the tree renders in that order without a second sort.
- **Rules and edge cases:**
  - 1. `courses.trackId` is required and cascades, so a course always belongs to a track and deleting a track deletes its courses. The delete dialog names the course count first.
  - 2. `tracks.slug` and `courses.slug` are unique where present; a duplicate slug is refused at import rather than merged by accident.
  - 3. `order` exists at every level and is an integer with no uniqueness constraint, so two siblings may share an order. Ties break by id, and a reorder writes sequential values in one transaction (`proposal`).
  - 4. A course with no units is valid and shows an empty state with the authoring actions.
  - 5. A unit with no lessons is valid and is skipped in progress math rather than counted as complete.
  - 6. Moving a lesson between units keeps its id, its `lesson_progress` row and its card links, and writes the new unit id.
  - 7. Deleting a unit cascades to its lessons and their progress rows; the confirmation states the lesson count and warns that progress is deleted.
  - 8. The tree is read whole for one course in a single query with joins, not by walking levels with N queries.
  - 9. A course carries `level` (beginner, intermediate, advanced) and `language`; both are display and filter fields and never gate content.
  - 10. A course may reference a deck through `deckId`; deleting the deck sets the reference to null through a manual update rather than cascading the course away.
- **Data:** `tracks`, `courses`, `units`, `lessons` (all exist). No new column.
- **API and events:** curriculum routes under `apps/server/src/routes/curriculum.ts` (exists) and `apps/web/src/server/handlers/curriculum/` (`[~]`). Events `course.created`, `unit.moved`, `lesson.moved`, `lesson.deleted`.
- **UI:** course page `apps/web/app/courses/page.tsx` (exists), course detail under `apps/web/app/courses/course` (exists), a tree with drag reorder and an inline add at each level.
- **Repo placement:** repo `packages/db/src/repos/curriculum.ts` (exists), core `packages/core/src/curriculum/` (exists), pages under `apps/web/app/courses` (exist), tests `packages/core/tests/curriculum.test.ts`.
- **Dependencies:** area 20 LMS entries for class use, DKC-001 for the deck link, HIS for sync of the tree.
- **Acceptance:**
  - [ ] A duplicate course slug is refused with the slug in the message.
  - [ ] Moving a lesson keeps its progress row.
  - [ ] Deleting a unit states the lesson count and removes their progress rows.
  - [ ] A course with no units shows the empty state, not an error.
  - [ ] Ties in `order` render by id and are stable across reloads.
- **Test plan:** repo tests for the move and cascade; a slug clash test; a tree query test asserting one query; UI test for the empty states.
- **Sources:** our design; the four tables and their keys were read in `packages/db/src/schema.ts`.
- **Baseline:** `[x]` all four tables exist with order, slugs and cascades.
- **Arabic and RTL:** The tree mirrors so the expand chevron sits at the reading start; course and lesson titles render in their own direction; order numbers use the learner's digits.

### CRS-002 Lesson types and what each one must contain

- **Parent / sub-features:** CRS-001. Children CRS-002.1 (type set), CRS-002.2 (objective and Bloom verb), CRS-002.3 (lesson content shape).
- **What it does:** A lesson declares its type and a measurable objective that starts with one Bloom verb. The type decides which content blocks the editor offers and how the lesson is completed.
- **Rules and edge cases:**
  - 1. `lessons.type` defaults to `concept` and accepts concept, reading, video, exercise, quiz, project, capstone. An unknown value fails validation at write time.
  - 2. `objective` is required for an LHCF lesson and optional for a legacy lesson; `bloomVerb` must be one of `BLOOM_VERBS` when present.
  - 3. A video lesson without a source is refused; an exercise lesson without cards or a quiz is refused, because completion could not be judged.
  - 4. Completion differs by type: reading and video complete on an explicit mark, exercise and quiz complete when the practice engine reports a passing score, project and capstone complete when their checklist is done (CRS-008).
  - 5. `content` holds `body` for every lesson plus optional LHCF parts: `summary`, `theory`, `workedExamples`, `keyTerms`, `resources`, `reflection`, `skills`, and `cardIds` for the exercise cards in order.
  - 6. `cardIds` order is the lesson's own order and is preserved on edit; a card id that no longer exists is reported and dropped with a count, never silently reordered.
  - 7. A capstone lesson may exist once per course (`proposal`), since two capstones make the course ambiguous.
  - 8. The reflection part, when present, is stored per learner in `lesson_progress.reflections` in order, not in the lesson itself.
  - 9. `estMinutes` is optional; when missing the course pacing uses `DEFAULT_LESSON_MINUTES` and says so (CRS-006 rule 4).
  - 10. An imported lesson with an unknown type becomes `reading` with a warning, and the import report lists it.
- **Data:** `lessons.type`, `objective`, `bloomVerb`, `content`, `estMinutes` (all exist). No new column.
- **API and events:** lesson routes (`[~]`), practice engine for exercise completion (`packages/core/src/practice/`, exists). Events `lesson.completed`, `lesson.reopened`.
- **UI:** lesson page `apps/web/app/courses/lesson` (exists), a type-aware editor, an objective field with a Bloom verb picker, and per-type completion controls.
- **Repo placement:** `packages/core/src/curriculum/pedagogy.ts` (`BLOOM_VERBS`, `isBloomVerb`, exist), `packages/core/src/curriculum/progress.ts` (`LessonStatus`, exists), page `apps/web/app/courses/lesson` (exists), tests `packages/core/tests/curriculum.test.ts`.
- **Dependencies:** CRS-001, CRS-008, CRD-008, CUR-002 validation.
- **Acceptance:**
  - [ ] An unknown type is refused with the accepted list.
  - [ ] A video lesson without a source is refused.
  - [ ] An exercise lesson with no cards and no quiz is refused.
  - [ ] A missing card id is dropped and counted.
  - [ ] Completion follows the type rule, proven per type.
- **Test plan:** validation table over the seven types; completion tests per type; an import test with an unknown type.
- **Sources:** our design; the column, the comment listing types and `BLOOM_VERBS` were read in the tree. The four-level course structure in `../research/moodle-inventory-01-assessment-release.md` is a comparison only.
- **Baseline:** `[x]` the type column, the objective and Bloom columns and the content type exist; the per-type completion rules and the capstone rule are `[~]` or `[ ]`.
- **Arabic and RTL:** Objective text is user content; the Bloom verb picker offers Arabic equivalents and stores the canonical English key, and the lesson body renders in its own direction.

### CRS-003 Skill graph, prerequisites and unlocking

- **Parent / sub-features:** CRS-001. Children CRS-003.1 (edges), CRS-003.2 (threshold), CRS-003.3 (lock states), CRS-003.4 (next lesson).
- **What it does:** Skills form a directed graph where an edge means "must be mastered before". A lesson whose skill is locked cannot be started, and the app names what unlocks it.
- **Rules and edge cases:**
  - 1. `skill_edges` holds a from and a to skill with a unique pair, so the same prerequisite cannot be declared twice.
  - 2. The graph must stay acyclic; `findPrerequisiteCycle` in the LHCF validator rejects a document whose edges form a cycle, and the same check runs on a manual edge insert.
  - 3. `PREREQ_MASTERY_THRESHOLD` is the `pKnown` value at or above which a prerequisite counts as met. The constant lives in `progress.ts` and is not duplicated in the UI.
  - 4. `lockedSkills` and `isLessonLocked` are the only functions that decide a lock; a lesson screen that computes its own lock is a defect.
  - 5. A locked lesson still opens in preview with its objective and its prerequisite list, because hiding it entirely hides the path.
  - 6. Unlocking is immediate on the review that crosses the threshold, with no nightly job.
  - 7. Removing an edge unlocks everything it was blocking on the next read, and the change is logged.
  - 8. A skill with no edges is always unlocked and is a valid starting point.
  - 9. `nextLessonId` returns the first unlocked lesson in course order that is not complete, so the "continue" button never points at a locked lesson.
  - 10. A course whose every lesson is locked and none complete is a configuration error; the screen says the course has no reachable start rather than showing a dead end.
  - 11. Skill names are unique through `skills_name_idx`, so an import cannot create two skills with one name.
- **Data:** `skills`, `skill_edges`, `mastery` (all exist). No new column.
- **API and events:** `GET /api/skills/graph`, `POST /api/skills/edges` (`new`), reads in the course page. Events `skill.edge.added`, `skill.unlocked`.
- **UI:** course page with lock icons and a prerequisite tooltip naming the skill and its current `pKnown` band, plus a skill graph view under `apps/web/app/graph` (exists) or a course-local view.
- **Repo placement:** `packages/core/src/curriculum/progress.ts` (`lockedSkills`, `isLessonLocked`, `nextLessonId`, `PREREQ_MASTERY_THRESHOLD`, exist), `packages/core/src/curriculum/pedagogy.ts` (`unlockedSkills`, exists), `packages/core/src/course-path/graph.ts` (exists), tests `curriculum-progress.test.ts` and `course-path-graph.test.ts`.
- **Dependencies:** CRS-004 mastery, CRS-001, CUR-002 cycle check.
- **Acceptance:**
  - [ ] A cycle is refused on insert with the cycle path in the message.
  - [ ] Crossing the threshold unlocks the dependent lesson on the next read.
  - [ ] A locked lesson opens in preview and names its prerequisite.
  - [ ] `nextLessonId` never returns a locked lesson.
  - [ ] Removing an edge unlocks the dependent lessons.
- **Test plan:** graph tests for cycles and removal; a threshold boundary test at exactly the constant; a UI test for the lock tooltip; a "no reachable start" test.
- **Sources:** our design; the tables and the five functions were read in the tree. Prerequisite gating in `../research/quarantine/khan-inventory-01-mastery-progress.md` (QUARANTINED, no credit) is quarantined and is not cited or used.
- **Baseline:** `[x]` the tables, the threshold constant and the lock functions exist.
- **Arabic and RTL:** The lock tooltip reads right to left; skill names keep their own direction; the graph view lays out from the reading start and does not mirror the arrow meaning.

### CRS-004 Mastery model per skill

- **Parent / sub-features:** CRS-003. Children CRS-004.1 (BKT update), CRS-004.2 (levels), CRS-004.3 (Elo for puzzles).
- **What it does:** Each skill carries an estimated probability that the learner knows it, updated by their answers, plus a coarse level label and a puzzle rating for competitive practice.
- **Rules and edge cases:**
  - 1. `mastery.pKnown` starts at 0.1 and is updated by `applyReviewToMastery` from a review result, not by a UI calculation.
  - 2. The BKT parameters are the four in `bkt.ts` (`pInit`, `pTransit`, `pGuess`, `pSlip`); a skill may override them (`proposal`), and the default set is used otherwise.
  - 3. `pKnown` is bounded to 0 to 1 and is stored with its attempts and correct counts, so a recomputation from scratch is possible.
  - 4. `masteryLevel` maps `pKnown` to attempted, familiar, proficient or mastered. The band edges are `proposal` values and are printed on the skill page, so the label is auditable.
  - 5. `attempts` and `correct` are incremented in the same transaction as the `pKnown` update; a review that updates one without the other is a defect.
  - 6. `elo` moves only on puzzle or arena answers, never on card reviews, and its starting value is 1000.
  - 7. A skill's mastery is never decreased by a lapse to below the previous level in one step; a single miss moves the probability, and the label follows the probability (`proposal` for the hysteresis).
  - 8. Mastery rows are per learner and per skill; there is no global mastery.
  - 9. A skill that a course references but no lesson teaches still gets a row when it is practised through cards with `skillId`.
  - 10. Mastery is included in the per-user export and never in a shared deck.
- **Data:** `mastery` (exists), `skills` (exists). No new column; `proposal` per-skill BKT override columns.
- **API and events:** skill routes (`new`), review path through `applyReviewToMastery` (exists). Events `skill.mastery.updated`, `skill.level.changed`.
- **UI:** skill page with the probability as a band, the attempts and correct counts, and the four level names; the course page shows the level per lesson.
- **Repo placement:** `packages/core/src/curriculum/pedagogy.ts` (`applyReviewToMastery`, `masteryLevel`, `MasteryState`, exist), `packages/core/src/bkt.ts` (exists), repo `packages/db/src/repos/curriculum.ts` (exists), tests `curriculum.test.ts`.
- **Dependencies:** CRS-003, SES-003, area 10.11 techniques that also read mastery.
- **Acceptance:**
  - [ ] A correct answer raises `pKnown` and a miss lowers it, within 0 to 1.
  - [ ] `attempts` and `correct` move in the same transaction as `pKnown`.
  - [ ] A card review never changes `elo`.
  - [ ] The band edges are printed on the skill page.
  - [ ] Recomputing from attempts and correct reproduces the stored probability within a stated tolerance (`proposal`).
- **Test plan:** unit tests over a scripted sequence of answers; a transaction test; a level boundary test; an Elo isolation test.
- **Sources:** our design; the table, the BKT parameters and the two functions were read in the tree. The mastery ladder naming follows the repo's own `MasteryLevel` comment, which names the ladder style; the numbers behind the bands are ours.
- **Baseline:** `[x]` the table, the BKT module and the update function exist.
- **Arabic and RTL:** Level names are translated; the probability band label is a word, not a raw decimal, and counts use the learner's digits.

### CRS-005 Lesson progress, time and completion

- **Parent / sub-features:** CRS-002. Children CRS-005.1 (status), CRS-005.2 (time), CRS-005.3 (attempts and reflections), CRS-005.4 (course progress).
- **What it does:** Each lesson tracks whether it is in progress or complete, the time spent, the exercises attempted and correct, and the learner's reflections. The course shows progress as completed lessons over total.
- **Rules and edge cases:**
  - 1. `lesson_progress.status` is in progress or completed, one row per lesson through `lesson_progress_lesson_idx`.
  - 2. `lessons.completedAt` is kept in sync with the progress row for older readers (quests and achievements); the two must be written in one transaction.
  - 3. Time is `timeSpentSec` accumulated on the progress row, and the timer pauses when the lesson tab is hidden.
  - 4. `attempts` counts every exercise answer and `correct` counts fully correct ones; a partial score counts as an attempt and not as correct.
  - 5. `courseProgress` counts completed lessons over lessons that have a type that can complete; a video lesson without a source cannot complete and is excluded with a stated count.
  - 6. Reopening a completed lesson keeps the completion and adds time; it does not reset `completedAt`.
  - 7. An exercise score lives in `attempts` and `correct`, never in `reflections`; the reflection list holds text only and is never used to judge completion.
  - 8. `reflections` is an ordered string array appended per submission, capped at 20 entries (`proposal`), oldest dropped with a count.
  - 9. Progress is per learner; a shared course keeps one progress row per account.
  - 10. Course progress never includes units with zero lessons, and a course with zero completable lessons reports 0 of 0 with a message instead of a percentage.
  - 11. Progress rows are exported with the workspace and never with a course export.
- **Data:** `lesson_progress`, `lessons.completedAt` (both exist). No new column.
- **API and events:** lesson progress routes (`[~]`), events `lesson.progress.updated`, `course.progress.changed`.
- **UI:** course page progress bar with the counts, lesson footer with time and attempts, a reflection box with its history.
- **Repo placement:** `packages/core/src/curriculum/progress.ts` (`courseProgress`, `LessonFacts`, `CourseProgress`, exist), repo `packages/db/src/repos/curriculum.ts`, page `apps/web/app/courses/course` (exists), tests `curriculum-progress.test.ts`.
- **Dependencies:** CRS-001, CRS-002, SES-008 for the time rule, HIS sync.
- **Acceptance:**
  - [ ] A completed lesson keeps its `completedAt` after reopening.
  - [ ] Time stops accumulating while the tab is hidden.
  - [ ] A partial exercise score increments attempts and not correct.
  - [ ] A course with zero completable lessons reports 0 of 0, not 100 percent.
  - [ ] Reflections stop at the cap and report the drop.
- **Test plan:** unit tests for `courseProgress` over fixtures with uncompletable lessons; a hidden-tab time test; a reflection cap test.
- **Sources:** our design; the table and the two functions were read in the tree.
- **Baseline:** `[x]` the table, the sync comment and `courseProgress` exist; the cap and the 0 of 0 state are `[ ]`.
- **Arabic and RTL:** Progress text uses translated counts and the learner's digits; the bar fills from the reading start so it reads as progress in RTL too.

### CRS-006 Course pacing and the study plan for a course

- **Parent / sub-features:** CRS-001. Children CRS-006.1 (model), CRS-006.2 (plan), CRS-006.3 (unmet prerequisites).
- **What it does:** Given a course, a start date and a weekly capacity, the app produces a lesson-by-lesson plan with dates, and reports the prerequisites that block the order it would prefer.
- **Rules and edge cases:**
  - 1. `buildCourseModel` turns the course tree into a model of lessons with their skills, minutes and prerequisites; it is the only place that reads the tree for planning.
  - 2. `planCourse` distributes lessons across study days up to the weekly capacity and returns entries with dates plus a list of unmet prerequisites.
  - 3. A lesson whose prerequisite is unmet is not scheduled before it can start; the plan lists it under unmet instead of pretending it can be done.
  - 4. A lesson without `estMinutes` uses `DEFAULT_LESSON_MINUTES` and the plan states how many lessons were estimated that way.
  - 5. The plan respects the learner's study days and rest days, and a rest day never receives a lesson.
  - 6. Completing a lesson updates the plan on the next read; the plan is recomputed, never patched in place.
  - 7. A course that cannot fit its lessons in the horizon returns a plan that ends late and says the finish date moved, rather than dropping lessons.
  - 8. The plan is deterministic for fixed inputs, so a reload does not reshuffle the learner's week.
  - 9. Course pacing and exam prep are separate plans; when both exist for one course the exam prep plan wins for review time and the course plan covers new lessons (XPR-002 rule 10).
  - 10. A capstone lesson is placed last by the model, whatever its `order` value.
- **Data:** no new table. Reads `courses`, `units`, `lessons`, `skill_edges`, `mastery`, `study_plans` (exists) for capacity.
- **API and events:** `GET /api/courses/:id/plan` (`new`), or the existing study-plan handler `apps/web/src/server/handlers/study-plan/route.ts` (`[~]`). Events `course.plan.generated`.
- **UI:** course plan view with a date per lesson, the capacity field, the estimated-lesson count and the unmet list.
- **Repo placement:** `packages/core/src/course-path/model.ts` (`buildCourseModel`, `DEFAULT_LESSON_MINUTES`, `masteryById`, `statusOf`, exist), `schedule.ts` (`planCourse`, `PlanResult`, `UnmetPrerequisite`, exist), `frontier.ts` and `lint.ts` (exist), tests `course-path-schedule.test.ts`, `course-path-frontier.test.ts`, `course-path-lint.test.ts`.
- **Dependencies:** CRS-003, CRS-005, XPR-002, area 19 planning.
- **Acceptance:**
  - [ ] A blocked lesson appears under unmet and not on a date.
  - [ ] Lessons without minutes are counted and the count is shown.
  - [ ] A rest day receives no lesson.
  - [ ] The plan is identical across two calls with the same input.
  - [ ] The capstone is last regardless of its order value.
- **Test plan:** schedule tests over three fixtures (fits, overflows, blocked); a determinism test; a capstone placement test.
- **Sources:** our design; the model and schedule modules and their tests were read in the tree.
- **Baseline:** `[x]` `buildCourseModel`, `planCourse` and their tests exist; the API route and the UI are `[ ]`.
- **Arabic and RTL:** Dates use the learner's calendar; the plan table mirrors and the date column stays at the reading start; capacity numbers use the learner's digits.

### CRS-007 Certificates

- **Parent / sub-features:** CRS-005. Children CRS-007.1 (eligibility), CRS-007.2 (code), CRS-007.3 (snapshot).
- **What it does:** A course can issue a certificate once the learner meets its stated rules. The certificate carries a short checkable code and a snapshot of what was achieved at issue time.
- **Rules and edge cases:**
  - 1. `certificateEligibility` decides eligibility from the course rules and the learner's progress; the UI never computes eligibility itself.
  - 2. A course defines its rules in the LHCF document (`certificateRulesSchema`), for example a completion share and a minimum exam score.
  - 3. One certificate per course through `certificates_course_idx`; re-issuing keeps the original code, so a printed certificate stays valid.
  - 4. `certificateCode` produces a short human-checkable code and `certificates_code_idx` keeps it unique.
  - 5. `snapshot` records the facts at issue time (title, hours, exam score) and is never updated afterwards; a later progress change does not rewrite an issued certificate.
  - 6. A failed final exam blocks issue even when lesson completion is at 100 percent (XPR-007 rule 8).
  - 7. A certificate is not a credential from any external body and the document says so in one line; the wording is fixed, not per-course (`proposal`).
  - 8. The certificate page is printable and works offline once issued.
  - 9. Deleting a course deletes its certificate through the cascade, and the confirmation says so.
  - 10. A certificate is included in the per-user export and excluded from a course export.
- **Data:** `certificates` (exists), `courses.spec` rules (exists). No new column.
- **API and events:** `GET /api/courses/:id/certificate`, `POST /api/courses/:id/certificate/issue` (`new`). Events `certificate.issued`, `certificate.blocked`.
- **UI:** certificate page under `apps/web/app/courses/certificate` (exists), an eligibility panel listing each rule and whether it is met, and a print stylesheet.
- **Repo placement:** `packages/core/src/curriculum/progress.ts` (`certificateEligibility`, `certificateCode`, exist), `packages/core/src/curriculum/lhcf/schema.ts` (`certificateRulesSchema`, exists), page `apps/web/app/courses/certificate` (exists), tests `curriculum-progress.test.ts`.
- **Dependencies:** CRS-005, XPR-007, area 15 export.
- **Acceptance:**
  - [ ] Re-issuing keeps the code.
  - [ ] A failed exam blocks issue at 100 percent completion.
  - [ ] The snapshot does not change after a later progress edit.
  - [ ] Two certificates cannot be issued for one course.
  - [ ] The disclaimer line appears on every certificate.
- **Test plan:** eligibility table tests; a re-issue test; a snapshot immutability test; a uniqueness test on the code.
- **Sources:** our design; the table, the indexes and the two functions were read in the tree.
- **Baseline:** `[x]` the table, the indexes, the eligibility function and the code function exist.
- **Arabic and RTL:** The certificate renders in the course language with the learner's name in its own direction; the code stays left to right as an identifier, and the date uses the learner's calendar.

### CRS-008 Project stages with checklists

- **Parent / sub-features:** CRS-002. Children CRS-008.1 (stage row), CRS-008.2 (checklist), CRS-008.3 (completion).
- **What it does:** A course can carry a multi-stage project. Each stage has a title, a description and a checklist, and the project completes when every stage's checklist is ticked.
- **Rules and edge cases:**
  - 1. `course_project_stages` stores one row per stage with `projectSlug`, `projectTitle`, `stageSlug`, title, description, `checklist` and `checked` arrays that must be the same length.
  - 2. The unique index on course, project and stage prevents a duplicate stage row on re-import.
  - 3. A `checked` array shorter or longer than `checklist` fails validation; the two are written together.
  - 4. `order` sequences stages within a project; a stage may not be marked complete before the earlier stages are complete, and the UI disables the tick with the reason (`proposal`).
  - 5. `completedAt` is set when every item is checked and cleared when any item is unchecked, because a half-ticked stage is not complete.
  - 6. A stage with an empty checklist is valid but completes only on an explicit mark, and the UI labels that.
  - 7. The project's completion is derived from its stages, not stored separately.
  - 8. A project stage never writes to `lesson_progress`; it is its own record, and a course's project lesson reads it for its own completion (CRS-002 rule 4).
  - 9. Stage rows are exported with the course and imported with it, keyed by the three slugs.
  - 10. Re-importing a course keeps the learner's `checked` values and only updates titles and descriptions.
- **Data:** `course_project_stages` (exists). No new column.
- **API and events:** `PATCH /api/courses/:id/project/:projectSlug/:stageSlug` (`new`), events `project.stage.completed`, `project.completed`.
- **UI:** project view with stages as a vertical stepper, checklists, and a progress ring per stage.
- **Repo placement:** repo `packages/db/src/repos/curriculum.ts` (exists), core helpers in `packages/core/src/curriculum/progress.ts` (`new`), page under `apps/web/app/courses/course` (exists), tests (`new`).
- **Dependencies:** CRS-002, CUR-006 import merge, HIS sync.
- **Acceptance:**
  - [ ] A `checked` array of a different length than `checklist` is refused.
  - [ ] Unticking one item clears `completedAt`.
  - [ ] Re-import keeps checked values and updates titles.
  - [ ] A duplicate stage row is refused by the index.
  - [ ] A later stage cannot complete before an earlier one.
- **Test plan:** validation tests for the array lengths; a re-import test; a stage order test; UI test for the disabled tick.
- **Sources:** our design; the table, its indexes and the two arrays were read in the tree.
- **Baseline:** `[x]` the table exists with both arrays and the unique key; the order rule and the derived project completion are `[ ]`.
- **Arabic and RTL:** The stepper runs top to bottom and its connector sits on the reading side; checklist text is user content and keeps its own direction.

### CRS-009 What to study next

- **Parent / sub-features:** CRS-003. Children CRS-009.1 (recommendation), CRS-009.2 (unlock impact), CRS-009.3 (display rules).
- **What it does:** The app recommends the next few skills to work on, ordered by weakness and by how much each one unlocks, and explains the recommendation in one line.
- **Rules and edge cases:**
  - 1. `recommendNextSkills` returns `SkillRecommendation` items with the skill, its `pKnown` and the number of skills it directly unlocks.
  - 2. Ordering is by lowest `pKnown` first, then by highest unlock count, then by skill id, so the list is stable.
  - 3. A skill that is locked by an unmet prerequisite is not recommended; the prerequisite is recommended instead.
  - 4. The list length defaults to 3 and is capped at 10 (`proposal`).
  - 5. Each item carries a one-line reason built from its own numbers, never a generic phrase.
  - 6. Recommendations are derived on read and never stored, so they cannot go stale.
  - 7. A skill with fewer than 5 attempts is labelled "not enough data" rather than ranked as weakest (`proposal`).
  - 8. The recommendation ignores skills from archived courses.
  - 9. Recommendations never cross tracks unless the learner asks for a cross-track view.
  - 10. The list is the same in the course page, the Today page and the CLI, because all three call the same function.
- **Data:** no new table. Reads `skills`, `skill_edges`, `mastery`, `courses`.
- **API and events:** `GET /api/skills/recommendations` (`new`), CLI command (`[~]`: check `apps/cli/src/commands/learning-path.ts`). No events.
- **UI:** a "next up" panel on the course page and on Today, with the reason line and a start action per item.
- **Repo placement:** `packages/core/src/curriculum/pedagogy.ts` (`recommendNextSkills`, `SkillRecommendation`, exist), CLI `apps/cli/src/commands/learning-path.ts` (exists), page `apps/web/app/page.tsx` (Today, exists), tests (`new`).
- **Dependencies:** CRS-003, CRS-004, LRN-005 weakness.
- **Acceptance:**
  - [ ] A locked skill is never recommended while its prerequisite is unmet.
  - [ ] Ties break by unlock count and then by id.
  - [ ] A skill with fewer than 5 attempts is labelled, not ranked.
  - [ ] Archived courses contribute nothing.
  - [ ] The web page and the CLI return the same list for the same data.
- **Test plan:** unit tests over a fixture graph with ties and locks; a small-sample test; a parity test between the CLI and the page.
- **Sources:** our design; the function and its type were read in the tree.
- **Baseline:** `[~]` `recommendNextSkills` exists; the display rules, the small-sample label and the parity test are `[ ]`.
- **Arabic and RTL:** Skill names keep their own direction in the reason line; the panel mirrors and the rank numbers use the learner's digits.
