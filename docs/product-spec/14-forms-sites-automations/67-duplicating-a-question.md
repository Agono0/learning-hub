# 14.67 Duplicating a question

Header: repo read at branch head `eb818542` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small builder act with surprising teeth: copying one question inside a form. The builder is FFM-001's family; conditional visibility is FFM-005; copying a whole form is FFM-008.

Read in the tree before writing:

- FFM-008 copies whole forms and drops published links; this file is the field-level cousin, and the two agree on one rule: a copy is a new thing with its own identity, never a shared pointer.

### DPQ-001 Duplicating a question copies its definition and settings, lands the copy beside the original, and never shares a pointer with it

- **Parent / sub-features:** root of 14.67. Children DPQ-002 (what never copies), DPQ-003 (conditions and references after the copy).
- **What it does:** One builder action duplicates a question with its type, label, help, validation and settings; the copy lands directly after the original with a marked name.
- **Rules and edge cases:**
  - 1. The copy is a deep copy of the definition with a new field id, because two questions sharing one definition means editing one silently edits the other, the exact bug this action exists to prevent being mistaken for.
  - 2. The copy lands immediately after the original with "copy" in its label, editable in place, because a copy dumped at the bottom of a long form is a scavenger hunt, and the builder's undo covers the act per the builder's discipline.
  - 3. All settings ride along: requiredness, validation, limits, help text, purpose lines and per-type options, because a copy that drops the quiet settings is a trap that publishes.
  - 4. The act works on a published form under the same versioning rules as any edit (FFM-008's family), because the question does not care whether the form is live, only that the change is versioned.
  - 5. A test duplicates a question with settings and asserts the deep copy, the new id and the landing position.
  - 6. A test edits the copy and asserts the original is untouched.
- **Data:** the new field row in the existing form schema; no new table.
- **API and events:** the builder write path. Event `form.field.duplicated`.
- **UI:** the duplicate action on the field menu with its undo toast.
- **Repo placement:** the builder `apps/web/src/components/forms/FieldEditor.tsx` (`new`), core copy helper `packages/core/src/forms/duplicate-field.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-008.
- **Acceptance:**
  - [ ] Deep copy, new id.
  - [ ] Lands beside the original, marked.
  - [ ] Every setting rides along.
  - [ ] Versioned like any edit.
- **Test plan:** a copy test; an independence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no field duplication exists.
- **Arabic and RTL:** The "copy" marker is translated; the action and toast mirror.

### DPQ-002 Answers, identity and publish state never copy, and the action says so where it lives

- **Parent / sub-features:** DPQ-001. Children DPQ-002.1 (the exclusions), DPQ-002.2 (the statement).
- **What it does:** The copy starts empty of answers and carries none of the original's response identity; the field menu states what does not copy.
- **Rules and edge cases:**
  - 1. No response data touches the copy: it is a new field with no answers, and the response table treats it as a new column, because answers belong to the question that was asked, and a copied question was never asked.
  - 2. The copy gets its own field id and its own export column, per the export family's stable-shape rule, because reusing the original's id would merge two questions' answers into one column.
  - 3. The copy does not inherit any per-field publish or visibility overrides beyond the form's own state: it publishes exactly when the form publishes, per FFM-008's no-stale-links discipline, because a field with its own secret publish state is a leak channel.
  - 4. The field menu's duplicate item shows one line naming the exclusions ("answers and identity do not copy"), because the one thing a user must not assume about a duplicate is that it brings the past with it.
  - 5. A test asserts the copy's response column is empty and separate.
  - 6. A test asserts the menu line names the exclusions.
- **Data:** no new storage.
- **API and events:** covered by DPQ-001's event.
- **UI:** the menu line and the new column in the response table.
- **Repo placement:** the builder component (`new`), tests (`new`).
- **Dependencies:** DPQ-001, FRS-002, FRS-007, FFM-008.
- **Acceptance:**
  - [ ] No answers copy.
  - [ ] New id and column.
  - [ ] The exclusions are stated.
- **Test plan:** a column test; a menu-line test.
- **Sources:** our design.
- **Baseline:** `[ ]` no exclusion rules exist.
- **Arabic and RTL:** The exclusions line is translated.

### DPQ-003 Conditions that pointed at the original keep pointing at it, and conditions on the original are copied with the reference rewritten

- **Parent / sub-features:** DPQ-001. Children DPQ-003.1 (inbound conditions), DPQ-003.2 (outbound conditions).
- **What it does:** FFM-005's conditional visibility survives duplication predictably: other fields' conditions on the original stay on the original; the copy's own conditions are copied with their self-references rewritten to the copy.
- **Rules and edge cases:**
  - 1. A condition on another field that shows or hides the original keeps pointing at the original, because that condition means the original question, and silently re-pointing it at the copy changes a live form's behavior without a word.
  - 2. A condition defined on the original ("show this question when...") copies to the copy with its references kept, because that condition is part of the question's definition the user asked to duplicate.
  - 3. A self-reference inside copied settings rewrites to the copy's new id, because a copied rule that still points at the original makes the copy's behavior depend on the original's answers, invisible to anyone reading the form.
  - 4. The copy's settings panel shows the resulting conditions plainly, per FFM-005's visibility rules, because the only way to trust a copied condition is to read where it points.
  - 5. A test duplicates a conditioned field and asserts inbound conditions stay and the copy's own conditions rewrite.
  - 6. A test reads the copy's panel and asserts the rewritten references display.
- **Data:** the condition rows in the existing form schema with the new field id.
- **API and events:** covered by DPQ-001's event.
- **UI:** the copy's conditions in the settings panel.
- **Repo placement:** core `packages/core/src/forms/duplicate-field.ts` (`new`), tests (`new`).
- **Dependencies:** DPQ-001, FFM-005.
- **Acceptance:**
  - [ ] Inbound conditions stay on the original.
  - [ ] The copy's own conditions copy and rewrite.
  - [ ] The panel shows where things point.
- **Test plan:** a rewrite test; a panel test.
- **Sources:** our design.
- **Baseline:** `[ ]` no condition handling on duplication exists.
- **Arabic and RTL:** The conditions display mirrors per FFM-005's rules.
