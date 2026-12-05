# 07.254 Design marketplace: an item whose own name the reader cannot type

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The name a search result shows is MKT-19900, an item the publisher renames is MKT-24000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25400 An item whose own name the reader cannot type

- **Parent / sub-features:** child of MKT-19900, children MKT-25400.1 (the name), MKT-25400.2 (the reader), MKT-25400.3 (limits)
- **What it does:** Lets a reader reach an item whose own name they cannot type on their keyboard, and never makes them spell it to find it.
- **Rules and edge cases:**
  - 1. A reader reaches an item through a search by its own publisher or category, on the rule in MKT-19900.
  - 2. The app never makes a reader type a name their own keyboard cannot make, on the rule in MKT-25404.
  - 3. A reader who pastes part of a name finds the item, on the rule in MKT-24800.
  - 4. The app never hides an item whose own name uses marks the reader's keyboard lacks, on the rule in MKT-19900.
  - 5. A reader who finds the item saves it and reaches it without typing, on the rule in MKT-14400.
  - 6. The app never changes the item's own name to one the reader can type, on the rule in MKT-25404.
  - 7. A reader who searches by the publisher's own name finds the publisher's items, on the rule in MKT-25400.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the listing; states: name hard to type.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-19900.
- **Acceptance:**
  - [ ] Reachable by publisher.
  - [ ] Reachable by category.
  - [ ] Paste works.
  - [ ] Saved without typing.
  - [ ] Name unchanged.
- **Test plan:** unit (reach paths), manual script (find an item by its publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own name at commit 37105ab and no rule covers a name a reader cannot type.
- **Arabic and RTL:** The name shows in its own script and the page's own direction.

### MKT-25401 A name the reader types wrong twice

- **Parent / sub-features:** child of MKT-25400, children MKT-25401.1 (the try), MKT-25401.2 (the reader), MKT-25401.3 (limits)
- **What it does:** Keeps a reader's own failed searches and offers the items they nearly typed, and never changes a name to match a mistake.
- **Rules and edge cases:**
  - 1. A reader who types a name wrong twice sees the items closest to it, on the rule in MKT-19900.
  - 2. The app never changes an item's own name to match what a reader typed, on the rule in MKT-25404.
  - 3. A reader who picks a suggestion reaches the item's own page, on the rule in MKT-25400.
  - 4. The app never counts a suggestion as a click on the publisher, on the rule in MKT-13200.
  - 5. A reader whose own search found nothing sees the words they typed, on the rule in MKT-25401.
  - 6. The app never keeps a reader's own mistakes in their record, on the rule in MKT-25400.
  - 7. A reader who searches a name in another script reaches the item, on the rule in MKT-24800.
- **Data:** the item's own name and the search.
- **API and events:** none.
- **UI:** the listing; states: nothing found.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-25400.
- **Acceptance:**
  - [ ] Suggestions shown.
  - [ ] Names unchanged.
  - [ ] Picks reach the page.
  - [ ] Nothing counted.
  - [ ] Mistakes not kept.
- **Test plan:** unit (suggestion path), manual script (type a name wrong twice).
- **Sources:** our design.
- **Baseline:** no rule covers a name typed wrong twice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25402 A name that is only symbols

- **Parent / sub-features:** child of MKT-25400, children MKT-25402.1 (the symbols), MKT-25402.2 (the reader), MKT-25402.3 (limits)
- **What it does:** Lets a reader reach an item whose own name is a symbol or a picture, and never leaves them with nothing to type.
- **Rules and edge cases:**
  - 1. An item whose own name is a symbol shows its own publisher and category beside it, on the rule in MKT-25400.
  - 2. The app never leaves a reader with only a symbol to search for, on the rule in MKT-25404.
  - 3. A reader who reaches such an item by its publisher saves it, on the rule in MKT-14400.
  - 4. The app never invents a word for an item whose own name is a symbol, on the rule in MKT-25404.
  - 5. A reader who reads the item's own page sees the symbol as the publisher made it, on the rule in MKT-2700.
  - 6. The app never counts a symbol name as a name a search can find, on the rule in MKT-19900.
  - 7. A publisher who renames such an item shows the new name to a reader who saved it, on the rule in MKT-24000.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the listing; states: symbol name.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-25400.
- **Acceptance:**
  - [ ] Publisher shown.
  - [ ] Category shown.
  - [ ] Save works.
  - [ ] No word invented.
  - [ ] Symbol shown as made.
- **Test plan:** unit (symbol name), manual script (find an item named with a symbol).
- **Sources:** our design.
- **Baseline:** no rule covers a name that is only symbols at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25403 A name the reader says out loud

- **Parent / sub-features:** child of MKT-25400, children MKT-25403.1 (the saying), MKT-25403.2 (the reader), MKT-25403.3 (limits)
- **What it does:** Lets a reader search with the words they say for an item, and never sends their own voice anywhere.
- **Rules and edge cases:**
  - 1. A reader searches with the words they say for an item, on the rule in MKT-19900.
  - 2. The app never sends a reader's own voice to the marketplace, on the rule in MKT-25404.
  - 3. A reader whose spoken words match an item's own name sees it, on the rule in MKT-25400.
  - 4. The app never keeps a reader's own voice after the search, on the rule in MKT-25403.
  - 5. A reader whose spoken words match nothing sees the words as text they can edit, on the rule in MKT-25401.
  - 6. The app never counts a spoken search as a different kind of result, on the rule in MKT-19900.
  - 7. A reader who says a name the marketplace cannot match searches again by publisher, on the rule in MKT-25400.
- **Data:** the item's own name and the search.
- **API and events:** none.
- **UI:** the listing; states: spoken search.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-25400.
- **Acceptance:**
  - [ ] Spoken words find items.
  - [ ] Voice not sent.
  - [ ] Voice not kept.
  - [ ] Words editable.
  - [ ] Same results.
- **Test plan:** unit (spoken path), manual script (search by saying a name).
- **Sources:** our design.
- **Baseline:** no rule covers a name the reader says out loud at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25404 What a hard to type name never changes

- **Parent / sub-features:** child of MKT-25400, children MKT-25404.1 (the limits), MKT-25404.2 (the reader), MKT-25404.3 (limits)
- **What it does:** Keeps a name the publisher's own words, and never a change to it for a reader's keyboard, a search, or a suggestion.
- **Rules and edge cases:**
  - 1. A hard to type name never changes because a reader typed something else, on the rule in MKT-19900.
  - 2. A hard to type name never changes for a reader's own keyboard, on the rule in MKT-25400.
  - 3. A hard to type name never changes an item's own price or version, on the rule in MKT-11000.
  - 4. A hard to type name never changes who published the item, on the rule in MKT-9000.
  - 5. A hard to type name never changes an item's own count of installs, on the rule in MKT-13200.
  - 6. A hard to type name never changes a licence line, on the rule in MKT-9100.
  - 7. A hard to type name never changes what another reader's own search finds, on the rule in MKT-25401.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the listing; states: any name.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own name.
- **Dependencies:** MKT-25400.
- **Acceptance:**
  - [ ] Name untouched.
  - [ ] Item untouched.
  - [ ] Publisher untouched.
  - [ ] Count unchanged.
  - [ ] Others' searches unchanged.
- **Test plan:** unit (no stored change), manual script (search a hard name and read the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a hard to type name never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
