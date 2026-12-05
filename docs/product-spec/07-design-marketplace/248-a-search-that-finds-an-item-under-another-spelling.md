# 07.248 Design marketplace: a search that finds an item under another spelling

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The name a search result shows is MKT-19900, a search with a typo is MKT-171, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24800 A search that finds an item under another spelling

- **Parent / sub-features:** child of MKT-19900, children MKT-24800.1 (the spelling), MKT-24800.2 (the reader), MKT-24800.3 (limits)
- **What it does:** Finds an item when a reader spells its own name differently, and never changes the name the item shows.
- **Rules and edge cases:**
  - 1. A search finds an item under a spelling the publisher never wrote, on the rule in MKT-19900.
  - 2. The app never changes the item's own name in the result, on the rule in MKT-24804.
  - 3. A reader who searches a name with a space and one without finds the same items, on the rule in MKT-24800.
  - 4. The app never shows an item for a spelling that means another word, on the rule in MKT-24801.
  - 5. A search finds an item under a name written in the reader's own script, on the rule in MKT-24802.
  - 6. The app never counts a differently spelled find as a click on the publisher, on the rule in MKT-13200.
  - 7. A reader who searches a name that two items share sees both, on the rule in MKT-19900.
- **Data:** the item's own name and the search.
- **API and events:** none.
- **UI:** the listing; states: found by another spelling.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-19900.
- **Acceptance:**
  - [ ] Found.
  - [ ] Name unchanged.
  - [ ] Spacing ignored.
  - [ ] Other scripts found.
  - [ ] Both items shown.
- **Test plan:** unit (spelling match), manual script (search an item's name with another spelling).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own name at commit 37105ab and no rule covers another spelling.
- **Arabic and RTL:** The name shows in the page's own direction.

### MKT-24801 A spelling that also means another word

- **Parent / sub-features:** child of MKT-24800, children MKT-24801.1 (the clash), MKT-24801.2 (the reader), MKT-24801.3 (limits)
- **What it does:** Keeps a search from treating two different words as one, and never hides the item the reader meant.
- **Rules and edge cases:**
  - 1. A search for a word that means another thing shows the items that hold that word, on the rule in MKT-24800.
  - 2. The app never swaps one word's own items for another's, on the rule in MKT-24804.
  - 3. A reader who searches a short word sees results in the order the items' own names match, on the rule in MKT-19900.
  - 4. The app never merges two words into one result list without saying so.
  - 5. A reader who searches a name that is also a common word still finds the item first when its own name matches, on the rule in MKT-24800.
  - 6. The app never counts a result for another word as a match for the item, on the rule in MKT-13200.
  - 7. A reader who picks the wrong word's own item can search again and finds the right one, on the rule in MKT-24800.
- **Data:** the item's own name and the search.
- **API and events:** none.
- **UI:** the listing; states: word clash.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-24800.
- **Acceptance:**
  - [ ] Right word's items.
  - [ ] No swap.
  - [ ] Name matches first.
  - [ ] Nothing merged silently.
  - [ ] Search again works.
- **Test plan:** unit (clash path), manual script (search a name that is also a common word).
- **Sources:** our design.
- **Baseline:** no rule covers a spelling that also means another word at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24802 A search in another script

- **Parent / sub-features:** child of MKT-24800, children MKT-24802.1 (the script), MKT-24802.2 (the reader), MKT-24802.3 (limits)
- **What it does:** Finds an item whose own name is written in one script when the reader types it in another, and never renames the item.
- **Rules and edge cases:**
  - 1. A reader types a name in their own script and finds the item, on the rule in MKT-24800.
  - 2. The app never changes the item's own name to the reader's script, on the rule in MKT-24804.
  - 3. A search finds an item whose own name is written with and without marks, on the rule in MKT-24800.
  - 4. The app never shows an item for a name that only looks alike in another script, on the rule in MKT-24801.
  - 5. A reader who searches in the publisher's own script finds the same items, on the rule in MKT-24800.
  - 6. The app never counts a script variant as a new item, on the rule in MKT-19900.
  - 7. A search in a script the item's own name is not written in shows the name as the publisher wrote it, on the rule in MKT-24804.
- **Data:** the item's own name and the search.
- **API and events:** none.
- **UI:** the listing; states: another script.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-24800.
- **Acceptance:**
  - [ ] Found across scripts.
  - [ ] Name unchanged.
  - [ ] Marks ignored.
  - [ ] No look alike.
  - [ ] Publisher's script kept.
- **Test plan:** unit (script match), manual script (search a name in another script).
- **Sources:** our design.
- **Baseline:** no rule covers a search in another script at commit 37105ab.
- **Arabic and RTL:** The name shows in its own script and the page's own direction.

### MKT-24803 A spelling the reader used before

- **Parent / sub-features:** child of MKT-24800, children MKT-24803.1 (the habit), MKT-24803.2 (the reader), MKT-24803.3 (limits)
- **What it does:** Keeps a reader's own earlier spelling finding the item after its publisher changed the name, and never shows the old name as current.
- **Rules and edge cases:**
  - 1. A reader who searches an item's own earlier name finds the item under its current name, on the rule in MKT-24800.
  - 2. The app never shows the earlier name as the item's current name, on the rule in MKT-24804.
  - 3. A reader who searches the earlier name sees a line that the item is now called something else, on the rule in MKT-24000.
  - 4. The app never keeps an earlier name finding an item forever, on the rule in MKT-24803.
  - 5. A reader who searches an earlier name of another publisher's item does not find this one, on the rule in MKT-24801.
  - 6. The app never counts an earlier name as a separate item, on the rule in MKT-19900.
  - 7. A reader who saves the item after finding it under the earlier name keeps the current one, on the rule in MKT-14400.
- **Data:** the item's own name and the search.
- **API and events:** none.
- **UI:** the listing; states: earlier name.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-24800.
- **Acceptance:**
  - [ ] Found under the old name.
  - [ ] Current name shown.
  - [ ] Line shown.
  - [ ] No other publisher's item.
  - [ ] Saved under the current name.
- **Test plan:** unit (earlier name), manual script (rename an item and search its old name).
- **Sources:** our design.
- **Baseline:** no rule covers a spelling the reader used before at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24804 What another spelling never changes

- **Parent / sub-features:** child of MKT-24800, children MKT-24804.1 (the limits), MKT-24804.2 (the reader), MKT-24804.3 (limits)
- **What it does:** Keeps a differently spelled find a way to reach an item, and never a change to its name, its publisher, or its own record.
- **Rules and edge cases:**
  - 1. Another spelling never changes the item's own name, on the rule in MKT-19900.
  - 2. Another spelling never changes who published the item, on the rule in MKT-9000.
  - 3. Another spelling never changes the item's own price or version, on the rule in MKT-11000.
  - 4. Another spelling never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. Another spelling never changes what another reader's own search finds, on the rule in MKT-24800.
  - 6. Another spelling never changes a licence line, on the rule in MKT-9100.
  - 7. Another spelling never changes the item's own reviews or rating, on the rule in MKT-17600.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any spelling.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-24800.
- **Acceptance:**
  - [ ] Name untouched.
  - [ ] Publisher untouched.
  - [ ] Price untouched.
  - [ ] Count unchanged.
  - [ ] Reviews untouched.
- **Test plan:** unit (no stored change), manual script (search two spellings and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what another spelling never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
