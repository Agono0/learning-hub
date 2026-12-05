# 15.78 Voiding an issued invoice

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the rarest billing act: declaring an issued invoice never happened. Corrections of content are 20's file (CRN-001's family); refunds of payments are 66's file; the document rules are INR-002's family; the audit view is PRM-040.

Read in the tree before writing:

- CRN-001's rule is that a correction is a new document, never an edit; voiding is the extreme correction - the document stands, marked void - and it must not become a back door around that rule.
- An unpaid, un-sent-in-effect invoice (issued to the wrong workspace, issued twice) is the honest case; a paid invoice is a refund case (RFD-001's family) and this file says so at the door.

### VOD-001 The owner can request an issued, unpaid invoice to be voided, with the reason recorded and the document kept, marked

- **Parent / sub-features:** root of 15.78. Children VOD-002 (what voiding changes), VOD-003 (what can never be voided).
- **What it does:** The owner asks to void an open invoice with a stated reason; a team decision marks the invoice void; the document stays downloadable with its void mark.
- **Rules and edge cases:**
  - 1. Only an unpaid invoice with no settlement of any kind can be voided; a paid or hand-settled (MKP-001's family) invoice is refused at the door with the refund path named, because voiding paid money erases a debt that was settled, and that is what refunds exist to say properly.
  - 2. The request carries a required reason, owner-authenticated and audited per the billing act class, because "this invoice should never have existed" is a claim the record must hold with a name attached.
  - 3. The voided document is never deleted: it downloads with a VOID mark added to its presentation, per INR-002's rule with the mark as the stated single exception, because a missing invoice number is a hole in the books (NUM-003's family) and a voided one is a closed question.
  - 4. The invoice number is consumed and never reused, per NUM-001's no-reuse rule, because the number's history is exactly what the void record explains.
  - 5. A test voids an unpaid invoice and asserts the mark, the kept document and the audit rows.
  - 6. A test tries to void a paid invoice and asserts the refusal names the refund path.
- **Data:** `invoices.voided_at, invoices.void_reason, invoices.voided_by` (`new` columns, migration placeholder).
- **API and events:** the billing write path. Events `invoice.void_requested`, `invoice.voided`.
- **UI:** the void request on the invoice, the VOID mark on the document and list.
- **Repo placement:** core `packages/core/src/billing/voiding.ts` (`new`), tests (`new`).
- **Dependencies:** CRN-001, INR-002, NUM-001, RFD-001, MKP-001, PRM-040.
- **Acceptance:**
  - [ ] Unpaid only, refund path named otherwise.
  - [ ] Reason required and audited.
  - [ ] Document kept, marked, numbered.
- **Test plan:** a void test; a paid-refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no void path exists.
- **Arabic and RTL:** The VOID mark is translated on the document per INL-001's language, and the screens mirror.

### VOD-002 A voided invoice ends its dunning, leaves the open totals, and tells the recipient why

- **Parent / sub-features:** VOD-001. Children VOD-002.1 (the state effects), VOD-002.2 (the notification).
- **What it does:** The voided invoice leaves every open-invoice total and overdue state; the billing contact is told once that the invoice is void and owes nothing.
- **Rules and edge cases:**
  - 1. The invoice leaves the open receivables and any overdue counting the moment it is void, per IDO-001's derived-state rule reading the void as a fact, because dunning a voided invoice is collecting on a fiction.
  - 2. The ledger appends a void row of its stated kind, per CEX-002's append rule, because the books show the charge existed and was voided, never that nothing happened.
  - 3. The billing contact gets one plain mail (MLG-001's family): the invoice is void, nothing is owed, no action needed, per IDO-002's once-plainly discipline, because the customer holding a voided demand deserves the all-clear in writing.
  - 4. If the void follows a duplicate issue, the mail names the surviving invoice by number, because "ignore invoice 041" without "040 is the real one" starts a support thread.
  - 5. A test voids an overdue invoice and asserts the state ends, the ledger row appends and the mail sends.
  - 6. A test asserts the duplicate case names the surviving number.
- **Data:** the void columns (VOD-001); the ledger row kind (`new`).
- **API and events:** covered by VOD-001's events plus the mail path.
- **UI:** the list, the ledger and the mail.
- **Repo placement:** core `packages/core/src/billing/voiding.ts` (`new`), tests (`new`).
- **Dependencies:** VOD-001, IDO-001, IDO-002, CEX-001, CEX-002, BCT-003.
- **Acceptance:**
  - [ ] Dunning ends at the void.
  - [ ] Ledger appends, never erases.
  - [ ] The recipient is told once, plainly.
- **Test plan:** a state test; a notification test.
- **Sources:** our design.
- **Baseline:** `[ ]` no void effects exist.
- **Arabic and RTL:** The mail is translated per the invoice's language (INL-001).

### VOD-003 An invoice under dispute or with any payment attempt in flight cannot be voided until the facts settle

- **Parent / sub-features:** VOD-001. Children VOD-003.1 (the blocks), VOD-003.2 (the stated wait).
- **What it does:** Voiding refuses while a payment attempt is in flight or a refund request is open on the invoice; the refusal names the blocking fact and what to wait for.
- **Rules and edge cases:**
  - 1. A provider payment attempt in flight blocks the void until it settles, because voiding under a charging card is a race that ends with money collected on a voided debt.
  - 2. An open refund request (RFD-001's family) blocks the void, because the two acts answer the same complaint and must not both run; the refusal tells the owner to withdraw one.
  - 3. A settled-failed attempt does not block: only an in-flight one, stated in the refusal, because a dead attempt is a fact, not a risk.
  - 4. Every refusal names the fact and the wait in the workspace language, per the billing refusal discipline, because "cannot void right now" with no reason is a door that looks locked from spite.
  - 5. A test voids during an in-flight attempt and asserts the refusal and its reason.
  - 6. A test voids after settlement failure and asserts the path is clear.
- **Data:** reads the provider seam's attempt states and RFD-001's request states.
- **API and events:** the write path's refusal codes.
- **UI:** the refusal with its named fact.
- **Repo placement:** core `packages/core/src/billing/voiding.ts` (`new`), tests (`new`).
- **Dependencies:** VOD-001, RFD-001, PMT-003.
- **Acceptance:**
  - [ ] In-flight attempts block.
  - [ ] Open refund requests block.
  - [ ] Refusals name the fact and the wait.
- **Test plan:** a block test; a cleared-path test.
- **Sources:** our design.
- **Baseline:** `[ ]` no void preconditions exist.
- **Arabic and RTL:** The refusals are translated.
