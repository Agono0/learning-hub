# 06.43 Page designer: page history and restoring

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the page save and version code plus `apps/web/src/components/dashboard/widgets.tsx`. Everything below is our design unless a Sources line says otherwise. Comparing two versions is DSG-3200; this covers what history is kept and how a page is restored.

### DSG-4300 What history is kept for a page

- **Parent / sub-features:** child of DSG-3100, children DSG-4300.1 (entries), DSG-4300.2 (retention), DSG-4300.3 (limits)
- **What it does:** Keeps a bounded, honest record of changes to a page, so a mistake can be undone without keeping every keystroke forever.
- **Rules and edge cases:**
  - 1. A history entry is written per save, not per keystroke, and holds the time, the display name of who saved, and the block count.
  - 2. At most 50 entries are kept per page, and the oldest is dropped when a new one arrives.
  - 3. An entry holds the page's blocks and settings as they were, so a restore is possible from it.
  - 4. An entry never holds bound values, only the bindings, and a restore re-reads them (DSG-3803).
  - 5. An entry never holds a guest link token (DSG-2900).
  - 6. History is kept per page and is not shared with a viewer or an editor.
  - 7. A test asserts an entry contains no guest token and no bound values.
- **Data:** page history entries.
- **API and events:** none.
- **UI:** a history list in page settings.
- **Repo placement:** page save, page settings.
- **Dependencies:** DSG-3100, DSG-3200.
- **Acceptance:**
  - [ ] Per save, not per keystroke.
  - [ ] 50 entry cap.
  - [ ] Blocks and settings only.
  - [ ] No tokens or bound values.
- **Test plan:** unit (entry contents, cap), integration (save and list).
- **Sources:** our design.
- **Baseline:** `[ ]` no page history.
- **Arabic and RTL:** Times and names use locale formats and their own script.

### DSG-4301 Restoring an earlier version

- **Parent / sub-features:** child of DSG-4300, children DSG-4301.1 (restore), DSG-4301.2 (safety), DSG-4301.3 (limits)
- **What it does:** Puts a page back to an earlier state in one action, without losing the state it was in.
- **Rules and edge cases:**
  - 1. Restoring from an entry writes the entry's blocks and settings to the page as a new save, so the restored state itself becomes a history entry.
  - 2. Restoring never deletes history, so a restore can itself be undone from the entry written just before it.
  - 3. The confirmation names the entry's time and block count, so the user knows what they are going back to.
  - 4. A restore is refused while someone else is editing the page with edit access (DSG-4202), with one line naming the conflict.
  - 5. Bindings are restored as references and re-read after the restore, and the page shows the read state (DSG-4101).
  - 6. A restore does not change the page's access state, its title or its guest links.
  - 7. A test asserts a restore can be undone from the entry created by the restore.
- **Data:** restore operations.
- **API and events:** none.
- **UI:** a restore action per entry with one confirmation.
- **Repo placement:** page save, page settings.
- **Dependencies:** DSG-4300.
- **Acceptance:**
  - [ ] Restore as a new save.
  - [ ] History never deleted by a restore.
  - [ ] Confirmation names time and block count.
  - [ ] Access state and links unchanged.
- **Test plan:** integration (restore then undo the restore), unit (conflict refusal).
- **Sources:** our design.
- **Baseline:** `[ ]` no restore path.
- **Arabic and RTL:** Confirmation translated; the entry list mirrors.

### DSG-4302 Undoing the last change

- **Parent / sub-features:** child of DSG-4300, children DSG-4302.1 (undo), DSG-4302.2 (scope), DSG-4302.3 (limits)
- **What it does:** Gives a quick undo for the last change while the designer is still on the page, separate from the longer history.
- **Rules and edge cases:**
  - 1. Undo covers the last change made in this editing session, and redo restores it.
  - 2. The undo stack holds at most 20 changes and is cleared when the page is closed.
  - 3. Undo is available from a keyboard shortcut and from a control, and both do the same thing.
  - 4. Undo never crosses a save boundary: after a save, the earlier state is reached from history (DSG-4301), not from undo.
  - 5. A change made by another editor is not in this editor's undo stack and is never undone by it.
  - 6. Undo of a delete restores the block with its settings and its binding.
  - 7. A test asserts undo cannot reach a state before the last save.
- **Data:** per session undo stack.
- **API and events:** none.
- **UI:** an undo control and a shortcut.
- **Repo placement:** board editing.
- **Dependencies:** DSG-4301.
- **Acceptance:**
  - [ ] Undo and redo within a session.
  - [ ] 20 change cap, cleared on close.
  - [ ] Never crosses a save.
  - [ ] Undo of a delete restores settings and binding.
- **Test plan:** unit (stack boundary), integration (delete and undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no undo.
- **Arabic and RTL:** Control label translated; the shortcut key stays Latin.

### DSG-4303 History on a page that was deleted

- **Parent / sub-features:** child of DSG-4300, children DSG-4303.1 (delete), DSG-4303.2 (restore), DSG-4303.3 (limits)
- **What it does:** Decides whether a deleted page can come back and how long its history survives the deletion.
- **Rules and edge cases:**
  - 1. Deleting a page moves it to a deleted list for 30 days, with its history intact.
  - 2. Restoring from the deleted list brings the page back private, with a new guest link if it had one.
  - 3. After 30 days the page and its history are removed, and no copy remains.
  - 4. The deleted list shows the page title, the deletion time and the block count, and nothing else.
  - 5. Deleting a page never deletes the source data its blocks read.
  - 6. A page deleted by the account deletion path skips the 30 days and is removed at once.
  - 7. A test asserts a restored page is private even if it was shared before deletion.
- **Data:** deleted page list.
- **API and events:** none.
- **UI:** a deleted list with a restore action.
- **Repo placement:** board, page save.
- **Dependencies:** DSG-4301.
- **Acceptance:**
  - [ ] 30 day window with history.
  - [ ] Restored pages come back private.
  - [ ] Removed after 30 days.
  - [ ] Account deletion skips the window.
- **Test plan:** time travel test (past 30 days), integration (restore a shared page).
- **Sources:** our design.
- **Baseline:** `[ ]` no deleted list.
- **Arabic and RTL:** The list mirrors; titles keep their script.

### DSG-4304 History and shared pages

- **Parent / sub-features:** child of DSG-4300, children DSG-4304.1 (visibility), DSG-4304.2 (attribution), DSG-4304.3 (limits)
- **What it does:** Keeps history useful for a shared page without exposing the owner's other work or an editor's identity beyond a display name.
- **Rules and edge cases:**
  - 1. An editor of a shared page sees the page's history entries but cannot restore to an entry from before they had access.
  - 2. The owner sees every entry, with display names for edits made by others.
  - 3. A display name is the only attribution kept, and no account identifier appears in an entry.
  - 4. An editor's restore is recorded with their display name like any other save.
  - 5. History never reveals the owner's other pages, sources or settings.
  - 6. When access is turned off, an editor's access to history ends with it (DSG-4201).
  - 7. A test asserts an entry holds no account identifier and no reference to another page.
- **Data:** history entries with display names.
- **API and events:** none.
- **UI:** the history list for editors with restore limited.
- **Repo placement:** sharing, page settings.
- **Dependencies:** DSG-4301, DSG-4200.
- **Acceptance:**
  - [ ] Editors see entries, restore limited.
  - [ ] Display name only.
  - [ ] No other pages or sources revealed.
  - [ ] Access off ends history access.
- **Test plan:** unit (entry fields), integration (editor restore before access).
- **Sources:** our design.
- **Baseline:** `[ ]` no shared history rules.
- **Arabic and RTL:** The list mirrors; names keep their script.

### DSG-4305 What history does not promise

- **Parent / sub-features:** child of DSG-4300, children DSG-4305.1 (no backup), DSG-4305.2 (wording), DSG-4305.3 (limits)
- **What it does:** States that history is a convenience on this device's data, not a backup or an archive.
- **Rules and edge cases:**
  - 1. No copy calls history a backup, a restore point or an archive.
  - 2. No copy promises that every change is recoverable, since history is capped at 50 entries.
  - 3. The help text says history keeps the last 50 saves and that older ones are dropped, in one sentence.
  - 4. No copy promises history survives account deletion or a device change beyond what sync provides.
  - 5. No copy promises a version number or a labelled release, since entries are saves.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no history string uses the words backup or archive.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in the history panel.
- **Repo placement:** strings.
- **Dependencies:** DSG-4300.
- **Acceptance:**
  - [ ] No backup or archive wording.
  - [ ] 50 save cap stated.
  - [ ] No recovery guarantee.
  - [ ] No version number claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated with the same limits.
