# 07.75 Design marketplace: a publisher changes the price

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page. Everything below is our design unless a Sources line says otherwise. Paid items are MKT-3600s and the purchase record is MKT-4700; this covers a price that moves.

### MKT-7500 Changing a price

- **Parent / sub-features:** child of MKT-3600, children MKT-7500.1 (change), MKT-7500.2 (display), MKT-7500.3 (limits)
- **What it does:** Lets a publisher set a new price without it reaching backwards into what people already paid.
- **Rules and edge cases:**
  - 1. A publisher can change a paid item's price at any time, and the item page states the new price from that moment.
  - 2. The change never touches a completed purchase, a receipt or a refund that already happened.
  - 3. The item's version is raised by a price change, with the change time.
  - 4. A price change never charges anyone, never re-issues a receipt and never asks a buyer to pay the difference.
  - 5. A test asserts past receipts are unchanged.
  - 6. A test asserts no charge is made by a price change.
  - 7. A test asserts the version is raised.
- **Data:** item price, purchase record.
- **API and events:** none.
- **UI:** the publish form and item page.
- **Repo placement:** publish, item page.
- **Dependencies:** MKT-3600.
- **Acceptance:**
  - [ ] Price changes forward only.
  - [ ] Receipts untouched.
  - [ ] Version raised.
  - [ ] No charge on change.
- **Test plan:** unit (change), integration (receipt check).
- **Sources:** our design.
- **Baseline:** `[ ]` price change rules unstated.
- **Arabic and RTL:** Prices use locale format and digits.

### MKT-7501 A reader who bought before the change

- **Parent / sub-features:** child of MKT-7500, children MKT-7501.1 (owns), MKT-7501.2 (page), MKT-7501.3 (limits)
- **What it does:** Keeps a buyer's access from depending on the price the item shows now.
- **Rules and edge cases:**
  - 1. A reader who bought the item keeps access at any later price, and the page states that they own it.
  - 2. Where the price went up, the page never asks them to pay the difference.
  - 3. Where the price went down, the page never refunds the difference and never offers to.
  - 4. The item page states the price and, for a buyer, that it is already owned.
  - 5. A test asserts access after a rise.
  - 6. A test asserts no top up ask.
  - 7. A test asserts no automatic refund.
- **Data:** purchase record, price.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-7500.
- **Acceptance:**
  - [ ] Access kept.
  - [ ] No top up.
  - [ ] No auto refund.
  - [ ] Owned stated.
- **Test plan:** unit (ownership), integration (price rise).
- **Sources:** our design.
- **Baseline:** `[ ]` no buyer rule.
- **Arabic and RTL:** Prices use locale digits.

### MKT-7502 An item that becomes free

- **Parent / sub-features:** child of MKT-7500, children MKT-7502.1 (free), MKT-7502.2 (receipts), MKT-7502.3 (limits)
- **What it does:** Handles the price going to zero, since that is the change with the most questions.
- **Rules and edge cases:**
  - 1. An item set to free installs without a purchase for everyone from that moment.
  - 2. Receipts from when it was paid stay as they were, and no refund is issued.
  - 3. A reader who paid sees the item as free and owned, with no message about having paid.
  - 4. The app never reverses a purchase because the price later became zero.
  - 5. A test asserts a free install works.
  - 6. A test asserts receipts are kept.
  - 7. A test asserts no reversal path exists.
- **Data:** item price, receipts.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page, install path.
- **Dependencies:** MKT-7500.
- **Acceptance:**
  - [ ] Free install.
  - [ ] Receipts kept.
  - [ ] No message about having paid.
  - [ ] No reversal.
- **Test plan:** integration (free install), unit (receipts).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for becoming free.
- **Arabic and RTL:** Not applicable.

### MKT-7503 An item that stops being free

- **Parent / sub-features:** child of MKT-7500, children MKT-7503.1 (new buyers), MKT-7503.2 (existing), MKT-7503.3 (limits)
- **What it does:** Keeps a price appearing on an item from taking away what people already installed.
- **Rules and edge cases:**
  - 1. An item that becomes paid needs a purchase for new installs from that moment.
  - 2. A reader who installed it while it was free keeps it and keeps updating it.
  - 3. The installed list marks a free era install as owned, and the item page does not ask them to buy it.
  - 4. The app never removes an item from a device because its price changed.
  - 5. A test asserts an existing install keeps working and updating.
  - 6. A test asserts the page does not ask an existing reader to buy.
  - 7. A test asserts nothing is removed.
- **Data:** install record, price.
- **API and events:** none.
- **UI:** the installed list and item page.
- **Repo placement:** install path, item page.
- **Dependencies:** MKT-7500.
- **Acceptance:**
  - [ ] New installs pay.
  - [ ] Existing installs kept.
  - [ ] Marked owned.
  - [ ] Nothing removed.
- **Test plan:** integration (price set), unit (install record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for becoming paid.
- **Arabic and RTL:** Prices use locale digits.

### MKT-7504 What a price change does not promise

- **Parent / sub-features:** child of MKT-7500, children MKT-7504.1 (no notice), MKT-7504.2 (wording), MKT-7504.3 (limits)
- **What it does:** Keeps the app from turning a price change into a promotion or a warning.
- **Rules and edge cases:**
  - 1. The app sends no notice of a price change to readers, buyers or anyone else.
  - 2. No copy calls a lower price a sale, a discount or a limited offer, and none calls a higher price a new price with urgency.
  - 3. The page shows no struck through old price and no percentage off.
  - 4. The help states that a price change applies to new purchases only, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no notice path exists.
  - 7. A test asserts no discount element is rendered.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7500.
- **Acceptance:**
  - [ ] No notice.
  - [ ] No sale wording.
  - [ ] No struck price.
  - [ ] Forward only, stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
