# 15.82 A one-off charge on an invoice

Header: repo read at branch head `45bf663f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the non-recurring line: a setup fee, a one-time service, a charge that happens once and never renews. Recurring invoice content is BIL-001's family; the ledger is CEX-001's family; quotes that can precede such charges are 65's file (QTE-001's family).

Read in the tree before writing:

- BIL-001's line shape `{ description, quantity, unit, period, amount }` carries a period; a one-off line has none, and the document must say so, or the customer reads it as a new recurring cost.

### OTC-001 A one-off charge is its own stated line kind with no period, never dressed as a recurring one

- **Parent / sub-features:** root of 15.82. Children OTC-002 (issuing one), OTC-003 (what it never does).
- **What it does:** An invoice can carry a one-off line - stated description, quantity, amount, and a stated "one-time" marker instead of a period - alongside or instead of recurring lines.
- **Rules and edge cases:**
  - 1. The line carries an explicit one-time marker where the period would be, because a line with a silent period cell reads as "same as the others" and the customer braces for it every month.
  - 2. The line rides the same `{ description, quantity, unit, amount }` shape per BIL-001, with the period slot stated as one-time, because a special shape for one-offs forks every downstream reader for no gain.
  - 3. A one-off line on a recurring invoice is dated to that invoice only: it appears on no future invoice, and the subscription screen's upcoming figures exclude it, per BIL-001's same-numbers rule, because the preview and the document must tell the same story about what repeats.
  - 4. The ledger carries the charge as its stated one-time row kind, per CEX-001's event shape, because the books must tell a setup fee from the fourth month of a plan without archaeology.
  - 5. A test issues an invoice with a one-off line and asserts the marker, the period slot and the ledger kind.
  - 6. A test asserts the next period's invoice and preview exclude the line.
- **Data:** the line's `one_time` marker (`new` column on the lines table, migration placeholder).
- **API and events:** the invoice issue path. Event `invoice.issued` carries the line kinds.
- **UI:** the line on the invoice screen and document, and the upcoming preview's exclusion.
- **Repo placement:** invoice generation beside BIL-001's family (`new`), tests (`new`).
- **Dependencies:** BIL-001, CEX-001, INR-002.
- **Acceptance:**
  - [ ] Stated one-time marker.
  - [ ] Ordinary line shape otherwise.
  - [ ] Never appears twice.
- **Test plan:** a marker test; a next-period test.
- **Sources:** our design.
- **Baseline:** `[ ]` no one-off line kind exists.
- **Arabic and RTL:** The marker is translated per the invoice's language (INL-001), with figures per BIL-003.

### OTC-002 A one-off charge issues from a stated act with a reason, its own document or a named line, and the audit trail

- **Parent / sub-features:** OTC-001. Children OTC-002.1 (the act), OTC-002.2 (the paper).
- **What it does:** A team member (or a stated flow like an accepted quote, QTE-001's family) adds a one-off charge with a reason; it issues as its own one-time invoice or as a named line on the next invoice, with the choice stated.
- **Rules and edge cases:**
  - 1. The act names the workspace, the description, the amount and the reason, team-only and audited (PRM-040), because a charge that appears from nowhere with no reason is how billing trust dies.
  - 2. The choice - its own invoice now or a line on the next recurring invoice - is made at the act and shown to the customer as chosen, because "when does this hit" is the customer's first question and the answer is ours to give.
  - 3. A quote's accepted one-off items flow into the charge with the quote named on the line, per QTE-001's family, because the customer approved a document and the invoice should point back at it.
  - 4. The customer is told before the charge lands: the line appears on the upcoming preview as soon as it exists, per the renewal-honesty discipline (RNM-002's family), because a one-off surprise stings exactly like a recurring one.
  - 5. A test adds a charge each way and asserts the document shape, the reason and the audit row.
  - 6. A test accepts a quote and asserts the line names it.
- **Data:** a pending one-off charge row (`new` table, migration placeholder) until issued.
- **API and events:** the admin write path. Event `billing.one_off_charge_added`.
- **UI:** the team act, the upcoming preview's one-off section.
- **Repo placement:** core `packages/core/src/billing/one-off-charges.ts` (`new`), tests (`new`).
- **Dependencies:** OTC-001, QTE-001, RNM-002, PRM-040.
- **Acceptance:**
  - [ ] Reason required, audited.
  - [ ] Timing chosen and shown.
  - [ ] Quotes named on their lines.
  - [ ] Preview shows it first.
- **Test plan:** a both-ways test; a quote test.
- **Sources:** our design.
- **Baseline:** `[ ]` no one-off charge act exists.
- **Arabic and RTL:** The act and preview are translated.

### OTC-003 A one-off charge never recurs, never becomes a plan, and never hides in the recurring totals

- **Parent / sub-features:** OTC-001. Children OTC-003.1 (no recurrence), OTC-003.2 (no hidden totals).
- **What it does:** The charge lives and dies on its one invoice; the plan's recurring figures, the entitlements and the renewal amounts are untouched by it, everywhere they show.
- **Rules and edge cases:**
  - 1. No mechanism turns a one-off charge into a recurring one: recurrence is a plan's job (ENT-001's family), stated in the act, because a fee that quietly starts renewing is the subscription-trap pattern with extra steps.
  - 2. The subscription screen's recurring total excludes one-off pending charges and shows them in their own stated section, per BIL-001's same-numbers rule, because "what I pay each month" and "what I also owe once" are two numbers the customer holds separately.
  - 3. The entitlement set never changes from a one-off charge, per ENT-002's rule, because a fee that unlocks features is a plan change in a trench coat (PDS-001's family owns those).
  - 4. A refunded one-off follows RFD-001's ordinary path with no special rules, because money back is money back whatever the line kind was.
  - 5. A test asserts the recurring totals and entitlements are untouched with a pending one-off present.
  - 6. A test refunds one and asserts the ordinary path.
- **Data:** the pending charge row (OTC-002).
- **API and events:** none new.
- **UI:** the subscription screen's two sections.
- **Repo placement:** core `packages/core/src/billing/one-off-charges.ts` (`new`), tests (`new`).
- **Dependencies:** OTC-001, OTC-002, ENT-002, PDS-001, RFD-001.
- **Acceptance:**
  - [ ] Never recurs.
  - [ ] Totals stay separate.
  - [ ] Entitlements untouched.
- **Test plan:** a separation test; a refund test.
- **Sources:** our design.
- **Baseline:** `[ ]` no separation rules exist.
- **Arabic and RTL:** The section labels are translated.
