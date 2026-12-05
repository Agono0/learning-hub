# 06.123 Page designer: a page that was open when the app closed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's shell is `apps/web/app/layout.tsx`. A failed save is DSG-8400 and an offline page is DSG-8800.

### DSG-12400 Opening the app again

- **Parent / sub-features:** child of DSG-2100, children DSG-12400.1 (the page), DSG-12400.2 (the scroll), DSG-12400.3 (limits)
- **What it does:** Brings a user back to the page they were reading, at the place they were reading.
- **Rules and edge cases:**
  - 1. The app opens the page that was open when it closed and the app never opens the page list instead.
  - 2. The page opens at the place the user left and the app never opens it at the top.
  - 3. A page that was open for more than a day opens at the top and the app says nothing about it.
  - 4. The app never reopens an editing state and never puts a cursor back into a block.
  - 5. A page that was deleted while the app was closed leaves the app on the page list, on the rule in DSG-6200.
  - 6. The app never opens a page the user cannot open.
  - 7. The app never restores a second page and never opens two at once.
- **Data:** pages.
- **API and events:** none.
- **UI:** the app shell.
- **Repo placement:** app shell.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Last page opened.
  - [ ] Place kept.
  - [ ] Old page opens at the top.
  - [ ] No editing state.
  - [ ] Deleted page falls back to the list.
- **Test plan:** unit (restore target), device check after a close and reopen.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` carries the app shell at commit 37105ab and no page restore path.
- **Arabic and RTL:** Direction independent.

### DSG-12401 A page with unsaved changes when the app closed

- **Parent / sub-features:** child of DSG-12400, children DSG-12401.1 (the changes), DSG-12401.2 (the words), DSG-12401.3 (limits)
- **What it does:** Keeps a user from losing what they typed without telling them a story about it.
- **Rules and edge cases:**
  - 1. Changes the app had not saved are gone when it opens again and the app never restores a draft.
  - 2. The page opens as it was last saved and the app never mixes a draft into it.
  - 3. The app never shows a line about changes it could not keep.
  - 4. The app never asks whether to restore anything.
  - 5. A save that was in flight when the app closed lands or does not, on the rule in DSG-8400, and the app shows what the server holds.
  - 6. The app never keeps a draft copy of a page on the device after a close.
  - 7. The app never warns a user before a close about unsaved changes.
- **Data:** pages.
- **API and events:** page save.
- **UI:** the app shell.
- **Repo placement:** app shell.
- **Dependencies:** DSG-12400.
- **Acceptance:**
  - [ ] Last saved state shown.
  - [ ] No draft restored.
  - [ ] No line about lost changes.
  - [ ] Nothing asked.
  - [ ] No draft kept.
- **Test plan:** unit (page state after a close with unsaved changes).
- **Sources:** our design.
- **Baseline:** `[ ]` no draft copy is kept for a page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12402 The page list's place

- **Parent / sub-features:** child of DSG-12400, children DSG-12402.1 (the list), DSG-12402.2 (a search), DSG-12402.3 (limits)
- **What it does:** Brings the list back where the user left it when the list was what they had open.
- **Rules and edge cases:**
  - 1. A user who left the app on the page list comes back to the list and the app never opens a page instead.
  - 2. The list opens at the place the user left and the app never jumps to the top.
  - 3. A search the user had typed is not kept and the list opens unfiltered, on the rule in DSG-12000.
  - 4. The app never reopens a settings screen and never reopens a picker.
  - 5. A list that has grown since the close opens at the top and the app says nothing about it.
  - 6. The app never keeps the list's scroll for more than a day.
  - 7. The app never reopens the app's own help.
- **Data:** pages.
- **API and events:** none.
- **UI:** the app shell.
- **Repo placement:** app shell.
- **Dependencies:** DSG-12400.
- **Acceptance:**
  - [ ] List reopened.
  - [ ] Place kept.
  - [ ] No search kept.
  - [ ] No settings reopened.
  - [ ] Old scroll dropped.
- **Test plan:** unit (restore target for the list), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` carries the app shell at commit 37105ab and no list restore path.
- **Arabic and RTL:** The list follows the device's direction.

### DSG-12403 A page opened on a second device

- **Parent / sub-features:** child of DSG-12400, children DSG-12403.1 (the target), DSG-12403.2 (the page), DSG-12403.3 (limits)
- **What it does:** Keeps one device's last page from opening on another.
- **Rules and edge cases:**
  - 1. A device opens the page it last had open and the app never opens a page another device left open.
  - 2. The app never keeps the last page in the user's settings and never syncs one.
  - 3. A new device opens the page list and the app says nothing about it.
  - 4. The app never asks which device a user was on.
  - 5. A page opened on one device shows its own saved content on the other, on the rule in DSG-8400.
  - 6. The app never counts devices.
  - 7. The app never tells a user that a page is open elsewhere.
- **Data:** pages.
- **API and events:** none.
- **UI:** the app shell.
- **Repo placement:** app shell.
- **Dependencies:** DSG-12400.
- **Acceptance:**
  - [ ] Each device its own last page.
  - [ ] Nothing synced.
  - [ ] New device opens the list.
  - [ ] No device count.
  - [ ] No notice.
- **Test plan:** unit (restore target per device).
- **Sources:** our design.
- **Baseline:** `[ ]` no last page value is kept per device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12404 What a reopen never does

- **Parent / sub-features:** child of DSG-12400, children DSG-12404.1 (no counts), DSG-12404.2 (no messages), DSG-12404.3 (limits)
- **What it does:** Keeps the reopen quiet and out of the app's own reporting.
- **Rules and edge cases:**
  - 1. The app never counts how often it reopens a page and never reports one.
  - 2. The app never shows a line saying where the user left off.
  - 3. The app never sends a message about a page a user left open.
  - 4. The app never offers to continue reading a page.
  - 5. The app never shows the last page in a list of recent pages.
  - 6. The app never keeps a history of the pages a user opened.
  - 7. The help states in one sentence that the app opens the page a user had open on that device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12400.
- **Acceptance:**
  - [ ] No counts.
  - [ ] No resume line.
  - [ ] No messages.
  - [ ] No recent list.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no history is kept.
- **Sources:** our design.
- **Baseline:** `[ ]` no page history is kept at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
