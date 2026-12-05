# 07.358 Design marketplace: a listing the publisher moves to another category

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. How a search finds a listing is MKT-28900, an update a publisher pushes is MKT-31900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35800 A listing the publisher moves to another category

- **Parent / sub-features:** child of MKT-27800, children MKT-35800.1 (the move), MKT-35800.2 (the publisher), MKT-35800.3 (limits)
- **What it does:** Moves a listing into another category, and never drops it out of search while the move happens.
- **Rules and edge cases:**
  - 1. A publisher moves a listing into another category, on the rule in MKT-27800.
  - 2. The app never drops a listing out of search while it moves, on the rule in MKT-35804.
  - 3. A publisher who moves sees both categories in plain words, on the rule in MKT-35800.
  - 4. The app never changes the item's own files for a move, on the rule in MKT-35800.
  - 5. A reader who searches sees it under the new category, on the rule in MKT-28900.
  - 6. The app never counts a move as a new listing, on the rule in MKT-35804.
  - 7. A publisher who moves it back sees the old category again, on the rule in MKT-35801.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-27800.
- **Acceptance:**
  - [ ] Move works.
  - [ ] Search never empty.
  - [ ] Both shown.
  - [ ] Files kept.
  - [ ] Moving back works.
- **Test plan:** unit (move path), manual script (move a listing and search both categories).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers moving a listing between categories.
- **Arabic and RTL:** Category names read in their own language and direction.

### MKT-35801 A category the reader was browsing when the move happened

- **Parent / sub-features:** child of MKT-35800, children MKT-35801.1 (the browse), MKT-35801.2 (the reader), MKT-35801.3 (limits)
- **What it does:** Keeps a reader's own place in a category after a listing moves, and never leaves a gap where the listing used to be.
- **Rules and edge cases:**
  - 1. A reader keeps their place in a category after a move, on the rule in MKT-27800.
  - 2. The app never leaves a gap where a moved listing used to be, on the rule in MKT-35804.
  - 3. A reader who looks again sees the category without it, on the rule in MKT-35801.
  - 4. The app never changes the reader's own page number, on the rule in MKT-35801.
  - 5. A reader who follows the listing sees it in its new category, on the rule in MKT-35800.
  - 6. The app never counts the gap as a missing listing, on the rule in MKT-35804.
  - 7. A reader who comes back later sees the category settled, on the rule in MKT-35801.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the category page; states: listing moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35800.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] No gap.
  - [ ] Page kept.
  - [ ] New category shows it.
  - [ ] Settled later.
- **Test plan:** unit (browse path), manual script (move a listing while browsing its old category).
- **Sources:** our design.
- **Baseline:** no rule covers a reader browsing a category when a listing moves at commit 37105ab.
- **Arabic and RTL:** The category page reads in the reader's own direction.

### MKT-35802 A move into a category the publisher may not use

- **Parent / sub-features:** child of MKT-35800, children MKT-35802.1 (the refusal), MKT-35802.2 (the publisher), MKT-35802.3 (limits)
- **What it does:** Refuses a move into a category the publisher may not use, and never says which publisher may.
- **Rules and edge cases:**
  - 1. A category a publisher may not use says so in plain words, on the rule in MKT-27800.
  - 2. The app never says which publisher may use it, on the rule in MKT-35804.
  - 3. A publisher who sees it can pick another category, on the rule in MKT-35802.
  - 4. The app never moves the listing part way, on the rule in MKT-35802.
  - 5. A publisher who picks another sees the move work at once, on the rule in MKT-35800.
  - 6. The app never counts a refusal as a move, on the rule in MKT-35804.
  - 7. A publisher who tries again after a grant sees it work, on the rule in MKT-35802.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: category refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nobody named.
  - [ ] Another possible.
  - [ ] Nothing half moved.
  - [ ] After a grant it works.
- **Test plan:** unit (refusal path), manual script (move into a category the account may not use).
- **Sources:** our design.
- **Baseline:** no rule covers a move into a category a publisher may not use at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-35803 A move that changes which readers find the listing

- **Parent / sub-features:** child of MKT-35800, children MKT-35803.1 (the reach), MKT-35803.2 (the publisher), MKT-35803.3 (limits)
- **What it does:** Tells the publisher plainly that a move changes who finds the listing, and never promises the same reach in the new category.
- **Rules and edge cases:**
  - 1. A move changes who finds the listing, and says so plainly, on the rule in MKT-27800.
  - 2. The app never promises the same reach in a new category, on the rule in MKT-35804.
  - 3. A publisher who moves sees the change named before it happens, on the rule in MKT-35803.
  - 4. The app never changes the listing's own name for the move, on the rule in MKT-35803.
  - 5. A reader who searches the old words still finds it, on the rule in MKT-28900.
  - 6. The app never counts the change as a fall in quality, on the rule in MKT-35804.
  - 7. A publisher who moves back sees the earlier reach again, on the rule in MKT-35803.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: reach named.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35800.
- **Acceptance:**
  - [ ] Change named.
  - [ ] No promise.
  - [ ] Before the move.
  - [ ] Name kept.
  - [ ] Old words still find it.
- **Test plan:** unit (reach path), manual script (move a listing and search its old words).
- **Sources:** our design.
- **Baseline:** no rule covers a move that changes who finds a listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35804 What a move never changes

- **Parent / sub-features:** child of MKT-35800, children MKT-35804.1 (the limits), MKT-35804.2 (the buyer), MKT-35804.3 (limits)
- **What it does:** Keeps a move a change to a listing's own category, and never a change to its price, its licence or a buyer's record.
- **Rules and edge cases:**
  - 1. A move never changes the listing's own price, on the rule in MKT-25600.
  - 2. A move never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A move never changes a buyer's own record of what they paid, on the rule in MKT-35804.
  - 4. A move never changes the item's own files, on the rule in MKT-35804.
  - 5. A move never changes the listing's own reviews, on the rule in MKT-35804.
  - 6. A move never changes another listing's own category, on the rule in MKT-35804.
  - 7. A move never changes the support period, on the rule in MKT-33300.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35800.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Paid amounts kept.
  - [ ] Files kept.
  - [ ] Support kept.
- **Test plan:** unit (no stored change), manual script (move a listing and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a move never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
