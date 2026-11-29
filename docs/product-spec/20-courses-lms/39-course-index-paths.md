# 20.39 Course index and path notation

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/course-index.ts` (header, types and export list read): a flat, path-addressed view of a validated LHCF course; every authoring check walks this index instead of re-implementing nested loops, so the paths in findings, diffs and refactors always use the same notation as `validateLhcf`; an indexed exercise holds the exercise, its position inside its lesson or the final exam, its path, its home (a lesson with module and lesson indexes, or the final exam), and the lesson and module slugs or null for final exam exercises; an indexed lesson holds the lesson, module, indexes and path; `indexCourse`, `cloneCourse` and `exercisesOfLesson`.

### LMS-319 One flat index for every check

- **Parent / sub-features:** LMS-253 area 20.
- **What it does:** All authoring checks read one index and not their own loops.
- **Rules and edge cases:**
  - 1. 1. `indexCourse` builds the index from a validated course.
  - 2. 2. Checks, diffs and refactors use it.
  - 3. 3. Paths use the notation of course validation.
  - 4. 4. The index is built once per analysis.
  - 5. 5. It never changes the course.
  - 6. 6. It lists lessons and exercises in course order.
  - 7. 7. Final exam exercises are included with a null lesson and module.
  - 8. 8. A test indexes a two-module course with a final exam and asserts counts and homes.
- **Data:** none stored.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/course-index.ts:46`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] One index is used.
  - [ ] The course is unchanged.
- **Test plan:** a count test; a home test; a no-mutation test.
- **Sources:** `packages/core/src/curriculum/authoring/course-index.ts:1` to `:6` and `:46`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### LMS-320 Exercise homes

- **Parent / sub-features:** LMS-319.
- **What it does:** An exercise lives in a lesson or in the final exam and says which.
- **Rules and edge cases:**
  - 1. 1. A lesson home has module and lesson indexes.
  - 2. 2. A final exam home has no indexes.
  - 3. 3. Each exercise has its position inside its home.
  - 4. 4. Each has a path in the shared notation.
  - 5. 5. A final exam exercise has a null lesson slug and module slug.
  - 6. 6. Findings use the home to word their location.
  - 7. 7. Moving an exercise changes its home, per LMS-289.
  - 8. 8. A test asserts final exam exercises have null slugs and lesson ones have both.
- **Data:** none.
- **API and events:** none.
- **UI:** a location label.
- **Repo placement:** `packages/core/src/curriculum/authoring/course-index.ts:10` and `:13`.
- **Dependencies:** LMS-319.
- **Acceptance:**
  - [ ] Homes are exact.
  - [ ] Final exam items have null slugs.
- **Test plan:** a home test; a null test; a path test.
- **Sources:** `packages/core/src/curriculum/authoring/course-index.ts:9` to `:24`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The label mirrors.

### LMS-321 Cloning a course safely

- **Parent / sub-features:** LMS-319.
- **What it does:** A refactor or analysis works on a clone and not on the learner's course.
- **Rules and edge cases:**
  - 1. 1. `cloneCourse` makes a deep copy of any value.
  - 2. 2. A change to the clone does not change the original.
  - 3. 3. Refactor previews use a clone.
  - 4. 4. The clone has the same keys and values.
  - 5. 5. Functions are not expected in a course.
  - 6. 6. A very large course clones within 1 second, `proposal`.
  - 7. 7. Cloning is local.
  - 8. 8. A test clones, edits the clone and asserts the original is unchanged.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/course-index.ts:113`.
- **Dependencies:** LMS-319, LMS-289.
- **Acceptance:**
  - [ ] The original is untouched.
  - [ ] The copy is equal.
- **Test plan:** an isolation test; an equality test; a size test.
- **Sources:** `packages/core/src/curriculum/authoring/course-index.ts:113`.
- **Baseline:** `[x]` exists, the time bound is a proposal.
- **Arabic and RTL:** Not applicable.

### LMS-322 Lessons of a lesson slug

- **Parent / sub-features:** LMS-319.
- **What it does:** Exercises of one lesson are read by its slug.
- **Rules and edge cases:**
  - 1. 1. `exercisesOfLesson(index, slug)` returns the lesson's exercises in order.
  - 2. 2. An unknown slug gives an empty list.
  - 3. 3. Slugs are unique, so one lesson matches.
  - 4. 4. The result carries path and home.
  - 5. 5. The final exam is not a lesson slug.
  - 6. 6. The list is a read only view.
  - 7. 7. It is used by alignment and lint.
  - 8. 8. A test asks for a lesson with 3 exercises and an unknown slug and asserts 3 and 0.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/course-index.ts:118`.
- **Dependencies:** LMS-319.
- **Acceptance:**
  - [ ] Unknown gives empty.
  - [ ] Order is kept.
- **Test plan:** a three test; an unknown test; an order test.
- **Sources:** `packages/core/src/curriculum/authoring/course-index.ts:118`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### LMS-323 Same paths everywhere

- **Parent / sub-features:** LMS-319.
- **What it does:** A path in a finding, a diff and a fix reads the same and points to the same place.
- **Rules and edge cases:**
  - 1. 1. Findings use index paths.
  - 2. 2. Diffs use keyed paths, per LMS-313.
  - 3. 3. Fixes from import repair use paths, per LMS-301.
  - 4. 4. All three notations match the validator's.
  - 5. 5. A path in the UI is a link that opens the place.
  - 6. 6. A path to a removed place shows as gone.
  - 7. 7. Paths are text and need no translation.
  - 8. 8. A test takes a finding path, opens it in the editor model and asserts the same exercise.
- **Data:** none.
- **API and events:** none.
- **UI:** a path link.
- **Repo placement:** `packages/core/src/curriculum/authoring/course-index.ts:1`.
- **Dependencies:** LMS-319, LMS-313, LMS-301.
- **Acceptance:**
  - [ ] Notations match.
  - [ ] Links open the place.
- **Test plan:** a same-place test; a removed test; a notation test.
- **Sources:** `packages/core/src/curriculum/authoring/course-index.ts:1` to `:6`.
- **Baseline:** `[x]` stated, the link `[ ]`.
- **Arabic and RTL:** Paths stay left to right inside Arabic text.

### LMS-324 Lesson index fields

- **Parent / sub-features:** LMS-319.
- **What it does:** An indexed lesson carries its module, indexes and path.
- **Rules and edge cases:**
  - 1. 1. It holds the lesson and its module.
  - 2. 2. It holds the module index and the lesson index.
  - 3. 3. It holds the path.
  - 4. 4. Lessons are listed in module order and then lesson order.
  - 5. 5. A module with no lessons adds none.
  - 6. 6. Lesson slugs are unique per course.
  - 7. 7. The list is used for progress mapping.
  - 8. 8. A test indexes three modules with 2, 0 and 3 lessons and asserts 5 lessons in order.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/course-index.ts:25`.
- **Dependencies:** LMS-319.
- **Acceptance:**
  - [ ] Order is exact.
  - [ ] An empty module adds none.
- **Test plan:** an order test; an empty test; a unique-slug test.
- **Sources:** `packages/core/src/curriculum/authoring/course-index.ts:25` to `:45`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.
