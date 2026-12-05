# 15.71 Sales tax on invoices

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the tax line: how tax gets onto an invoice, stated and sourced, never invented. Recording the customer's tax details is `16-billing-contact-and-tax-details.md` (BCT-002); exemption is `45-tax-exemption-status.md`; invoice content is BIL-001's family; corrections are 20's file.

Read in the tree before writing:

- BCT-002 records tax details as given and validated, never invented; the same discipline binds the tax line itself: we show what the provider computed, from the address and status we hold.
- There is no billing provider integration in the tree, so the computation is a stated provider seam, and every rule here is about faithful display and honest absence.

### TAX-001 Tax on an invoice is computed from the billing address and tax status by the provider, and the invoice shows the rate, the base and the amount

- **Parent / sub-features:** root of 15.71. Children TAX-002 (no-tax cases), TAX-003 (address or status changes).
- **What it does:** At issue time the provider computes tax from the workspace's billing address (BCT-001's family) and tax status (45's file); the invoice carries the stated rate, the taxable base and the tax amount as the provider returned them.
- **Rules and edge cases:**
  - 1. The three figures (rate, base, amount) come from the provider and are stored with the invoice, never recomputed by us, per BIL-001's same-numbers rule, because a tax figure we derive is a tax figure we defend, and we are not the tax engine.
  - 2. The invoice names the jurisdiction basis in one plain line ("tax for the billing address on file"), because a rate with no stated reason reads as a random surcharge.
  - 3. Tax treatment of discounts and credits is whatever the provider applied, shown as applied, because re-ordering tax and discount math after the fact is how corrections (CRN-001's family) are born.
  - 4. If the provider returns no tax computation for an address it cannot assess, the invoice says so in one stated line rather than showing a silent zero, because "0.00" and "not assessed" are different facts with different owners (TAX-002).
  - 5. A test issues with a provider-computed tax and asserts the three stored figures and the basis line.
  - 6. A test issues against an unassessable address and asserts the stated line, not a silent zero.
- **Data:** invoice tax fields `tax_rate, tax_base, tax_amount, tax_basis_note` (`new` columns, nullable, migration placeholder).
- **API and events:** the invoice issue path. Event `invoice.issued` carries the tax fields.
- **UI:** the tax block on the invoice screen and document.
- **Repo placement:** invoice generation beside BIL-001's family (`new`), the provider tax seam (`new`), tests (`new`).
- **Dependencies:** BIL-001, BCT-001, BCT-002, INR-002.
- **Acceptance:**
  - [ ] Provider-computed, stored, never re-derived.
  - [ ] Rate, base and amount shown with the basis line.
  - [ ] Unassessed is stated, not a silent zero.
- **Test plan:** a computed test; an unassessable test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tax fields exist on invoices.
- **Arabic and RTL:** The basis line and figures are translated and formatted per BIL-003.

### TAX-002 Exempt, zero-rated and unassessed invoices each say which they are, in words, with the evidence named

- **Parent / sub-features:** TAX-001. Children TAX-002.1 (the three states), TAX-002.2 (the evidence).
- **What it does:** An invoice with no tax charge states why: an accepted exemption (45's file), a zero rate for the jurisdiction, or no assessment; each state names its source.
- **Rules and edge cases:**
  - 1. An exempt invoice names the exemption record it rests on, per 45's file, because exemption is a claim with paperwork and the invoice is where the claim meets the money.
  - 2. A zero-rated invoice says the rate is zero for the stated jurisdiction, not "no tax", because zero-rated is a tax fact with a rate, and the difference matters to the customer's own filing.
  - 3. An unassessed invoice says the provider could not assess and what the customer can do (complete the billing address, per BCT-001's family), because a stuck state with no way out is a support ticket by design.
  - 4. None of these states is editable on the invoice: the fix is upstream (status, address) and a correction document if the invoice already issued, per CRN-001's family, because editing the tax line on paper is forging a tax document.
  - 5. A test issues each state and asserts its wording and named source.
  - 6. A test attempts a direct edit of the tax state and asserts no such path exists.
- **Data:** the tax basis note (TAX-001) carries the state; the exemption reference joins 45's table.
- **API and events:** covered by TAX-001's event.
- **UI:** the tax block's state wording.
- **Repo placement:** invoice generation beside BIL-001's family (`new`), tests (`new`).
- **Dependencies:** TAX-001, BCT-001, CRN-001, INR-002.
- **Acceptance:**
  - [ ] Three stated states, each with its source.
  - [ ] No direct edit path.
  - [ ] Unassessed names the way out.
- **Test plan:** a states test; a no-edit-path test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tax state wording exists.
- **Arabic and RTL:** The state wordings are translated.

### TAX-003 A changed address or status affects future invoices only, and the seam between old and new is a correction's job

- **Parent / sub-features:** TAX-001. Children TAX-003.1 (the boundary), TAX-003.2 (wrong-past handling).
- **What it does:** Updating the billing address or tax status changes what future invoices compute; an already-issued invoice keeps its figures, and any fix rides 20's correction documents.
- **Rules and edge cases:**
  - 1. The change boundary is the issue time, per INR-002's byte-identical rule, because a tax figure that changes after issuance is a different invoice wearing the same number.
  - 2. The settings screen says the new address or status applies from the next invoice, because the owner fixing their details deserves to know when the fix takes effect.
  - 3. A wrong past invoice is corrected by a correction document (CRN-001's family) that states the old and new tax figures, never by editing, because tax history is the one history tax authorities explicitly ask about.
  - 4. The audit view (PRM-040) records address and status changes with actor and time, per BCT-001's and 45's existing discipline, because the question "why did the tax rate change in March" deserves a one-row answer.
  - 5. A test changes the address mid-period and asserts old and new invoices differ and each keeps its figures.
  - 6. A test corrects a past invoice and asserts the correction carries both tax figures.
- **Data:** no new fields beyond TAX-001 and 20's correction rows.
- **API and events:** the settings write path and 20's correction path.
- **UI:** the settings note and the correction view.
- **Repo placement:** the billing settings screen (`new`), beside 20's file for the correction shape, tests (`new`).
- **Dependencies:** TAX-001, CRN-001, INR-002, PRM-040, BCT-001.
- **Acceptance:**
  - [ ] Future-only effect.
  - [ ] Corrections, never edits, for the past.
  - [ ] Changes audited.
- **Test plan:** a boundary test; a correction test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tax change handling exists.
- **Arabic and RTL:** The settings note and correction figures are translated and formatted per BIL-003.
