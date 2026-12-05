# 14.87 Moving a question

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns reordering fields in the editor: the gestures, the rules across pages, and what order means elsewhere. The editor is FFM-001's family; pages are the multi-page family's; logic is FFM-006's family.

Read in the tree before writing:

- The field list is ordered on the form schema; nothing in the editor family owns the act of moving a field. Order drives presentation, logic evaluation and the summary, so moving is a small act with three audiences.

### MVQ-001 A field moves by drag, by keyboard, and by a move action, and the three are one act with one result

- **Parent / sub-features:** root of 14.87, in FFM-001's editor family. Children MVQ-002 (moving across pages), MVQ-003 (what order changes and what it never touches).
- **What it does:** The owner drags a field to a new position, uses the keyboard move commands, or picks move-up/move-down from the overflow; all three reorder the same single list.
- **Rules and edge cases:**
  - 1. All three gestures produce the identical result and are undoable as one step, per the one-gesture discipline, because a drag that behaves differently from a keyboard move is an accessibility bug dressed as a feature.
  - 2. The keyboard path moves the focused field one position per command with the position announced, because a keyboard user reordering blind is a keyboard user leaving.
  - 3. Dragging shows a live placeholder where the field will land, because a drag with no landing preview is a guessing game with a mouse.
  - 4. Moving a field changes presentation order only: keys, data, and responses are untouched, per the key-stability rule (FFM-002's family), because reordering must never be a data operation.
  - 5. A test reorders by all three gestures and asserts identical final order and one undo step each.
- **Data:** the order on the form schema; no new storage.
- **API and events:** the schema write path. Event `form.fields_reordered`.
- **UI:** the three gestures in the editor.
- **Repo placement:** core `packages/core/src/forms/editor.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-002.
- **Acceptance:**
  - [ ] Three gestures, one result.
  - [ ] Keyboard announced.
  - [ ] Undoable as one step.
- **Test plan:** a three-gestures test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reorder behavior is specified in the editor family.
- **Arabic and RTL:** Drag direction and keyboard arrows mirror.

### MVQ-002 Moving a field across pages carries its logic intact and says so, and a page emptied by a move is offered for removal

- **Parent / sub-features:** MVQ-001. Children MVQ-002.1 (cross-page moves), MVQ-002.2 (the emptied page).
- **What it does:** A field can move to another page by the same gestures; its own logic travels with it; a page left empty by the move is flagged for removal, not silently deleted.
- **Rules and edge cases:**
  - 1. The field's outbound and inbound logic survives the move unchanged, because logic refers to field keys, not positions, and moving presentation must never rewire behavior.
  - 2. A condition that depends on page order (the multi-page family's page rules) is stated on the field after the move when it now reads oddly ("shown after a later page"), because a rule that no longer makes sense in the new order deserves a flag, not silence.
  - 3. An emptied page is offered for removal with one click, never auto-deleted, because a page might be empty for five minutes while the owner rearranges, and auto-deleting structure under someone's hands is how trust dies.
  - 4. The move is one undo step across pages too, per MVQ-001 rule 1.
  - 5. A test moves a field across pages and asserts logic integrity, the odd-rule flag and the undo.
- **Data:** no new storage.
- **API and events:** the schema write path.
- **UI:** the cross-page drag target, the emptied-page offer, the odd-rule flag.
- **Repo placement:** core `packages/core/src/forms/editor.ts` (`new`), tests (`new`).
- **Dependencies:** MVQ-001, FFM-006, FFM-007.
- **Acceptance:**
  - [ ] Logic intact across pages.
  - [ ] Odd rules flagged.
  - [ ] Empty pages offered, not deleted.
- **Test plan:** a cross-page test.
- **Sources:** our design.
- **Baseline:** `[ ]` no cross-page move behavior exists.
- **Arabic and RTL:** The flags and offers are translated.

### MVQ-003 The new order shows everywhere order matters, immediately: preview, public form, summary, and no stale snapshots

- **Parent / sub-features:** MVQ-001. Children MVQ-003.1 (propagation), MVQ-003.2 (what never changes).
- **What it does:** The reordered list reflects at once in the editor preview and the live public form; the summary and inbox keep their own stated orderings.
- **Rules and edge cases:**
  - 1. The live form reflects the new order on next load, per the publish family's propagation rules, because a "saved" order that shows up tomorrow is not saved.
  - 2. Responses already submitted keep their recorded field order snapshot where the response view uses one, per the response-record discipline (FRS-001's family), because a historical response must show the form as it was answered, not as it is now.
  - 3. The summary's per-question sections follow the current order for new viewing, stated, because the summary is a live view, not a historical record.
  - 4. Export column order follows the current order at export time, per the export family's rules (FRS-007), stated in the export's own entry, because column order in a data file is a contract with the consumer and must be one rule, not a mood.
  - 5. A test reorders, reloads the public form, and asserts the order in preview, public form and a fresh export.
- **Data:** no new storage.
- **API and events:** the publish propagation path.
- **UI:** the affected surfaces.
- **Repo placement:** the publish path beside FRS-004's family, tests (`new`).
- **Dependencies:** MVQ-001, FRS-004, FRS-001, FRS-007.
- **Acceptance:**
  - [ ] Immediate propagation.
  - [ ] Historical responses keep their snapshot.
  - [ ] One stated export-order rule.
- **Test plan:** a propagation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no order-propagation rules exist.
- **Arabic and RTL:** No new copy.
