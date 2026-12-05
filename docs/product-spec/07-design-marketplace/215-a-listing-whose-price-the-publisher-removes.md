# 07.215 Design marketplace: a listing whose price the publisher removes

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The price on an item page is MKT-6000, a licence line is MKT-9100, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-21500 A listing whose price the publisher removes

- **Parent / sub-features:** child of MKT-6000, children MKT-21500.1 (the price), MKT-21500.2 (the reader), MKT-21500.3 (limits)
- **What it does:** Lets a publisher take a price off a listing, and never leaves a reader looking at a figure the publisher no longer asks.
- **Rules and edge cases:**
  - 1. A price the publisher removes stops showing on the listing and the item's own page, on the rule in MKT-6000.
  - 2. The app never shows the old price as a figure with a line through it.
  - 3. The app never keeps the removed price in a link's own preview.
  - 4. The app never changes the item's own licence line through a price change, on the rule in MKT-9100.
  - 5. A reader who already paid keeps what they paid for and the app never asks them to pay again.
  - 6. The app never shows the price as free and shows nothing where a price would be.
  - 7. A publisher can put a price back and the app never keeps the removed one, on the rule in MKT-21502.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the item page; states: with a price, without.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Price gone.
  - [ ] No struck-through figure.
  - [ ] Nothing in previews.
  - [ ] Licence untouched.
  - [ ] Nothing called free.
- **Test plan:** unit (price removed), manual script (remove a price and open the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's price at commit 37105ab and no rule covers removing it.
- **Arabic and RTL:** The price stays in Latin digits inside a right to left page.

### MKT-21501 A listing with no price at all

- **Parent / sub-features:** child of MKT-21500, children MKT-21501.1 (the listing), MKT-21501.2 (the reader), MKT-21501.3 (limits)
- **What it does:** Shows a listing that never had a price as one a reader can install, and never as one that costs nothing.
- **Rules and edge cases:**
  - 1. A listing with no price shows no figure and the app never writes the word free, on the rule in MKT-21500.
  - 2. The app never asks a reader for a card before an install.
  - 3. A reader who installs an item with no price sees no receipt.
  - 4. The app never shows a listing with no price as one under review.
  - 5. The app never shows a figure from another item beside it.
  - 6. A publisher who adds a price later shows it to readers who have not installed, on the rule in MKT-21502.
  - 7. The app never counts a free install in a count of purchases.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the item page; states: no price.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21500.
- **Acceptance:**
  - [ ] No figure.
  - [ ] No card asked.
  - [ ] No receipt.
  - [ ] Not shown as under review.
  - [ ] Nothing borrowed from another item.
- **Test plan:** unit (no price), manual script (install an item that has no price).
- **Sources:** our design.
- **Baseline:** no rule covers a listing with no price at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21502 A price the publisher puts back

- **Parent / sub-features:** child of MKT-21500, children MKT-21502.1 (the change), MKT-21502.2 (the reader), MKT-21502.3 (limits)
- **What it does:** Shows a price that comes back to readers who have not installed, and never charges a reader who installed while it was gone.
- **Rules and edge cases:**
  - 1. A price put back shows on the listing for readers who have not installed, on the rule in MKT-21500.
  - 2. The app never asks a reader who installed while there was no price to pay now, on the rule in MKT-19600.
  - 3. The app never shows the reader a line about the price coming back.
  - 4. The app never keeps the old price for a reader who looked at the listing before.
  - 5. The app never changes the item's own version through a price change, on the rule in MKT-11000.
  - 6. A price put back at a different figure shows the new figure and the app never shows both.
  - 7. The app never tells a publisher how many readers installed while there was no price.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the item page; states: price back.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21500.
- **Acceptance:**
  - [ ] Price shown again.
  - [ ] Earlier installs not charged.
  - [ ] One figure.
  - [ ] Version unchanged.
  - [ ] Nothing told.
- **Test plan:** unit (price restored), manual script (remove a price, install, put the price back).
- **Sources:** our design.
- **Baseline:** no rule covers a price put back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21503 A price removed while a reader is on the page

- **Parent / sub-features:** child of MKT-21500, children MKT-21503.1 (the reader), MKT-21503.2 (the page), MKT-21503.3 (limits)
- **What it does:** Keeps a reader's own page steady when a price changes under them, and never lets them pay a figure that has gone.
- **Rules and edge cases:**
  - 1. A reader whose page shows a price the publisher removed sees the change when they reload and the app never swaps the figure under them, on the rule in MKT-15901.
  - 2. The app never takes a payment at a figure the publisher has removed.
  - 3. The app says once that the price changed if the reader presses install after the change.
  - 4. The app never charges the higher of two figures without the reader's own press.
  - 5. A reader who reloads sees the listing as it stands.
  - 6. The app never keeps the old figure in the reader's own record of what they looked at.
  - 7. The app never shows the reader a count of price changes.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the item page; states: changed under the reader.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21500.
- **Acceptance:**
  - [ ] Figure steady until reload.
  - [ ] No payment at a removed figure.
  - [ ] Said once.
  - [ ] Nothing charged unasked.
  - [ ] No count shown.
- **Test plan:** unit (price changed mid view), manual script (open a listing, remove its price, press install).
- **Sources:** our design.
- **Baseline:** no rule covers a price removed while a reader is on the page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21504 What a price never does

- **Parent / sub-features:** child of MKT-21500, children MKT-21504.1 (the limits), MKT-21504.2 (the reader), MKT-21504.3 (limits)
- **What it does:** Keeps a price a figure a publisher sets, and never a claim about what an item does.
- **Rules and edge cases:**
  - 1. A price never changes an item's own description, its screenshots, or its category, on the rule in MKT-5000.
  - 2. A price never changes an item's own licence line, on the rule in MKT-9100.
  - 3. A price never changes an item's own version, on the rule in MKT-11000.
  - 4. A price never appears in a review or in the item's own figure, on the rule in MKT-17600.
  - 5. A price never appears in a search result, on the rule in MKT-19900.
  - 6. A price never reaches a reader who has not opened the listing, on the rule in MKT-21500.
  - 7. A price never survives a withdrawal as a separate page, on the rule in MKT-9900.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the item page; states: any price.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-21500.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Licence untouched.
  - [ ] Version untouched.
  - [ ] Not in reviews.
  - [ ] Not in results.
- **Test plan:** unit (price has no other effect), manual script (search for an item with a price and read the result).
- **Sources:** our design.
- **Baseline:** no rule covers what a price never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
