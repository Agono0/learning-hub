# 07.151 Design marketplace: a page that held an item was deleted

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The installed list is MKT-10700 and taking a design off the device is MKT-11100. Installs are read through `packages/db/src/repos/online.ts`.

### MKT-15100 A page that held an item was deleted

- **Parent / sub-features:** child of MKT-10700, children MKT-15100.1 (the item), MKT-15100.2 (the installed list), MKT-15100.3 (limits)
- **What it does:** Keeps an item in the installed list when the page that used it is deleted.
- **Rules and edge cases:**
  - 1. Deleting a page leaves its items installed and the app never removes them from the installed list.
  - 2. The app never shows a line about a page that was deleted.
  - 3. The app shows the item as installed with no page beside it and the app never shows a broken page name.
  - 4. The app never removes the item's files from the device for a deleted page.
  - 5. The app keeps the item's install count and the app never lowers it, on the rule in MKT-13201.
  - 6. The app never asks the reader whether to keep the item.
  - 7. The app never reinstalls the item into another page on its own.
- **Data:** item_installs kept after a page delete.
- **API and events:** the page delete writes no install change.
- **UI:** the installed list; states: item with a page, item with none.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-10700, MKT-13201, DSG-7500.
- **Acceptance:**
  - [ ] Item still installed.
  - [ ] No page name shown.
  - [ ] Files kept.
  - [ ] Count unchanged.
  - [ ] No question asked.
- **Test plan:** unit (delete a page with an item), manual script (delete a page, open the installed list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds install rows at commit 37105ab and no rule covers the page going away.
- **Arabic and RTL:** Direction independent.

### MKT-15101 An item whose only page was deleted and then undone

- **Parent / sub-features:** child of MKT-15100, children MKT-15101.1 (the undo), MKT-15101.2 (the item), MKT-15101.3 (limits)
- **What it does:** Puts the item's page back with the item when a deleted page is restored.
- **Rules and edge cases:**
  - 1. Restoring a deleted page shows the item on it again and the app never shows the page without it.
  - 2. The app keeps the item's place on the page and the app never appends it at the end.
  - 3. The app never installs the item a second time for the restored page, on the rule in MKT-13100.
  - 4. The app never counts the restore as an install, on the rule in MKT-13201.
  - 5. The app never asks the reader to install again.
  - 6. The app never shows a line about a restore.
  - 7. A page restored after the item was taken off the device comes back without it, on the rule in MKT-11100.
- **Data:** page items written back with the page.
- **API and events:** the page restore writes its item rows.
- **UI:** the restored page; states: item back, item gone.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15100, MKT-11100, MKT-13100.
- **Acceptance:**
  - [ ] Item on the restored page.
  - [ ] Place kept.
  - [ ] Not installed twice.
  - [ ] Not counted.
  - [ ] No line shown.
- **Test plan:** unit (restore), manual script (delete a page, restore it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers restoring a page with an item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15102 The last page using an item is deleted

- **Parent / sub-features:** child of MKT-15100, children MKT-15102.1 (the device), MKT-15102.2 (the words), MKT-15102.3 (limits)
- **What it does:** Keeps an item's files on the device while it is installed, even with no page using it.
- **Rules and edge cases:**
  - 1. An item with no page using it keeps its files on the device and the app never removes them on its own.
  - 2. The app shows it in the installed list under the same name and the app never marks it as unused.
  - 3. The app never shows a line suggesting the reader remove it.
  - 4. The app keeps the item's place in the installed list and the app never moves it to the end.
  - 5. The app removes the files only when the reader takes the item off the device, on the rule in MKT-11100.
  - 6. The app never counts an item's pages and never shows how many it has.
  - 7. The app never takes an item off the device for space without the reader's choice, on the rule in MKT-7600.
- **Data:** item files kept per install.
- **API and events:** none.
- **UI:** the installed list; states: used, unused.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15100, MKT-11100, MKT-7600.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Not marked unused.
  - [ ] No suggestion shown.
  - [ ] Place kept.
  - [ ] Only removed by the reader.
- **Test plan:** unit (unused install), manual script (delete the last page using an item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an install with no page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15103 A page deleted while the item is being installed into it

- **Parent / sub-features:** child of MKT-15100, children MKT-15103.1 (the install), MKT-15103.2 (the result), MKT-15103.3 (limits)
- **What it does:** Ends an install cleanly when its page disappears mid-way.
- **Rules and edge cases:**
  - 1. An install into a page deleted mid-way adds nothing and the app never leaves half an item behind.
  - 2. The app keeps the item installed on the device and the app never removes it, on the rule in MKT-15100.
  - 3. The app says in one line that the page is gone and the app never shows an error screen.
  - 4. The app never reinstalls the item into another page on its own.
  - 5. The app never counts the install, on the rule in MKT-13201.
  - 6. The app never asks the reader to pick another page.
  - 7. The app never shows the deleted page in the reader's page list again.
- **Data:** page items written only when the page still exists.
- **API and events:** the install endpoint refuses a deleted page.
- **UI:** the install flow; states: installing, page gone.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15100, MKT-14300, MKT-13201.
- **Acceptance:**
  - [ ] Nothing added to the page.
  - [ ] Item still installed.
  - [ ] One line shown.
  - [ ] Not counted.
  - [ ] No other page offered.
- **Test plan:** unit (install into a deleted page), manual script (delete a page during an install).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page deleted during an install at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-15104 What a deleted page never does

- **Parent / sub-features:** child of MKT-15100, children MKT-15104.1 (no uninstall), MKT-15104.2 (no report), MKT-15104.3 (limits)
- **What it does:** Keeps a page delete from turning into an uninstall, a count change or a notice to the publisher.
- **Rules and edge cases:**
  - 1. Deleting a page never uninstalls its items and the app never removes their files.
  - 2. The app never lowers an item's install count for a deleted page, on the rule in MKT-13201.
  - 3. The app never tells a publisher that a reader deleted a page using their item.
  - 4. The app never reports a page delete and never counts it against an item.
  - 5. The app never reinstalls an item into a page the reader makes later on its own.
  - 6. The app never keeps the deleted page's name in the installed list, on the rule in MKT-15100.
  - 7. The help states in one sentence that deleting a page keeps its designs installed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15100, MKT-13201.
- **Acceptance:**
  - [ ] Items stay installed.
  - [ ] Count unchanged.
  - [ ] Publisher not told.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (delete a page, read the installed list and the count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a page delete may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
