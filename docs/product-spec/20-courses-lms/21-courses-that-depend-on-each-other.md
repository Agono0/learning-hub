# 20.21 Courses that depend on each other

**Status:** reachable - `packages/core/src/courses/dependencies.ts` exists and the import graph reaches it; `packages/core/tests/courses-dependencies.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-020..027 (structure and editions), LMS-023 (prerequisites inside a course), LMS-073 (a question bank shared across courses) and LMS-176..183 (retirement). Grounded in `packages/db/src/schema.ts` (`tracks` with `tracks_slug_idx`, `courses` at line 355 with `trackId`, `slug`, `level` and `spec`, `units` at line 383 with `units_course_idx`, `courseExamAttempts` at line 551), in the import path that upserts by slug (`courses_slug_idx` at line 378), and in the blueprint and curriculum modules that read a course document. A course can depend on another in three ways: a prerequisite, a shared item bank, and a shared deck. This file states what each dependency does when the other side changes, because a dependency that breaks quietly is worse than no dependency.

### LMS-208 A prerequisite that points at another course

- **Parent / sub-features:** LMS-023, area 20. Children LMS-209 (a change to the other course).
- **What it does:** A course can require another course, and the refusal to open it names the missing course rather than a generic lock.
- **Rules and edge cases:**
  - 1. A prerequisite is a course id plus a stated condition (`proposal`: completed, or completed and passed), and the condition is one of those two.
  - 2. The course page lists its prerequisites with the learner's state for each, so the learner can see exactly what is missing.
  - 3. The refusal names the prerequisite and links to it, per LMS-143's wording rule.
  - 4. A prerequisite that points at a retired course is satisfied by the skip record in LMS-178, never by an impossible requirement.
  - 5. A prerequisite cannot point at the course itself or form a cycle, and the editor refuses a cycle with the path shown.
  - 6. A prerequisite on a course the learner cannot enrol in states that plainly rather than offering a dead end.
  - 7. The condition is checked from stored completion records, per LMS-130, and not from a cached flag.
  - 8. A test builds a three-course cycle and asserts the editor refuses with the path, and a test asserts a refusal names the missing prerequisite.
- **Data:** `course_prerequisites` (`new`): course_id, requires_course_id, condition.
- **API and events:** `POST /api/courses/:id/prerequisites`. Events: `course.prerequisite.added` (`new`).
- **UI:** the prerequisite editor and the learner's state list.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`).
- **Dependencies:** LMS-023, LMS-130.
- **Acceptance:**
  - [ ] The condition is one of the two stated values.
  - [ ] The learner's state is shown per prerequisite.
  - [ ] A retired prerequisite is satisfied by a skip.
  - [ ] A cycle is refused with the path shown.
- **Test plan:** the three-course cycle test; a refusal-wording test; a retired-prerequisite test.
- **Sources:** `packages/db/src/schema.ts:355`, LMS-178, LMS-143.
- **Baseline:** `[~]` built, and this baseline was wrong when it said otherwise: `packages/core/src/courses/dependencies.ts` (`validateNewPrerequisite`, `prerequisiteStatuses`, `canOpenCourse`, `refusalMessage`) and `packages/db/src/repos/course-dependencies.ts` (`listCoursePrerequisites`, `addCoursePrerequisite`, `removeCoursePrerequisite`) with `packages/core/tests/courses-dependencies.test.ts` behind them. Each of this entry's rules was not re-checked one by one here; what is recorded is that the module and the table exist and are tested.
- **Arabic and RTL:** The state list mirrors and each state is a short sentence, not an icon alone.

### LMS-209 When the prerequisite course changes or closes

- **Parent / sub-features:** LMS-208, LMS-176.
- **What it does:** A change to the other course does not silently unlock or lock learners, and the effect is stated before the change is made.
- **Rules and edge cases:**
  - 1. Raising a condition, such as moving from completed to passed, shows how many enrolled learners would lose access before it is saved.
  - 2. A learner who already had access when the condition was raised keeps it for that course, and the exception is recorded, per LMS-163's pattern for changes under a learner.
  - 3. Retiring the prerequisite course does not lock anyone already enrolled, per LMS-180.
  - 4. Deleting a course that others depend on is refused, and the refusal lists the dependent courses, per LMS-183's guard.
  - 5. Un-retiring the prerequisite restores it as a requirement for new learners only, and existing exceptions stay.
  - 6. The change log records the condition change with the affected count, per LMS-167.
  - 7. A learner is told once if a condition change affects them, with what they must do and by when, and no more than once.
  - 8. A test raises a condition with five enrolled and asserts the count, the exception for the three who had access, and one message.
- **Data:** a prerequisite exception row (`new`): course_id, user_id, granted_at, reason.
- **API and events:** the prerequisite write path. Events: `course.prerequisite.changed` (`new`).
- **UI:** the pre-save impact count.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`).
- **Dependencies:** LMS-208, LMS-176.
- **Acceptance:**
  - [ ] The impact count is shown before saving.
  - [ ] Existing access is kept as a recorded exception.
  - [ ] Deleting a depended-on course is refused with the list.
  - [ ] One message per affected learner.
- **Test plan:** the raise-with-five test; a delete-refusal test; a single-message test.
- **Sources:** LMS-163, LMS-167, LMS-183.
- **Baseline:** `[~]` built: `previewConditionChange` and `applyConditionChange` in `course-dependencies.ts` report which enrolled learners a changed condition would affect, and `deleteCourseGuarded` refuses a delete that would strand a course that depends on it. `apps/web/tests/course-dependency-panels.test.ts` covers the panel side.
- **Arabic and RTL:** The impact count uses the user's numerals and the message is written in both languages.

### LMS-210 A question bank shared between courses

- **Parent / sub-features:** LMS-073, LMS-208.
- **What it does:** Two courses can draw from one bank, and an edit in the bank states which courses it reaches before it is saved.
- **Rules and edge cases:**
  - 1. A bank is a set of items with their own ids, and a course references an item rather than copying it.
  - 2. Editing an item shows the courses that reference it and the number of live attempts that used it, before saving.
  - 3. An edit that would change a mark already awarded is refused for the attempts already taken, and the change applies to new attempts only, per LMS-157's rule for released marks.
  - 4. A course can pin a bank version, so a later bank edit does not reach it until the author accepts the new version.
  - 5. Removing an item from a bank is refused while a course references it, and the refusal lists them.
  - 6. An item's own history records which courses used it and when, per LMS-052's analysis needs.
  - 7. A bank is owned by the person who created it, and sharing it with another author is an explicit act, not a default.
  - 8. A test edits a pinned item and asserts the pinned course is unchanged and an unpinned one sees the change.
- **Data:** the existing question bank storage; a `bank_version` and a `pinned_version` (`new`).
- **API and events:** the existing bank write path. Events: `bank.item.edited` (`new`).
- **UI:** the pre-save reach list.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`).
- **Dependencies:** LMS-073, LMS-157.
- **Acceptance:**
  - [ ] Courses reference items rather than copying them.
  - [ ] The reach list is shown before saving.
  - [ ] An awarded mark is never changed by a bank edit.
  - [ ] A pinned course does not move with the bank.
- **Test plan:** the pinned-versus-unpinned test; a remove-while-referenced refusal test; an awarded-mark test.
- **Sources:** `packages/db/src/schema.ts:551` (`courseExamAttempts`), LMS-052.
- **Baseline:** `[~]` built: `packages/core/src/courses/question-bank.ts` (`pinState`, `reachList`, `liveAttempts`, `itemEditDecision`, `itemRemovalDecision`) over `question_banks`, `question_bank_versions` and `course_question_bank_pins`, with `question-bank.test.ts`, `question-bank-api.test.ts` and `question-bank-panel.test.ts`. The exam reads the pinned version's snapshot, so a later edit does not reach a course until it accepts the pin.
- **Arabic and RTL:** The reach list mirrors and each course title keeps its own direction.

### LMS-211 A deck that two courses use

- **Parent / sub-features:** LMS-210, LMS-072.
- **What it does:** When a course's exercise cards come from a deck another course also uses, an edit states who it reaches, and a copy is the default rather than a shared deck.
- **Rules and edge cases:**
  - 1. A course links a deck by `courses.deckId`, and two courses can point at the same deck.
  - 2. The default when creating a course from another is a new deck, per LMS-177, so sharing is a deliberate change.
  - 3. Editing a shared deck shows the courses that use it and the learner count behind each, before saving.
  - 4. A card removed from a shared deck keeps its review history for learners who studied it, per PLN-101, and the card is archived rather than deleted.
  - 5. A deck shared between courses in different languages states that the cards are in one language, per LMS-187.
  - 6. The deck's owner is the course owner who created it, and a co-author editing the course can edit the deck only if they hold that permission, per LMS-067.
  - 7. A test points two courses at one deck, edits a card and asserts both see it and both learners keep their history after a removal.
  - 8. A test creates a course by copying and asserts its deck id differs from the source's.
- **Data:** `courses.deckId` (exists).
- **API and events:** the deck write path. Events: `deck.shared.edited` (`new`).
- **UI:** the reach list on the deck editor.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`).
- **Dependencies:** LMS-210, LMS-072, LMS-177.
- **Acceptance:**
  - [ ] Sharing is deliberate and a copy is the default.
  - [ ] The reach list is shown before saving.
  - [ ] A removed card is archived with history kept.
  - [ ] A shared deck states its language.
- **Test plan:** the two-course deck test; a copy-default test; a removal-history test.
- **Sources:** `packages/db/src/schema.ts:355` (`deckId`), PLN-101.
- **Baseline:** `[~]` the reach list now exists: `deckReachFor` in `course-dependencies.ts` returns which courses use a deck, and `reachList`/`liveAttempts` in `question-bank.ts` do the same for a bank. The archive rule that would stop a deck being deleted out from under a course was not verified, so this entry stays open.
- **Arabic and RTL:** The reach list mirrors and the language line names the deck's language.

### LMS-212 A track that orders courses with dependencies

- **Parent / sub-features:** LMS-208, LMS-110.
- **What it does:** A track orders its courses and respects their prerequisites, and a track whose order contradicts a prerequisite says so rather than showing an unreachable course.
- **Rules and edge cases:**
  - 1. A track's order is a number per course, and the catalogue shows the track in that order, per LMS-178's rule about retired members.
  - 2. If a course's prerequisite appears later in the track order, the track page states the mismatch and the learner sees the prerequisite first.
  - 3. The track page shows the learner's progress through each course, from stored records, per LMS-041.
  - 4. A track cannot contain the same course twice, and the editor refuses it with the duplicate named.
  - 5. A track's own prerequisites, if any, are stated separately from its courses' prerequisites, and the two lists are not merged.
  - 6. Retiring a course in a track follows LMS-178, and the track's order does not renumber the rest.
  - 7. A test builds a track with a reversed prerequisite and asserts the mismatch line and the prerequisite shown first.
  - 8. A test adds the same course twice and asserts the refusal names it.
- **Data:** the existing `tracks` and `courses.trackId` and `order`.
- **API and events:** the existing track write path. Events: none.
- **UI:** the track page with the mismatch line.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`).
- **Dependencies:** LMS-208, LMS-110.
- **Acceptance:**
  - [ ] A reversed prerequisite is stated and the prerequisite is shown first.
  - [ ] Progress comes from stored records.
  - [ ] A duplicate course is refused with its name.
  - [ ] Track prerequisites are separate from course prerequisites.
- **Test plan:** the reversed-order test; a duplicate test; a progress-source test.
- **Sources:** `packages/db/src/schema.ts` (`tracks`, `courses.order`), LMS-178.
- **Baseline:** `[~]` `trackOrderView` in `course-dependencies.ts` orders a track's courses with their dependencies, so the view exists; the mismatch check this entry asks for was not found in it, so the entry stays open.
- **Arabic and RTL:** The track page mirrors and the order reads top to bottom in both directions.

### LMS-213 Importing a course whose dependencies are missing

- **Parent / sub-features:** LMS-212, LMS-165.
- **What it does:** An imported course that needs a prerequisite or a bank the app does not have is imported with the dependency stated as unresolved rather than silently dropped.
- **Rules and edge cases:**
  - 1. The import report lists each unresolved dependency by kind and name, per PLN-291's pattern for skipped items.
  - 2. The course imports and stays in draft while a prerequisite is unresolved, and publishing is refused with the missing dependency named.
  - 3. An unresolved bank reference is imported as a copy of the items in the document, so the course is usable without the original bank.
  - 4. An unresolved deck reference creates a new deck from the document's cards, per LMS-177's copy rule.
  - 5. A dependency resolved later is linked by the author and the draft state clears, and the change is in the log, per LMS-167.
  - 6. The import never creates a placeholder course to satisfy a prerequisite, and the report says so.
  - 7. A slug that matches an existing course is an update, per LMS-164, and an unresolved dependency in an update does not remove the existing link.
  - 8. A test imports a course with a missing prerequisite and asserts a draft, a refusal to publish naming it, and no placeholder course.
- **Data:** none.
- **API and events:** the import path. Events: `course.dependency.unresolved` (`new`).
- **UI:** the import report's dependency list.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`).
- **Dependencies:** LMS-212, LMS-165.
- **Acceptance:**
  - [ ] Unresolved dependencies are listed by kind and name.
  - [ ] Publishing is refused while one is unresolved.
  - [ ] Bank and deck references become copies.
  - [ ] No placeholder course is created.
- **Test plan:** the missing-prerequisite test; a bank-copy test; an update-keeps-link test.
- **Sources:** `packages/db/src/schema.ts:378` (`courses_slug_idx`), LMS-164, LMS-165.
- **Baseline:** `[~]` built: `apps/web/src/server/handlers/curriculum/import/route.ts` reports the prerequisites a document names and which of them this app does not have, through `importDependencyReport`, with `apps/web/tests/import-dependency-report.test.ts`.
- **Arabic and RTL:** The report mirrors and the dependency names keep their own direction.

### LMS-214 What a dependency never does to a learner

- **Parent / sub-features:** LMS-209, LMS-213.
- **What it does:** The file states the guarantees a learner gets when the courses above them change, so a dependency is a rule about access and never a punishment.
- **Rules and edge cases:**
  - 1. A change to a prerequisite never removes a mark, a submission or a certificate already issued, per LMS-132.
  - 2. A learner mid-course is never moved back a lesson by a dependency change, and the exception in LMS-209 covers their access.
  - 3. A bank or deck edit never changes a completed attempt's recorded answer or its mark, per LMS-210.
  - 4. A dependency change never sends more than one message per learner per change, per LMS-209.
  - 5. A dependency change is never applied silently at a boot or a sync; it is applied by an author's action and recorded.
  - 6. A learner is never shown another learner's dependency state, and the prerequisite list shows only their own.
  - 7. A test changes a prerequisite for an enrolled learner and asserts their marks, submissions and certificate are unchanged.
  - 8. A test asserts the prerequisite list renders only the reader's state.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`).
- **Dependencies:** LMS-209, LMS-213.
- **Acceptance:**
  - [ ] No mark or certificate is removed by a dependency change.
  - [ ] A learner is not moved back a lesson.
  - [ ] One message per change.
  - [ ] Only the reader's state is shown.
- **Test plan:** the unchanged-record test; a single-message test; a state-visibility test.
- **Sources:** `packages/db/src/schema.ts:569` (`certificates`), LMS-132.
- **Baseline:** `[~]` the guarantee is stated in the rules `canOpenCourse` and `refusalMessage` enforce in `dependencies.ts`: a missing prerequisite refuses the open and says why, and it never withdraws work already done. Whether every wording of it exists in the UI copy was not checked.
- **Arabic and RTL:** The prerequisite list mirrors and shows only the reader's state.

### LMS-215 The dependency view an author can read

- **Parent / sub-features:** LMS-214, LMS-167.
- **What it does:** An author can see everything their course depends on and everything that depends on it, in one screen, before making a change.
- **Rules and edge cases:**
  - 1. The view lists prerequisites, referenced banks with their versions, the deck, and any track that contains the course.
  - 2. It also lists the courses that depend on this one, so an author knows who a retirement would affect.
  - 3. Each entry states what a change would do, in one line, and links to the item.
  - 4. The view is readable by any author on the course, per LMS-067, and not only the owner.
  - 5. A dependency the author cannot edit is shown with the owner's alias and no edit action.
  - 6. The view states when it was last refreshed, so a stale count is not read as current.
  - 7. A test builds a course with one of each dependency kind and asserts five sections with the right entries.
  - 8. A test asserts a dependency owned by someone else has no edit action.
- **Data:** none.
- **API and events:** `GET /api/courses/:id/dependencies`.
- **UI:** the dependency view in authoring.
- **Repo placement:** `packages/core/src/courses/dependencies.ts` (`new`) plus the authoring screen.
- **Dependencies:** LMS-214, LMS-167.
- **Acceptance:**
  - [ ] All five dependency kinds appear.
  - [ ] Reverse dependencies are listed.
  - [ ] An unowned dependency has no edit action.
  - [ ] The refresh time is shown.
- **Test plan:** the five-section test; an unowned-dependency test; a refresh-time test.
- **Sources:** LMS-067, LMS-167.
- **Baseline:** `[~]` built: `apps/web/app/courses/dependencies/page.tsx` with `apps/web/src/server/handlers/curriculum/graph/dependencies/route.ts` and `apps/web/tests/course-dependency-panels.test.ts`.
- **Arabic and RTL:** The view mirrors and the refresh time names the zone.
