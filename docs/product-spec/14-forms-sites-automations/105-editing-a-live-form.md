# 14.105 Editing a live form

Header: repo read at branch head `23bbae5a` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what editing means once a form has answers: which edits are free, which are guarded, and what a deleted question's answers become. The field model and the type-change rule are `02-form-builder-and-fields.md` (FFM-002); the response model is `03-form-publishing-and-responses.md` (FRS-001).

Read in the tree before writing:

- `02-form-builder-and-fields.md` (FFM-002 rule 8, FFM-008) for the type-change marker and form copying
- `03-form-publishing-and-responses.md` (FRS-001) for the response record

### LFE-001 Deleting a question that has answers keeps the answers, marks the question, and says so before the delete

- **Parent / sub-features:** FFM-001. Children LFE-001.1 (the guarded delete), LFE-001.2 (the afterlife of the answers).
- **What it does:** Removing a live question is a guarded act: the confirm dialog names the answer count, and the answers stay stored under the retired question rather than vanishing.
- **Rules and edge cases:**
  - 1. Deleting a question with zero answers is an ordinary edit with an undo (FFM-009's family); deleting one with answers asks once, naming the count, because that count is the whole decision.
  - 2. Retired answers stay in the response record and in exports (FRS-007, XLS-001) under the question's label with a retired marker, because data collected is data owned by the response, not by the current form shape.
  - 3. The summary surfaces can hide retired questions with one toggle, on by default, because the owner usually wants the live picture and the archive is one toggle away.
  - 4. Automations that read a retired question stop matching it and the run history (05's family) marks those runs skipped with the reason, because a silent change of automation meaning is how wrong messages go out.
  - 5. Required-ness, validations, and branches on a retired question are gone with it; branches that named it are flagged at the branch (FFM-005's family, SCB-001's family), because dead branches should be found at their own place.
  - 6. A re-added question with the same label is a new question, never a resurrection: the retired one keeps its id and its answers, because merging identities across a delete is how answer sets get silently mixed.
  - 7. The delete is one undoable act inside the editing session (FFM-009's family), and the undo restores the question and its wiring, because the confirm is a guard, not a punishment.
  - 8. A test asserts a response submitted before the delete exports identically before and after.
- **Data:** `form_fields.deleted_at` timestamp (`new` column, migration 091); retired values stay on the response row unchanged.
- **API and events:** a `form.field_retired` event for the automation lane (`new`).
- **UI:** the confirm with the count; the retired marker in exports and responses; the archive toggle on summaries.
- **Repo placement:** the guard in the builder's field ops (`apps/web`, `new`); the retired filter in the response queries (`packages/core` forms lane, `new`).
- **Dependencies:** FFM-001, FFM-009's family; FRS-001, FRS-007; XLS-001; FFM-005's family; SCB-001's family; the automation run history.
- **Acceptance:**
  - [ ] The delete names the count and keeps the answers exportable under the retired marker.
  - [ ] Re-adding never resurrects; automations mark skips with the reason.
- **Test plan:** an export-identity test; an automation-skip test; an undo test.
- **Sources:** our design; the keep-the-answers rule is the ordinary survey-tool contract.
- **Baseline:** [ ] verify the response row's value shape tolerates a question id with no live field.
- **Arabic and RTL:** the confirm names the count in locale digits; the retired marker is a translated word, never an icon alone.

### LFE-002 Adding and reordering questions mid-collection is free, and the response table absorbs the shape change

- **Parent / sub-features:** LFE-001.
- **What it does:** A live form can gain questions and change order without ceremony; existing responses simply have no value for the new question, and the surfaces render that honestly.
- **Rules and edge cases:**
  - 1. A new question on a live form applies to new responses only; existing rows show an empty cell, never a fabricated default, because a made-up value is a lie in the data.
  - 2. A new required question applies from the next submission; in-progress drafts (FFM-009.3's family) submit under the shape they started with for a stated grace window, then revalidate, because changing the rules mid-answer strands people.
  - 3. Reordering moves no data; the response table keeps its own column order choice (PRS-001) regardless of form order.
  - 4. The summary of a mid-collection-added question reports its answer count against the responses that saw it, not against the total, because a denominator the question never faced makes the numbers lie.
- **Data:** the field's `created_at` already orders it; the response's form-revision stamp rides the response row (`proposal`).
- **API and events:** none.
- **UI:** the honest denominators on the summary.
- **Repo placement:** the revision stamp on submit (`new` field on the submit path).
- **Dependencies:** LFE-001; FFM-009.3's family; PRS-001.
- **Acceptance:**
  - [ ] Adds and reorders are unguarded; empties stay empty; denominators stay honest.
- **Test plan:** a mid-collection-add denominator test; a draft-grace test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the "saw this question" denominator label is localized.
