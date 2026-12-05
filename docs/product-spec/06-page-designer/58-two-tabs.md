# 06.58 Page designer: the same page open in two tabs

Repo checked at commit 0321fc87. Template: `../00-entry-template.md`. Baseline read from the designer shell code and the layout save route. Everything below is our design unless a Sources line says otherwise. Concurrent editors are DSG-4200s; this covers one designer with the same page open twice.

### DSG-5800 Saving from the second tab

- **Parent / sub-features:** child of DSG-001, children DSG-5800.1 (detect), DSG-5800.2 (refuse), DSG-5800.3 (limits)
- **What it does:** Keeps a save from a stale tab from overwriting the work the designer just saved in another tab.
- **Rules and edge cases:**
  - 1. Each open editor holds the page's save version, and a save carries the version it started from.
  - 2. A save whose version is behind the page's current version is refused with one line saying the page changed in another tab.
  - 3. The refused tab keeps its changes on screen and offers to copy them out as text, so nothing is lost.
  - 4. The designer can reload the page to take the newer version, which discards the tab's unsaved changes after a confirmation.
  - 5. The app never merges two tab states automatically, since it cannot tell which change the designer meant.
  - 6. A test asserts a stale save is refused and the tab keeps its changes.
  - 7. A test asserts reload discards only after confirmation.
- **Data:** page version.
- **API and events:** none.
- **UI:** a refusal line with two actions.
- **Repo placement:** designer shell, layout save.
- **Dependencies:** DSG-001.
- **Acceptance:**
  - [ ] Version carried on save.
  - [ ] Stale save refused.
  - [ ] Changes kept and copyable.
  - [ ] No automatic merge.
- **Test plan:** unit (version check), integration (two tabs).
- **Sources:** our design.
- **Baseline:** `[ ]` no version check on save.
- **Arabic and RTL:** The line is translated.

### DSG-5801 The other tab noticing a change

- **Parent / sub-features:** child of DSG-5800, children DSG-5801.1 (notice), DSG-5801.2 (editing), DSG-5801.3 (limits)
- **What it does:** Tells a tab that the page changed elsewhere without pulling the page out from under the designer.
- **Rules and edge cases:**
  - 1. A tab with no unsaved changes reloads the page and states that it did.
  - 2. A tab with unsaved changes shows one line saying the page changed elsewhere and does not reload.
  - 3. A tab that is mid drag or mid text edit shows the line only after the action settles, so nothing moves under a finger.
  - 4. The line stays until the designer reloads or saves, and it never blocks editing.
  - 5. The notice names no tab, window or device.
  - 6. A test asserts an idle tab reloads and a dirty tab only shows the line.
  - 7. A test asserts the line waits for a drag to finish.
- **Data:** page version, tab state.
- **API and events:** none.
- **UI:** a line at the top of the editor.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-5800.
- **Acceptance:**
  - [ ] Idle tab reloads.
  - [ ] Dirty tab shows a line only.
  - [ ] Waits for a drag to settle.
  - [ ] No tab or device named.
- **Test plan:** unit (tab states), integration (edit in two tabs).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross tab notice.
- **Arabic and RTL:** The line is translated.

### DSG-5802 Deleting the page in one tab

- **Parent / sub-features:** child of DSG-5800, children DSG-5802.1 (state), DSG-5802.2 (save), DSG-5802.3 (limits)
- **What it does:** Handles a page deleted in one tab while the other still edits it.
- **Rules and edge cases:**
  - 1. The tab that deleted the page closes its editor and returns to the board with the page gone.
  - 2. The other tab, on its next save or reload, states that the page no longer exists and offers no save.
  - 3. Its unsaved changes stay on screen and can be copied out as text, since the page is gone.
  - 4. The app never recreates a deleted page from another tab's save.
  - 5. The deleted page's local draft is removed with it (DSG-5703 rule 1).
  - 6. A test asserts a save into a deleted page is refused and nothing is recreated.
  - 7. A test asserts the draft is removed.
- **Data:** page existence.
- **API and events:** none.
- **UI:** a line and copy action.
- **Repo placement:** designer shell, board.
- **Dependencies:** DSG-5800, DSG-5703.
- **Acceptance:**
  - [ ] Deleted page stated.
  - [ ] No save.
  - [ ] Changes copyable.
  - [ ] Never recreated.
- **Test plan:** integration (delete in one tab), unit (draft removal).
- **Sources:** our design.
- **Baseline:** `[ ]` no deleted page handling.
- **Arabic and RTL:** The line is translated.

### DSG-5803 Two tabs on a shared page

- **Parent / sub-features:** child of DSG-5800, children DSG-5803.1 (access), DSG-5803.2 (withdrawn access), DSG-5803.3 (limits)
- **What it does:** Keeps access changes from being overridden by a tab that was opened while the designer still had edit rights.
- **Rules and edge cases:**
  - 1. Access is checked on every save, not only when the editor opens.
  - 2. A save from a tab whose designer has lost edit access is refused with the reason stated, and the editor becomes read only.
  - 3. Where the page was unshared while a tab was open, that tab states it lost access and offers the copy action for its unsaved changes.
  - 4. A save never grants access and never re-shares a page.
  - 5. The refusal names no other person and no other account, since the designer does not need to know who changed it.
  - 6. A test asserts a save after losing access is refused and the editor turns read only.
  - 7. A test asserts the refusal names nobody.
- **Data:** access state per save.
- **API and events:** none.
- **UI:** the editor per access state.
- **Repo placement:** designer shell, sharing.
- **Dependencies:** DSG-5800, DSG-4200.
- **Acceptance:**
  - [ ] Access checked on save.
  - [ ] Refused after losing access.
  - [ ] Changes copyable.
  - [ ] Nobody named.
- **Test plan:** integration (unshare while a tab is open), unit (no grant on save).
- **Sources:** our design.
- **Baseline:** `[ ]` no access check on save.
- **Arabic and RTL:** Not applicable.

### DSG-5804 What two tab handling does not include

- **Parent / sub-features:** child of DSG-5800, children DSG-5804.1 (no sync), DSG-5804.2 (no merge), DSG-5804.3 (limits)
- **What it does:** States that two tabs are not a live shared view and that the app does not merge them.
- **Rules and edge cases:**
  - 1. There is no live sync between tabs, no shared cursor and no presence indicator for a second tab.
  - 2. There is no three way merge, no diff between tab states and no way to apply one tab's change onto another.
  - 3. No copy calls the editor real time or collaborative for the same person's two tabs.
  - 4. The help states that one tab should be used per page, in one sentence.
  - 5. Nothing about a second tab is stored on the page or shown to another editor.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no presence or merge route exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-5800.
- **Acceptance:**
  - [ ] No live sync or presence.
  - [ ] No merge or diff.
  - [ ] One tab per page, stated.
  - [ ] Nothing stored on the page.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
