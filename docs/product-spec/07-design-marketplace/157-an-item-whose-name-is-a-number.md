# 07.157 Design marketplace: an item whose name is a number

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Long item names are MKT-8800 and similar names are MKT-10600. Items are read through `packages/db/src/repos/online.ts`.

### MKT-15700 An item whose name is a number

- **Parent / sub-features:** child of MKT-8800, children MKT-15700.1 (the name), MKT-15700.2 (the list), MKT-15700.3 (limits)
- **What it does:** Shows and finds an item named only in digits without guessing which number the reader meant.
- **Rules and edge cases:**
  - 1. An item named in digits shows that name as its publisher wrote it and the app never spells it out in words.
  - 2. The app shows the digits in the app's own number setting and the app never keeps one script's digits in another setting, on the rule in MKT-9200.
  - 3. The app keeps the name left to right inside a right to left list and never reverses its digits.
  - 4. The app never treats a digit name as a version number or a date.
  - 5. The app sorts a digit name by the number it stands for and the app never sorts it by its letters, on the rule in MKT-9400.
  - 6. The app never shows a line about a name being a number.
  - 7. The app never adds a word to a digit name to make it clearer.
- **Data:** items.name stored as written.
- **API and events:** none.
- **UI:** the item page and the results; states: digit name shown.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-8800, MKT-10600, MKT-9200.
- **Acceptance:**
  - [ ] Name shown as written.
  - [ ] Digits follow the setting.
  - [ ] Not reversed.
  - [ ] Not read as a version.
  - [ ] Sorted by value.
- **Test plan:** unit (digit name sort), manual script (open an item named in digits).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` holds the item name at commit 37105ab and no rule covers a name in digits.
- **Arabic and RTL:** The digits read left to right inside a right to left name and the app never mirrors them.

### MKT-15701 An item named with a year in it

- **Parent / sub-features:** child of MKT-15700, children MKT-15701.1 (the year), MKT-15701.2 (the search), MKT-15701.3 (limits)
- **What it does:** Keeps a year inside a name from being read as the item's date or its version.
- **Rules and edge cases:**
  - 1. A year inside an item's name stays part of the name and the app never shows it as the item's last update, on the rule in MKT-6400.
  - 2. The app never compares two items by the year in their names.
  - 3. A search for the year finds the item and the app never ranks it by the year's value.
  - 4. The app never changes the year's digits to the reader's number setting inside the name, on the rule in MKT-15700.
  - 5. The app never treats a year as a promise that the item is current.
  - 6. The app never shows a line about a year in a name.
  - 7. The app never removes a year from a name when the publisher edits the listing.
- **Data:** items.name stored as written.
- **API and events:** none.
- **UI:** the item page; states: year in the name.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15700, MKT-6400.
- **Acceptance:**
  - [ ] Year stays in the name.
  - [ ] Not used as an update date.
  - [ ] Not compared between items.
  - [ ] Not treated as current.
  - [ ] No line shown.
- **Test plan:** unit (year in a name), manual script (search for a year and open the item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a year inside a name at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15702 Two items whose names differ by one digit

- **Parent / sub-features:** child of MKT-15700, children MKT-15702.1 (the pair), MKT-15702.2 (the reader), MKT-15702.3 (limits)
- **What it does:** Keeps two items that differ only in a digit from being taken for each other.
- **Rules and edge cases:**
  - 1. Two items whose names differ by one digit show their own names and the app never shortens them to tell them apart, on the rule in MKT-10600.
  - 2. The app shows each item's publisher beside its name and the app never leaves the reader to guess.
  - 3. The app never merges the two items or their install counts.
  - 4. The app keeps each item's own screenshots and description and never shows one's on the other's page.
  - 5. The app never renames either item to make them differ.
  - 6. The app never shows a line about two similar names.
  - 7. A reader's saved item stays the one they saved and the app never swaps it for the other.
- **Data:** items.name per item.
- **API and events:** none.
- **UI:** the results and the item page; states: pair shown.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15700, MKT-10600, MKT-9000.
- **Acceptance:**
  - [ ] Names not shortened.
  - [ ] Publisher shown.
  - [ ] Items not merged.
  - [ ] Saved item kept.
  - [ ] No line shown.
- **Test plan:** unit (near identical names), manual script (search a name and open both items).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two names differing by a digit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15703 A digit name read aloud

- **Parent / sub-features:** child of MKT-15700, children MKT-15703.1 (the reading), MKT-15703.2 (the name), MKT-15703.3 (limits)
- **What it does:** Keeps a screen reader reading a digit name as its publisher wrote it.
- **Rules and edge cases:**
  - 1. A screen reader reads a digit name as digits and the app never supplies a spelled out name of its own.
  - 2. The app never reads a digit name twice, once as digits and once as a number.
  - 3. The app keeps the name's own direction in the reading and never reads a right to left name backwards.
  - 4. The app never adds a label like item number to a digit name.
  - 5. The app never hides a digit name from a screen reader because it has no letters.
  - 6. The app never shows a line about how a name is read.
  - 7. The app keeps the publisher's name read after the item's name and the app never reads them as one string, on the rule in MKT-9000.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: read aloud.
- **Repo placement:** core marketplace module, web item page (path unknown at 37105ab).
- **Dependencies:** MKT-15700, MKT-9000, MKT-4500.
- **Acceptance:**
  - [ ] Read as digits.
  - [ ] Read once.
  - [ ] Direction kept.
  - [ ] No label added.
  - [ ] Publisher read separately.
- **Test plan:** accessibility review, manual script (read a digit named item with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers reading a digit name at commit 37105ab.
- **Arabic and RTL:** A right to left name is read in its own order and its digits left to right.

### MKT-15704 What a digit name never does

- **Parent / sub-features:** child of MKT-15700, children MKT-15704.1 (no parse), MKT-15704.2 (no report), MKT-15704.3 (limits)
- **What it does:** Keeps a name in digits from being read as data, ranked or counted.
- **Rules and edge cases:**
  - 1. A digit name never becomes an item's id, its version or its price.
  - 2. The app never reads a digit name as a number for sorting outside the list, on the rule in MKT-9400.
  - 3. The app never reports digit names and never counts items by the shape of their names.
  - 4. The app never suggests a different name to a publisher because it is only digits.
  - 5. The app never blocks a listing whose name is only digits.
  - 6. The app never shows a digit name as a search filter.
  - 7. The help states in one sentence that an item's name is whatever its publisher wrote.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15700, MKT-9400.
- **Acceptance:**
  - [ ] Not parsed as data.
  - [ ] Not used for filtering.
  - [ ] Nothing reported.
  - [ ] Not blocked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (publish an item named in digits).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a digit name may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
