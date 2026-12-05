# 07.240 Design marketplace: an item the publisher renames

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two listings with similar names is MKT-106, a shared link after a rename is MKT-19400, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24000 An item the publisher renames

- **Parent / sub-features:** child of MKT-9000, children MKT-24000.1 (the name), MKT-24000.2 (the reader), MKT-24000.3 (limits)
- **What it does:** Lets a publisher change an item's name, and never makes a reader lose the item they had.
- **Rules and edge cases:**
  - 1. A renamed item shows its new name on the listing and in search results, on the rule in MKT-19900.
  - 2. The app never keeps the old name as if it were current, on the rule in MKT-9000.
  - 3. A reader who installed the item keeps it under the new name, on the rule in MKT-24002.
  - 4. The app never changes the item's own version through a name, on the rule in MKT-11000.
  - 5. A reader who saved a link to the item finds it working, on the rule in MKT-24001.
  - 6. The app never shows the old name beside the new one, on the rule in MKT-106.
  - 7. A reader who searches the old name finds the item, on the rule in MKT-19900.
- **Data:** the listing's own name.
- **API and events:** none.
- **UI:** the listing; states: renamed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's name.
- **Dependencies:** MKT-9000.
- **Acceptance:**
  - [ ] New name everywhere.
  - [ ] Old name not current.
  - [ ] Installed keeps working.
  - [ ] Version unchanged.
  - [ ] Old search finds it.
- **Test plan:** unit (name stored), manual script (rename an item and search its old name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's name at commit 37105ab and no rule covers a rename.
- **Arabic and RTL:** The name keeps its own direction.

### MKT-24001 A rename and a link a reader saved

- **Parent / sub-features:** child of MKT-24000, children MKT-24001.1 (the link), MKT-24001.2 (the reader), MKT-24001.3 (limits)
- **What it does:** Keeps a saved link to an item working after the publisher renames it, and never sends a reader to a page that is gone.
- **Rules and edge cases:**
  - 1. A saved link opens the item under its new name, on the rule in MKT-19400.
  - 2. The app never shows a reader a page saying the item does not exist.
  - 3. A link shared before the rename opens the same item, on the rule in MKT-8600.
  - 4. The app never redirects a reader to another item with a similar name, on the rule in MKT-106.
  - 5. A reader who copies the link after the rename copies the same address, on the rule in MKT-19400.
  - 6. The app never breaks a link because the name changed twice, on the rule in MKT-24000.
  - 7. The app never shows the reader the old name in the page's own title, on the rule in MKT-24000.
- **Data:** the listing's own name and its own address.
- **API and events:** none.
- **UI:** the listing; states: opened from an old link.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's name.
- **Dependencies:** MKT-24000.
- **Acceptance:**
  - [ ] Old link works.
  - [ ] Nothing missing.
  - [ ] Same item.
  - [ ] No wrong redirect.
  - [ ] New name shown.
- **Test plan:** unit (address stable), manual script (save a link, rename the item, open the link).
- **Sources:** our design.
- **Baseline:** no rule covers a rename against a saved link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24002 A rename and an item already installed

- **Parent / sub-features:** child of MKT-24000, children MKT-24002.1 (the installed item), MKT-24002.2 (the reader), MKT-24002.3 (limits)
- **What it does:** Keeps an installed item working under a new name, and never leaves a page that holds it pointing at the old one.
- **Rules and edge cases:**
  - 1. An installed item shows its new name in the reader's own items, on the rule in MKT-19200.
  - 2. The app never stops the item working on a page, on the rule in MKT-9300.
  - 3. A reader who opens a page that holds the item sees it work as before, on the rule in MKT-24004.
  - 4. The app never shows the old name inside the page's own blocks, on the rule in MKT-24000.
  - 5. A publisher who renames an item twice leaves the reader with the last name.
  - 6. The app never counts a rename as an update, on the rule in MKT-23800.
  - 7. A reader who removes the item removes it under its new name, on the rule in MKT-16300.
- **Data:** the listing's own name and the reader's own items.
- **API and events:** none.
- **UI:** the page; states: renamed item installed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's name.
- **Dependencies:** MKT-24000.
- **Acceptance:**
  - [ ] New name in the items.
  - [ ] Page keeps working.
  - [ ] No old name in blocks.
  - [ ] Not an update.
  - [ ] Removal works.
- **Test plan:** unit (installed name), manual script (rename an installed item and open the page).
- **Sources:** our design.
- **Baseline:** no rule covers a rename of an installed item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24003 A rename to a name another item has

- **Parent / sub-features:** child of MKT-24000, children MKT-24003.1 (the clash), MKT-24003.2 (the reader), MKT-24003.3 (limits)
- **What it does:** Keeps two items with one name apart after a rename, and never lets a reader install the wrong one.
- **Rules and edge cases:**
  - 1. Two items with one name show their own publisher, on the rule in MKT-106.
  - 2. The app never hides one because the other has the same name.
  - 3. A reader who opens a search result sees which publisher the item belongs to, on the rule in MKT-9000.
  - 4. The app never merges the two items' own reviews or counts, on the rule in MKT-17600.
  - 5. A link to either opens the one it was made for, on the rule in MKT-24001.
  - 6. The app never refuses a rename because another item has the name.
  - 7. A reader who installs one gets the one they opened, on the rule in MKT-9300.
- **Data:** the listing's own name and its own publisher.
- **API and events:** none.
- **UI:** the listing; states: name shared.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's name.
- **Dependencies:** MKT-24000.
- **Acceptance:**
  - [ ] Publisher shown.
  - [ ] Nothing hidden.
  - [ ] Counts apart.
  - [ ] Links correct.
  - [ ] Rename allowed.
- **Test plan:** unit (two items, one name), manual script (rename an item to another's name and search).
- **Sources:** our design.
- **Baseline:** no rule covers a rename to a name another item has at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24004 What a rename never changes

- **Parent / sub-features:** child of MKT-24000, children MKT-24004.1 (the limits), MKT-24004.2 (the reader), MKT-24004.3 (limits)
- **What it does:** Keeps a rename a change to one word, and never a change to the item, its price, or a reader's own record.
- **Rules and edge cases:**
  - 1. A rename never changes the item's own price, on the rule in MKT-6000.
  - 2. A rename never changes the item's own version, on the rule in MKT-11000.
  - 3. A rename never changes the licence line, on the rule in MKT-9100.
  - 4. A rename never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 5. A rename never changes the item's own install count, on the rule in MKT-13200.
  - 6. A rename never changes what a reader's own saved items hold beyond the name, on the rule in MKT-19200.
  - 7. A rename never changes a page that holds the item beyond its own label, on the rule in MKT-9300.
- **Data:** the listing's own name.
- **API and events:** none.
- **UI:** the listing; states: any name.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's name.
- **Dependencies:** MKT-24000.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Version untouched.
  - [ ] Reviews untouched.
  - [ ] Counts untouched.
  - [ ] Pages keep working.
- **Test plan:** unit (rename has no other effect), manual script (rename an item and read its other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a rename never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
