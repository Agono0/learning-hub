# 20.34 Safe course refactors

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/refactor.ts` (586 lines, header, types, `applyRefactor` and `describeRefactor` read): `previewRefactor(course, op)` at line 479 never changes its input and returns ok, errors, warnings, rewritten count, the proposed course, the diff, validation and a `token` bound to that exact course and operation; `applyRefactor(course, op, token)` at line 548 refuses with stale-token when the course or operation changed since the preview, and with invalid when the preview is not ok, and returns the new course only if it still passes `validateLhcf`; eleven operations (rename-skill, rename-lesson, rename-module, move-lesson, reorder-lessons, reorder-modules, split-lesson, merge-lessons, move-exercise, stamp-exercise-ids, remove-skill with an optional detach); `describeRefactor` at line 561 gives one line per operation; `opToken` at line 87 uses a content hash. Names are never merged silently, and a rename onto an existing slug is refused.

### LMS-289 Preview first, apply with a token

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** A refactor is previewed and applied only with the token from that preview.
- **Rules and edge cases:**
  - 1. 1. `previewRefactor` returns the proposed course, errors, warnings, the diff and a token.
  - 2. 2. The preview never changes the input course.
  - 3. 3. `applyRefactor` needs the token and refuses with stale-token when the course or the operation changed.
  - 4. 4. A stale-token refusal says to preview again.
  - 5. 5. An operation that is not ok refuses with invalid and lists the errors.
  - 6. 6. The result is returned only if it still passes validation.
  - 7. 7. The preview shows the diff using the course diff in LMS-235 to LMS-240.
  - 8. 8. A test previews, edits the course, applies with the old token, and asserts stale-token and an unchanged course.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a preview panel with an apply button.
- **Repo placement:** `packages/core/src/curriculum/authoring/refactor.ts:479` and `:548`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] A stale token is refused.
  - [ ] The input is never changed.
- **Test plan:** a stale-token test; a no-mutation test; an invalid test.
- **Sources:** `packages/core/src/curriculum/authoring/refactor.ts:1` to `:10` and `:548`.
- **Baseline:** `[x]` exists, UI `[unverified]`.
- **Arabic and RTL:** The panel mirrors.

### LMS-290 The eleven operations

- **Parent / sub-features:** LMS-289.
- **What it does:** A refactor is one of eleven named operations, each with a one line description.
- **Rules and edge cases:**
  - 1. 1. Renames: skill, lesson and module.
  - 2. 2. Moves: a lesson to another module, with an optional index, and an exercise to another lesson.
  - 3. 3. Reorders: lessons inside a module and modules.
  - 4. 4. Split a lesson into two, and merge one lesson into another.
  - 5. 5. Stamp exercise ids, for one lesson or the whole course.
  - 6. 6. Remove a skill, with an optional detach.
  - 7. 7. `describeRefactor` gives a one line text for a button or a log.
  - 8. 8. A test builds one operation of each type and asserts the description text.
- **Data:** none.
- **API and events:** none. Events: `course.refactor.applied` (`new`).
- **UI:** an operations menu.
- **Repo placement:** `packages/core/src/curriculum/authoring/refactor.ts:20`.
- **Dependencies:** LMS-289.
- **Acceptance:**
  - [ ] Eleven operations exist.
  - [ ] Each has a description.
- **Test plan:** an eleven-operation test; a description test; a menu test.
- **Sources:** `packages/core/src/curriculum/authoring/refactor.ts:20` to `:41` and `:561`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Descriptions are English in code, Arabic descriptions are a gap.

### LMS-291 Renames never merge by accident

- **Parent / sub-features:** LMS-289.
- **What it does:** A rename onto an existing name is refused and every reference is rewritten.
- **Rules and edge cases:**
  - 1. 1. A new slug must be a valid slug: lowercase words joined by dashes.
  - 2. 2. A rename onto an existing slug is refused with an error.
  - 3. 3. A skill rename rewrites requires lists, lesson skills, project skills and exercise skill names.
  - 4. 4. The preview shows the count of references rewritten.
  - 5. 5. A lesson rename keeps learner progress mapping, which is by lesson slug, so progress for the old slug is lost and the preview warns, `proposal`.
  - 6. 6. A module rename does not change lessons.
  - 7. 7. The same rename twice is refused the second time since the old name is gone.
  - 8. 8. A test renames a skill used in three places and asserts three rewrites, and a rename onto an existing slug is refused.
- **Data:** none.
- **API and events:** none.
- **UI:** a rewritten count line.
- **Repo placement:** `packages/core/src/curriculum/authoring/refactor.ts:80`.
- **Dependencies:** LMS-289, LMS-279.
- **Acceptance:**
  - [ ] A collision is refused.
  - [ ] References are rewritten.
- **Test plan:** a collision test; a three-place test; a progress-warning test.
- **Sources:** `packages/core/src/curriculum/authoring/refactor.ts:76` to `:85`.
- **Baseline:** `[x]` exists, progress warning `[unverified]`.
- **Arabic and RTL:** New slugs are Latin by the slug rule, which is a limit for Arabic course names, a finding.

### LMS-292 Splitting and merging lessons

- **Parent / sub-features:** LMS-289.
- **What it does:** A split or merge lists what moved and what was lost.
- **Rules and edge cases:**
  - 1. 1. A split takes theory sections from an index and exercises from an index into a new lesson with a new slug, title and objective.
  - 2. 2. The preview lists what moves.
  - 3. 3. A merge moves everything from the absorbed lesson into the kept one.
  - 4. 4. A field the merge cannot keep is listed as a warning, for example a second objective or an unset minutes value.
  - 5. 5. Both operations change which lesson slugs exist, so progress impact is listed as in LMS-279.
  - 6. 6. A split never leaves an empty lesson, `[unverified]`.
  - 7. 7. A merge never leaves a lesson that points to a missing one.
  - 8. 8. A test splits a lesson at theory 2 and exercises 3 and asserts the counts on both sides.
- **Data:** none.
- **API and events:** none.
- **UI:** a move list in the preview.
- **Repo placement:** `packages/core/src/curriculum/authoring/refactor.ts:27`.
- **Dependencies:** LMS-289, LMS-279.
- **Acceptance:**
  - [ ] What moves is listed.
  - [ ] Lost fields are warned.
- **Test plan:** a split test; a merge test; a warning test.
- **Sources:** `packages/core/src/curriculum/authoring/refactor.ts:27` to `:35`.
- **Baseline:** `[x]` the types exist, details `[unverified]`.
- **Arabic and RTL:** Lesson text keeps its direction.

### LMS-293 Removing a skill

- **Parent / sub-features:** LMS-289.
- **What it does:** Removing a skill is refused while it is used, unless the author chooses to detach it.
- **Rules and edge cases:**
  - 1. 1. A skill used by lessons, projects or other skills is listed with its uses.
  - 2. 2. Without detach the removal is refused with that list.
  - 3. 3. With detach the uses are removed and counted.
  - 4. 4. A dangling reference after the removal is checked by `newDanglingRefs`.
  - 5. 5. A removal never revives as a placeholder through validation.
  - 6. 6. The preview shows how many lessons lose a skill link.
  - 7. 7. A removal is logged per LMS-167.
  - 8. 8. A test removes a used skill with and without detach and asserts the refusal and the counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a removal dialog with a detach option.
- **Repo placement:** `packages/core/src/curriculum/authoring/refactor.ts:36`.
- **Dependencies:** LMS-289, LMS-265.
- **Acceptance:**
  - [ ] Use blocks removal.
  - [ ] Detach is explicit.
- **Test plan:** a refusal test; a detach test; a no-placeholder test.
- **Sources:** `packages/core/src/curriculum/authoring/refactor.ts:36` and `:11`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The dialog mirrors.

### LMS-294 The token binds course and operation

- **Parent / sub-features:** LMS-289.
- **What it does:** A token proves the preview matches the course and operation now.
- **Rules and edge cases:**
  - 1. 1. `opToken` hashes the course content and the operation.
  - 2. 2. A change to any field of the course changes the token.
  - 3. 3. A change to the operation changes the token.
  - 4. 4. The same course and operation give the same token.
  - 5. 5. The token is not a secret and is not a signature.
  - 6. 6. A token from another course is refused.
  - 7. 7. The hash helper is the one in keyed, `contentHash`.
  - 8. 8. A test asserts a token differs after one character change in a lesson title.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/refactor.ts:87`.
- **Dependencies:** LMS-289.
- **Acceptance:**
  - [ ] Any change invalidates the token.
  - [ ] The same input gives the same token.
- **Test plan:** a one-char test; a same-input test; a cross-course test.
- **Sources:** `packages/core/src/curriculum/authoring/refactor.ts:87`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.
