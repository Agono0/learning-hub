# 07.244 Design marketplace: a page a reader keeps open while a price changes

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The price before paying is MKT-6000, a listing that becomes paid is MKT-17400, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24400 A page a reader keeps open while a price changes

- **Parent / sub-features:** child of MKT-6000, children MKT-24400.1 (the change), MKT-24400.2 (the reader), MKT-24400.3 (limits)
- **What it does:** Shows a reader the price they will pay when a listing's own price moved while their page stayed open, and never charges the old figure.
- **Rules and edge cases:**
  - 1. A reader who buys after a price moved sees the new price before they pay, on the rule in MKT-6000.
  - 2. The app never charges the figure the reader first saw when the listing moved, on the rule in MKT-24401.
  - 3. A price that moved shows a line on the reader's own page, on the rule in MKT-17400.
  - 4. The app never changes the price a reader already paid, on the rule in MKT-9300.
  - 5. A reader who pays within the same look at the page pays the figure they saw, on the rule in MKT-6000.
  - 6. The app never counts a moved price as a new listing, on the rule in MKT-11000.
  - 7. A price that moved down shows the lower figure, on the rule in MKT-6000.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: price moved.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] New price shown.
  - [ ] Old figure not charged.
  - [ ] Line shown.
  - [ ] Paid price kept.
  - [ ] Lower figure used.
- **Test plan:** unit (price check at pay), manual script (open a listing and change its price in another tab).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own record at commit 37105ab and no rule covers a price that moves under an open page.
- **Arabic and RTL:** The figure follows the page's own direction.

### MKT-24401 A reader who pays after the price moved

- **Parent / sub-features:** child of MKT-24400, children MKT-24401.1 (the pay), MKT-24401.2 (the reader), MKT-24401.3 (limits)
- **What it does:** Stops a payment whose figure no longer matches the listing, and never leaves the reader charged for a price they did not see.
- **Rules and edge cases:**
  - 1. A payment stops when the listing's own price no longer matches the figure the reader confirmed, on the rule in MKT-24400.
  - 2. The app never takes money for a figure the reader did not see, on the rule in MKT-6000.
  - 3. A reader whose payment stopped sees the new figure and pays again if they choose, on the rule in MKT-24400.
  - 4. The app never keeps a stopped payment as a purchase, on the rule in MKT-9300.
  - 5. A payment that stopped leaves no charge on the reader's own record, on the rule in MKT-6000.
  - 6. The app never retries a stopped payment by itself.
  - 7. A reader who walks away after a stop keeps nothing and owes nothing, on the rule in MKT-9300.
- **Data:** the listing's own price and the reader's own payment.
- **API and events:** none.
- **UI:** the listing; states: payment stopped.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24400.
- **Acceptance:**
  - [ ] Payment stopped.
  - [ ] No charge.
  - [ ] New figure offered.
  - [ ] No purchase.
  - [ ] No retry.
- **Test plan:** unit (price mismatch), manual script (confirm a price and change it before paying).
- **Sources:** our design.
- **Baseline:** no rule covers a payment after a price moved at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24402 A price that moved while the reader was away

- **Parent / sub-features:** child of MKT-24400, children MKT-24402.1 (the return), MKT-24402.2 (the reader), MKT-24402.3 (limits)
- **What it does:** Shows the current figure to a reader who comes back to a page left open, and never keeps the stale figure on it.
- **Rules and edge cases:**
  - 1. A reader who returns to a page left open sees the current figure, on the rule in MKT-24400.
  - 2. The app never keeps a figure from before the reader left, on the rule in MKT-6000.
  - 3. A reader who returns after the listing went free sees the free line, on the rule in MKT-17400.
  - 4. The app never charges a reader for a listing that went free while they were away, on the rule in MKT-17400.
  - 5. A reader who returns to a listing that went away sees it gone, on the rule in MKT-24500.
  - 6. The app never shows a stale figure beside a fresh one.
  - 7. A page left open overnight shows the figure of the day the reader looks, on the rule in MKT-24400.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: returned.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24400.
- **Acceptance:**
  - [ ] Current figure.
  - [ ] Nothing stale.
  - [ ] Free shown.
  - [ ] Nothing charged.
  - [ ] Gone shown.
- **Test plan:** unit (refresh on return), manual script (leave a page open and change the price).
- **Sources:** our design.
- **Baseline:** no rule covers a price that moved while the reader was away at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24403 A price change a reader reports

- **Parent / sub-features:** child of MKT-24400, children MKT-24403.1 (the report), MKT-24403.2 (the reader), MKT-24403.3 (limits)
- **What it does:** Lets a reader say a figure on their page is wrong, and never changes the listing's own price on the report alone.
- **Rules and edge cases:**
  - 1. A reported figure stays until a person looks at the listing, on the rule in MKT-20700.
  - 2. The app never changes a listing's own price because a reader reported it, on the rule in MKT-24400.
  - 3. A reader who reports sees the figure they saw at the time, on the rule in MKT-24403.
  - 4. The app never tells the publisher who reported, on the rule in MKT-20701.
  - 5. A reader who reports the same figure twice has one report, on the rule in MKT-20702.
  - 6. The app never counts a report as a review, on the rule in MKT-17600.
  - 7. A person who finds the figure wrong corrects the listing, and every open page shows the corrected figure, on the rule in MKT-24400.
- **Data:** the listing's own price and the report.
- **API and events:** none.
- **UI:** the listing; states: reported.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24400.
- **Acceptance:**
  - [ ] Figure stays.
  - [ ] Nothing changed.
  - [ ] One report.
  - [ ] Reporter not named.
  - [ ] Correction reaches pages.
- **Test plan:** unit (report recorded), manual script (report a figure and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a price change a reader reports at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24404 What a price change never changes

- **Parent / sub-features:** child of MKT-24400, children MKT-24404.1 (the limits), MKT-24404.2 (the reader), MKT-24404.3 (limits)
- **What it does:** Keeps a price change a fact about the listing's own figure, and never a change to an item, a licence, or a purchase already made.
- **Rules and edge cases:**
  - 1. A price change never changes an item's own version or contents, on the rule in MKT-3000.
  - 2. A price change never changes the licence line, on the rule in MKT-9100.
  - 3. A price change never changes a purchase already made, on the rule in MKT-9300.
  - 4. A price change never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 5. A price change never changes what a reader's own collection holds, on the rule in MKT-21100.
  - 6. A price change never changes a trial a reader already started, on the rule in MKT-23200.
  - 7. A price change never changes what a search finds beyond its own figure, on the rule in MKT-19900.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: any price change.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24400.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Licence untouched.
  - [ ] Purchase kept.
  - [ ] Reviews untouched.
  - [ ] Trial kept.
- **Test plan:** unit (price change has no other effect), manual script (change a price and read the item and the licence).
- **Sources:** our design.
- **Baseline:** no rule covers what a price change never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
