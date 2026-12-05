# 07.324 Design marketplace: a listing a publisher moves to another category

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, a reader who hides a category from their own results is MKT-23300, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32400 A listing a publisher moves to another category

- **Parent / sub-features:** child of MKT-26000, children MKT-32400.1 (the move), MKT-32400.2 (the publisher), MKT-32400.3 (limits)
- **What it does:** Moves a listing from one category to another, and never changes what a reader who already bought it holds.
- **Rules and edge cases:**
  - 1. A publisher moves a listing to another category, on the rule in MKT-26000.
  - 2. The app never changes a buyer's own copy of the item for a move, on the rule in MKT-32404.
  - 3. A publisher who moves it sees both categories named before the move, on the rule in MKT-32400.
  - 4. The app never keeps a moved listing in its old category, on the rule in MKT-32400.
  - 5. A reader who browses the new category sees it there, on the rule in MKT-32402.
  - 6. The app never counts a move as a new listing, on the rule in MKT-32404.
  - 7. A publisher who moves it back sees it in the first category, on the rule in MKT-32401.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Move works.
  - [ ] Buyer copies kept.
  - [ ] Both categories shown.
  - [ ] Old category cleared.
  - [ ] Move back works.
- **Test plan:** unit (move path), manual script (move a listing and browse both categories).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers moving a listing to another category.
- **Arabic and RTL:** The category names read in the publisher's own direction.

### MKT-32401 A move to a category that does not fit

- **Parent / sub-features:** child of MKT-32400, children MKT-32401.1 (the refusal), MKT-32401.2 (the publisher), MKT-32401.3 (limits)
- **What it does:** Refuses a move to a category the listing does not fit, in one line, and never leaves the listing in neither category.
- **Rules and edge cases:**
  - 1. A move to a category the listing does not fit is refused in one plain line, on the rule in MKT-26000.
  - 2. The app never leaves a listing in neither category, on the rule in MKT-32404.
  - 3. A publisher who sees the line sees which categories the listing fits, on the rule in MKT-32401.
  - 4. The app never changes the listing's own words for a refused move, on the rule in MKT-32401.
  - 5. A reader browsing sees the listing where it was, on the rule in MKT-32400.
  - 6. The app never counts a refused move as a withdrawal, on the rule in MKT-32404.
  - 7. A publisher who picks a fitting category sees the move go, on the rule in MKT-32401.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: category refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32400.
- **Acceptance:**
  - [ ] Refusal stated.
  - [ ] Still in one category.
  - [ ] Fitting categories listed.
  - [ ] Words kept.
  - [ ] Fitting move works.
- **Test plan:** unit (refusal path), manual script (move a listing to a category it does not fit).
- **Sources:** our design.
- **Baseline:** no rule covers a move to a category that does not fit at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-32402 A reader whose own results hid the old category

- **Parent / sub-features:** child of MKT-32400, children MKT-32402.1 (the reader), MKT-32402.2 (the publisher), MKT-32402.3 (limits)
- **What it does:** Shows a moved listing to a reader who hid its old category, and never treats the move as a way round their own choice.
- **Rules and edge cases:**
  - 1. A reader who hid the old category sees the moved listing in the new one, on the rule in MKT-23300.
  - 2. The app never treats a move as a way round a reader's own hidden category, on the rule in MKT-32404.
  - 3. A reader who hid the new category too sees it left out, on the rule in MKT-32402.
  - 4. The app never changes a reader's own hidden categories for a move, on the rule in MKT-32402.
  - 5. A publisher who moves a listing sees no reader's own choices, on the rule in MKT-26000.
  - 6. The app never counts a hidden listing as a withdrawn one, on the rule in MKT-32404.
  - 7. A reader who unhides the new category sees it appear, on the rule in MKT-32402.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the results; states: moved listing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32400.
- **Acceptance:**
  - [ ] Shown in the new category.
  - [ ] No way round a hidden one.
  - [ ] Hidden twice means hidden.
  - [ ] Choices kept.
  - [ ] Unhiding works.
- **Test plan:** unit (hidden path), manual script (hide a category and move a listing into it).
- **Sources:** our design.
- **Baseline:** no rule covers a reader whose own results hid the old category at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-32403 A move that changes the marketplace's own fee

- **Parent / sub-features:** child of MKT-32400, children MKT-32403.1 (the fee), MKT-32403.2 (the publisher), MKT-32403.3 (limits)
- **What it does:** Shows the publisher the fee the new category carries before the move, and never applies it to sales already made.
- **Rules and edge cases:**
  - 1. A publisher sees the new category's fee before the move, on the rule in MKT-26000.
  - 2. The app never applies a new fee to sales already made, on the rule in MKT-32404.
  - 3. A publisher who moves sees the fee change in plain words, on the rule in MKT-32403.
  - 4. The app never hides a higher fee behind a move, on the rule in MKT-32403.
  - 5. A buyer who bought before the move keeps their own price and terms, on the rule in MKT-32400.
  - 6. The app never counts a fee change as a new listing, on the rule in MKT-32404.
  - 7. A publisher who moves it back sees the first fee again, on the rule in MKT-32403.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: fee shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32400.
- **Acceptance:**
  - [ ] Fee shown first.
  - [ ] Past sales kept.
  - [ ] Change stated.
  - [ ] Nothing hidden.
  - [ ] First fee on the way back.
- **Test plan:** unit (fee path), manual script (move a listing between two categories with different fees).
- **Sources:** our design.
- **Baseline:** no rule covers a move that changes the marketplace's own fee at commit 37105ab.
- **Arabic and RTL:** The fee line reads in the publisher's own direction.

### MKT-32404 What a move never changes

- **Parent / sub-features:** child of MKT-32400, children MKT-32404.1 (the limits), MKT-32404.2 (the publisher), MKT-32404.3 (limits)
- **What it does:** Keeps a move a change of place, and never a change to the listing's own price, a buyer's own copy or a reader's own choices.
- **Rules and edge cases:**
  - 1. A move never changes a listing's own price, on the rule in MKT-25600.
  - 2. A move never changes a listing's own licence, on the rule in MKT-27800.
  - 3. A move never changes a buyer's own copy of the item, on the rule in MKT-32404.
  - 4. A move never changes a reader's own hidden categories, on the rule in MKT-23300.
  - 5. A move never changes what a search finds about the item's own words, on the rule in MKT-28900.
  - 6. A move never changes another publisher's own listing, on the rule in MKT-32404.
  - 7. A move never changes what the marketplace stores about a reader, on the rule in MKT-32404.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32400.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Buyer copies kept.
  - [ ] Reader choices kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (move a listing twice and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a move never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
