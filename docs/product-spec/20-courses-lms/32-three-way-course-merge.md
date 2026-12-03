# 20.32 Three-way course merge

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/merge.ts` (836 lines, header and types and `applyResolutions` read): `mergeCourses(base, ours, theirs)` at line 462 applies a change only when both sides agree or only one side touched it; conflict kinds field, add-add, delete-modify, move, order (line 33); a conflict holds id, kind, path, label, message, base, ours, theirs and patches for each side; the merged document keeps OUR value at a conflict and `status` stays conflicts until every conflict has an explicit choice; `MergeResult` carries `dangling`, `progressImpact`, `autoMerged` and `validation`; `Choice` is ours or theirs (line 82); `applyResolutions` at line 799 reports unresolved ids, failed patches, dangling references and progress impact, and validates only when done; `lessonProgressImpact` at line 441; `parseMerged` at line 833. Exercises without an id are matched by content then similarity, and the header says setting ids makes matching exact.

### LMS-277 Nothing is resolved silently

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** A merge applies agreed changes and shows every disagreement.
- **Rules and edge cases:**
  - 1. A change applies when both sides agree or only one side touched it.
  - 2. Five conflict kinds are surfaced: same field edits, a delete against an edit, two adds with one key, a lesson moved to two places, and two different reorders.
  - 3. Each conflict has an id, a path, a label and both values and the base.
  - 4. The merged document holds our value at a conflict.
  - 5. Status is clean or conflicts, and conflicts until every conflict has a choice.
  - 6. The count of changes that merged on their own is shown.
  - 7. A conflict view shows base, ours and theirs side by side.
  - 8. A test builds each of the five conflicts and asserts the kinds.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a conflict list.
- **Repo placement:** `packages/core/src/curriculum/authoring/merge.ts:462`.
- **Dependencies:** LMS-235.
- **Acceptance:**
  - [ ] Five kinds are surfaced.
  - [ ] Status stays conflicts until resolved.
- **Test plan:** a five-kind test; a status test; an auto-merged count test.
- **Sources:** `packages/core/src/curriculum/authoring/merge.ts:33` and `:462`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The three columns keep order base, ours, theirs and mirror as a block.

### LMS-278 Choosing a side

- **Parent / sub-features:** LMS-277.
- **What it does:** The author picks ours or theirs for each conflict and the choice is applied by patches.
- **Rules and edge cases:**
  - 1. A choice is ours or theirs for one conflict id.
  - 2. Each side has patches of four kinds: set, remove, order and move-lesson.
  - 3. Order patches go first because they replace whole lists.
  - 4. A conflict with no choice stays unresolved and the result carries no validation.
  - 5. A patch whose target no longer exists is listed as failed.
  - 6. Only when no conflict is unresolved, none failed and none dangling is the merged course validated.
  - 7. A choice can be changed before saving.
  - 8. A test resolves two of three conflicts and asserts one unresolved id and no validation.
- **Data:** choices in memory.
- **API and events:** none. Events: `course.merge.resolved` (`new`).
- **UI:** an ours or theirs control per conflict.
- **Repo placement:** `packages/core/src/curriculum/authoring/merge.ts:799`.
- **Dependencies:** LMS-277.
- **Acceptance:**
  - [ ] Unresolved conflicts block validation.
  - [ ] Failed patches are listed.
- **Test plan:** a two-of-three test; a failed-patch test; a change-choice test.
- **Sources:** `packages/core/src/curriculum/authoring/merge.ts:781` to `:830`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Controls say ours and theirs in words, bilingual.

### LMS-279 Learner progress before merging

- **Parent / sub-features:** LMS-277.
- **What it does:** The author sees what a merge does to learner progress before using it.
- **Rules and edge cases:**
  - 1. Progress is stored by lesson slug.
  - 2. A removed lesson is listed with the note that its progress no longer maps to anything.
  - 3. A moved lesson is listed with the old and new module and the note that module completion counts change.
  - 4. The list is `progressImpact` and is recomputed after choices.
  - 5. The list is shown before the merge is used.
  - 6. The author must acknowledge it to continue.
  - 7. Learners are informed per LMS-241.
  - 8. A test removes one lesson and moves another and asserts the two lines.
- **Data:** none.
- **API and events:** none.
- **UI:** an impact list with an acknowledge control.
- **Repo placement:** `packages/core/src/curriculum/authoring/merge.ts:441`.
- **Dependencies:** LMS-277, LMS-241.
- **Acceptance:**
  - [ ] The list is shown first.
  - [ ] An acknowledge is required.
- **Test plan:** a remove-move test; a recompute test; an acknowledge test.
- **Sources:** `packages/core/src/curriculum/authoring/merge.ts:441`.
- **Baseline:** `[x]` the function exists. `[x]` the acknowledge gate: `packages/core/src/curriculum/authoring/merge-ack.ts`, shown on `/course-authoring/hand-marks`. `[ ]` the existing merge view on `/course-authoring` does not call it yet.
- **Arabic and RTL:** The list is in the document language plus the UI language.

### LMS-280 A merge never revives a deleted skill

- **Parent / sub-features:** LMS-277.
- **What it does:** A skill one side deleted and the other side used stays missing and is reported.
- **Rules and edge cases:**
  - 1. The merge reports `dangling` references in the merged course.
  - 2. It never recreates the skill.
  - 3. It never drops the reference.
  - 4. Validation stays null while a dangling reference remains.
  - 5. After choices, only references that were dangling before count, so new ones elsewhere are still seen by the next check.
  - 6. The author fixes it using LMS-265.
  - 7. The list is exact text.
  - 8. A test deletes a skill on one side, uses it on the other, and asserts a dangling item and no revival.
- **Data:** none.
- **API and events:** none.
- **UI:** a dangling list.
- **Repo placement:** `packages/core/src/curriculum/authoring/merge.ts:56`.
- **Dependencies:** LMS-277, LMS-265.
- **Acceptance:**
  - [ ] No skill is revived.
  - [ ] Validation waits.
- **Test plan:** a delete-use test; a no-revival test; a fix test.
- **Sources:** `packages/core/src/curriculum/authoring/merge.ts:56` to `:62`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Skill names stay in their language.

### LMS-281 Exercises without ids

- **Parent / sub-features:** LMS-277.
- **What it does:** Matching unnamed exercises is guessed, and the tool says so and offers ids.
- **Rules and edge cases:**
  - 1. Exercises without an id are matched by content, then by similarity.
  - 2. When both sides edit the same unnamed exercise, similarity may pair them wrongly.
  - 3. The merge result notes how many exercises were matched by similarity.
  - 4. The author is offered to stamp ids with `stampExerciseIds` before merging.
  - 5. Stamping is an edit and goes through the change log.
  - 6. With ids, matching is exact.
  - 7. A merge with similarity matches asks for a review of those pairs.
  - 8. A test edits one unnamed exercise on both sides and asserts the note and the review request.
- **Data:** an `id` per exercise.
- **API and events:** none.
- **UI:** a stamp ids action.
- **Repo placement:** `packages/core/src/curriculum/authoring/merge.ts`.
- **Dependencies:** LMS-277.
- **Acceptance:**
  - [ ] Similarity matches are counted.
  - [ ] Stamping is offered.
- **Test plan:** a similarity-note test; a stamp test; an exact-match test.
- **Sources:** `packages/core/src/curriculum/authoring/merge.ts:1` to `:20`.
- **Baseline:** `[~]` the helper is named in the header, the count is `[unverified]`.
- **Arabic and RTL:** Not applicable.

### LMS-282 Merge on the device, with inputs validated

- **Parent / sub-features:** LMS-277.
- **What it does:** A merge runs locally on validated courses and returns a strict typed result.
- **Rules and edge cases:**
  - 1. Inputs must be validated courses.
  - 2. `parseMerged` strictly parses a merged document to a typed course or null.
  - 3. The merge makes copies and does not change its inputs.
  - 4. No network is used.
  - 5. A merge of 500 lessons runs within 3 seconds, `proposal`.
  - 6. A failure returns a message and leaves all three courses unchanged.
  - 7. The merged result is not saved until the author saves.
  - 8. A test merges identical courses and asserts clean, zero conflicts and zero auto merged.
- **Data:** none.
- **API and events:** none.
- **UI:** a merge page.
- **Repo placement:** `packages/core/src/curriculum/authoring/merge.ts:833`.
- **Dependencies:** LMS-277.
- **Acceptance:**
  - [ ] Inputs are not changed.
  - [ ] Nothing is saved without the author.
- **Test plan:** an identical test; a no-change test; a failure test.
- **Sources:** `packages/core/src/curriculum/authoring/merge.ts:462` and `:833`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page mirrors.
