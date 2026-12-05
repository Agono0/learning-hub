# 07.148 Design marketplace: two installs at once

**Status:** reachable - `packages/core/src/online/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Installing an item is MKT-9300 and a second install of the same design is MKT-13101. Page blocks are stored through `packages/db/src/repos/canvas.ts`.

### MKT-14800 Two items installed at the same moment

- **Parent / sub-features:** child of MKT-9300, children MKT-14800.1 (the installs), MKT-14800.2 (the page), MKT-14800.3 (limits)
- **What it does:** Keeps a page whole when the user installs two different items in quick succession.
- **Rules and edge cases:**
  - 1. Two items installed at once both land on the page and the app never drops one for the other.
  - 2. The app puts them one after the other in the order the user asked and the app never interleaves their blocks.
  - 3. The app never shows a line about two installs.
  - 4. The app keeps the page's own title and width through both installs, on the rule in DSG-13500.
  - 5. The app never installs the second item into a copy of the page.
  - 6. A second install that fails leaves the first whole and the app says in one line that the second did not land.
  - 7. The app never counts a failed install, on the rule in MKT-13201.
- **Data:** page items written per install with their own ids.
- **API and events:** POST `/api/pages/:id/items`; emits `page.item.added` per item.
- **UI:** the page body; states: both installed, second failed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`, web handler for page items (path unknown at 37105ab).
- **Dependencies:** MKT-9300, MKT-13101, DSG-13500.
- **Acceptance:**
  - [ ] Both items land.
  - [ ] Blocks in order.
  - [ ] Page title and width kept.
  - [ ] First kept when the second fails.
  - [ ] No line for two installs.
- **Test plan:** unit (two installs in one turn), handler test (second install fails), manual script (install two items quickly).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no rule covers two installs at once.
- **Arabic and RTL:** Each item's blocks keep the page's direction and the app never reorders them by direction.

### MKT-14801 Two installs on two pages at once

- **Parent / sub-features:** child of MKT-14800, children MKT-14801.1 (the pages), MKT-14801.2 (the counts), MKT-14801.3 (limits)
- **What it does:** Keeps the counts right when the user installs the same item on two pages in quick succession.
- **Rules and edge cases:**
  - 1. The same item installed on two pages at once lands on both and the app never keeps one page waiting.
  - 2. The install count adds one and the app never adds two, on the rule in MKT-13201.
  - 3. The app never shows one page's install as the other's.
  - 4. A failure on one page leaves the other installed and the app says in one line which page did not get it.
  - 5. The app never retries the failed page on its own.
  - 6. The app never counts the failed page's install.
  - 7. The app never shows a line about two pages beyond the one line.
- **Data:** page items and item_installs written once per user and item.
- **API and events:** POST `/api/pages/:id/items` twice; emits `page.item.added` per page.
- **UI:** the two pages; states: both installed, one failed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** MKT-14800, MKT-13201.
- **Acceptance:**
  - [ ] Both pages get the item.
  - [ ] Count adds one.
  - [ ] One page's failure named.
  - [ ] No retry on its own.
  - [ ] Failed install not counted.
- **Test plan:** unit (two page installs), manual script (install one item on two pages quickly).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two page installs at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14802 An install while the page is being saved

- **Parent / sub-features:** child of MKT-14800, children MKT-14802.1 (the save), MKT-14802.2 (the blocks), MKT-14802.3 (limits)
- **What it does:** Keeps an install from being lost when the page is saving another change at the same moment.
- **Rules and edge cases:**
  - 1. An install that lands while the page is saving another change is kept and the app never writes over it.
  - 2. The app never shows the page without the installed blocks after a save.
  - 3. The app keeps the user's own change and the install and the app never picks one.
  - 4. The app never asks the user to install again after a save.
  - 5. A save that fails leaves the install on screen and the app says in one line that the page is not saved.
  - 6. The app never writes a page twice with different blocks.
  - 7. The app never shows a line about a save and an install together beyond the one line.
- **Data:** none beyond page blocks.
- **API and events:** the page save and the install write different block ids.
- **UI:** the page body; states: saved with the install, save failed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** MKT-14800, MKT-9300.
- **Acceptance:**
  - [ ] Install kept through a save.
  - [ ] User's change kept.
  - [ ] No second install asked.
  - [ ] One line when a save fails.
  - [ ] No double write.
- **Test plan:** unit (concurrent write), manual script (edit a block and install at the same moment).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an install during a save at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14803 A second install the user cancels

- **Parent / sub-features:** child of MKT-14800, children MKT-14803.1 (the cancel), MKT-14803.2 (the page), MKT-14803.3 (limits)
- **What it does:** Stops a second install the user changed their mind about, without touching the first.
- **Rules and edge cases:**
  - 1. A second install the user cancels adds nothing to the page and the app never leaves a half installed item.
  - 2. The app keeps the first install whole and the app never removes it with the cancel.
  - 3. The app never asks the user to confirm a cancel.
  - 4. The app never counts a cancelled install, on the rule in MKT-13201.
  - 5. The app never shows a line after a cancel.
  - 6. A cancel while the second item's blocks are arriving leaves the page as it stood before that item.
  - 7. The app never cancels the first install when the second is cancelled.
- **Data:** page items written only when an install finishes.
- **API and events:** DELETE `/api/pages/:id/items/:pendingId` for a pending install.
- **UI:** the page body; states: second cancelled, first kept.
- **Repo placement:** core marketplace module, web handler for page items (path unknown).
- **Dependencies:** MKT-14800, MKT-14801.
- **Acceptance:**
  - [ ] Nothing added.
  - [ ] No half item.
  - [ ] First install kept.
  - [ ] Nothing counted.
  - [ ] No line shown.
- **Test plan:** unit (cancel a pending install), manual script (install two, cancel the second).
- **Sources:** our design.
- **Baseline:** `[ ]` no pending install exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14804 What two installs never do

- **Parent / sub-features:** child of MKT-14800, children MKT-14804.1 (no merge), MKT-14804.2 (no report), MKT-14804.3 (limits)
- **What it does:** Keeps two installs separate and keeps them from turning into one item or a message.
- **Rules and edge cases:**
  - 1. Two installs never merge into one item and the app never keeps one item's blocks under the other's name.
  - 2. The app never installs a third item because two were asked for.
  - 3. The app never reports two installs together and never counts a batch.
  - 4. The app never tells a publisher that two items were installed together.
  - 5. The app never shows a line suggesting a second item after the first.
  - 6. The app never saves a record of an install the user cancelled.
  - 7. The help states in one sentence that each install lands on the page on its own.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14800, MKT-14803.
- **Acceptance:**
  - [ ] No merge.
  - [ ] Nothing reported.
  - [ ] Nothing suggested.
  - [ ] Nothing kept for a cancel.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (install two items and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two installs at once at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
