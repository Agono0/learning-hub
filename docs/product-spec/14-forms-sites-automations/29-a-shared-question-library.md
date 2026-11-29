# 14.29 A shared question library

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the reusable question: a field definition kept once in the workspace and dropped into many forms, with a stated relationship between the library item and its uses. The builder and its field set are `02-form-builder-and-fields.md` (FFM-001 to FFM-008); form templates are `18-form-templates-and-copying.md` (FTM-001); copying a whole form is FTM-003.

Read in the tree before writing:

- No form or library table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- FTM-001 owns whole-form templates; a library item is one field, and this file states when to use which instead of duplicating either.
- FFM-003 owns field validation; a library item must pass the same validation as an authored field, and that rule is applied, not restated.

### QLB-001 A library item is one field kept once, with its uses listed

- **Parent / sub-features:** root of 14.29. Children QLB-002 (editing an item), QLB-003 (removing an item).
- **What it does:** A member can save any field as a library item for the workspace; other forms insert it from the library, and the item's row lists every form using it.
- **Rules and edge cases:**
  - 1. A library item holds one field's full definition: type, label, help text, choices and validation, in each language the workspace keeps (MLT-001), and nothing about any form it was saved from.
  - 2. The item's row lists the forms that use it with a count, so the reach of an edit (QLB-002) is known before it is made.
  - 3. Inserting from the library places the field and keeps a link to the item; the inserted field is editable on the form, and the link says the item's version it started from.
  - 4. The item passes the same validation as an authored field (FFM-003) at save and at insert, so the library cannot hold a field the builder would refuse.
  - 5. The library is workspace-scoped, with author and date on each item, matching the template rules (FTM-002).
  - 6. A test saves a field, inserts it into two forms, and asserts the uses list shows both.
  - 7. A test saves an invalid field and asserts the refusal matches the builder's.
  - 8. A test edits the inserted field on one form and asserts the item and the other form are unchanged.
- **Data:** `question_library(id, workspace_id, name, definition JSON, author, created_at, updated_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/question-library`, `POST /api/forms/:id/fields/from-library` (`new`). Events `question_library.saved`, `question_library.inserted`.
- **UI:** the library list and the insert action.
- **Repo placement:** core `packages/core/src/forms/library.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-003, FTM-002, MLT-001.
- **Acceptance:**
  - [ ] One field per item, language-complete, form-free.
  - [ ] The uses list shows every form with a count.
  - [ ] Inserted fields stay editable with the version link.
  - [ ] Library fields pass builder validation.
  - [ ] Workspace-scoped with author and date.
- **Test plan:** a uses-list test; a validation test; an independence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no library exists.
- **Arabic and RTL:** The list is translated; labels keep each language's direction.

### QLB-002 Editing a library item asks where the change should reach

- **Parent / sub-features:** QLB-001. Children QLB-002.1 (the choice), QLB-002.2 (the record).
- **What it does:** Saving an edit to a library item offers a stated choice: update just the item, or push the change to every form using it, with the uses list shown at the decision.
- **Rules and edge cases:**
  - 1. The edit screen shows the uses list (QLB-001) at the save decision, so "how many forms does this touch" is answered on the spot.
  - 2. Updating just the item changes nothing on existing forms; new inserts get the new version, and old uses keep their version link, so the library's history stays readable.
  - 3. Pushing to all forms applies the change as an ordinary edit on each, with each form's audit trail recording it as a library push naming the item, never as a silent background rewrite.
  - 4. A push skips a form where the change would break that form's validation, and the result screen lists the applied and the skipped with reasons, so a half-done push is a list, not a mystery.
  - 5. A push never touches a field a form has already edited away from the item; the version link tells them apart, and those fields are listed as skipped with the reason "edited locally".
  - 6. A test edits and saves item-only and asserts no form changed and the version link moved for new inserts.
  - 7. A test pushes and asserts per-form audit entries naming the item.
  - 8. A test pushes over a broken-for-validation form and a locally-edited field and asserts both skips with reasons.
- **Data:** the item's versions and the use links (QLB-001).
- **API and events:** `PUT /api/question-library/:id`, `POST /api/question-library/:id/push` (`new`). Events `question_library.pushed`.
- **UI:** the save decision with the uses list and the result screen.
- **Repo placement:** core `packages/core/src/forms/library.ts` (`new`), tests (`new`).
- **Dependencies:** QLB-001, FFM-003, CRD-001.
- **Acceptance:**
  - [ ] The uses list sits at the save decision.
  - [ ] Item-only edits move no existing form.
  - [ ] A push is per-form audited as a push.
  - [ ] Validation breaks and local edits are listed skips with reasons.
- **Test plan:** an item-only test; a push-audit test; a skip test.
- **Sources:** our design.
- **Baseline:** `[ ]` no edit flow exists.
- **Arabic and RTL:** The screens are translated; the reasons are translated.

### QLB-003 Removing an item never breaks a form, and the item says what it leaves behind

- **Parent / sub-features:** QLB-001. Children QLB-003.1 (the removal), QLB-003.2 (the archived item).
- **What it does:** Deleting a library item leaves every inserted field working as an ordinary field; the removal states how many forms keep a local copy, and a recently deleted item can be restored within a stated window.
- **Rules and edge cases:**
  - 1. Deleting asks for confirmation with the uses count shown, and it states that every inserted field stays on its form as an ordinary field with the link cleared.
  - 2. After deletion the inserted fields are indistinguishable from authored fields, and a test asserts no dangling link or badge remains.
  - 3. A deleted item is restorable for a stated number of days from a stated bin, with its versions and uses history; restoring re-links nothing automatically, and the bin says so, because re-linking is the owner's call per form.
  - 4. The bin empties on the stated schedule with a logged purge, matching the retention rules (RET-001).
  - 5. An item in use by a form in another language set keeps all its languages on deletion and restore, so a restore loses no translation.
  - 6. A test deletes and asserts the fields remain, ordinary and unbadged, with the confirm having stated the count.
  - 7. A test restores from the bin and asserts versions and history return with no automatic re-link.
  - 8. A test reaches the purge date and asserts the logged deletion.
- **Data:** the item rows with a deleted state (QLB-001).
- **API and events:** `DELETE /api/question-library/:id`, `POST /api/question-library/:id/restore` (`new`). Events `question_library.deleted`, `question_library.restored`, `question_library.purged`.
- **UI:** the confirm, the bin and the restore.
- **Repo placement:** core `packages/core/src/forms/library.ts` (`new`), worker purge (`new`), tests (`new`).
- **Dependencies:** QLB-001, QLB-002, RET-001.
- **Acceptance:**
  - [ ] Deletion states the count and leaves ordinary fields.
  - [ ] No dangling link or badge survives.
  - [ ] The bin restores versions and history, re-linking nothing.
  - [ ] The purge is scheduled and logged.
  - [ ] Translations survive the round trip.
- **Test plan:** a deletion test; a restore test; a purge test; a translation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no removal flow exists.
- **Arabic and RTL:** The confirm and bin are translated.
