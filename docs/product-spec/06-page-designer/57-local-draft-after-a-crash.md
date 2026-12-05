# 06.57 Page designer: the local draft after a crash or a forced close

Repo checked at commit 528aca0f. Template: `../00-entry-template.md`. Baseline read from the designer shell code and `useConfigDraft` usage. Everything below is our design unless a Sources line says otherwise. The draft itself is named in DSG-003.1 and DSG-001; this covers what happens to it when the app closes without saving.

### DSG-5700 What the draft holds

- **Parent / sub-features:** child of DSG-001, children DSG-5700.1 (contents), DSG-5700.2 (location), DSG-5700.3 (limits)
- **What it does:** Keeps unsaved page changes on the device so a crash does not cost a designer their work, without turning the designer into an autosaving editor.
- **Rules and edge cases:**
  - 1. The draft holds the page's unsaved changes only: block positions, sizes and settings, and the page's own style. It never holds a copy of block data from another app.
  - 2. The draft is written locally, on the device, and is never sent to the server before the designer saves.
  - 3. There is one draft per page per device, and opening the same page on another device does not see it.
  - 4. The draft is written after a change settles, not on every keystroke, and a change made in the last second before a crash may be missing.
  - 5. The draft is cleared when the designer saves or discards.
  - 6. A test asserts the draft is written locally and that saving clears it.
  - 7. A test asserts a draft is per page and per device.
- **Data:** local draft record.
- **API and events:** none.
- **UI:** none until recovery.
- **Repo placement:** designer shell, local draft.
- **Dependencies:** DSG-001.
- **Acceptance:**
  - [ ] Page changes only.
  - [ ] Local, never sent before save.
  - [ ] One draft per page per device.
  - [ ] Cleared on save or discard.
- **Test plan:** unit (draft contents), integration (kill the app).
- **Sources:** our design.
- **Baseline:** `[ ]` draft autosave named in DSG-003.1, contents unspecified.
- **Arabic and RTL:** Draft text keeps the page's direction.

### DSG-5701 Reopening a page with a draft

- **Parent / sub-features:** child of DSG-5700, children DSG-5701.1 (prompt), DSG-5701.2 (choices), DSG-5701.3 (limits)
- **What it does:** Asks the designer what to do with the draft instead of choosing for them.
- **Rules and edge cases:**
  - 1. Opening a page with a draft shows one line saying unsaved changes from an earlier session were found, with the time they were kept.
  - 2. Two actions are offered: restore the draft, or discard it and open the saved page.
  - 3. Restoring opens the page with the draft applied and the page marked as unsaved, so saving is still a deliberate act.
  - 4. Discarding removes the draft and cannot be undone, and the confirmation says so.
  - 5. Nothing is restored or discarded until the designer chooses, and the saved page is not changed by either action.
  - 6. A test asserts restore marks the page unsaved and discard leaves the saved page untouched.
  - 7. A test asserts the kept time is shown.
- **Data:** draft state.
- **API and events:** none.
- **UI:** a prompt on page open.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-5700.
- **Acceptance:**
  - [ ] One line with the kept time.
  - [ ] Restore or discard.
  - [ ] Restore marks unsaved.
  - [ ] Discard confirmed as permanent.
- **Test plan:** unit (prompt states), integration (reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no recovery prompt.
- **Arabic and RTL:** The prompt is translated.

### DSG-5702 A draft from a version that has changed

- **Parent / sub-features:** child of DSG-5700, children DSG-5702.1 (stale), DSG-5702.2 (refused), DSG-5702.3 (limits)
- **What it does:** Handles a draft kept by an older version of the app, since the page model may have moved on.
- **Rules and edge cases:**
  - 1. A draft written by a different app version is checked against the current page before it is offered.
  - 2. Where every block in the draft still exists on the page, the draft is offered as usual.
  - 3. Where a block in the draft no longer exists, the draft is not offered, and one line says it could not be restored because the page has changed.
  - 4. A refused draft is kept for seven days and then removed, and the line states that it will be removed.
  - 5. A draft is never partially applied, since half a layout is worse than the saved page.
  - 6. A test asserts a draft with a missing block is refused and never partially applied.
  - 7. A test asserts the refusal line names no other page.
- **Data:** draft version, block ids.
- **API and events:** none.
- **UI:** a refusal line.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-5700.
- **Acceptance:**
  - [ ] Checked before offering.
  - [ ] Refused when a block is gone.
  - [ ] Kept seven days then removed.
  - [ ] Never partially applied.
- **Test plan:** unit (version fixtures), integration (remove a block then reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no version check.
- **Arabic and RTL:** The line is translated.

### DSG-5703 A draft on a page that was deleted or shared away

- **Parent / sub-features:** child of DSG-5700, children DSG-5703.1 (deleted), DSG-5703.2 (access), DSG-5703.3 (limits)
- **What it does:** Keeps a draft from reviving a page the designer no longer has, or from outliving their access.
- **Rules and edge cases:**
  - 1. A draft whose page was deleted is removed with the page, and nothing is offered on next open.
  - 2. A draft whose page the designer can no longer edit is removed when they next open the board, and nothing is offered.
  - 3. A draft is never restored into a page the designer can now only view, since restoring would be an edit.
  - 4. A draft is never shared, exported or sent, even when the page is shared (DSG-4200).
  - 5. Removing a draft for lost access happens without a notice, since the page is no longer theirs to open.
  - 6. A test asserts a deleted page's draft is removed and a view-only page's draft is not offered.
  - 7. A test asserts no draft leaves the device.
- **Data:** draft state, access state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** designer shell, sharing.
- **Dependencies:** DSG-5700, DSG-4200.
- **Acceptance:**
  - [ ] Removed with the page.
  - [ ] Removed on lost edit access.
  - [ ] Never restored into a view-only page.
  - [ ] Never shared.
- **Test plan:** integration (delete a page with a draft), unit (no transmission).
- **Sources:** our design.
- **Baseline:** `[ ]` no removal rules.
- **Arabic and RTL:** Not applicable.

### DSG-5704 What the draft does not promise

- **Parent / sub-features:** child of DSG-5700, children DSG-5704.1 (no guarantee), DSG-5704.2 (wording), DSG-5704.3 (limits)
- **What it does:** Keeps a designer from relying on the draft as a backup, since it is a convenience and not a saved copy.
- **Rules and edge cases:**
  - 1. No copy calls the draft a backup, a snapshot or a saved version.
  - 2. No copy promises that every change survives a crash, and the help states the last second may be missing, in one sentence.
  - 3. There is no version list of drafts, no draft history and no way to compare two drafts.
  - 4. The draft never appears in page history (DSG-4300) and is never listed as a version.
  - 5. No copy offers draft recovery on another device.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no draft string uses backup, snapshot or version.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-5700.
- **Acceptance:**
  - [ ] Not called a backup.
  - [ ] Last second loss stated.
  - [ ] No draft history or comparison.
  - [ ] Never in page history.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
