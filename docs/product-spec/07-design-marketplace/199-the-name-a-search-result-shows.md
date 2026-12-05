# 07.199 Design marketplace: the name a search result shows

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Search results are ordered by MKT-9400, the search box's suggestions are MKT-13500, and a rename is MKT-11700.

### MKT-19900 The name a search result shows

- **Parent / sub-features:** child of MKT-9400, children MKT-19900.1 (the name), MKT-19900.2 (the reader), MKT-19900.3 (limits)
- **What it does:** Shows a result under the item's own name and never under a name the app made up to fit the space.
- **Rules and edge cases:**
  - 1. The result shows the item's own name as its publisher wrote it and the app never shortens it to fit one line.
  - 2. A name too long for the line is cut with a mark and the app never changes the name's words, on the rule in MKT-8802.
  - 3. The app never adds the publisher's name to the item's name in a result.
  - 4. The app never shows a name in a language other than the one the publisher wrote it in.
  - 5. A result shows one name and the app never shows the name the item had before a rename, on the rule in MKT-19403.
  - 6. The app never shows the item's name in capitals or with a different case from the publisher's own.
  - 7. The app never puts the item's version or its price into the name, on the rule in MKT-9100.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** search results; states: short name, long name.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's name.
- **Dependencies:** MKT-9400.
- **Acceptance:**
  - [ ] Own name shown.
  - [ ] Long names cut with a mark.
  - [ ] No publisher added.
  - [ ] One name only.
  - [ ] Case kept.
- **Test plan:** unit (result name), manual script (search for an item with a very long name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the item's name at commit 37105ab and no rule covers the name a result shows.
- **Arabic and RTL:** A right to left name starts on the right of the result line.

### MKT-19901 A result whose name changed after the search was saved

- **Parent / sub-features:** child of MKT-19900, children MKT-19901.1 (the change), MKT-19901.2 (the reader), MKT-19901.3 (limits)
- **What it does:** Shows the item's name as it is now when a reader returns to a saved search, and never a name the item no longer has.
- **Rules and edge cases:**
  - 1. A saved search opened later shows the items' names as they are now and the app never keeps the names from the day it was saved.
  - 2. An item renamed out of the search's words still appears if it matched when saved, and the app never drops it silently.
  - 3. An item renamed into the search's words appears from then on, on the rule in MKT-11700.
  - 4. The app never tells the reader that a result was renamed.
  - 5. A result the reader may no longer open is not shown, on the rule in MKT-9900.
  - 6. The app never keeps a saved result list on the device after the reader deletes the saved search.
  - 7. The order of the results is worked out again and the app never keeps the order from the day the search was saved, on the rule in MKT-9400.
- **Data:** the saved search's own words and the items' current names.
- **API and events:** none.
- **UI:** the saved search; states: name unchanged, name changed.
- **Repo placement:** `packages/core/src/plugin.ts` for the items' names.
- **Dependencies:** MKT-19900, MKT-11700.
- **Acceptance:**
  - [ ] Current names.
  - [ ] Nothing dropped silently.
  - [ ] Nothing said.
  - [ ] Withdrawn items hidden.
  - [ ] Order recomputed.
- **Test plan:** unit (saved search after a rename), manual script (save a search, rename an item, open the search).
- **Sources:** our design.
- **Baseline:** no rule covers a saved search after a rename at commit 37105ab; names are in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19902 A result name in another script

- **Parent / sub-features:** child of MKT-19900, children MKT-19902.1 (the script), MKT-19902.2 (the reader), MKT-19902.3 (limits)
- **What it does:** Keeps a result's name in the script its publisher wrote, and never transliterates it for the reader's language.
- **Rules and edge cases:**
  - 1. A name in another script is shown in that script and the app never transliterates it.
  - 2. A reader who searched in their own script still sees the name as written, on the rule in MKT-9200.
  - 3. The app never shows two names for one item, one in each script.
  - 4. A name that mixes two scripts in one line draws in its own direction and the app never reorders its parts.
  - 5. The app never says which language the name is in.
  - 6. A search in the reader's script still finds the item by its own name.
  - 7. The app never shows the name in a smaller size because its script is not the reader's.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** search results; states: reader's script, another.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's name.
- **Dependencies:** MKT-19900.
- **Acceptance:**
  - [ ] Script kept.
  - [ ] One name.
  - [ ] Mixed line kept.
  - [ ] Still found.
  - [ ] Same size.
- **Test plan:** unit (result name text), manual script (search an item named in Arabic from an English screen).
- **Sources:** our design.
- **Baseline:** no rule covers a result name in another script at commit 37105ab.
- **Arabic and RTL:** The name keeps its own direction inside the result line.

### MKT-19903 Two results with one name

- **Parent / sub-features:** child of MKT-19900, children MKT-19903.1 (the two), MKT-19903.2 (the reader), MKT-19903.3 (limits)
- **What it does:** Keeps two items with one name apart in a result list, without inventing a word to tell them apart.
- **Rules and edge cases:**
  - 1. Two items with one name both appear and the app never merges them into one result.
  - 2. The app never adds a number or a word to one name to tell them apart.
  - 3. The publisher's own name is shown where the item page shows it and the app never puts it in the result's name, on the rule in MKT-19900.
  - 4. Each result opens its own item and the app never opens the other one.
  - 5. The order of the two follows the search's own rules and the app never puts one first for being older, on the rule in MKT-9400.
  - 6. The app never hides the second result behind the first.
  - 7. A reader who installs one of the two sees that one marked as installed and the app never marks both, on the rule in MKT-19904.
- **Data:** the items' own names.
- **API and events:** none.
- **UI:** search results; states: one item, two.
- **Repo placement:** `packages/core/src/plugin.ts` for the items' names.
- **Dependencies:** MKT-19900.
- **Acceptance:**
  - [ ] Both results.
  - [ ] No invented words.
  - [ ] Each opens its own item.
  - [ ] Order by the search's rules.
  - [ ] One marked installed.
- **Test plan:** unit (two results with one name), manual script (search a name two items share).
- **Sources:** our design.
- **Baseline:** no rule covers two results with one name at commit 37105ab.
- **Arabic and RTL:** Two names in one script keep their own direction.

### MKT-19904 The name a result shows for an installed item

- **Parent / sub-features:** child of MKT-19900, children MKT-19904.1 (the install), MKT-19904.2 (the reader), MKT-19904.3 (limits)
- **What it does:** Marks an installed item in a result list without changing its name or moving it in the order.
- **Rules and edge cases:**
  - 1. An installed item shows the same name as any other result and the app never adds a word to it.
  - 2. The mark sits beside the name and the app never replaces the name with it.
  - 3. The app never moves an installed item up the list, on the rule in MKT-9400.
  - 4. A reader who takes the item out sees the mark gone on their next search and the app never keeps it on screen.
  - 5. An item installed on another account is not marked here, on the rule in MKT-19600.
  - 6. The app never marks a result as installed when only a theme carries it, on the rule in MKT-19800.
  - 7. The app never shows the reader how many results they have installed.
- **Data:** the reader's own installs.
- **API and events:** none.
- **UI:** search results; states: installed, not installed.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the install records; `packages/core/src/plugin.ts` for the names.
- **Dependencies:** MKT-19900, MKT-19600.
- **Acceptance:**
  - [ ] Name unchanged.
  - [ ] Mark beside it.
  - [ ] Order unchanged.
  - [ ] Mark gone after removal.
  - [ ] No total shown.
- **Test plan:** unit (mark for an installed item), manual script (search for an item the reader has installed).
- **Sources:** our design.
- **Baseline:** no rule covers an installed item in a result list at commit 37105ab; installs are recorded in `apps/web/src/lib/plugins.ts`.
- **Arabic and RTL:** The mark sits on the reader's own side of the name.
