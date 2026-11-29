# 20.25 Comparing two course versions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/diff.ts` (480 lines): `ChangeKind` added, removed, changed, moved, reordered (line 17); `EntityKind` course, skill, module, lesson, project, stage, exercise, exam (line 18); `Change` (line 21) with kind, entity, key, path, label, optional field, before, after and detail; `CourseDiff` (line 38) with changes, counts, byEntity and identical; `fieldChanges` line 54, `sharedOrderDiffers` line 86, `diffCourses` line 183, `summarizeDiff` line 410. The diff reads two course documents and writes no data.

### LMS-235 A diff of two versions is pure and read only

- **Parent / sub-features:** LMS-167 area 20.
- **What it does:** `diffCourses` compares two documents and changes neither.
- **Rules and edge cases:**
  - 1. 1. The function takes an old and a new course and returns a `CourseDiff`.
  - 2. 2. Neither input is changed, and the result holds no live reference to them, `[unverified]`.
  - 3. 3. Equal documents return `identical` true and an empty list.
  - 4. 4. The same inputs always give the same output.
  - 5. 5. The function does no I/O.
  - 6. 6. A very large course still returns, with a bound on time `proposal` 2 seconds.
  - 7. 7. Changed keys of the course shape not listed in the skip set are compared by field.
  - 8. 8. A test freezes both inputs and asserts no throw and identical true for equal documents.
- **Data:** none.
- **API and events:** none.
- **UI:** a compare action in the editor.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts:183`.
- **Dependencies:** LMS-167.
- **Acceptance:**
  - [ ] Equal documents are identical.
  - [ ] Inputs are not changed.
- **Test plan:** a frozen-input test; an identical test; a determinism test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:183`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable, structural.

### LMS-236 The five kinds of change

- **Parent / sub-features:** LMS-235.
- **What it does:** Every change is one of added, removed, changed, moved or reordered.
- **Rules and edge cases:**
  - 1. 1. A new entity key in the new document is added.
  - 2. 2. A key only in the old document is removed.
  - 3. 3. A field value difference on one key is changed, with the dotted field path.
  - 4. 4. A key that kept its identity but changed parent is moved, with detail naming from and to.
  - 5. 5. A shared set of keys in a different order is reordered, via `sharedOrderDiffers`.
  - 6. 6. Order is checked only among shared keys, so an addition alone is not a reorder.
  - 7. 7. A change has a key, a path and a label for people.
  - 8. 8. A test builds one of each kind and asserts the five kinds and the counts.
- **Data:** none.
- **API and events:** none.
- **UI:** grouped change lists.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts:86`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Five kinds are produced.
  - [ ] An addition is not a reorder.
- **Test plan:** a five-kind test; a shared-order test; a move-detail test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:17` and `:86`.
- **Baseline:** `[x]` exists, detail wording `[unverified]`.
- **Arabic and RTL:** Labels keep their own language.

### LMS-237 What is compared and what is skipped

- **Parent / sub-features:** LMS-235.
- **What it does:** The course-level compare skips the collections that are compared on their own.
- **Rules and edge cases:**
  - 1. 1. The set `COURSE_SKIP` holds modules, skills, projects and finalExam, so they are not compared as fields of the course.
  - 2. 2. Those collections are compared as entities of their own kind.
  - 3. 3. A change in a skipped collection still shows up under its own entity.
  - 4. 4. A field not in the skip set is compared by value.
  - 5. 5. Unknown fields are compared like known ones, so new fields are not missed.
  - 6. 6. A field present in only one document is changed with before or after unset.
  - 7. 7. Whitespace-only text changes are shown, not hidden, `proposal`.
  - 8. 8. A test changes a lesson title and asserts one changed under lesson and none under course.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts:44`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] A skipped collection is compared by entity.
  - [ ] An unset field shows as unset.
- **Test plan:** a lesson-title test; an unknown-field test; a one-sided test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:183`.
- **Baseline:** `[x]` the skip set exists at about line 44, behaviours `[unverified]`.
- **Arabic and RTL:** Not applicable.

### LMS-238 Counts and entities

- **Parent / sub-features:** LMS-235.
- **What it does:** A summary shows counts per kind and per entity.
- **Rules and edge cases:**
  - 1. 1. `summarizeDiff` counts each kind and each entity.
  - 2. 2. The kind counts add up to the number of changes.
  - 3. 3. An empty list gives all zero counts and identical true.
  - 4. 4. The entity map holds only entities with a change.
  - 5. 5. The summary is shown before the list.
  - 6. 6. A learner who is enrolled sees the summary of what changed in their edition, LMS-163 rules apply.
  - 7. 7. A count is exact, not rounded.
  - 8. 8. A test sums the counts and asserts equality with the list length.
- **Data:** none.
- **API and events:** none.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts:410`.
- **Dependencies:** LMS-235, LMS-163.
- **Acceptance:**
  - [ ] Counts add up.
  - [ ] Empty gives zero.
- **Test plan:** a sum test; an empty test; an entity-map test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:410`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Counts use the user's numerals.

### LMS-239 Comparing a learner's edition with the latest

- **Parent / sub-features:** LMS-235.
- **What it does:** A learner can see what changed between the edition they hold and the current one.
- **Rules and edge cases:**
  - 1. 1. The two documents are the held edition and the latest.
  - 2. 2. The diff is computed on the device.
  - 3. 3. No change means a plain message that the course is the same.
  - 4. 4. A removed lesson the learner already finished is shown with a note that progress is kept, LMS-178 rules.
  - 5. 5. The learner may stay on their edition, per LMS-163.
  - 6. 6. The comparison never starts an update.
  - 7. 7. A large diff is shown in pages of 50 changes, `proposal`.
  - 8. 8. A test compares two editions with a removed finished lesson and asserts the note.
- **Data:** none new.
- **API and events:** none.
- **UI:** a what changed page.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts`, `apps/web/src/features/courses/what-changed.tsx` (`new`).
- **Dependencies:** LMS-235, LMS-163, LMS-178.
- **Acceptance:**
  - [ ] Same editions show a plain message.
  - [ ] A removed finished lesson is noted.
- **Test plan:** a same-edition test; a removed-lesson test; a paging test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:183`.
- **Baseline:** `[ ]` no learner-facing page found.
- **Arabic and RTL:** The page mirrors and keeps entity names in the document language.

### LMS-240 Diff bounds and safety

- **Parent / sub-features:** LMS-235.
- **What it does:** A hostile or huge document cannot hang the compare.
- **Rules and edge cases:**
  - 1. 1. Documents come through the import checks and are bounded before the diff.
  - 2. 2. The diff does not run on unvalidated input.
  - 3. 3. A value shown in a change is clipped to 60 characters, as the `show` helper does.
  - 4. 4. Clipping never changes the stored data.
  - 5. 5. Document text is data and is never run.
  - 6. 6. A document with 10000 exercises is compared within the time bound.
  - 7. 7. A failure returns a message, not a crash.
  - 8. 8. A test feeds 10000 exercises and asserts completion and a bounded output.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/diff.ts`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Output values are clipped.
  - [ ] A huge document completes.
- **Test plan:** a clip test; a 10000-exercise test; a failure test.
- **Sources:** `packages/core/src/curriculum/authoring/diff.ts:425`.
- **Baseline:** `[~]` the clip exists, the time bound is a proposal.
- **Arabic and RTL:** Not applicable.
