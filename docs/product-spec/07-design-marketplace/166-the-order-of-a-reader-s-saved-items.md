# 07.166 Design marketplace: the order of a reader's saved items

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Saved items are MKT-9500 and the installed list's sort is MKT-7700. Saved items are read through `packages/db/src/repos/online.ts`.

### MKT-16600 The order of a reader's saved items

- **Parent / sub-features:** child of MKT-9500, children MKT-16600.1 (the order), MKT-16600.2 (the list), MKT-16600.3 (limits)
- **What it does:** Keeps the reader's saved items in one order they can predict and change.
- **Rules and edge cases:**
  - 1. Saved items keep one order on every device and the app never shows a different order on each, on the rule in MKT-13000.
  - 2. The app puts a newly saved item where the reader's own order says and the app never puts it at the top.
  - 3. The app never reorders the list by an item's own update, on the rule in MKT-6400.
  - 4. The app keeps the reader's chosen order through a reload and the app never resets it.
  - 5. The app never reorders saved items for one that was withdrawn, on the rule in MKT-9900.
  - 6. The app never shows a line about the list's order.
  - 7. The app keeps each item's own place when a note is added, on the rule in MKT-14200.
- **Data:** saved_items.position per reader, migration 040.
- **API and events:** PATCH `/api/marketplace/saved/order`.
- **UI:** the saved list; states: added, reordered.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9500, MKT-7700, MKT-13000.
- **Acceptance:**
  - [ ] Same order everywhere.
  - [ ] New item placed by the order.
  - [ ] Not reordered by updates.
  - [ ] Order kept on reload.
  - [ ] Withdrawn item not reordering.
- **Test plan:** unit (saved order), manual script (save an item and reopen the list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds saved rows at commit 37105ab with no order field.
- **Arabic and RTL:** The list's order follows the reader's own setting and the app never reverses it for a right to left name.

### MKT-16601 A reader who sorts the saved list by name

- **Parent / sub-features:** child of MKT-16600, children MKT-16601.1 (the sort), MKT-16601.2 (the names), MKT-16601.3 (limits)
- **What it does:** Sorts saved items by name in a way that holds for names in more than one script.
- **Rules and edge cases:**
  - 1. Sorting by name puts names in one steady order and the app never changes that order between loads.
  - 2. The app keeps names in another script in their own order and the app never mixes two scripts' letters into one ranking.
  - 3. The app never sorts a name by its digits' value, on the rule in MKT-15700.
  - 4. The app keeps the reader's chosen sort and the app never falls back to the saved order without telling them.
  - 5. The app never shows a line about a sort.
  - 6. The app never counts a sort as a change to the list.
  - 7. The app keeps the reader's place in the list when the sort changes and the app never sends them to the top.
- **Data:** saved_items.position and the reader's own sort choice.
- **API and events:** PATCH `/api/marketplace/saved/order` with a sort.
- **UI:** the saved list; states: own order, by name.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16600, MKT-15700.
- **Acceptance:**
  - [ ] Steady order.
  - [ ] Scripts kept apart.
  - [ ] Digits not sorted by value.
  - [ ] Chosen sort kept.
  - [ ] No line shown.
- **Test plan:** unit (sort by name), manual script (sort a list with two scripts).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no rule covers sorting saved items at commit 37105ab.
- **Arabic and RTL:** A right to left name sorts in its own script's order and the app never reverses its letters.

### MKT-16602 An item saved twice

- **Parent / sub-features:** child of MKT-16600, children MKT-16602.1 (the save), MKT-16602.2 (the list), MKT-16602.3 (limits)
- **What it does:** Keeps one row for an item the reader saved twice.
- **Rules and edge cases:**
  - 1. An item saved twice shows once in the list and the app never shows two rows for it.
  - 2. The app keeps the first save's place and the app never moves it for the second.
  - 3. The app never counts the second save as a new saved item.
  - 4. The app keeps the reader's note from either save and the app never keeps two notes, on the rule in MKT-14200.
  - 5. The app never shows a line about an item already saved.
  - 6. The app never adds the item again after it was removed and saved again in one day.
  - 7. The app keeps the item's own install state apart from its saved state, on the rule in MKT-14400.
- **Data:** saved_items one row per reader and item.
- **API and events:** POST `/api/marketplace/saved` is a no-op for a saved item.
- **UI:** the saved list; states: saved once.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16600, MKT-14200, MKT-14400.
- **Acceptance:**
  - [ ] One row.
  - [ ] First place kept.
  - [ ] Counted once.
  - [ ] One note.
  - [ ] Install state separate.
- **Test plan:** unit (save twice), manual script (save an item twice from two tabs).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers saving an item twice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16603 A saved item whose publisher withdrew it

- **Parent / sub-features:** child of MKT-16600, children MKT-16603.1 (the item), MKT-16603.2 (the order), MKT-16603.3 (limits)
- **What it does:** Keeps a withdrawn item's place in the list while keeping it out of the reader's way.
- **Rules and edge cases:**
  - 1. A saved item its publisher withdrew keeps its place in the list and the app never moves it to the end, on the rule in MKT-9900.
  - 2. The app shows it as no longer available and the app never shows its screenshots, on the rule in MKT-5800.
  - 3. The app never removes the reader's note on it, on the rule in MKT-14200.
  - 4. The app keeps the rest of the list's order unchanged.
  - 5. The app never hides the row without the reader's own choice.
  - 6. The app never shows a line about a withdrawal.
  - 7. The app keeps the item installed if it was installed and the app never removes it, on the rule in MKT-11100.
- **Data:** none.
- **API and events:** none.
- **UI:** the saved list; states: available, withdrawn.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16600, MKT-9900, MKT-5800.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Shown as unavailable.
  - [ ] Note kept.
  - [ ] Order unchanged.
  - [ ] Install kept.
- **Test plan:** unit (withdrawn saved item), manual script (withdraw an item and open the saved list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a withdrawn saved item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16604 What the saved order never does

- **Parent / sub-features:** child of MKT-16600, children MKT-16604.1 (no ranking), MKT-16604.2 (no report), MKT-16604.3 (limits)
- **What it does:** Keeps a reader's saved order from ranking items, reaching publishers or reporting the reader.
- **Rules and edge cases:**
  - 1. A reader's saved order never changes an item's place in search or on the front page, on the rule in MKT-9400.
  - 2. The app never shows a publisher where their item sits in readers' saved lists.
  - 3. The app never reports a saved order and never counts saves by position.
  - 4. The app never tells a publisher that an item was saved or removed from a list.
  - 5. The app never keeps another reader's order on a shared device, on the rule in MKT-15803.
  - 6. The app never shows a line suggesting the reader reorder the list.
  - 7. The help states in one sentence that saved items keep the reader's own order.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16600, MKT-9400, MKT-15803.
- **Acceptance:**
  - [ ] Search order unchanged.
  - [ ] Publisher not shown places.
  - [ ] Nothing reported.
  - [ ] Other readers' orders apart.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (reorder saved items and search for one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what the saved order may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
