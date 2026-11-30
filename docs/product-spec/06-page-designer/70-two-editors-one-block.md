# 06.70 Page designer: two editors on the same block

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the designer shell, the layout save route and the block settings code. Everything below is our design unless a Sources line says otherwise. Concurrent editors on a page are DSG-4200s and two tabs by one person are DSG-5800s; this covers two people touching one block.

### DSG-7000 Two editors moving the same block

- **Parent / sub-features:** child of DSG-4200, children DSG-7000.1 (last write), DSG-7000.2 (notice), DSG-7000.3 (limits)
- **What it does:** Settles who wins when two people move one block, since a silent overwrite is a change nobody agreed to.
- **Rules and edge cases:**
  - 1. The later save wins for that block's position, and the earlier editor's save is not reverted afterwards.
  - 2. The editor whose save lost sees one line naming the block that changed elsewhere, on the next load of the page.
  - 3. The line never names the other person, and no copy says who moved it.
  - 4. A block moved by two editors never ends up with two positions or a merged size.
  - 5. The page's history records both saves with their times, so the sequence can be read afterwards (DSG-4300).
  - 6. A test asserts the later save wins and that the earlier editor sees the line.
  - 7. A test asserts the line names no person.
- **Data:** block position, page version.
- **API and events:** none.
- **UI:** a line on the page.
- **Repo placement:** designer shell, layout save.
- **Dependencies:** DSG-4200.
- **Acceptance:**
  - [ ] Later save wins.
  - [ ] Earlier editor told once.
  - [ ] Nobody named.
  - [ ] History keeps both saves.
- **Test plan:** unit (write order), integration (two editors).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for one block.
- **Arabic and RTL:** The line is translated.

### DSG-7001 Two editors in one block's settings

- **Parent / sub-features:** child of DSG-7000, children DSG-7001.1 (open), DSG-7001.2 (save), DSG-7001.3 (limits)
- **What it does:** Keeps two open settings panels from writing each other's fields without a word.
- **Rules and edge cases:**
  - 1. Two editors can have the same block's settings open at once, and neither is locked out.
  - 2. A save writes only the fields that editor changed, and leaves the other editor's fields as they were saved.
  - 3. Where both changed the same field, the later save wins and the earlier editor sees one line naming that field.
  - 4. The line appears when that editor next opens the panel, not while they are typing.
  - 5. A test asserts a save writes only changed fields.
  - 6. A test asserts a same field conflict is named.
  - 7. A test asserts the line does not interrupt typing.
- **Data:** block settings per field.
- **API and events:** none.
- **UI:** the settings panel.
- **Repo placement:** designer shell, block settings.
- **Dependencies:** DSG-7000.
- **Acceptance:**
  - [ ] No lock out.
  - [ ] Only changed fields written.
  - [ ] Conflict named on the field.
  - [ ] Never interrupts typing.
- **Test plan:** unit (field level save), integration (two editors).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for one panel.
- **Arabic and RTL:** The line is translated.

### DSG-7002 One editor deleting what the other is editing

- **Parent / sub-features:** child of DSG-7000, children DSG-7002.1 (deleted), DSG-7002.2 (content), DSG-7002.3 (limits)
- **What it does:** Handles a block deleted by one editor while the other has it selected or open.
- **Rules and edge cases:**
  - 1. A block deleted elsewhere disappears from the other editor's page on their next save or load, with one line naming it.
  - 2. The other editor's unsaved settings for that block are not written, since the block is gone.
  - 3. A save from the other editor never recreates the block.
  - 4. The editor can undo their own earlier changes to the page, and undo never recreates a block deleted by someone else.
  - 5. A test asserts the block is not recreated by a save.
  - 6. A test asserts unsaved settings for it are not written.
  - 7. A test asserts undo does not recreate it.
- **Data:** block existence.
- **API and events:** none.
- **UI:** the page and one line.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7000.
- **Acceptance:**
  - [ ] Deletion noticed.
  - [ ] Nothing written for it.
  - [ ] Never recreated.
  - [ ] Undo never recreates.
- **Test plan:** integration (delete while another editor is open), unit (no recreate).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a concurrent delete.
- **Arabic and RTL:** The line is translated.

### DSG-7003 What two editors are told about each other

- **Parent / sub-features:** child of DSG-7000, children DSG-7003.1 (nothing), DSG-7003.2 (no presence), DSG-7003.3 (limits)
- **What it does:** Keeps one editor from learning who else is on a page, since that is not needed to avoid a conflict.
- **Rules and edge cases:**
  - 1. No presence indicator, no cursor of another editor, no avatar and no list of who is viewing the page.
  - 2. A conflict line never names a person, an account or a time of day when someone else edited.
  - 3. The page's history does name who saved, since history is the record of changes (DSG-4300).
  - 4. The app never shows when another editor is typing or how long they have been on the page.
  - 5. A test asserts no presence element is rendered.
  - 6. A test asserts a conflict line names nobody.
  - 7. A test asserts history still names the saver.
- **Data:** none.
- **API and events:** none.
- **UI:** the editor.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7000.
- **Acceptance:**
  - [ ] No presence or cursors.
  - [ ] Conflict lines name nobody.
  - [ ] History names the saver.
  - [ ] No typing indicator.
- **Test plan:** unit (no presence), integration (two editors).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule about presence.
- **Arabic and RTL:** Not applicable.

### DSG-7004 What concurrent editing does not promise

- **Parent / sub-features:** child of DSG-7000, children DSG-7004.1 (no real time), DSG-7004.2 (wording), DSG-7004.3 (limits)
- **What it does:** States that editing is not real time and that nothing is merged, since both would be untrue here.
- **Rules and edge cases:**
  - 1. Two editors do not see each other's changes live, and a page updates on a save or a load.
  - 2. There is no merge, no three way merge and no automatic resolution beyond the later save winning.
  - 3. No copy calls the editor real time, collaborative or live.
  - 4. There is no lock, no check out and no way to reserve a page.
  - 5. The help states that two people can edit a page and that the later save wins, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no real time update path and no lock exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-7000.
- **Acceptance:**
  - [ ] Not real time.
  - [ ] No merge.
  - [ ] No lock or check out.
  - [ ] Later save wins, stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
