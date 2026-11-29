# 15.46 Changing the billing currency

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the rare but real case: the workspace pays in the wrong currency and needs the right one. Currency and billing timezone are BIL-003; invoices are BIL-001; the billing period switch is `41-changing-the-billing-period.md` (BPR-001); no price is ever written here (PLN-005's rule).

Read in the tree before writing:

- BIL-003 owns what the currency is and how it displays; this file owns changing it, and the display rules never change: amounts keep the currency they were issued in.
- Historical invoices are immutable documents (20-invoice-corrections.md's premise); a currency change touches the future only, and CUC-001 states that.
- The price book is the provider's; whether the provider can bill a given plan in a given currency is a fact the app asks, not assumes, per CUC-002.

### CUC-001 The currency can change once per stated window, affecting future invoices only

- **Parent / sub-features:** root of 15.46. Children CUC-002 (what the provider allows), CUC-003 (the record).
- **What it does:** The billing screen offers a currency change; the owner picks from the currencies the provider supports for their plan; future invoices issue in the new currency and every past invoice keeps its own.
- **Rules and edge cases:**
  - 1. The change applies to future invoices only, stated on the confirm, because re-denominating issued documents is not a currency change, it is forgery with a settings page.
  - 2. A stated window limits changes (one per window), shown on the screen, because flipping currencies monthly is an arbitrage game, not a billing detail.
  - 3. The confirm shows the plan's price in the new currency from the current price book (never a stored copy), the date the change takes effect, and the fact that the amount itself may differ from a converted figure, because prices are set per currency, not computed (PLN-005's rule).
  - 4. The change takes effect at the next renewal, never mid-period, because a mid-period currency switch makes the proration arithmetic (BIL-002's family) unreadable.
  - 5. The billing timezone (BIL-003) does not change with the currency; the two are independent settings, stated on the screen, because currency is money and timezone is the calendar.
  - 6. A test changes currency and asserts future-only effect at the next renewal.
  - 7. A test asserts the window limit and its display.
  - 8. A test asserts the price shown is live from the price book.
- **Data:** the subscription's currency field and the pending-change record (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/billing/currency` (`new`). Events `billing.currency.changed`.
- **UI:** the currency setting with its confirm.
- **Repo placement:** core `packages/core/src/billing/currency.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-003, BIL-001, BPR-001.
- **Acceptance:**
  - [ ] Future invoices only, stated.
  - [ ] One change per stated window.
  - [ ] Live price in the new currency on the confirm.
  - [ ] Effect at the next renewal.
  - [ ] Timezone independence, stated.
- **Test plan:** a future-only test; a window test; a live-price test.
- **Sources:** our design.
- **Baseline:** `[ ]` no currency change exists.
- **Arabic and RTL:** The confirm is translated; both currencies display per BIL-003's rules.

### CUC-002 The provider's answer governs: unsupported currencies are refused before anything is promised

- **Parent / sub-features:** CUC-001. Children CUC-002.1 (the support check), CUC-002.2 (the failed-change record).
- **What it does:** The currency list comes from the provider's support for the workspace's plan and region; a currency the provider cannot bill is never offered, and a change the provider rejects is recorded with its reason.
- **Rules and edge cases:**
  - 1. The offered list is what the provider confirms for the plan and the billing region, fetched at display time, because a cached list is a promise the provider may not keep.
  - 2. A provider rejection at apply time surfaces with its reason class in plain words, and the subscription stays as it was, because a half-changed currency is a billing incident, not a state.
  - 3. A workspace with an open payment failure (07's dunning file) cannot change currency until the payment state clears, same rule as the period switch (BPR-002's family), because changing terms mid-dunning muddies what is owed.
  - 4. A pending period change (BPR-001's family) and a pending currency change cannot stack; the screen names the pending one, because two pending billing changes make the next invoice a riddle.
  - 5. The attempt, success or failure, writes its audit row (CUC-003), because billing attempts are part of the record even when nothing changed.
  - 6. A test lists currencies and asserts the provider's list is what renders.
  - 7. A test forces a provider rejection and asserts the plain reason and the unchanged subscription.
  - 8. A test attempts a change during dunning and one stacked on a pending period change, asserting both refusals.
- **Data:** the pending-change record (CUC-001).
- **API and events:** part of CUC-001's route. No new events.
- **UI:** the refusal reasons.
- **Repo placement:** core `packages/core/src/billing/currency.ts` (`new`), tests (`new`).
- **Dependencies:** CUC-001, BPR-002, BIL-001.
- **Acceptance:**
  - [ ] The list is fetched, never cached.
  - [ ] Provider rejections are plain and non-destructive.
  - [ ] Dunning blocks the change.
  - [ ] No stacked billing changes.
  - [ ] Attempts are recorded either way.
- **Test plan:** a list test; a rejection test; a dunning test; a stacking test.
- **Sources:** our design.
- **Baseline:** `[ ]` no provider-gated change exists.
- **Arabic and RTL:** The reasons are translated.

### CUC-003 Every change and attempt is on the record with the figures it showed

- **Parent / sub-features:** CUC-001. Children CUC-003.1 (the audit), CUC-003.2 (the display of mixed currencies).
- **What it does:** The billing history records the currency change with the price shown at decision time; the invoice list displays each invoice in its issued currency, so a workspace's history reads straight across the change.
- **Rules and edge cases:**
  - 1. The audit row (PRM-040) records the actor, the old and new currencies, the price shown, the effect date and the outcome, because a currency question a year later deserves the decision's own numbers.
  - 2. The invoice list shows each invoice in its issued currency with no conversion, and any total across invoices is computed only for display with its basis stated, never silently mixed (BIL-003's display rules).
  - 3. The billing screen names the current currency and, during a pending change, the future one with its effect date, so the state is never a memory test.
  - 4. The record feeds no analytics and no digest (RPT-002), like every billing event.
  - 5. A test changes currency and asserts the audit row's frozen figures.
  - 6. A test reads the invoice list across the change and asserts per-invoice currencies.
- **Data:** the audit rows (CUC-001).
- **API and events:** part of CUC-001's route. No new events.
- **UI:** the history entries and the pending-change note.
- **Repo placement:** core `packages/core/src/billing/currency.ts` (`new`), tests (`new`).
- **Dependencies:** CUC-001, CUC-002, PRM-040, RPT-002, BIL-003.
- **Acceptance:**
  - [ ] Audit rows freeze the shown figures.
  - [ ] Invoices display in issued currencies.
  - [ ] Pending changes are named on screen.
  - [ ] No analytics or digest carries it.
- **Test plan:** an audit test; a mixed-list test.
- **Sources:** our design.
- **Baseline:** `[ ]` no currency record exists.
- **Arabic and RTL:** The history is translated; amounts display per BIL-003.
