# 20.30 Dangling skill references

**Status:** reachable - `apps/web/src/components/course-authoring/CourseAuthoringStudio.tsx` exists and the import graph reaches it; `packages/core/tests/curriculum-dangling-fixes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/dangling.ts` (35 lines, read in full): `danglingSkillRefs(course)` lists, as sentences, a skill that requires an unknown skill, a lesson that uses an unknown skill and a project that uses an unknown skill; `newDanglingRefs(before, after)` returns those present after and not before. The header explains that `validateLhcf` repairs these silently (it adds a placeholder skill and drops an unknown prerequisite), which is right for a rough import and wrong after a refactor or merge, so these helpers look at the draft before validation so the caller can refuse. Both functions read a plain draft and change nothing.

### LMS-265 Listing references to skills that do not exist

- **Parent / sub-features:** LMS-253 area 20.
- **What it does:** The editor lists every reference that points at a missing skill, in plain sentences.
- **Rules and edge cases:**
  - 1. A skill that requires an unknown skill is listed as skill X requires Y.
  - 2. A lesson that uses an unknown skill is listed as lesson X uses Y.
  - 3. A project that uses an unknown skill is listed as project X uses Y.
  - 4. The known set is the slugs of the course's own skills.
  - 5. Non-string entries in the lists are ignored, not errors.
  - 6. A draft with no skills, modules or projects returns an empty list.
  - 7. The function reads a draft and never changes it.
  - 8. A test builds one dangling reference of each of the three kinds and asserts the three sentences.
- **Data:** none.
- **API and events:** none.
- **UI:** a list of problems with a jump to each.
- **Repo placement:** `packages/core/src/curriculum/authoring/dangling.ts`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] Three kinds are listed.
  - [ ] The draft is not changed.
- **Test plan:** a three-kind test; an empty test; a non-string test.
- **Sources:** `packages/core/src/curriculum/authoring/dangling.ts:14` to `:26`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Skill slugs keep their language inside the sentences.

### LMS-266 Silent repair is wrong after an edit

- **Parent / sub-features:** LMS-265.
- **What it does:** After a refactor or merge a dangling reference blocks the result instead of being repaired.
- **Rules and edge cases:**
  - 1. `validateLhcf` adds a placeholder skill for an unknown reference and drops an unknown prerequisite, per the header.
  - 2. That repair is allowed only for a rough import.
  - 3. After a refactor or merge the check runs on the draft before validation.
  - 4. A deleted skill must not come back as a placeholder.
  - 5. A prerequisite must not vanish silently.
  - 6. A blocked result shows the list and offers to fix, never to repair on its own.
  - 7. The rule is stated in the editor help.
  - 8. A test deletes a used skill, runs a refactor, and asserts the result is refused with the reference listed and no placeholder added.
- **Data:** none.
- **API and events:** none.
- **UI:** a blocked result panel.
- **Repo placement:** `packages/core/src/curriculum/authoring/dangling.ts`.
- **Dependencies:** LMS-265.
- **Acceptance:**
  - [ ] No placeholder is added after an edit.
  - [ ] The list is shown.
- **Test plan:** a deleted-skill test; a prerequisite test; a help test.
- **Sources:** `packages/core/src/curriculum/authoring/dangling.ts:1` to `:8`.
- **Baseline:** `[x]` the helper exists, the call from the editor is `[unverified]`.
- **Arabic and RTL:** The panel mirrors.

### LMS-267 Only the new problems

- **Parent / sub-features:** LMS-265.
- **What it does:** A change is blamed only for the dangling references it created.
- **Rules and edge cases:**
  - 1. `newDanglingRefs(before, after)` returns references in after and not in before.
  - 2. A reference that was already dangling in before is not repeated.
  - 3. Comparison is by the full sentence text.
  - 4. Renaming a skill slug makes its old references new problems, which is correct.
  - 5. The result is in the order of the after list.
  - 6. An empty result means the change added none.
  - 7. The old problems are still reported once, in a separate list.
  - 8. A test with one old and one new dangling reference asserts only the new one.
- **Data:** none.
- **API and events:** none.
- **UI:** a new problems list and an existing problems list.
- **Repo placement:** `packages/core/src/curriculum/authoring/dangling.ts:31`.
- **Dependencies:** LMS-265.
- **Acceptance:**
  - [ ] Old problems are not blamed.
  - [ ] A rename shows new ones.
- **Test plan:** an old-new test; a rename test; an order test.
- **Sources:** `packages/core/src/curriculum/authoring/dangling.ts:31`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The lists mirror.

### LMS-268 Learners and a dangling reference

- **Parent / sub-features:** LMS-265.
- **What it does:** A dangling reference never reaches a learner as a broken page.
- **Rules and edge cases:**
  - 1. A published edition has no dangling reference, `proposal`, checked at publish.
  - 2. A draft with one can be saved.
  - 3. A learner on an old edition is not affected by a new draft.
  - 4. A lesson whose skill is missing still opens.
  - 5. The mastery bar treats a missing skill as not required, `[unverified]`.
  - 6. The author sees the problem count on the course card.
  - 7. The count is exact.
  - 8. A test publishes with one dangling reference and asserts refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** a count on the course card.
- **Repo placement:** `packages/core/src/curriculum/authoring/dangling.ts`.
- **Dependencies:** LMS-265.
- **Acceptance:**
  - [ ] Publishing is refused with one.
  - [ ] Drafts can be saved.
- **Test plan:** a publish test; a draft test; a count test.
- **Sources:** `packages/core/src/curriculum/authoring/dangling.ts:14`.
- **Baseline:** `[~]` the exact count landed as `danglingRefCount` in `packages/core/src/curriculum/authoring/dangling.ts` (rules 6 and 7), with the review's own list built from the same entries so the two cannot disagree. The publish gate is still missing because there is no publish path to gate: the course authoring studio keeps the draft in the browser and uploads nothing (`apps/web/src/components/course-authoring/CourseAuthoringStudio.tsx`), so refusing at publish needs a publish flow first.
- **Arabic and RTL:** The count uses the user's numerals.

### LMS-269 Draft input is untrusted

- **Parent / sub-features:** LMS-265.
- **What it does:** The helpers accept messy input without throwing.
- **Rules and edge cases:**
  - 1. The input type is a loose record.
  - 2. A field that is not an array is treated as empty.
  - 3. A field that is not a string is skipped.
  - 4. Slugs are converted to text before comparing.
  - 5. A missing slug becomes the text undefined and is listed as such, `[unverified]` behaviour for a skill with no slug.
  - 6. The function never throws on any JSON value.
  - 7. Input text is data and never run.
  - 8. A test passes null, a number, a string and nested junk and asserts no throw.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/authoring/dangling.ts:10`.
- **Dependencies:** LMS-265.
- **Acceptance:**
  - [ ] No input throws.
  - [ ] Text is never run.
- **Test plan:** a junk-input test; a missing-slug test; a type-skip test.
- **Sources:** `packages/core/src/curriculum/authoring/dangling.ts:10`.
- **Baseline:** `[x]` guards exist.
- **Arabic and RTL:** Not applicable.

### LMS-270 Fix suggestions

- **Parent / sub-features:** LMS-265.
- **What it does:** Each dangling reference comes with two fixes the author can pick.
- **Rules and edge cases:**
  - 1. Fix one adds the missing skill with that slug and an empty description, chosen by the author.
  - 2. Fix two removes the reference.
  - 3. Neither fix runs without a choice.
  - 4. A fix is shown as a preview of the change.
  - 5. Applying a fix re-runs the check.
  - 6. A fix is a normal edit and can be undone.
  - 7. A fix is logged per LMS-167.
  - 8. A test applies fix one and fix two and asserts an empty list after each.
- **Data:** none new.
- **API and events:** none. Events: `course.reference.fixed` (`new`).
- **UI:** two fix buttons.
- **Repo placement:** `packages/core/src/curriculum/authoring/dangling.ts`.
- **Dependencies:** LMS-265, LMS-167.
- **Acceptance:**
  - [x] A fix needs a choice.
  - [x] The check re-runs.
- **Test plan:** a fix-one test; a fix-two test; an undo test.
- **Sources:** `packages/core/src/curriculum/authoring/dangling.ts:14`.
- **Baseline:** `[x]` Landed: `danglingSkillRefEntries` gives each reference its owner, relation and missing slug; `danglingFixPreview` states what each fix changes; `applyDanglingFix` returns a fixed copy and never mutates the draft, so the edit can be undone from the text box; `DanglingFixes` in `apps/web/src/components/course-authoring/DanglingFixes.tsx` shows the two buttons per reference, a preview, and applies through the course text so the review runs again. Tests in `packages/core/tests/curriculum-dangling-fixes.test.ts` cover both fixes ending with an empty list, the previews, the no-mutation guarantee and no duplicate skill. Not done: the `course.reference.fixed` event and the per-edit log of LMS-167, since the studio has no server write path.
- **Arabic and RTL:** The buttons are bilingual.
