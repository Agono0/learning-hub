# 07.174 Design marketplace: a listing that becomes paid

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Declaring what an item needs is MKT-2500 and the licence line is MKT-9100. Item declarations live in `packages/core/src/plugin.ts`.

### MKT-17400 A listing that becomes paid

- **Parent / sub-features:** child of MKT-2500, children MKT-17400.1 (the change), MKT-17400.2 (the reader), MKT-17400.3 (limits)
- **What it does:** Keeps an installed item working when its publisher starts charging for it.
- **Rules and edge cases:**
  - 1. An item a reader installed while it was free keeps working after its listing becomes paid and the app never takes it away.
  - 2. The app shows the new price on the listing and the app never shows it on the reader's installed item.
  - 3. The app never asks the reader to pay for what they already installed.
  - 4. The app keeps the reader's own settings for the item, on the rule in MKT-11100.
  - 5. The app never shows a line about a price change on the installed item.
  - 6. The app keeps the item's own updates coming and the app never holds an update back for a price.
  - 7. A listing that becomes paid shows its new licence line, on the rule in MKT-9100.
- **Data:** the listing's price and the reader's install.
- **API and events:** none.
- **UI:** the installed list; states: free install, listing now paid.
- **Repo placement:** `packages/core/src/plugin.ts`, installed list (path unknown at 37105ab).
- **Dependencies:** MKT-2500, MKT-11100, MKT-9100.
- **Acceptance:**
  - [ ] Installed item keeps working.
  - [ ] New price on the listing only.
  - [ ] No payment asked.
  - [ ] Settings kept.
  - [ ] Updates keep coming.
- **Test plan:** unit (install before a price change), manual script (install a free item, then set its price).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's needs at commit 37105ab and no rule covers a listing that becomes paid.
- **Arabic and RTL:** Direction independent.

### MKT-17401 A paid listing a reader cannot pay for

- **Parent / sub-features:** child of MKT-17400, children MKT-17401.1 (the listing), MKT-17401.2 (the reader), MKT-17401.3 (limits)
- **What it does:** Keeps a paid listing from looking purchasable to a reader with no way to pay.
- **Rules and edge cases:**
  - 1. A paid listing shows no buy control to a reader who cannot pay and the app never shows a control that fails.
  - 2. The app keeps the listing's own page readable with its price and its licence line.
  - 3. The app never asks the reader to add a payment method in the marketplace.
  - 4. The app never shows a line about a payment method.
  - 5. The app keeps the reader's saved item saved, on the rule in MKT-9500.
  - 6. The app never hides the listing from results for a reader who cannot pay, on the rule in MKT-9400.
  - 7. A reader whose payment ability ends keeps an item they already paid for.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: payable, not payable.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17400, MKT-9500, MKT-9400.
- **Acceptance:**
  - [ ] No failing control.
  - [ ] Page readable.
  - [ ] No payment prompt.
  - [ ] Saved item kept.
  - [ ] Listing still listed.
- **Test plan:** unit (buy control gate), manual script (open a paid listing as a reader with no method).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a paid listing for a reader who cannot pay at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17402 A listing that becomes free again

- **Parent / sub-features:** child of MKT-17400, children MKT-17402.1 (the price), MKT-17402.2 (the reader), MKT-17402.3 (limits)
- **What it does:** Keeps a reader who paid from being charged again when a listing turns free.
- **Rules and edge cases:**
  - 1. A listing that becomes free shows as free and the app never keeps its old price.
  - 2. The app never refunds or charges on its own and the app never shows a refund line.
  - 3. The app keeps the reader's paid install as it was.
  - 4. The app never tells a reader that they paid for something now free.
  - 5. The app keeps the item's licence line as the publisher set it, on the rule in MKT-9100.
  - 6. The app never shows a line about a price going down.
  - 7. A reader who installed the item while it was paid keeps the same item entry after it turns free.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: paid, now free.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17400, MKT-9100.
- **Acceptance:**
  - [ ] Free shown as free.
  - [ ] No refund line.
  - [ ] Paid install kept.
  - [ ] Licence line kept.
  - [ ] Same item entry.
- **Test plan:** unit (price cleared), manual script (set a paid listing to free and reopen it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a listing that becomes free at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17403 A paid listing and the publisher's own page

- **Parent / sub-features:** child of MKT-17400, children MKT-17403.1 (the page), MKT-17403.2 (the count), MKT-17403.3 (limits)
- **What it does:** Keeps a publisher's page honest about which of their listings are paid.
- **Rules and edge cases:**
  - 1. A publisher's page shows which of their listings are paid and the app never mixes a paid listing with a free one without a mark.
  - 2. The app keeps each listing's own price beside its name.
  - 3. The app never counts a paid install and a free install as one number for the publisher, on the rule in MKT-13201.
  - 4. The app never shows a reader's install in the publisher's numbers by name.
  - 5. The app keeps the publisher's own order of their listings, on the rule in MKT-4700.
  - 6. The app never shows a line about earnings.
  - 7. A listing withdrawn after it was paid shows as withdrawn and keeps its price hidden, on the rule in MKT-5800.
- **Data:** none.
- **API and events:** none.
- **UI:** the publisher page; states: paid and free listings.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17400, MKT-13201, MKT-4700.
- **Acceptance:**
  - [ ] Paid listings marked.
  - [ ] Price beside each name.
  - [ ] Counts apart.
  - [ ] No names in numbers.
  - [ ] Withdrawn price hidden.
- **Test plan:** unit (publisher listing marks), manual script (open a publisher with one paid and one free listing).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a publisher's page with paid listings at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17404 What a paid listing never does

- **Parent / sub-features:** child of MKT-17400, children MKT-17404.1 (no charge), MKT-17404.2 (no report), MKT-17404.3 (limits)
- **What it does:** Keeps a price change from charging a reader, blocking an item or reaching another service.
- **Rules and edge cases:**
  - 1. A paid listing never charges a reader inside the marketplace and the app never takes a payment on its own, on the rule in MKT-3400.
  - 2. The app never blocks an installed item when its listing becomes paid.
  - 3. The app never reports a reader's installs by price.
  - 4. The app never shows a reader a price different from the one on the listing, on the rule in MKT-17000.
  - 5. The app never tells a publisher which readers installed a paid item.
  - 6. The app never changes a listing's price on the publisher's behalf.
  - 7. The help states in one sentence that a price change never affects what a reader already installed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17400, MKT-3400, MKT-17000.
- **Acceptance:**
  - [ ] No charge in the app.
  - [ ] Installed items not blocked.
  - [ ] Nothing reported.
  - [ ] One price per listing.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (change a price and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a paid listing may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
