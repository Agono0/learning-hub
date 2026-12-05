# 07.198 Design marketplace: an item the reader's theme already includes

**Status:** reachable - `packages/core/src/plugin-loader.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An installed item is loaded by `packages/core/src/plugin-loader.ts` and a theme's own package format is MKT-700. A collection's own limits are MKT-1404.

### MKT-19800 An item the reader's theme already includes

- **Parent / sub-features:** child of MKT-700, children MKT-19800.1 (the item), MKT-19800.2 (the reader), MKT-19800.3 (limits)
- **What it does:** Tells a reader that the item they are looking at already comes with the theme they use, and never offers it as a second install.
- **Rules and edge cases:**
  - 1. An item the reader's theme already includes says so on its page and the app never shows the install control as if it were new.
  - 2. The app never installs a second copy of the same item over the one the theme brought.
  - 3. The reader can still open the item's page and read its description and licence line.
  - 4. The app never hides the item from search because a theme includes it, on the rule in MKT-9400.
  - 5. A reader whose theme does not include the item sees no such line.
  - 6. The app never takes the item out when the reader changes theme, and never adds it either.
  - 7. The app never tells the reader which theme included the item.
- **Data:** the items a theme includes and the reader's own theme.
- **API and events:** none.
- **UI:** the item page; states: included, not included.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the installed item; `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No second copy.
  - [ ] Page readable.
  - [ ] Still found in search.
  - [ ] Theme not named.
- **Test plan:** unit (item included in a theme), manual script (open an item page under a theme that includes it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin-loader.ts` loads installed items at commit 37105ab and no rule covers an item a theme already includes.
- **Arabic and RTL:** The line follows the reader's language and the item's name keeps its own direction.

### MKT-19801 An item a theme replaces with its own version

- **Parent / sub-features:** child of MKT-19800, children MKT-19801.1 (the replacement), MKT-19801.2 (the reader), MKT-19801.3 (limits)
- **What it does:** Says when a theme carries its own version of an item the reader installed, and never swaps one for the other on its own.
- **Rules and edge cases:**
  - 1. A theme that carries its own version of an installed item leaves the reader's own install in place and the app never replaces it.
  - 2. The app says once on the item's page which version is in use and never changes the version without the reader.
  - 3. The reader can choose the theme's version in one step and the app keeps their own version until they do.
  - 4. The app never merges two versions of one item into one.
  - 5. The app never counts the theme's own version as an install, on the rule in MKT-19300.
  - 6. A reader who takes the item out keeps the theme's version if the theme still carries it.
  - 7. The app never tells the publisher which readers use the theme's version.
- **Data:** the versions in use and the theme's own version.
- **API and events:** none.
- **UI:** the item page; states: own version, theme's version.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the versions in use; `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-19800.
- **Acceptance:**
  - [ ] Install kept.
  - [ ] Version stated once.
  - [ ] Choice offered.
  - [ ] No merge.
  - [ ] Publisher not told.
- **Test plan:** unit (version in use), manual script (apply a theme that carries a version of an installed item).
- **Sources:** our design.
- **Baseline:** no rule covers a theme's own version of an item at commit 37105ab; the loader is `packages/core/src/plugin-loader.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19802 A reader who installs both

- **Parent / sub-features:** child of MKT-19800, children MKT-19802.1 (the reader), MKT-19802.2 (the item), MKT-19802.3 (limits)
- **What it does:** Keeps a reader who installs an item their theme already carries from ending up with two copies of it.
- **Rules and edge cases:**
  - 1. A reader who installs an item their theme carries gets one install and the app never keeps two copies.
  - 2. The app never shows the item twice in the installed list.
  - 3. Taking the item out leaves the theme's own copy working and the app never removes it from the theme.
  - 4. The app never asks the reader which copy to keep.
  - 5. The item's own settings stay one set and the app never keeps a set for each copy.
  - 6. A reader who changes theme keeps the item they installed themselves.
  - 7. The app never shows a count of copies and never treats the two as two installs, on the rule in MKT-19301.
- **Data:** the reader's own install and the theme's copy.
- **API and events:** none.
- **UI:** the installed list; states: one copy.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the installed item.
- **Dependencies:** MKT-19800, MKT-19801.
- **Acceptance:**
  - [ ] One copy.
  - [ ] Listed once.
  - [ ] Theme copy kept.
  - [ ] One settings set.
  - [ ] One install counted.
- **Test plan:** unit (install over a theme's copy), manual script (install an item the theme carries and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers installing an item a theme carries at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-19803 The item's page when a theme includes it

- **Parent / sub-features:** child of MKT-19800, children MKT-19803.1 (the page), MKT-19803.2 (the publisher), MKT-19803.3 (limits)
- **What it does:** Keeps an item's page as it is when a theme includes it, and never lets the theme's own copy stand in for the listing.
- **Rules and edge cases:**
  - 1. The item's page shows the listing's own description and licence line whatever theme carries it.
  - 2. The app never shows the theme's own version of the description.
  - 3. The publisher's own page shows no line about the themes that carry the item.
  - 4. The app never blocks the publisher from updating an item a theme includes.
  - 5. An update reaches the theme's copy only when the theme is updated and the app never pushes it into the theme, on the rule in MKT-7400.
  - 6. The app never takes the item's page down because a theme includes it, on the rule in MKT-9900.
  - 7. A reader on the item's page can still report the listing, on the rule in MKT-18100.
- **Data:** the listing's own text.
- **API and events:** none.
- **UI:** the item page; states: carried by a theme, not carried.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's text.
- **Dependencies:** MKT-19800.
- **Acceptance:**
  - [ ] Listing's own text.
  - [ ] Publisher sees no theme line.
  - [ ] Update not pushed into a theme.
  - [ ] Page stays up.
  - [ ] Report still offered.
- **Test plan:** unit (page text with a theme copy), manual script (open the page of an item a theme carries).
- **Sources:** our design.
- **Baseline:** no rule covers an item's page when a theme carries it at commit 37105ab; the listing is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19804 An item a theme stops including

- **Parent / sub-features:** child of MKT-19800, children MKT-19804.1 (the removal), MKT-19804.2 (the reader), MKT-19804.3 (limits)
- **What it does:** Keeps an item working when the theme that carried it stops including it, and never leaves a reader with nothing.
- **Rules and edge cases:**
  - 1. A theme that stops including an item leaves the reader's own install working if they made one, on the rule in MKT-19802.
  - 2. A reader who never installed the item themselves loses it with the theme and the app says nothing about it.
  - 3. The app never turns the theme's copy into the reader's own install without them asking.
  - 4. The item's page shows the item as not installed after the theme drops it and the app never keeps the old state.
  - 5. The app never counts the removal as the reader taking the item out, on the rule in MKT-19301.
  - 6. The app never tells the publisher that a theme dropped the item.
  - 7. A reader who installs the item after the theme drops it gets it as any other install.
- **Data:** the reader's own install and the theme's copy.
- **API and events:** none.
- **UI:** the installed list; states: carried by a theme, not carried.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for the installed item; `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-19800, MKT-19802.
- **Acceptance:**
  - [ ] Own install kept.
  - [ ] Nothing said.
  - [ ] Nothing converted.
  - [ ] Page state right.
  - [ ] Publisher not told.
- **Test plan:** unit (theme copy removed), manual script (update a theme so it drops an item the reader had through it).
- **Sources:** our design.
- **Baseline:** no rule covers a theme that drops an item at commit 37105ab; the loader is `packages/core/src/plugin-loader.ts`.
- **Arabic and RTL:** Direction independent.
