# 07.294 Design marketplace: an item a company buys on an invoice

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item whose publisher sets a team licence is MKT-28300, a reader who pays in two parts is MKT-26700, and sale records live in `packages/db/src/repos/canvas.ts`.

### MKT-29400 An item a company buys on an invoice

- **Parent / sub-features:** child of MKT-28300, children MKT-29400.1 (the invoice), MKT-29400.2 (the buyer), MKT-29400.3 (limits)
- **What it does:** Lets a company buy an item and be billed on an invoice, and never hands the licence to a person rather than the company.
- **Rules and edge cases:**
  - 1. A company buy names the company on the invoice, on the rule in MKT-28300.
  - 2. The app never puts a person's own name where the company's goes, on the rule in MKT-29404.
  - 3. A buyer who asks for an invoice sees the company's own details before the sale, on the rule in MKT-29400.
  - 4. The app never changes a company's own billing details after the invoice is issued, on the rule in MKT-29404.
  - 5. A buyer who pays on an invoice sees the licence open when the money lands, on the rule in MKT-29400.
  - 6. The app never counts an unpaid invoice as a sale, on the rule in MKT-29404.
  - 7. A company whose invoice is unpaid for long sees the licence wait, on the rule in MKT-29401.
- **Data:** the sale, the invoice and the licence.
- **API and events:** none.
- **UI:** the checkout; states: invoice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-28300.
- **Acceptance:**
  - [ ] Company named.
  - [ ] No personal name swapped in.
  - [ ] Details shown first.
  - [ ] Licence on payment.
  - [ ] Unpaid not counted.
- **Test plan:** unit (invoice path), manual script (buy an item on an invoice and read the invoice).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the sale's own records at commit 37105ab and no rule covers a company buying on an invoice.
- **Arabic and RTL:** The company's own name reads in its own direction.

### MKT-29401 An invoice that is never paid

- **Parent / sub-features:** child of MKT-29400, children MKT-29401.1 (the unpaid invoice), MKT-29401.2 (the buyer), MKT-29401.3 (limits)
- **What it does:** Holds a licence until an invoice is paid, and never takes the item back from people who already use it.
- **Rules and edge cases:**
  - 1. An unpaid invoice holds the licence until the money lands, on the rule in MKT-29400.
  - 2. The app never takes the item back from people who already use it, on the rule in MKT-29404.
  - 3. A buyer who sees the hold can read what clears it, on the rule in MKT-29401.
  - 4. The app never closes a licence for one late invoice without a word first, on the rule in MKT-29401.
  - 5. A buyer whose invoice is paid sees the licence open at once, on the rule in MKT-29400.
  - 6. The app never counts a held licence as a refused sale, on the rule in MKT-29404.
  - 7. A company that pays late sees the item open again with its own settings, on the rule in MKT-29401.
- **Data:** the sale, the invoice and the licence.
- **API and events:** none.
- **UI:** the item page; states: invoice unpaid.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29400.
- **Acceptance:**
  - [ ] Licence held.
  - [ ] Existing users keep it.
  - [ ] Clear path shown.
  - [ ] Nothing closed silently.
  - [ ] Opens on payment.
- **Test plan:** unit (unpaid path), manual script (leave an invoice unpaid and open the item).
- **Sources:** our design.
- **Baseline:** no rule covers an invoice that is never paid at commit 37105ab.
- **Arabic and RTL:** The hold line reads in the buyer's own direction.

### MKT-29402 An invoice a company asks to change

- **Parent / sub-features:** child of MKT-29400, children MKT-29402.1 (the change), MKT-29402.2 (the buyer), MKT-29402.3 (limits)
- **What it does:** Lets a company correct its own billing details before paying, and never rewrites an invoice that was already paid.
- **Rules and edge cases:**
  - 1. A company can change its own billing details before the invoice is paid, on the rule in MKT-29400.
  - 2. The app never rewrites an invoice that was already paid, on the rule in MKT-29404.
  - 3. A buyer who changes the details sees a new invoice with its own number, on the rule in MKT-29402.
  - 4. The app never keeps two invoices live for one sale, on the rule in MKT-29402.
  - 5. A buyer who pays the new invoice sees the old one marked replaced, on the rule in MKT-29400.
  - 6. The app never counts a replaced invoice as a second sale, on the rule in MKT-29404.
  - 7. A buyer who asks after paying sees the paid invoice kept as it was, on the rule in MKT-29402.
- **Data:** the sale and its invoices.
- **API and events:** none.
- **UI:** the invoice; states: details changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29400.
- **Acceptance:**
  - [ ] Change before payment.
  - [ ] Paid invoices kept.
  - [ ] New number.
  - [ ] One live invoice.
  - [ ] Old one marked replaced.
- **Test plan:** unit (change path), manual script (change billing details before paying an invoice).
- **Sources:** our design.
- **Baseline:** no rule covers an invoice a company asks to change at commit 37105ab.
- **Arabic and RTL:** Direction follows the company's own text.

### MKT-29403 A company that buys the same item again

- **Parent / sub-features:** child of MKT-29400, children MKT-29403.1 (the second invoice), MKT-29403.2 (the buyer), MKT-29403.3 (limits)
- **What it does:** Bills a company again when it buys more seats, and never counts the seats it already pays for.
- **Rules and edge cases:**
  - 1. A second buy bills only the seats the company adds, on the rule in MKT-29400.
  - 2. The app never bills a company twice for the seats it already has, on the rule in MKT-29404.
  - 3. A buyer who adds seats sees one invoice for the difference, on the rule in MKT-29403.
  - 4. The app never restarts a company's own licence term through a seat change, on the rule in MKT-28300.
  - 5. A company that adds seats sees the new people named at once, on the rule in MKT-29400.
  - 6. The app never counts an added seat as a new sale of the item, on the rule in MKT-29404.
  - 7. A company that removes seats sees the invoice for the next term reflect it, on the rule in MKT-29403.
- **Data:** the sale, the invoice and the licence.
- **API and events:** none.
- **UI:** the invoice; states: seats added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29400.
- **Acceptance:**
  - [ ] Only new seats billed.
  - [ ] Nothing billed twice.
  - [ ] One invoice for the difference.
  - [ ] Term not restarted.
  - [ ] New people named.
- **Test plan:** unit (seat path), manual script (add seats to a company licence and read the invoice).
- **Sources:** our design.
- **Baseline:** no rule covers a company that buys the same item again at commit 37105ab.
- **Arabic and RTL:** Amounts read in the company's own direction.

### MKT-29404 What an invoice never changes

- **Parent / sub-features:** child of MKT-29400, children MKT-29404.1 (the limits), MKT-29404.2 (the buyer), MKT-29404.3 (limits)
- **What it does:** Keeps an invoice a record of what a company owes, and never a change to the item or to the people who use it.
- **Rules and edge cases:**
  - 1. An invoice never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. An invoice never changes the item's own price for other buyers, on the rule in MKT-6000.
  - 3. An invoice never changes a person's own account on the team, on the rule in MKT-28300.
  - 4. An invoice never changes the item's own reviews, on the rule in MKT-25800.
  - 5. An invoice never changes another company's own licence, on the rule in MKT-29404.
  - 6. An invoice never changes the publisher's own listing text, on the rule in MKT-29404.
  - 7. An invoice never changes what a search finds for the item, on the rule in MKT-29404.
- **Data:** none.
- **API and events:** none.
- **UI:** the invoice; states: any invoice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the sale's own records.
- **Dependencies:** MKT-29400.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Team accounts kept.
  - [ ] Other companies kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the sale), manual script (buy on an invoice and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what an invoice never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
