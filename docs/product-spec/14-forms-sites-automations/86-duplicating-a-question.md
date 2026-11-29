# 14.86 Duplicating a question

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns copying one field inside the editor: what carries over and where the copy lands. The field list is FFM-002's family; the question library is QLB-001's family; copying a whole form is FFM-008's family.

Read in the tree before writing:

- QLB-001 reuses questions across forms through the library; FFM-008 copies whole forms. The in-editor duplicate is the small everyday act between them, and its rules are about not surprising the owner with what copied.

### DQP-001 Duplicating a field copies its configuration, lands the copy right after the original, and never copies responses

- **Parent / sub-features:** root of 14.86, in FFM-001's editor family. Children DQP-002 (what carries over), DQP-003 (the small-screen and keyboard path).
- **What it does:** A duplicate action on any field inserts an exact copy immediately below it with a fresh key; responses and per-response data never copy.
- **Rules and edge cases:**
  - 1. The copy gets a fresh field key, per the key-stability rule (FFM-002's family), because two fields sharing a key is how responses overwrite each other.
  - 2. The copy lands directly after the original with its label suffixed "(copy)" in the form's language, because a copy dropped at the bottom of a long form is a copy nobody finds.
  - 3. Responses never copy: the new field starts with zero answers, because response data belongs to respondents, not to the clipboard.
  - 4. Duplicating is an editor act, undoable with the editor's ordinary undo, because an act this frequent must cost nothing to reverse.
  - 5. A test duplicates every field type and asserts fresh keys, placement and empty state.
- **Data:** the form schema row only; no new storage.
- **API and events:** the form schema write path. Event `form.field_duplicated`.
- **UI:** the field's duplicate action and the placed copy.
- **Repo placement:** core `packages/core/src/forms/editor.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-002.
- **Acceptance:**
  - [ ] Fresh key, placed after.
  - [ ] Labeled as a copy.
  - [ ] Undoable.
- **Test plan:** an all-types test.
- **Sources:** our design.
- **Baseline:** `[ ]` no in-editor duplicate exists; the library (QLB-001) is the only reuse path.
- **Arabic and RTL:** The copy suffix is translated.

### DQP-002 Settings, choices and logic copy with the field; links from other fields' logic are stated, not silently kept or silently dropped

- **Parent / sub-features:** DQP-001. Children DQP-002.1 (what copies), DQP-002.2 (the logic question).
- **What it does:** The copy carries the field's type, settings, choices, validations and its own outgoing logic; other fields' logic pointing at the original keeps pointing at the original, with the fact stated on the copy.
- **Rules and edge cases:**
  - 1. The field's own configuration copies whole, including validations and outgoing conditions, because a duplicate that loses its rules is a re-typing exercise with extra steps.
  - 2. Inbound logic (other fields that show or branch on the original) is not duplicated onto the copy; the copy's editor line says "other fields' rules still point to the original", because silently retargeting logic changes the form's behavior in ways the owner did not ask for, and silently copying it doubles branches they cannot see.
  - 3. Matrix rows and columns (MAT-001's family) copy as their own stable keys within the copy, because row-key collisions between the original and the copy would corrupt both fields' data.
  - 4. Consent fields (CSN-001's family) copy their text as a new version on the copy's first edit cycle, per the versioning rule, because two consent fields must never share a mutable text version.
  - 5. A test duplicates a field with outbound and inbound logic and asserts the stated behavior on both directions.
- **Data:** no new storage.
- **API and events:** the schema write path.
- **UI:** the copy's logic note in the editor.
- **Repo placement:** core `packages/core/src/forms/editor.ts` (`new`), tests (`new`).
- **Dependencies:** DQP-001, FFM-006, MAT-001, CSN-001.
- **Acceptance:**
  - [ ] Configuration copies whole.
  - [ ] Inbound logic stated, not moved.
  - [ ] No key collisions anywhere.
- **Test plan:** a logic-directions test.
- **Sources:** our design.
- **Baseline:** `[ ]` no duplicate-behavior rules exist.
- **Arabic and RTL:** The editor note is translated.

### DQP-003 The duplicate action lives on the field, in the keyboard flow, and in the overflow - one gesture everywhere

- **Parent / sub-features:** DQP-001. Children DQP-003.1 (the placements), DQP-003.2 (the feedback).
- **What it does:** Duplicate is available from the field's overflow menu and a stated keyboard shortcut in the editor; the copy lands with focus on its label for immediate renaming.
- **Rules and edge cases:**
  - 1. One action in both placements with the same result, per the one-gesture discipline, because a shortcut and a menu item that behave differently are two features pretending to be one.
  - 2. Focus lands on the copy's label field with the suffix selected, because the first thing anyone does after duplicating is rename, and the editor should meet them there.
  - 3. The action is never on the public form, only in the editor, because respondent-facing duplication is not a concept.
  - 4. A test drives both placements and asserts identical results and the focus behavior.
- **Data:** no new storage.
- **API and events:** none.
- **UI:** the two placements and the focus behavior.
- **Repo placement:** the form editor, tests (`new`).
- **Dependencies:** DQP-001, FFM-001.
- **Acceptance:**
  - [ ] Same act in both placements.
  - [ ] Focus on rename.
  - [ ] Editor-only.
- **Test plan:** a placements test.
- **Sources:** our design.
- **Baseline:** `[ ]` no duplicate placements exist.
- **Arabic and RTL:** The shortcut works in both layouts.
