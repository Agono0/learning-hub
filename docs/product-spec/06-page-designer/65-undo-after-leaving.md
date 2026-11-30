# 06.65 Page designer: undo after leaving the page

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from the designer shell, the undo stack and the local draft code. Everything below is our design unless a Sources line says otherwise. Undo inside a session is DSG-4300s and versions are DSG-4300s in file 43; this covers what survives closing the editor.

### DSG-6500 The undo stack when the editor closes

- **Parent / sub-features:** child of DSG-4300, children DSG-6500.1 (cleared), DSG-6500.2 (what remains), DSG-6500.3 (limits)
- **What it does:** Decides whether a designer can undo work after leaving, since an undo that silently disappears is worse than none.
- **Rules and edge cases:**
  - 1. The undo stack is cleared when the editor closes, whether the page was saved or not.
  - 2. The designer is told once, when the editor opens, that undo applies to this session only.
  - 3. Unsaved work is kept by the local draft (DSG-5700), and the draft is not an undo stack: it holds the current unsaved state and not the steps before it.
  - 4. Reopening a page with a draft gives a designer the draft applied and an empty undo stack, so the first undo after reopening does nothing.
  - 5. The app never offers an undo across a reload, and no copy implies one.
  - 6. A test asserts the stack is empty on open and that the first undo after reopening does nothing.
  - 7. A test asserts the session line appears once per editor open.
- **Data:** undo stack.
- **API and events:** none.
- **UI:** the editor and one line.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-4300.
- **Acceptance:**
  - [ ] Cleared on close.
  - [ ] Session only, stated.
  - [ ] Draft is not an undo stack.
  - [ ] First undo after reopening does nothing.
- **Test plan:** unit (stack lifecycle), integration (close and reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the stack across sessions.
- **Arabic and RTL:** The line is translated.

### DSG-6501 Undoing a save

- **Parent / sub-features:** child of DSG-6500, children DSG-6501.1 (after save), DSG-6501.2 (window), DSG-6501.3 (limits)
- **What it does:** Handles the moment after a save, when a designer realises the save was wrong.
- **Rules and edge cases:**
  - 1. After a save the undo stack is kept, so a designer can undo the change they just saved within the same session.
  - 2. Undoing a saved change makes the page unsaved again, with the undone state on screen.
  - 3. Saving again writes the undone state as a new version, and the earlier version stays in page history (DSG-4300).
  - 4. The app never undoes a save by rewriting the earlier version, since history keeps both.
  - 5. Undo after a save is limited to the same session, so it is gone once the editor closes.
  - 6. A test asserts undo after save marks the page unsaved and keeps both versions.
  - 7. A test asserts the earlier version is unchanged in history.
- **Data:** undo stack, versions.
- **API and events:** none.
- **UI:** the editor.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-6500.
- **Acceptance:**
  - [ ] Stack kept after save.
  - [ ] Undo marks unsaved.
  - [ ] Both versions in history.
  - [ ] Never rewrites the earlier version.
- **Test plan:** unit (save then undo), integration (check history).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for undo after save.
- **Arabic and RTL:** Not applicable.

### DSG-6502 Undo when the page changed in another tab

- **Parent / sub-features:** child of DSG-6500, children DSG-6502.1 (reload), DSG-6502.2 (refused save), DSG-6502.3 (limits)
- **What it does:** Keeps an undo from being applied on top of a page that moved on without it.
- **Rules and edge cases:**
  - 1. Reloading a page to take a newer version clears the undo stack (DSG-5800 rule 4).
  - 2. After a save is refused because the page changed elsewhere, undo still works inside the refused tab, since it is undoing that tab's own steps.
  - 3. An undo in a refused tab never touches the saved page, since nothing from that tab was saved.
  - 4. The stack is cleared when the designer copies their changes out and closes the tab.
  - 5. The app never merges a stack from another tab and never offers to undo another tab's step.
  - 6. A test asserts a reload clears the stack and that an undo in a refused tab stays local.
  - 7. A test asserts no cross tab undo exists.
- **Data:** undo stack, page version.
- **API and events:** none.
- **UI:** the editor.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-6500, DSG-5800.
- **Acceptance:**
  - [ ] Reload clears the stack.
  - [ ] Undo works in a refused tab.
  - [ ] Never touches the saved page.
  - [ ] No cross tab undo.
- **Test plan:** integration (two tabs), unit (no merge).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the stack across tabs.
- **Arabic and RTL:** Not applicable.

### DSG-6503 Undo after access changes

- **Parent / sub-features:** child of DSG-6500, children DSG-6503.1 (lost access), DSG-6503.2 (gained), DSG-6503.3 (limits)
- **What it does:** Keeps the stack from outliving the right to edit the page.
- **Rules and edge cases:**
  - 1. Where a designer loses edit access while the editor is open, the stack is cleared and the editor becomes read only (DSG-5803 rule 2).
  - 2. Undo is absent rather than disabled in a read only editor, since the stack is gone.
  - 3. Gaining edit access again on the same page starts a new stack from the current state.
  - 4. The stack never contains a step taken by another person, and an editor's undo only reverses their own session's steps.
  - 5. The app never keeps a stack on the server and never sends undo steps anywhere.
  - 6. A test asserts the stack is cleared on losing access and that it never holds another person's step.
  - 7. A test asserts no undo data leaves the device.
- **Data:** undo stack, access state.
- **API and events:** none.
- **UI:** the editor per access state.
- **Repo placement:** designer shell, sharing.
- **Dependencies:** DSG-6500, DSG-5803.
- **Acceptance:**
  - [ ] Cleared on lost access.
  - [ ] Absent in read only.
  - [ ] New stack after access returns.
  - [ ] Never transmitted.
- **Test plan:** integration (unshare while open), unit (no transmission).
- **Sources:** our design.
- **Baseline:** `[ ]` no access rule for the stack.
- **Arabic and RTL:** Not applicable.

### DSG-6504 What undo never promises

- **Parent / sub-features:** child of DSG-6500, children DSG-6504.1 (no permanence), DSG-6504.2 (wording), DSG-6504.3 (limits)
- **What it does:** States that undo is a short lived convenience and that page history is the record.
- **Rules and edge cases:**
  - 1. No copy says anything can be undone at any time, and the help states that undo lasts for the session, in one sentence.
  - 2. Undo never restores a deleted page, a deleted block's data or a removed note, and those have their own rules.
  - 3. There is no redo across a session, no undo history list and no way to jump back several steps.
  - 4. No copy calls undo a backup, a snapshot or a restore.
  - 5. Page history, not undo, is the record of what changed and who changed it (DSG-4300).
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no undo string uses backup, snapshot or restore.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6500.
- **Acceptance:**
  - [ ] No any time claim.
  - [ ] No deleted data restored.
  - [ ] No history list or multi step jump.
  - [ ] History is the record, stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
