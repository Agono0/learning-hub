# 07.366 Design marketplace: a reader who buys the same listing twice

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer's own library is MKT-31000, a listing's own price is MKT-25600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36600 A reader who buys the same listing twice

- **Parent / sub-features:** child of MKT-31000, children MKT-36600.1 (the second buy), MKT-36600.2 (the reader), MKT-36600.3 (limits)
- **What it does:** Stops a reader paying twice for a listing they already own, and never hides the fact that they own it.
- **Rules and edge cases:**
  - 1. A reader who already owns a listing is told before paying again, on the rule in MKT-31000.
  - 2. The app never takes a second payment for the same listing, on the rule in MKT-36604.
  - 3. A reader who sees it can open what they own instead, on the rule in MKT-36600.
  - 4. The app never changes the reader's own library for the stop, on the rule in MKT-36600.
  - 5. A reader who looks sees the day they bought it, on the rule in MKT-36602.
  - 6. The app never counts the stop as a refusal to sell, on the rule in MKT-36604.
  - 7. A reader who wants a second copy for someone else sees the gift path, on the rule in MKT-36601.
- **Data:** the reader's own library.
- **API and events:** none.
- **UI:** the listing; states: already owned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Told before paying.
  - [ ] No second payment.
  - [ ] Own copy offered.
  - [ ] Library kept.
  - [ ] Gift path offered.
- **Test plan:** unit (owned path), manual script (buy a listing already in the library).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers buying the same listing twice.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-36601 A second copy the reader means as a gift

- **Parent / sub-features:** child of MKT-36600, children MKT-36601.1 (the gift), MKT-36601.2 (the reader), MKT-36601.3 (limits)
- **What it does:** Lets a reader who owns a listing buy a copy for someone else, and never puts the second copy in their own library.
- **Rules and edge cases:**
  - 1. A reader buys a copy for someone else, on the rule in MKT-35000.
  - 2. The app never puts a gifted copy in the buyer's own library, on the rule in MKT-36604.
  - 3. A reader who buys one sees who it goes to, on the rule in MKT-36601.
  - 4. The app never changes the buyer's own copy for the gift, on the rule in MKT-36601.
  - 5. A reader who looks sees the gift named as sent, on the rule in MKT-36600.
  - 6. The app never counts the gift as a second licence for the buyer, on the rule in MKT-36604.
  - 7. A reader whose gift is not opened sees a plain way to send it again, on the rule in MKT-36601.
- **Data:** the reader's own library.
- **API and events:** none.
- **UI:** the listing; states: gift bought.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36600.
- **Acceptance:**
  - [ ] Goes to the other person.
  - [ ] Not in the buyer's library.
  - [ ] Recipient named.
  - [ ] Own copy kept.
  - [ ] Sending again works.
- **Test plan:** unit (gift path), manual script (buy a gift for a second account).
- **Sources:** our design.
- **Baseline:** no rule covers a second copy bought as a gift at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36602 A reader who paid twice before the stop existed

- **Parent / sub-features:** child of MKT-36600, children MKT-36602.1 (the past), MKT-36602.2 (the reader), MKT-36602.3 (limits)
- **What it does:** Shows a reader who paid twice what happened, and never hides the second payment from them.
- **Rules and edge cases:**
  - 1. A reader who paid twice sees both payments, on the rule in MKT-31000.
  - 2. The app never hides a second payment from the reader, on the rule in MKT-36604.
  - 3. A reader who looks sees both days and amounts, on the rule in MKT-36602.
  - 4. The app never changes either payment's own record, on the rule in MKT-36602.
  - 5. A reader who asks for one back sees a plain way to ask, on the rule in MKT-34500.
  - 6. The app never counts the second payment as a gift, on the rule in MKT-36604.
  - 7. A reader who looks later sees the same two records, on the rule in MKT-36602.
- **Data:** the reader's own library.
- **API and events:** none.
- **UI:** the library; states: two payments.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36600.
- **Acceptance:**
  - [ ] Both shown.
  - [ ] Nothing hidden.
  - [ ] Days and amounts.
  - [ ] Records kept.
  - [ ] Asking offered.
- **Test plan:** unit (past path), manual script (open a library with a double payment).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who paid twice before the stop at commit 37105ab.
- **Arabic and RTL:** The amounts read in the reader's own number format.

### MKT-36603 A reader who buys a bundle holding something they own

- **Parent / sub-features:** child of MKT-36600, children MKT-36603.1 (the bundle), MKT-36603.2 (the reader), MKT-36603.3 (limits)
- **What it does:** Says plainly which parts of a bundle a reader already owns, and never charges full price for a part they have.
- **Rules and edge cases:**
  - 1. A bundle names the parts a reader already owns, on the rule in MKT-34400.
  - 2. The app never charges full price for a part the reader owns, on the rule in MKT-36604.
  - 3. A reader who looks sees the price with the owned part taken out, on the rule in MKT-36603.
  - 4. The app never changes the bundle's own parts for the reader, on the rule in MKT-36603.
  - 5. A reader who buys sees only the new parts in their library, on the rule in MKT-31000.
  - 6. The app never counts the owned part as bought again, on the rule in MKT-36604.
  - 7. A reader who waits sees the same price on their next visit, on the rule in MKT-36603.
- **Data:** the reader's own library.
- **API and events:** none.
- **UI:** the bundle; states: part already owned.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36600.
- **Acceptance:**
  - [ ] Owned part named.
  - [ ] Nothing charged twice.
  - [ ] Price adjusted.
  - [ ] Bundle parts kept.
  - [ ] Same price later.
- **Test plan:** unit (bundle path), manual script (buy a bundle holding an owned listing).
- **Sources:** our design.
- **Baseline:** no rule covers a bundle holding a listing the reader owns at commit 37105ab.
- **Arabic and RTL:** The price reads in the reader's own number format.

### MKT-36604 What a second purchase never changes

- **Parent / sub-features:** child of MKT-36600, children MKT-36604.1 (the limits), MKT-36604.2 (the reader), MKT-36604.3 (limits)
- **What it does:** Keeps a second purchase a separate record, and never a change to the first one, the listing or the reader's own licence.
- **Rules and edge cases:**
  - 1. A second purchase never changes the first one's own record, on the rule in MKT-36604.
  - 2. A second purchase never changes the listing's own price, on the rule in MKT-25600.
  - 3. A second purchase never changes the listing's own licence, on the rule in MKT-26200.
  - 4. A second purchase never changes the reader's own first licence, on the rule in MKT-36604.
  - 5. A second purchase never changes another buyer's own record, on the rule in MKT-36604.
  - 6. A second purchase never changes the publisher's own buyer count twice, on the rule in MKT-36604.
  - 7. A second purchase never changes the support period, on the rule in MKT-33300.
- **Data:** none.
- **API and events:** none.
- **UI:** the library; states: any second purchase.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36600.
- **Acceptance:**
  - [ ] First record kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Count not doubled.
  - [ ] Support kept.
- **Test plan:** unit (no stored change), manual script (buy a second copy and compare the first record).
- **Sources:** our design.
- **Baseline:** no rule covers what a second purchase never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
