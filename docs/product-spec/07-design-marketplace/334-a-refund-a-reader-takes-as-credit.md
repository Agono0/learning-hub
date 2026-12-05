# 07.334 Design marketplace: a refund a reader takes as credit

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who asks for a refund after an item broke is MKT-25200, a reader who gets two receipts for one purchase is MKT-29300, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33400 A refund a reader takes as credit

- **Parent / sub-features:** child of MKT-25200, children MKT-33400.1 (the credit), MKT-33400.2 (the reader), MKT-33400.3 (limits)
- **What it does:** Lets a reader take a refund as credit toward another item, and never gives less than the refund they were owed.
- **Rules and edge cases:**
  - 1. A reader takes a refund as credit for another item, on the rule in MKT-25200.
  - 2. The app never gives less credit than the refund they were owed, on the rule in MKT-33404.
  - 3. A reader who picks credit sees the amount and how long it lasts, on the rule in MKT-33400.
  - 4. The app never changes the refund they were owed for a credit, on the rule in MKT-33400.
  - 5. A reader who spends it sees the credit used first, on the rule in MKT-33402.
  - 6. The app never counts credit as a purchase on its own, on the rule in MKT-33404.
  - 7. A reader who changes their mind sees the money route offered while it lasts, on the rule in MKT-33401.
- **Data:** the reader's own credit.
- **API and events:** none.
- **UI:** the refund screen; states: credit taken.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25200.
- **Acceptance:**
  - [ ] Credit offered.
  - [ ] Never less.
  - [ ] Amount and life shown.
  - [ ] Nothing reduced.
  - [ ] Used first.
- **Test plan:** unit (credit path), manual script (take a refund as credit and buy another item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a refund taken as credit.
- **Arabic and RTL:** The amount reads in the reader's own direction.

### MKT-33401 Credit that runs out

- **Parent / sub-features:** child of MKT-33400, children MKT-33401.1 (the expiry), MKT-33401.2 (the reader), MKT-33401.3 (limits)
- **What it does:** Says plainly when credit is about to run out and offers the money route, and never keeps credit alive past its end.
- **Rules and edge cases:**
  - 1. A reader sees one plain line before credit runs out, on the rule in MKT-25200.
  - 2. The app never keeps credit alive past its own end, on the rule in MKT-33404.
  - 3. A reader who sees the line can take the money instead, on the rule in MKT-33401.
  - 4. The app never takes the choice away inside the last day, on the rule in MKT-33401.
  - 5. A reader who spends it sees what is left, on the rule in MKT-33400.
  - 6. The app never counts expired credit as a refund made, on the rule in MKT-33404.
  - 7. A reader who asks after it ran out sees one plain line about the end, on the rule in MKT-33401.
- **Data:** the reader's own credit.
- **API and events:** none.
- **UI:** the reader's own page; states: credit running out.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33400.
- **Acceptance:**
  - [ ] Line before the end.
  - [ ] Nothing kept alive.
  - [ ] Money route offered.
  - [ ] Choice kept to the end.
  - [ ] End stated after.
- **Test plan:** unit (expiry path), manual script (take credit and wait for the end).
- **Sources:** our design.
- **Baseline:** no rule covers credit that runs out at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33402 A reader who spends credit on part of an item

- **Parent / sub-features:** child of MKT-33400, children MKT-33402.1 (the part payment), MKT-33402.2 (the reader), MKT-33402.3 (limits)
- **What it does:** Uses credit toward part of an item's own price and charges the rest as usual, and never leaves a reader short without saying so.
- **Rules and edge cases:**
  - 1. A reader uses credit toward part of a price, on the rule in MKT-25200.
  - 2. The app never leaves a reader short without one plain line, on the rule in MKT-33404.
  - 3. A reader who pays sees how much credit was used and how much is left, on the rule in MKT-33402.
  - 4. The app never changes the item's own price for a part payment, on the rule in MKT-33402.
  - 5. A reader who pays the rest sees one receipt, on the rule in MKT-29300.
  - 6. The app never counts credit as money paid for a refund window, on the rule in MKT-33404.
  - 7. A reader who buys again sees the credit left applied, on the rule in MKT-33402.
- **Data:** the reader's own credit.
- **API and events:** none.
- **UI:** the checkout; states: part credit.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33400.
- **Acceptance:**
  - [ ] Part payment works.
  - [ ] Shortfall stated.
  - [ ] Amounts shown.
  - [ ] Price kept.
  - [ ] One receipt.
- **Test plan:** unit (part path), manual script (pay for an item with credit and a card).
- **Sources:** our design.
- **Baseline:** no rule covers spending credit on part of an item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-33403 Credit from a refund on a withdrawn listing

- **Parent / sub-features:** child of MKT-33400, children MKT-33403.1 (the withdrawn item), MKT-33403.2 (the reader), MKT-33403.3 (limits)
- **What it does:** Gives a reader credit when the item they bought was withdrawn, and never takes their own copy away for it.
- **Rules and edge cases:**
  - 1. A reader whose item was withdrawn can take credit, on the rule in MKT-25200.
  - 2. The app never takes a reader's own copy away for credit, on the rule in MKT-33404.
  - 3. A reader who takes it sees the amount and their own copy kept, on the rule in MKT-33403.
  - 4. The app never changes the publisher's own record of the sale, on the rule in MKT-33403.
  - 5. A reader who spends it sees it used on another publisher's item, on the rule in MKT-33400.
  - 6. The app never counts credit as a withdrawal of the listing, on the rule in MKT-33404.
  - 7. A reader who keeps the copy sees the credit offered all the same, on the rule in MKT-33403.
- **Data:** the reader's own credit.
- **API and events:** none.
- **UI:** the reader's own page; states: credit from a withdrawal.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33400.
- **Acceptance:**
  - [ ] Credit offered.
  - [ ] Copy kept.
  - [ ] Both shown.
  - [ ] Sale record kept.
  - [ ] Usable anywhere.
- **Test plan:** unit (withdrawal path), manual script (take credit for a withdrawn item and keep the copy).
- **Sources:** our design.
- **Baseline:** no rule covers credit from a refund on a withdrawn listing at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-33404 What credit never changes

- **Parent / sub-features:** child of MKT-33400, children MKT-33404.1 (the limits), MKT-33404.2 (the reader), MKT-33404.3 (limits)
- **What it does:** Keeps credit the reader's own money in another form, and never a change to a price, a licence or a publisher's own record.
- **Rules and edge cases:**
  - 1. Credit never changes a price a publisher set, on the rule in MKT-25600.
  - 2. Credit never changes the listing's own licence, on the rule in MKT-27800.
  - 3. Credit never changes a publisher's own record of a sale, on the rule in MKT-33404.
  - 4. Credit never changes a reader's own copy of an item, on the rule in MKT-33404.
  - 5. Credit never changes what a search finds about an item, on the rule in MKT-28900.
  - 6. Credit never changes another reader's own credit, on the rule in MKT-33404.
  - 7. Credit never changes what the marketplace stores about a reader, on the rule in MKT-33404.
- **Data:** none.
- **API and events:** none.
- **UI:** the reader's own page; states: any credit.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33400.
- **Acceptance:**
  - [ ] Prices kept.
  - [ ] Licence kept.
  - [ ] Sale records kept.
  - [ ] Copies kept.
  - [ ] Others' credit kept.
- **Test plan:** unit (no stored change), manual script (take and spend credit and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what credit never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
