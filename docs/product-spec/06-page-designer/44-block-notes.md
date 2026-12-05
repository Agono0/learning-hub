# 06.44 Page designer: notes and annotations on a block

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the board and block settings code plus `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Page level comments and review are DSG-2100; this covers a note attached to a single block.

### DSG-4400 A note on one block

- **Parent / sub-features:** child of DSG-2100, children DSG-4400.1 (note), DSG-4400.2 (visibility), DSG-4400.3 (limits)
- **What it does:** Lets a designer leave a short note on a block for themselves, without it becoming a comment thread or a task.
- **Rules and edge cases:**
  - 1. A block holds at most one note of up to 280 characters, written by the designer.
  - 2. A note is visible in editing mode only and never appears in a shared page, a guest view or an export (DSG-2900, DSG-2800).
  - 3. A note is shown as a small marker on the block and opens in the block's settings, not as a popover over the page.
  - 4. A note never contains a mention, an assignee, a due date or a checkbox.
  - 5. Duplicating a block copies its note, and the copy's note is separate from then on.
  - 6. Deleting a block deletes its note with it, and the deletion is not announced separately.
  - 7. A test asserts a note never appears in an export or a guest payload.
- **Data:** one note string per block.
- **API and events:** none.
- **UI:** a marker on the block and a note field in settings.
- **Repo placement:** board, block settings.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] One note, 280 characters.
  - [ ] Editing mode only.
  - [ ] No mentions or dates.
  - [ ] Duplicate copies the note.
- **Test plan:** unit (payload exclusion), integration (duplicate a noted block).
- **Sources:** our design.
- **Baseline:** `[ ]` no block notes.
- **Arabic and RTL:** Note text follows its own direction; the marker mirrors.

### DSG-4401 Notes and shared edit access

- **Parent / sub-features:** child of DSG-4400, children DSG-4401.1 (owner), DSG-4401.2 (editor), DSG-4401.3 (limits)
- **What it does:** Decides who sees a note when a page is shared, since a note written for oneself is not necessarily for others.
- **Rules and edge cases:**
  - 1. A note is private to its author by default, and the owner never sees an editor's note.
  - 2. An editor never sees the owner's notes, since a note is a private scratchpad.
  - 3. A note is kept with the block, so if access is turned off the author keeps their own note (DSG-4201).
  - 4. A note is never shown to a viewer in any state, including shared view only.
  - 5. The note field states whose note it is, in one line, so there is no ambiguity about visibility.
  - 6. Deleting an editor's access deletes their notes on that page, since the blocks return to the owner alone.
  - 7. A test asserts the owner cannot read an editor's note through any path.
- **Data:** note with author scope.
- **API and events:** none.
- **UI:** a visibility line in the note field.
- **Repo placement:** board, sharing.
- **Dependencies:** DSG-4400, DSG-4200.
- **Acceptance:**
  - [ ] Notes private to their author.
  - [ ] Never shown to viewers.
  - [ ] Author keeps notes after access ends.
  - [ ] Editor notes deleted with access.
- **Test plan:** unit (read paths), integration (owner and editor fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no note visibility rules.
- **Arabic and RTL:** The visibility line is translated.

### DSG-4402 A block's note in history

- **Parent / sub-features:** child of DSG-4400, children DSG-4402.1 (history), DSG-4402.2 (restore), DSG-4402.3 (limits)
- **What it does:** Keeps notes from leaking into page history and from being restored over someone else's note.
- **Rules and edge cases:**
  - 1. A history entry records that a note changed, with the time, and never the note's text.
  - 2. Restoring a page version restores the block's note as it was for the person restoring, so an editor restoring does not receive the owner's note.
  - 3. A note deleted by a restore is recoverable only from the author's own undo within the session (DSG-4302).
  - 4. A history entry never holds a note's text in any field, including a diff.
  - 5. Comparing two versions (DSG-3200) shows notes as changed or unchanged, with no text.
  - 6. A note change does not create a history entry on its own; it rides with the next save.
  - 7. A test asserts no history entry or diff contains a note's text.
- **Data:** note change markers.
- **API and events:** none.
- **UI:** a changed marker in the history list.
- **Repo placement:** page save, page history.
- **Dependencies:** DSG-4400, DSG-4300.
- **Acceptance:**
  - [ ] History records a change, not the text.
  - [ ] Restore respects note authorship.
  - [ ] Diff shows changed only.
  - [ ] Note edits do not create entries alone.
- **Test plan:** unit (diff fields), integration (restore with two authors).
- **Sources:** our design.
- **Baseline:** `[ ]` no note history rules.
- **Arabic and RTL:** Not applicable beyond the marker label.

### DSG-4403 Finding blocks with notes

- **Parent / sub-features:** child of DSG-4400, children DSG-4403.1 (list), DSG-4403.2 (action), DSG-4403.3 (limits)
- **What it does:** Lets a designer find the blocks they left a note on, since a marker on a scrolled page is easy to miss.
- **Rules and edge cases:**
  - 1. A page settings list shows the blocks with notes, by block name and position, newest note first.
  - 2. Selecting an entry scrolls to the block and opens its note, without changing the page.
  - 3. The list shows only the author's own notes (DSG-4401 rule 1).
  - 4. The list is empty when there are no notes, and states that plainly rather than showing an example.
  - 5. The list never shows note text in the page's search results (DSG-3300).
  - 6. There is no global list across pages, since notes are page local scratch work.
  - 7. A test asserts the list contains only the current author's notes.
- **Data:** note index per page.
- **API and events:** none.
- **UI:** a notes list in page settings.
- **Repo placement:** page settings.
- **Dependencies:** DSG-4400.
- **Acceptance:**
  - [ ] List by block name and position.
  - [ ] Selecting scrolls and opens.
  - [ ] Author's notes only.
  - [ ] No note text in search.
- **Test plan:** unit (list scope), integration (select and scroll).
- **Sources:** our design.
- **Baseline:** `[ ]` no notes list.
- **Arabic and RTL:** The list mirrors; block names translated where ours.

### DSG-4404 Notes on a block that no longer exists

- **Parent / sub-features:** child of DSG-4400, children DSG-4404.1 (orphan), DSG-4404.2 (cleanup), DSG-4404.3 (limits)
- **What it does:** Handles a note left behind when its block is removed by another editor or by a restore.
- **Rules and edge cases:**
  - 1. A note whose block is gone is deleted with the block, and the author is not told separately.
  - 2. A note on a block that a restore replaced is kept only if the restored version had that block.
  - 3. No orphan notes are kept in storage, and a periodic check reports zero orphans.
  - 4. A note never blocks a block's deletion, and no confirmation mentions it.
  - 5. A note on a block inside a deleted container is deleted with the container.
  - 6. Notes are included in the page's storage figures (DSG-4104) only as part of the block count, not separately.
  - 7. A test asserts no orphan note rows remain after deleting a container.
- **Data:** note rows tied to blocks.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** board, page save.
- **Dependencies:** DSG-4400, DSG-4301.
- **Acceptance:**
  - [ ] Notes deleted with their blocks.
  - [ ] No orphan rows.
  - [ ] Deletion never blocked by a note.
  - [ ] Container deletion removes nested notes.
- **Test plan:** unit (orphan check), integration (restore over a noted block).
- **Sources:** our design.
- **Baseline:** `[ ]` no orphan handling.
- **Arabic and RTL:** Not applicable.

### DSG-4405 What notes are not

- **Parent / sub-features:** child of DSG-4400, children DSG-4405.1 (no tasks), DSG-4405.2 (wording), DSG-4405.3 (limits)
- **What it does:** Keeps notes from turning into a task system or a comment thread by accident.
- **Rules and edge cases:**
  - 1. A note has no assignee, no status, no due date and no reminder.
  - 2. A note cannot be converted into a task or a comment.
  - 3. A note is never sent to anyone, and no copy offers to share one.
  - 4. No copy calls a note a comment, a discussion or a review.
  - 5. The note field says in one line that it is private to the author and not shared.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no note field exists for an assignee, status or date.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the note field.
- **Repo placement:** strings.
- **Dependencies:** DSG-4400.
- **Acceptance:**
  - [ ] No assignee, status, date or reminder.
  - [ ] No conversion to task or comment.
  - [ ] Never shared.
  - [ ] Not called a comment or discussion.
- **Test plan:** unit (field schema), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.
