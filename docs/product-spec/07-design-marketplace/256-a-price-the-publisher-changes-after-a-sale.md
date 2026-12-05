# 07.256 Design marketplace: a price the publisher changes after a sale

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The price on an item page is MKT-6000, a purchase is MKT-9300, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25600 A price the publisher changes after a sale

- **Parent / sub-features:** child of MKT-6000, children MKT-25600.1 (the change), MKT-25600.2 (the publisher), MKT-25600.3 (limits)
- **What it does:** Lets a publisher change an item's own price after people bought it, and never touches what those people paid.
- **Rules and edge cases:**
  - 1. A changed price applies to later readers, on the rule in MKT-6000.
  - 2. The app never changes what a reader already paid, on the rule in MKT-25604.
  - 3. A publisher who changes a price sees the new figure on the listing at once, on the rule in MKT-25600.
  - 4. The app never asks a reader who already bought to pay the difference, on the rule in MKT-9300.
  - 5. A price that goes down shows the lower figure to a reader who has not paid, on the rule in MKT-24400.
  - 6. The app never counts a price change as a new version of the item, on the rule in MKT-6400.
  - 7. A publisher who changes a price and changes it back leaves the listing as it was, on the rule in MKT-25603.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: price changed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] New price for later readers.
  - [ ] Past payments kept.
  - [ ] Shown at once.
  - [ ] No top up asked.
  - [ ] Not a new version.
- **Test plan:** unit (price change), manual script (change a price after a purchase).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own record at commit 37105ab and no rule covers a price change after a sale.
- **Arabic and RTL:** The figure follows the page's own direction.

### MKT-25601 A reader who bought before the change

- **Parent / sub-features:** child of MKT-25600, children MKT-25601.1 (the reader), MKT-25601.2 (the publisher), MKT-25601.3 (limits)
- **What it does:** Shows a reader who bought the figure they paid and never the current one as if they paid it.
- **Rules and edge cases:**
  - 1. A reader who bought sees the figure they paid on their own record, on the rule in MKT-9300.
  - 2. The app never shows the current price as the one a reader paid, on the rule in MKT-25604.
  - 3. A reader who bought keeps the item working after a price change, on the rule in MKT-25601.
  - 4. The app never asks a reader who bought to accept a new licence because the price moved, on the rule in MKT-9100.
  - 5. A reader who bought and buys again pays the current figure, on the rule in MKT-6000.
  - 6. The app never counts a past figure as a refund the reader is owed.
  - 7. A reader who bought sees the current price beside their own past one when they look at the listing, on the rule in MKT-25601.
- **Data:** the listing's own price and the reader's own purchase.
- **API and events:** none.
- **UI:** the listing; states: bought before a change.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Paid figure shown.
  - [ ] Nothing rewritten.
  - [ ] Item works.
  - [ ] No new licence asked.
  - [ ] Second buy at the current price.
- **Test plan:** unit (purchase record), manual script (change a price and read a past purchase).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who bought before a price change at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25602 A price change a reader sees before paying

- **Parent / sub-features:** child of MKT-25600, children MKT-25602.1 (the view), MKT-25602.2 (the publisher), MKT-25602.3 (limits)
- **What it does:** Shows a reader the figure they will pay at the moment they pay, and never a figure from before a change.
- **Rules and edge cases:**
  - 1. A reader who pays after a change sees the new figure before they confirm, on the rule in MKT-24400.
  - 2. The app never takes money for a figure the reader did not see, on the rule in MKT-25604.
  - 3. A reader whose page was open through a change sees the new figure on their next look, on the rule in MKT-24402.
  - 4. The app never charges the figure a page held before a change, on the rule in MKT-25602.
  - 5. A price that went free before the reader paid charges nothing, on the rule in MKT-17400.
  - 6. The app never shows two figures for one item at once, on the rule in MKT-6000.
  - 7. A reader who pays the new figure gets the receipt with it, on the rule in MKT-9300.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: price changed under an open page.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] New figure before paying.
  - [ ] No old figure charged.
  - [ ] Free charges nothing.
  - [ ] One figure shown.
  - [ ] Receipt matches.
- **Test plan:** unit (pay path), manual script (change a price while a page is open).
- **Sources:** our design.
- **Baseline:** no rule covers a price change a reader sees before paying at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25603 A price change the publisher undoes

- **Parent / sub-features:** child of MKT-25600, children MKT-25603.1 (the undo), MKT-25603.2 (the publisher), MKT-25603.3 (limits)
- **What it does:** Puts an earlier price back and never repays or recharges anyone who bought at either figure.
- **Rules and edge cases:**
  - 1. An undone price change shows the earlier figure to later readers, on the rule in MKT-25600.
  - 2. The app never refunds a reader who paid the higher figure, on the rule in MKT-25604.
  - 3. A publisher who undoes a change sees the earlier figure on the listing at once, on the rule in MKT-25603.
  - 4. The app never charges a reader who paid the lower figure the difference, on the rule in MKT-9300.
  - 5. An undone change leaves both past payments as they were, on the rule in MKT-25601.
  - 6. The app never counts an undo as a new listing, on the rule in MKT-25600.
  - 7. A publisher who undoes a change after a day and one who undoes it after a minute get the same listing, on the rule in MKT-25603.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: price change undone.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Earlier figure back.
  - [ ] No refunds.
  - [ ] No top ups.
  - [ ] Payments kept.
  - [ ] Not a new listing.
- **Test plan:** unit (undo path), manual script (change a price and change it back).
- **Sources:** our design.
- **Baseline:** no rule covers a price change the publisher undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25604 What a price change after a sale never changes

- **Parent / sub-features:** child of MKT-25600, children MKT-25604.1 (the limits), MKT-25604.2 (the publisher), MKT-25604.3 (limits)
- **What it does:** Keeps a price change a change to a listing's own figure, and never a change to a purchase, a licence, or an item's own record.
- **Rules and edge cases:**
  - 1. A price change never changes what a reader already paid, on the rule in MKT-9300.
  - 2. A price change never changes a licence a reader accepted, on the rule in MKT-9100.
  - 3. A price change never changes an item's own version or contents, on the rule in MKT-3000.
  - 4. A price change never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 5. A price change never changes a trial a reader already started, on the rule in MKT-23200.
  - 6. A price change never changes an item's own count of installs, on the rule in MKT-13200.
  - 7. A price change never changes what a search finds beyond its own figure, on the rule in MKT-19900.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: any price change.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Payments kept.
  - [ ] Licence kept.
  - [ ] Item untouched.
  - [ ] Reviews untouched.
  - [ ] Trial kept.
- **Test plan:** unit (price change has no other effect), manual script (change a price and read a past purchase).
- **Sources:** our design.
- **Baseline:** no rule covers what a price change after a sale never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
