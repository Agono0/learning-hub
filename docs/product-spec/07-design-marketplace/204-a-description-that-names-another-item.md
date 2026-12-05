# 07.204 Design marketplace: a description that names another item

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's description is held in `packages/core/src/plugin.ts`, what a description may claim is MKT-5000, and an item that needs another item is MKT-8200.

### MKT-20400 A description that names another item

- **Parent / sub-features:** child of MKT-5000, children MKT-20400.1 (the name), MKT-20400.2 (the reader), MKT-20400.3 (limits)
- **What it does:** Keeps an item's name inside a description as plain words, and never turns it into a link the publisher did not make.
- **Rules and edge cases:**
  - 1. A description that names another item shows that name as the publisher typed it and the app never links it.
  - 2. The app never checks that the named item exists.
  - 3. The app never shows a picture of the named item beside the description.
  - 4. The app never puts the named item's own price or size into the description.
  - 5. A description that names an item its publisher does not own is allowed and the app never blocks it, on the rule in MKT-5000.
  - 6. The app never says the two items go together.
  - 7. The app never shows the named item in a list of related items, because the marketplace has no such list.
- **Data:** the description's own text.
- **API and events:** none.
- **UI:** the item page; states: name in the text.
- **Repo placement:** `packages/core/src/plugin.ts` for the description.
- **Dependencies:** MKT-5000.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No link.
  - [ ] No picture.
  - [ ] Nothing added.
  - [ ] No relation claimed.
- **Test plan:** unit (description text), manual script (open a listing whose description names another item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the description at commit 37105ab and no rule covers a name inside it.
- **Arabic and RTL:** The named item keeps its own script inside the description's direction.

### MKT-20401 A description that names an item the reader cannot install

- **Parent / sub-features:** child of MKT-20400, children MKT-20401.1 (the name), MKT-20401.2 (the reader), MKT-20401.3 (limits)
- **What it does:** Keeps a description readable when it names an item the reader cannot install, and never explains the other item's own limits.
- **Rules and edge cases:**
  - 1. The description reads as the publisher wrote it and the app never adds a line about the other item's region or app version, on the rule in MKT-19200.
  - 2. The app never hides the description because it names an item the reader cannot have.
  - 3. The app never shows the reader why the other item is out of reach.
  - 4. The app never blocks this item's install because the one it names is out of reach.
  - 5. The app never says the two must be installed together.
  - 6. A reader who can install the named item sees the same description.
  - 7. The app never takes the description's name out when the other item is withdrawn, on the rule in MKT-9900.
- **Data:** the description's own text.
- **API and events:** none.
- **UI:** the item page; states: name in the text.
- **Repo placement:** `packages/core/src/plugin.ts` for the description.
- **Dependencies:** MKT-20400.
- **Acceptance:**
  - [ ] Text unchanged.
  - [ ] Nothing explained.
  - [ ] Install allowed.
  - [ ] Same for both readers.
  - [ ] Name kept.
- **Test plan:** unit (description text), manual script (open a listing that names a region limited item).
- **Sources:** our design.
- **Baseline:** no rule covers a description that names an item out of reach at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20402 A description that names a paid item

- **Parent / sub-features:** child of MKT-20400, children MKT-20402.1 (the price), MKT-20402.2 (the reader), MKT-20402.3 (limits)
- **What it does:** Keeps a paid item's price out of another item's description, and never lets a description stand in for a price.
- **Rules and edge cases:**
  - 1. A description that names a paid item never shows that item's price as the app's own figure.
  - 2. The app never links the name to a purchase.
  - 3. The app never says the two items cost one price together.
  - 4. The app never counts a paid item as included in a free one.
  - 5. A reader who opens the named item sees its own price on its own page, on the rule in MKT-6000.
  - 6. The app never changes this item's price because its description names a paid one.
  - 7. The app never blocks the description for naming a paid item, on the rule in MKT-5000.
- **Data:** the description's own text.
- **API and events:** none.
- **UI:** the item page; states: name in the text.
- **Repo placement:** `packages/core/src/plugin.ts` for the description.
- **Dependencies:** MKT-20400.
- **Acceptance:**
  - [ ] No price from the app.
  - [ ] No link to buy.
  - [ ] No combined price.
  - [ ] Own price on its own page.
  - [ ] Nothing blocked.
- **Test plan:** unit (description text), manual script (open a listing that names a paid item).
- **Sources:** our design.
- **Baseline:** no rule covers a description that names a paid item at commit 37105ab.
- **Arabic and RTL:** A price stays in Latin digits inside a right to left description.

### MKT-20403 A description that names an item the publisher does not own

- **Parent / sub-features:** child of MKT-20400, children MKT-20403.1 (the publisher), MKT-20403.2 (the reader), MKT-20403.3 (limits)
- **What it does:** Keeps a publisher from being taken for the owner of an item their description names, and never shows the two as one.
- **Rules and edge cases:**
  - 1. The named item's own publisher is shown on the named item's page and the app never shows it beside this description.
  - 2. The app never treats the description's name as a claim of ownership.
  - 3. The app never merges two items into one publisher because one names the other.
  - 4. The app never tells the named item's publisher that their item is named.
  - 5. The app never takes down a description for naming another publisher's item, on the rule in MKT-18500.
  - 6. The app never shows the reader a credit for the named item's publisher.
  - 7. The app never counts the name as a licence line, on the rule in MKT-9100.
- **Data:** the description's own text.
- **API and events:** none.
- **UI:** the item page; states: name in the text.
- **Repo placement:** `packages/core/src/plugin.ts` for the description.
- **Dependencies:** MKT-20400.
- **Acceptance:**
  - [ ] Publishers kept apart.
  - [ ] Nothing claimed.
  - [ ] No merge.
  - [ ] Nothing told.
  - [ ] Not a licence line.
- **Test plan:** unit (publisher shown), manual script (open a listing that names another publisher's item).
- **Sources:** our design.
- **Baseline:** no rule covers a description that names another publisher's item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20404 A reader who follows a name in a description

- **Parent / sub-features:** child of MKT-20400, children MKT-20404.1 (the follow), MKT-20404.2 (the reader), MKT-20404.3 (limits)
- **What it does:** Lets a reader look up an item a description names by searching for it, and never makes the description a way to reach it.
- **Rules and edge cases:**
  - 1. The reader can search the name they read and find the item by its own name.
  - 2. The app never opens the named item from the description.
  - 3. The app never suggests the named item in the search box from this page, on the rule in MKT-13500.
  - 4. A reader who searches a name no item has sees no results and the app never shows a near guess, on the rule in MKT-7900.
  - 5. The app never remembers the name a reader selected and never uses it later.
  - 6. The app never shows the reader a count of how many listings name an item.
  - 7. The app never puts the name in the reader's own search history.
- **Data:** the description's own text.
- **API and events:** none.
- **UI:** search; states: name found, not found.
- **Repo placement:** `packages/core/src/plugin.ts` for the description.
- **Dependencies:** MKT-20400.
- **Acceptance:**
  - [ ] Search finds it.
  - [ ] No open from the page.
  - [ ] No suggestion.
  - [ ] No near guess.
  - [ ] Nothing remembered.
- **Test plan:** unit (search by name), manual script (search a name read in a description).
- **Sources:** our design.
- **Baseline:** no rule covers following a name in a description at commit 37105ab.
- **Arabic and RTL:** The search field follows the reader's direction and matches the name as written.
