# 06.82 Page designer: undo after closing the page

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the designer shell and the page history. Everything below is our design unless a Sources line says otherwise. Undo within a visit is DSG-4300 and the history is DSG-4300; this covers undo after the page is closed.

### DSG-8200 Undo when the page is opened again

- **Parent / sub-features:** child of DSG-4300, children DSG-8200.1 (empty), DSG-8200.2 (history), DSG-8200.3 (limits)
- **What it does:** States plainly that a new visit starts with nothing to undo, rather than offering an undo that does nothing.
- **Rules and edge cases:**
  - 1. Opening a page starts with an empty undo stack, and the undo control is not shown until the user changes something.
  - 2. The page's history still holds the earlier changes, and history is the way back to them.
  - 3. Undo never reaches a change made in an earlier visit.
  - 4. The app never restores an undo stack from a saved draft.
  - 5. A test asserts undo is absent on open.
  - 6. A test asserts history holds the earlier changes.
  - 7. A test asserts no stack restore path exists.
- **Data:** undo stack, page history.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-4300.
- **Acceptance:**
  - [ ] Empty stack on open.
  - [ ] Undo hidden until a change.
  - [ ] History keeps the rest.
  - [ ] Never restored.
- **Test plan:** unit (stack), integration (reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` undo scope across visits unstated.
- **Arabic and RTL:** Not applicable.

### DSG-8201 How deep undo goes in one visit

- **Parent / sub-features:** child of DSG-8200, children DSG-8201.1 (depth), DSG-8201.2 (beyond), DSG-8201.3 (limits)
- **What it does:** Sets a depth so a long session of edits does not grow without a limit.
- **Rules and edge cases:**
  - 1. Undo holds the last 50 changes in a visit, and a change past that drops the oldest.
  - 2. Where the oldest has been dropped, the undo control states that no more undo is available.
  - 3. The 50 changes are counted as user actions and not as keystrokes.
  - 4. The app never grows the stack past 50 and never keeps a dropped change anywhere.
  - 5. A test asserts the 51st change drops the oldest.
  - 6. A test asserts the control states the end.
  - 7. A test asserts a keystroke is not a step.
- **Data:** undo stack.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8200.
- **Acceptance:**
  - [ ] 50 steps.
  - [ ] Oldest dropped.
  - [ ] End stated.
  - [ ] Actions, not keystrokes.
- **Test plan:** unit (depth), integration (51 changes).
- **Sources:** our design.
- **Baseline:** `[ ]` no depth rule.
- **Arabic and RTL:** Not applicable.

### DSG-8202 What undo does not cover

- **Parent / sub-features:** child of DSG-8200, children DSG-8202.1 (list), DSG-8202.2 (save), DSG-8202.3 (limits)
- **What it does:** Keeps a user from expecting undo to reach a change it cannot.
- **Rules and edge cases:**
  - 1. Undo covers adding, removing, moving, resizing and changing a block's settings.
  - 2. Undo does not cover saving, deleting the page, sharing it or renaming it.
  - 3. Undo does not cover a change another editor made (DSG-7000).
  - 4. The app never claims an action is undoable when it is not, and the shortcut list states the coverage.
  - 5. A test asserts each covered action undoes.
  - 6. A test asserts a save is not undoable.
  - 7. A test asserts the coverage is stated.
- **Data:** undo stack.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8200.
- **Acceptance:**
  - [ ] Five covered actions.
  - [ ] Save not undoable.
  - [ ] Other editors not undoable.
  - [ ] Coverage stated.
- **Test plan:** unit (each action), integration (save).
- **Sources:** our design.
- **Baseline:** `[ ]` coverage unstated.
- **Arabic and RTL:** Not applicable.

### DSG-8203 Undo after a save that failed

- **Parent / sub-features:** child of DSG-8200, children DSG-8203.1 (kept), DSG-8203.2 (retry), DSG-8203.3 (limits)
- **What it does:** Keeps a failed save from clearing what the user could undo.
- **Rules and edge cases:**
  - 1. A failed save leaves the undo stack as it was, and every earlier change can still be undone.
  - 2. Undoing after a failed save changes the page and leaves it unsaved, and the header states that.
  - 3. The app never clears the stack because a save failed or because a save succeeded.
  - 4. The header's unsaved mark appears after any change and clears only on a save that succeeded.
  - 5. A test asserts the stack survives a failed save.
  - 6. A test asserts the unsaved mark appears.
  - 7. A test asserts no clear on save.
- **Data:** undo stack, save state.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8200.
- **Acceptance:**
  - [ ] Stack kept on failure.
  - [ ] Undo works after failure.
  - [ ] Unsaved mark correct.
  - [ ] Never cleared by save.
- **Test plan:** unit (failure), integration (save then check).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a failed save.
- **Arabic and RTL:** The mark is translated.

### DSG-8204 What undo does not promise

- **Parent / sub-features:** child of DSG-8200, children DSG-8204.1 (no restore point), DSG-8204.2 (wording), DSG-8204.3 (limits)
- **What it does:** Keeps undo from being described as a restore point or a version history.
- **Rules and edge cases:**
  - 1. No copy calls undo a restore point, a snapshot, a checkpoint or a version history.
  - 2. The app keeps no snapshot of a page beyond the 50 changes.
  - 3. No copy offers to undo a change made on another device.
  - 4. The help states what undo covers and that it ends when the page is closed, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no snapshot store exists.
  - 7. A test asserts no cross device undo path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8200.
- **Acceptance:**
  - [ ] No restore point wording.
  - [ ] No snapshot kept.
  - [ ] No cross device undo.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no store).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
