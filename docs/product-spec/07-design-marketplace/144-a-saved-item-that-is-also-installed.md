# 07.144 Design marketplace: a saved item that is also installed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A saved item is MKT-9500 and an install is MKT-9300. An update to an installed item is MKT-9800 and the item's page is MKT-9100.

### MKT-14400 A saved item the user also installed

- **Parent / sub-features:** child of MKT-9500, children MKT-14400.1 (the row), MKT-14400.2 (the page), MKT-14400.3 (limits)
- **What it does:** Shows one row for an item the user saved and installed, so the list does not read as two items.
- **Rules and edge cases:**
  - 1. An item the user saved and installed shows once in the saved list and the app never shows a second row.
  - 2. The row says the item is installed and the app never says how many pages hold it.
  - 3. The app never removes the item from the saved list because it was installed.
  - 4. The app never removes the install because the user removed the saved item.
  - 5. The app keeps the item's own page as the one place to act on both states.
  - 6. The app never counts the item twice in a total.
  - 7. The app never shows a line about the two states.
- **Data:** saved_items and page items read together by item id.
- **API and events:** none.
- **UI:** the saved list; states: saved and installed, saved only, installed only.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web page for saved items (path unknown at 37105ab).
- **Dependencies:** MKT-9500, MKT-9300.
- **Acceptance:**
  - [ ] One row.
  - [ ] Installed state shown.
  - [ ] Saved state kept after an install.
  - [ ] Install kept after an unsave.
  - [ ] No double count.
- **Test plan:** unit (row for both states), manual script (save an item, install it, look at the list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no rule joins a saved item with an install.
- **Arabic and RTL:** The row's state word is translated and the item's name follows the page's direction.

### MKT-14401 Removing a saved item the user installed

- **Parent / sub-features:** child of MKT-14400, children MKT-14401.1 (the removal), MKT-14401.2 (the page), MKT-14401.3 (limits)
- **What it does:** Keeps the installed item on its page when the user takes it off the saved list.
- **Rules and edge cases:**
  - 1. Removing a saved item the user installed leaves the install on its page and the app never removes it there.
  - 2. The app shows one short line on the item's page saying the item is still installed and the app never asks the user to remove it.
  - 3. The app never removes a block from a page on an unsave.
  - 4. The app never keeps the item in the saved list after the user removes it.
  - 5. A user who removes the item from a page as well sees both states gone and the app never shows a leftover row.
  - 6. The app never shows a line after an unsave beyond the one line.
  - 7. The app never counts an unsave as a removal, on the rule in MKT-9600.
- **Data:** the saved row removed, page items untouched.
- **API and events:** DELETE `/api/marketplace/saved/:id`; emits `marketplace.saved.removed`.
- **UI:** the saved list and the item's page; states: saved, unsaved but installed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14400, MKT-9600.
- **Acceptance:**
  - [ ] Install kept.
  - [ ] One short line.
  - [ ] No block removed.
  - [ ] Saved row gone.
  - [ ] No leftover row.
- **Test plan:** handler test (unsave an installed item), manual script (unsave, open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule joins a saved item with an install at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14402 A saved item whose installed copy is out of date

- **Parent / sub-features:** child of MKT-14400, children MKT-14402.1 (the update), MKT-14402.2 (the words), MKT-14402.3 (limits)
- **What it does:** Tells the user in the saved list that an item they installed has a newer design, once.
- **Rules and edge cases:**
  - 1. A saved item whose installed copy is older shows one word saying an update is there and the app never shows a count of updates.
  - 2. The app never updates an installed item on its own, on the rule in MKT-9800.
  - 3. The app never shows the word on an item that is not installed.
  - 4. The app never shows a version number in the saved list.
  - 5. A user who updates the item sees the word go and the app never shows it again for that version.
  - 6. The app never sends a message about an update.
  - 7. The app never shows a line about an update beyond the one word.
- **Data:** page items record the version they were installed at; items.version on the listing.
- **API and events:** none.
- **UI:** the saved list; states: up to date, update there.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14400, MKT-9800.
- **Acceptance:**
  - [ ] One word for an update.
  - [ ] No automatic update.
  - [ ] Not shown when not installed.
  - [ ] No version number.
  - [ ] Word goes after an update.
- **Test plan:** unit (version compare), manual script (update an installed item and look at the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no version comparison exists for a saved item at commit 37105ab.
- **Arabic and RTL:** The word is translated and sits beside the item's name on the row's own side.

### MKT-14403 A saved item installed on two pages

- **Parent / sub-features:** child of MKT-14400, children MKT-14403.1 (the row), MKT-14403.2 (a removal), MKT-14403.3 (limits)
- **What it does:** Keeps the saved list right when one item sits on two of the user's pages.
- **Rules and edge cases:**
  - 1. An item installed on two pages shows one row in the saved list and the app never shows two.
  - 2. The app never says how many pages hold the item and never lists them in the saved list.
  - 3. A user who removes the item from one page keeps the row and the app never marks the item as removed.
  - 4. A user who removes the item from both pages keeps the saved row and the app never removes it.
  - 5. The app never changes a page because the item is on another page.
  - 6. The app never counts two installs as two items, on the rule in MKT-13201.
  - 7. The app never shows a line about the two pages.
- **Data:** page items counted by item id.
- **API and events:** none.
- **UI:** the saved list; states: on one page, on two pages.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14400, MKT-13201.
- **Acceptance:**
  - [ ] One row.
  - [ ] No page count shown.
  - [ ] Row kept after one removal.
  - [ ] Row kept after both.
  - [ ] No double count.
- **Test plan:** unit (two page items), manual script (install on two pages, remove from one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule joins a saved item with installs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14404 What the two states never do

- **Parent / sub-features:** child of MKT-14400, children MKT-14404.1 (no link), MKT-14404.2 (no report), MKT-14404.3 (limits)
- **What it does:** Keeps a saved item and an installed item from acting on each other without the user asking.
- **Rules and edge cases:**
  - 1. The app never saves an item because the user installed it and never installs one because the user saved it.
  - 2. The app never links the two states so that removing one removes the other, on the rule in MKT-14401.
  - 3. The app never reports the two states together to a service.
  - 4. The app never tells a publisher that a user saved an item after installing it.
  - 5. The app never shows a badge for an item that is both saved and installed.
  - 6. The app never keeps a saved row after the user deletes their account's saved items.
  - 7. The help states in one sentence that saving and installing are two separate things.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14400, MKT-14401.
- **Acceptance:**
  - [ ] No automatic save or install.
  - [ ] Removal stays separate.
  - [ ] Nothing reported.
  - [ ] No badge.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no publisher route reads a saved state, manual script (install without saving).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule joins a saved item with an install at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
