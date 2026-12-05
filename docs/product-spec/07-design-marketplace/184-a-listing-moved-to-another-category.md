# 07.184 Design marketplace: a listing moved to another category

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The order choices a reader has is MKT-5400 and how many items a category holds is MKT-15900. Categories are declared in `packages/core/src/plugin.ts`.

### MKT-18400 A listing moved to another category

- **Parent / sub-features:** child of MKT-5400, children MKT-18400.1 (the move), MKT-18400.2 (the listing), MKT-18400.3 (limits)
- **What it does:** Keeps a listing's own page and its installs when its publisher moves it to another category.
- **Rules and edge cases:**
  - 1. A listing moved to another category keeps its own page, its own name and its own price.
  - 2. The app keeps the reader's own installs of it and their settings, on the rule in MKT-11100.
  - 3. The app never copies the listing and leaves the old one behind.
  - 4. The app keeps the listing's own address working after the move, on the rule in MKT-8600.
  - 5. The app never shows a line about a move.
  - 6. The app keeps the item in the category count once and never in both, on the rule in MKT-15900.
  - 7. A listing moved to a category the publisher may not publish in is refused in one line and the app never moves it partway.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the listing form; states: moved, refused.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-5400, MKT-11100, MKT-15900.
- **Acceptance:**
  - [ ] Page and name kept.
  - [ ] Installs kept.
  - [ ] No copy left behind.
  - [ ] Address works.
  - [ ] Refusal is one line.
- **Test plan:** unit (category move), manual script (move a listing to another category and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's category at commit 37105ab and no rule covers a move to another category.
- **Arabic and RTL:** Direction independent.

### MKT-18401 A category that is already full

- **Parent / sub-features:** child of MKT-18400, children MKT-18401.1 (the limit), MKT-18401.2 (the listing), MKT-18401.3 (limits)
- **What it does:** Keeps a move into a full category from losing a listing or a place in it.
- **Rules and edge cases:**
  - 1. A move into a category that holds as many items as it may is refused and the app never moves the listing.
  - 2. The app states the limit in one line and the app never lists the category's items to explain it.
  - 3. The app keeps the listing in its own category as it was, on the rule in MKT-15900.
  - 4. The app never withdraws another listing to make room, on the rule in MKT-9900.
  - 5. The app never shows a line about a full category on the listing itself.
  - 6. The app keeps the listing's own address and its own installs.
  - 7. A category with one free place takes one listing and refuses the next.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing form; states: refused.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18400, MKT-15900, MKT-9900.
- **Acceptance:**
  - [ ] Move refused.
  - [ ] Limit in one line.
  - [ ] Listing stays put.
  - [ ] No listing withdrawn.
  - [ ] One place takes one listing.
- **Test plan:** unit (category capacity), manual script (fill a category and move one more listing into it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a move into a full category at commit 37105ab.
- **Arabic and RTL:** The line is translated and its number uses the user's digits.

### MKT-18402 A listing whose category changes the reader's view

- **Parent / sub-features:** child of MKT-18400, children MKT-18402.1 (the reader), MKT-18402.2 (the listing), MKT-18402.3 (limits)
- **What it does:** Keeps a reader's own view of a category from jumping when a listing arrives in it.
- **Rules and edge cases:**
  - 1. A listing that arrives in a category a reader is looking at appears on the next look and the app never moves the reader's place.
  - 2. The app keeps the category's own order for the reader, on the rule in MKT-5400.
  - 3. The app never shows the listing twice while the move saves.
  - 4. The app never reorders the reader's own results for the new listing.
  - 5. The app never shows a line about a new listing.
  - 6. The app keeps the reader's own saved items as they were, on the rule in MKT-9500.
  - 7. A listing moved out of a category a reader is looking at leaves on the next look.
- **Data:** none.
- **API and events:** none.
- **UI:** the category page; states: listing arrives, leaves.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18400, MKT-5400, MKT-9500.
- **Acceptance:**
  - [ ] Arrives on the next look.
  - [ ] Reader's place kept.
  - [ ] Not listed twice.
  - [ ] Saved items kept.
  - [ ] Leaving works the same.
- **Test plan:** unit (category view refresh), manual script (move a listing while a reader has the category open).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reader's view while a listing moves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18403 A listing moved back to its old category

- **Parent / sub-features:** child of MKT-18400, children MKT-18403.1 (the return), MKT-18403.2 (the listing), MKT-18403.3 (limits)
- **What it does:** Keeps two moves in a day from duplicating a listing or its counts.
- **Rules and edge cases:**
  - 1. A listing moved back to its old category sits there once and the app never leaves a copy in either.
  - 2. The app keeps the category counts right in both categories, on the rule in MKT-15900.
  - 3. The app keeps the listing's own installs through both moves.
  - 4. The app never shows a line about a second move.
  - 5. The app keeps the listing's own address working through both moves.
  - 6. The app keeps the listing's own place among its category's items after the last move.
  - 7. A reader who had the listing saved keeps it saved, on the rule in MKT-9500.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the listing form; states: moved twice.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18400, MKT-15900, MKT-9500.
- **Acceptance:**
  - [ ] One place only.
  - [ ] Counts right.
  - [ ] Installs kept.
  - [ ] Address works.
  - [ ] Saved item kept.
- **Test plan:** unit (two moves), manual script (move a listing out and back in one day).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two category moves in one day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18404 What a category move never does

- **Parent / sub-features:** child of MKT-18400, children MKT-18404.1 (no copy), MKT-18404.2 (no report), MKT-18404.3 (limits)
- **What it does:** Keeps a move from copying a listing, changing its price or telling its readers.
- **Rules and edge cases:**
  - 1. A move never copies a listing and the app never leaves the old one published.
  - 2. The app never changes a listing's own price or licence line for a move, on the rule in MKT-9100.
  - 3. The app never tells a reader that a listing moved.
  - 4. The app never reports which categories a publisher moves items between.
  - 5. The app never moves a listing on its own at a set time.
  - 6. The app never counts a move as a new listing for a publisher's numbers, on the rule in MKT-4700.
  - 7. The help states in one sentence that a move keeps a listing as it is.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18400, MKT-9100, MKT-4700.
- **Acceptance:**
  - [ ] No copy.
  - [ ] Price kept.
  - [ ] Reader not told.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (move a listing and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a category move may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
