# 07.194 Design marketplace: a shared link that still works after a rename

**Status:** reachable - `packages/core/src/plugin-loader.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing is held in `packages/core/src/plugin.ts`, a rename is MKT-11700, and sharing an item page is MKT-8600.

### MKT-19400 A shared link that still works after a publisher renames an item

- **Parent / sub-features:** child of MKT-11700, children MKT-19400.1 (the link), MKT-19400.2 (the reader), MKT-19400.3 (limits)
- **What it does:** Keeps a link a reader was given working after the publisher renames the item, and opens the item as it is now.
- **Rules and edge cases:**
  - 1. A link shared before a rename still opens the same item and the app never shows a not found page.
  - 2. The page opens with the item's new name and the app never shows the old name as the item's name.
  - 3. The app never redirects the reader to a search for the old name.
  - 4. The link never opens a different item whose name now matches the old one.
  - 5. The app never tells the reader the item was renamed.
  - 6. A reader who follows an old link and installs the item installs the item the link was made for.
  - 7. A link to an item the publisher has taken down shows the page it showed before, on the rule in MKT-9900.
- **Data:** the item's own identity and its name.
- **API and events:** none.
- **UI:** the item page; states: old link, current link.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's identity and name.
- **Dependencies:** MKT-11700.
- **Acceptance:**
  - [ ] Old link opens.
  - [ ] New name shown.
  - [ ] No search redirect.
  - [ ] No wrong item.
  - [ ] Install correct.
- **Test plan:** unit (link to an id after a rename), manual script (share a link, rename the item, open the link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the listing's identity at commit 37105ab and no rule covers a link after a rename.
- **Arabic and RTL:** The new name keeps its own direction and the link stays Latin.

### MKT-19401 A link a reader saved before the rename

- **Parent / sub-features:** child of MKT-19400, children MKT-19401.1 (the saved link), MKT-19401.2 (the reader), MKT-19401.3 (limits)
- **What it does:** Keeps a saved link working when a reader comes back to it much later, whatever the item is called by then.
- **Rules and edge cases:**
  - 1. A link saved on a reader's own device opens the item months later and the app never expires it.
  - 2. The app never asks the reader to search for the item again.
  - 3. A saved link to an item that is no longer listed says so plainly and the app never opens a blank page.
  - 4. The app never replaces the reader's saved link with a new one on their device.
  - 5. A saved link opened with no connection shows the app's own page and the app never shows an error about the item, on the rule in MKT-7800.
  - 6. The reader's own saved links are never shared with the publisher, on the rule in MKT-4700.
  - 7. A saved link keeps working after the reader changes device and signs in again.
- **Data:** none beyond the item's identity.
- **API and events:** none.
- **UI:** the item page; states: listed, not listed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's identity.
- **Dependencies:** MKT-19400.
- **Acceptance:**
  - [ ] Saved link opens.
  - [ ] No search asked.
  - [ ] Delisted stated.
  - [ ] Reader's link untouched.
  - [ ] Offline page shown.
- **Test plan:** unit (delisted item page), manual script (save a link, rename the item, open the saved link).
- **Sources:** our design.
- **Baseline:** no rule covers a saved link after a rename at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-19402 A rename that collides with another item's name

- **Parent / sub-features:** child of MKT-19400, children MKT-19402.1 (the collision), MKT-19402.2 (the reader), MKT-19402.3 (limits)
- **What it does:** Lets two items share a name without letting either one take the other's links or installs.
- **Rules and edge cases:**
  - 1. Two items may have the same name and the app never renames one to make room for the other.
  - 2. Each item keeps its own identity and the app never merges two items with one name.
  - 3. A link made for one item never opens the other, on the rule in MKT-19400.
  - 4. A reader who installs one of the two sees only that one in their installed list.
  - 5. The app never tells a reader which of two items with one name is the older.
  - 6. A publisher who renames an item to a name another item has is allowed and the app never blocks the rename.
  - 7. A search for the shared name shows both items and the app never hides one behind the other, on the rule in MKT-9400.
- **Data:** each item's own identity and name.
- **API and events:** none.
- **UI:** the item page and search results; states: one item with the name, two.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's identity and name.
- **Dependencies:** MKT-19400.
- **Acceptance:**
  - [ ] Both names kept.
  - [ ] No merge.
  - [ ] Links stay apart.
  - [ ] Installs stay apart.
  - [ ] Both found.
- **Test plan:** unit (two items with one name), manual script (rename an item to an existing name and open both links).
- **Sources:** our design.
- **Baseline:** no rule covers two items with one name at commit 37105ab; the listing's identity is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Two names in the same script keep their own direction in one list.

### MKT-19403 The name shown when an old link is opened

- **Parent / sub-features:** child of MKT-19400, children MKT-19403.1 (the name), MKT-19403.2 (the reader), MKT-19403.3 (limits)
- **What it does:** Shows an item's current name when a reader opens a link made under an older name, and never shows both names.
- **Rules and edge cases:**
  - 1. The page shows the current name alone and the app never shows the name the link was made under.
  - 2. The app never shows a line saying the item was called something else.
  - 3. The page's own title in the browser follows the current name, on the rule in MKT-8600.
  - 4. The name is drawn in the reader's own direction and the app never mirrors the item's name.
  - 5. A name the publisher wrote in another script stays as written.
  - 6. The app never shows the old name in the page's own link preview.
  - 7. A reader who shares the page again shares it under the current name.
- **Data:** the item's current name.
- **API and events:** none.
- **UI:** the item page; states: current name.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's name.
- **Dependencies:** MKT-19400.
- **Acceptance:**
  - [ ] One name shown.
  - [ ] No history line.
  - [ ] Title follows it.
  - [ ] Direction kept.
  - [ ] Sharing uses it.
- **Test plan:** unit (page name from the item), manual script (open an old link and read the page title).
- **Sources:** our design.
- **Baseline:** no rule covers the name shown for an old link at commit 37105ab.
- **Arabic and RTL:** The page title keeps the item's own script and the frame keeps the reader's direction.

### MKT-19404 A publisher who renames an item twice

- **Parent / sub-features:** child of MKT-19400, children MKT-19404.1 (the second rename), MKT-19404.2 (the reader), MKT-19404.3 (limits)
- **What it does:** Keeps every link ever made for an item working through two renames, and keeps the name history out of the reader's view.
- **Rules and edge cases:**
  - 1. A link made before either rename still opens the item after both.
  - 2. The app never keeps more than the current name on the page, on the rule in MKT-19403.
  - 3. A publisher who renames an item back to an earlier name leaves every link working and the app never treats the return as a new item.
  - 4. The app never shows the publisher a warning about the old links breaking.
  - 5. The app keeps the item's own identity through every rename and never gives it a new one.
  - 6. A reader who installed the item before the renames sees the new name in their installed list.
  - 7. The app never counts a rename as an update to the item, on the rule in MKT-7400.
- **Data:** the item's identity and its current name.
- **API and events:** none.
- **UI:** the item page and the installed list; states: before, after.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's identity; `packages/core/src/plugin-loader.ts` for the installed item's name.
- **Dependencies:** MKT-19400, MKT-7400.
- **Acceptance:**
  - [ ] Old links work.
  - [ ] One name shown.
  - [ ] Rename back keeps links.
  - [ ] Installed list updated.
  - [ ] Not an update.
- **Test plan:** unit (links across two renames), manual script (rename twice and open a link made before both).
- **Sources:** our design.
- **Baseline:** no rule covers two renames at commit 37105ab; the item loader is `packages/core/src/plugin-loader.ts`.
- **Arabic and RTL:** Direction independent.
