# 07.266 Design marketplace: an item a reader pays for with a card that is refused

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The price a reader sees before paying is MKT-6000, a licence the reader accepts before installing is MKT-16200, and purchases live in `packages/db/src/repos/canvas.ts`.

### MKT-26600 An item a reader pays for with a card that is refused

- **Parent / sub-features:** child of MKT-6000, children MKT-26600.1 (the refusal), MKT-26600.2 (the user), MKT-26600.3 (limits)
- **What it does:** Tells a reader plainly when their card is refused, and never leaves the item looking bought or the page looking broken.
- **Rules and edge cases:**
  - 1. A refused card leaves the item unbought and says so plainly, on the rule in MKT-6000.
  - 2. The app never shows a refused payment as a purchase, on the rule in MKT-26604.
  - 3. A reader whose card is refused sees the item's own price again, on the rule in MKT-26600.
  - 4. The app never installs the item before a payment goes through, on the rule in MKT-26604.
  - 5. A reader who tries another card sees the same price and the same licence, on the rule in MKT-16200.
  - 6. The app never keeps the refused card's own details on the phone, on the rule in MKT-26600.
  - 7. A reader who is refused twice sees one plain line rather than two, on the rule in MKT-26600.
- **Data:** the purchase's own state.
- **API and events:** none.
- **UI:** the item page; states: card refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own state.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Item unbought.
  - [ ] Plain line.
  - [ ] Price shown again.
  - [ ] Nothing installed.
  - [ ] No card details kept.
- **Test plan:** unit (refusal path), manual script (pay with a card the bank refuses).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a purchase's own state at commit 37105ab and no rule covers a refused card.
- **Arabic and RTL:** The plain line reads in the app's own language and direction, and the price keeps its numbers in order.

### MKT-26601 A refusal the reader retries at once

- **Parent / sub-features:** child of MKT-26600, children MKT-26601.1 (the retry), MKT-26601.2 (the user), MKT-26601.3 (limits)
- **What it does:** Lets a reader retry a refused payment once and never charges twice when the first attempt turns out to have gone through.
- **Rules and edge cases:**
  - 1. A retry after a refusal charges at most once, on the rule in MKT-26600.
  - 2. The app never charges twice for one item through a retry, on the rule in MKT-26604.
  - 3. A reader who retries and succeeds sees one receipt, on the rule in MKT-26601.
  - 4. The app never keeps a second pending payment after a success, on the rule in MKT-26601.
  - 5. A reader whose first attempt went through after all sees the item bought and one receipt, on the rule in MKT-26600.
  - 6. The app never asks the reader to pay again for an item they already own, on the rule in MKT-26604.
  - 7. A reader who retries with another card sees the first attempt's own state before the second starts, on the rule in MKT-26601.
- **Data:** the purchase's own state.
- **API and events:** none.
- **UI:** the item page; states: retry.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own state.
- **Dependencies:** MKT-26600.
- **Acceptance:**
  - [ ] One charge at most.
  - [ ] One receipt.
  - [ ] No second pending payment.
  - [ ] Bought state when it went through.
  - [ ] No double ask.
- **Test plan:** unit (retry path), manual script (retry a refused payment twice in a row).
- **Sources:** our design.
- **Baseline:** no rule covers a refusal the reader retries at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26602 A refusal the reader cannot fix

- **Parent / sub-features:** child of MKT-26600, children MKT-26602.1 (the dead end), MKT-26602.2 (the user), MKT-26602.3 (limits)
- **What it does:** Tells a reader when the marketplace itself will not take any payment for an item, and never keeps them retrying.
- **Rules and edge cases:**
  - 1. A payment the marketplace refuses for its own reasons says so and stops asking, on the rule in MKT-26600.
  - 2. The app never keeps offering a retry that cannot work, on the rule in MKT-26604.
  - 3. A reader in a region the marketplace cannot sell to sees the plain line before paying, on the rule in MKT-26602.
  - 4. The app never takes a payment it will have to refund, on the rule in MKT-26602.
  - 5. A reader who cannot pay sees the item's own page without an install control, on the rule in MKT-26602.
  - 6. The app never tells the reader to try another card when the region is the reason, on the rule in MKT-26604.
  - 7. A reader whose region becomes supported later sees the price and the control, on the rule in MKT-6000.
- **Data:** the purchase's own state and the region.
- **API and events:** none.
- **UI:** the item page; states: cannot pay.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own state.
- **Dependencies:** MKT-26600.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] No dead retry.
  - [ ] Region stated first.
  - [ ] No payment taken.
  - [ ] Control back when supported.
- **Test plan:** unit (dead end path), manual script (open a paid item from an unsupported region).
- **Sources:** our design.
- **Baseline:** no rule covers a refusal the reader cannot fix at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26603 A refusal after the reader was charged once

- **Parent / sub-features:** child of MKT-26600, children MKT-26603.1 (the charged refusal), MKT-26603.2 (the user), MKT-26603.3 (limits)
- **What it does:** Shows a reader who was charged and then refused that the charge stands and the item is theirs, and never asks them to pay again.
- **Rules and edge cases:**
  - 1. A reader charged once and refused after sees the item as bought, on the rule in MKT-26600.
  - 2. The app never asks a charged reader to pay a second time, on the rule in MKT-26604.
  - 3. A reader in this state sees one receipt with the figure they paid, on the rule in MKT-26603.
  - 4. The app never installs the item twice because of the refusal, on the rule in MKT-26603.
  - 5. A reader who asks for a refund after such a refusal goes through the publisher's own window, on the rule in MKT-22600.
  - 6. The app never removes the item from a charged reader on its own, on the rule in MKT-26604.
  - 7. A reader who sees the refusal line twice sees the same receipt both times, on the rule in MKT-26603.
- **Data:** the purchase's own state and its receipt.
- **API and events:** none.
- **UI:** the item page; states: charged then refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own state.
- **Dependencies:** MKT-26600.
- **Acceptance:**
  - [ ] Item shown as bought.
  - [ ] No second charge asked.
  - [ ] One receipt.
  - [ ] One install.
  - [ ] Item kept.
- **Test plan:** unit (charged path), manual script (charge a card, then fail the confirmation step).
- **Sources:** our design.
- **Baseline:** no rule covers a refusal after the reader was charged once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26604 What a refused card never changes

- **Parent / sub-features:** child of MKT-26600, children MKT-26604.1 (the limits), MKT-26604.2 (the user), MKT-26604.3 (limits)
- **What it does:** Keeps a refusal a payment that did not go through, and never a change to the item, the reader's own library, or the publisher's own count.
- **Rules and edge cases:**
  - 1. A refusal never changes the item's own price or licence, on the rule in MKT-16200.
  - 2. A refusal never changes the reader's own installed list, on the rule in MKT-26600.
  - 3. A refusal never changes the item's own install count, on the rule in MKT-13200.
  - 4. A refusal never changes the publisher's own sales figures, on the rule in MKT-26604.
  - 5. A refusal never changes the reader's own saved items, on the rule in MKT-26601.
  - 6. A refusal never changes another reader's own purchase, on the rule in MKT-26603.
  - 7. A refusal never changes what a search finds for the item, on the rule in MKT-26604.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any refusal.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own state.
- **Dependencies:** MKT-26600.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Library kept.
  - [ ] Counts kept.
  - [ ] Saved items kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (refuse a payment and compare the item and the library).
- **Sources:** our design.
- **Baseline:** no rule covers what a refused card never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
