# 07.60 Design marketplace: the price a reader sees before paying

Repo checked at commit 509c8bcd. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page code. Everything below is our design unless a Sources line says otherwise. Purchase receipts are kept separately and publisher limits are MKT-4500s; this covers the price shown on an item page.

### MKT-6000 The price on an item page

- **Parent / sub-features:** child of MKT-3603, children MKT-6000.1 (amount), MKT-6000.2 (currency), MKT-6000.3 (limits)
- **What it does:** States one number a reader can act on, since a price that changes at checkout is the thing that destroys trust.
- **Rules and edge cases:**
  - 1. The item page states the total a reader would pay now, in the currency they would be charged in, and that number is what the checkout shows.
  - 2. Where tax is added at payment in the reader's region, the page states that tax is added, and the number shown is marked as before tax.
  - 3. A free item states free and shows no crossed out price and no suggested price.
  - 4. The page never shows a price range, an average price or a typical price for a kind of item.
  - 5. The amount shown is read from the item's current listing at page load, and the checkout re-reads it, so a change between the two is caught rather than charged silently (MKT-6002).
  - 6. A test asserts the page and the checkout read the same price source.
  - 7. A test asserts a before tax amount is marked as such.
- **Data:** listing price, currency.
- **API and events:** none.
- **UI:** the price on the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-5300.
- **Acceptance:**
  - [ ] One total in the charge currency.
  - [ ] Before tax marked.
  - [ ] Free means free with no anchor.
  - [ ] No range or average.
- **Test plan:** unit (price source), integration (compare page and checkout).
- **Sources:** our design.
- **Baseline:** `[ ]` no price display rule.
- **Arabic and RTL:** Amounts use locale digits; the currency label follows the reader's language.

### MKT-6001 A discount shown on the page

- **Parent / sub-features:** child of MKT-6000, children MKT-6001.1 (shown), MKT-6001.2 (ending), MKT-6001.3 (limits)
- **What it does:** Keeps a discount honest, since a struck through number that was never charged misleads a reader.
- **Rules and edge cases:**
  - 1. A discount shows the amount charged, the amount before the discount and the discount as a percentage, and the before amount is a price the item was actually offered at.
  - 2. The page states when the discount ends, as a date, and the checkout applies the same end time.
  - 3. A discount that has ended is not shown, even if the page was loaded before it ended, and the price shown on a reload is the current one.
  - 4. The page never shows a countdown clock, a limited quantity or a claim that the price rises soon.
  - 5. A discount is never computed from another item's price or from a bundle the reader is not buying.
  - 6. A test asserts the before amount is a real past price and that an ended discount is not shown.
  - 7. A test asserts no countdown appears.
- **Data:** discount record.
- **API and events:** none.
- **UI:** the price with a discount line.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Before amount is a real price.
  - [ ] End date stated.
  - [ ] Ended discounts never shown.
  - [ ] No countdown or urgency.
- **Test plan:** unit (discount source), integration (reload after the end).
- **Sources:** our design.
- **Baseline:** `[ ]` no discount rule.
- **Arabic and RTL:** Percentages use locale digits.

### MKT-6002 When the price changed before the reader paid

- **Parent / sub-features:** child of MKT-6000, children MKT-6002.1 (detect), MKT-6002.2 (stop), MKT-6002.3 (limits)
- **What it does:** Stops a payment when the amount differs from what the reader was shown, since charging the new amount without a word is not acceptable.
- **Rules and edge cases:**
  - 1. Where the amount at checkout differs from the amount on the page the reader came from, the payment stops before it is taken.
  - 2. The page states the old amount and the new amount and asks the reader to confirm the new one.
  - 3. Nothing is charged until the reader confirms, and declining returns them to the item page with no charge.
  - 4. A change downwards is stated the same way, so the reader knows the amount changed either way.
  - 5. The app never charges a lower amount silently and never treats a change as accepted because the reader pressed pay.
  - 6. A test asserts a changed amount stops the payment and requires confirmation.
  - 7. A test asserts declining charges nothing.
- **Data:** price at page load, price at checkout.
- **API and events:** none.
- **UI:** a confirmation with both amounts.
- **Repo placement:** checkout.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Payment stopped on a change.
  - [ ] Both amounts shown.
  - [ ] Confirm required.
  - [ ] Decline charges nothing.
- **Test plan:** unit (mismatch path), integration (change the price mid flow).
- **Sources:** our design.
- **Baseline:** `[ ]` no price change rule.
- **Arabic and RTL:** The confirmation is translated with locale digits.

### MKT-6003 What the page never says about price

- **Parent / sub-features:** child of MKT-6000, children MKT-6003.1 (no future price), MKT-6003.2 (wording), MKT-6003.3 (limits)
- **What it does:** Keeps a price page from promising a future price, a refund or a guarantee the app does not give.
- **Rules and edge cases:**
  - 1. The page never says a price will stay the same, that a rise is coming or that this is the lowest price.
  - 2. It never promises a refund, a price match or a credit if the price drops later.
  - 3. It never compares the price with another marketplace or with a competitor.
  - 4. It never says an item is worth more than it costs or that the price is fair.
  - 5. The help states that the price shown is the price charged at that moment, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no future price, refund or comparison string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] No future price claim.
  - [ ] No refund or match promise.
  - [ ] No competitor comparison.
  - [ ] Charged price stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.

### MKT-6004 A price the reader cannot pay in their currency

- **Parent / sub-features:** child of MKT-6000, children MKT-6004.1 (no conversion), MKT-6004.2 (state), MKT-6004.3 (limits)
- **What it does:** Handles an item priced in a currency the reader's payment cannot use, without inventing a converted number.
- **Rules and edge cases:**
  - 1. Where the app cannot charge in the reader's currency, the page states the price in the currency it can be charged in and marks it as not the reader's currency.
  - 2. The app never converts a price with its own rate, and no converted amount is shown.
  - 3. The page states that the reader's bank may add a conversion charge, in one line, since the app does not know the rate.
  - 4. Where the item cannot be bought at all in the reader's region, the page states that and offers no purchase control (MKT-5703).
  - 5. The page never shows two prices side by side as if both were payable.
  - 6. A test asserts no converted amount is displayed and that the currency mismatch is stated.
  - 7. A test asserts no purchase control where purchase is impossible.
- **Data:** listing currency, reader region.
- **API and events:** none.
- **UI:** a currency line.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Charged currency named.
  - [ ] No own conversion.
  - [ ] Bank charge possibility stated.
  - [ ] No purchase control when impossible.
- **Test plan:** unit (currency resolution), integration (a foreign currency item).
- **Sources:** our design.
- **Baseline:** `[ ]` no currency rule.
- **Arabic and RTL:** Currency codes stay left to right; amounts use locale digits.
