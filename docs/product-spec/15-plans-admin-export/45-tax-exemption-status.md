# 15.45 Tax exemption status

**Status:** reachable - `packages/core/src/billing/tax-exemption.ts` exists and the import graph reaches it; `packages/db/tests/tax-exemption-claims.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the organization that does not owe the tax on the invoice: recording an exemption, proving it, and what the invoice does about it. Tax details on invoices are `16-billing-contact-and-tax-details.md` (BCT-002); invoice content is BIL-001; corrections are `20-invoice-corrections.md`. No price or rate is ever written here (PLN-005's rule).

Read in the tree before writing:

- BCT-002 owns what tax details an invoice carries; this file owns the exemption claim that changes whether tax applies, and the two meet only at the invoice's tax line.
- The billing provider computes tax; the app records the exemption status and passes it through, and TXE-001 states that boundary.
- The claim table exists: `tax_exemption_claims`, migration 618 (TXE-001). The owner files and reads claims at `/api/billing/tax-exemption`; the outcome is stored by `recordTaxExemptionOutcome`, which no owner request can reach. No billing-provider or manual-review path calls it yet, so no claim can become verified in the running app. TXE-002 and TXE-003 rows are still `[ ]`.

### TXE-001 The owner records an exemption claim with its evidence, and the invoice follows the verified state

- **Parent / sub-features:** root of 15.45. Children TXE-002 (the states), TXE-003 (the record and the corrections).
- **What it does:** The billing screen accepts a tax-exemption claim with its supporting document reference; the claim has stated states, and only a verified claim changes what the invoice charges.
- **Rules and edge cases:**
  - 1. The claim is the exemption kind, the issuing authority's identifier, and the evidence reference the owner supplies; the screen says the claim applies only after verification, because a self-declared exemption is a wish, not a status.
  - 2. Verification is the billing provider's or the stated manual path, and the app stores the outcome, never the verdict's reasoning, because the app is the record, not the tax authority.
  - 3. While a claim is pending, invoices charge tax as usual and say so on the claim's screen, because hope is not a tax position.
  - 4. A verified claim applies from the next invoice, never retroactively; past invoices change only through the correction path (20's file), stated on the screen.
  - 5. The invoice's tax line names the exemption when one applies, per BCT-002's own detail rules, so the document explains itself to the organization's accountant.
  - 6. A test files a claim and asserts the pending state with taxed invoices continuing.
  - 7. A test verifies and asserts the next invoice's tax line names the exemption.
  - 8. A test asserts no retroactive change outside the correction path.
- **Data:** `tax_exemption_claims(id, workspace_id, kind, authority_id, evidence_ref, state, verified_at, created_at)` (migration 618, landed).
- **API and events:** `POST /api/billing/tax-exemption` and `GET` (landed; the workspace comes from the caller's seat like the other billing routes, not the path). Events `tax_exemption.verified`, `tax_exemption.rejected`.
- **UI:** the claim form and its state on the billing screen.
- **Repo placement:** core `packages/core/src/billing/tax-exemption.ts` (`new`), tests (`new`).
- **Dependencies:** BCT-002, BIL-001, PLN-120.
- **Acceptance:**
  - [ ] Claims carry kind, identifier and evidence reference.
  - [ ] Verification is external; the app stores outcomes.
  - [ ] Pending means taxed, stated.
  - [ ] Verified applies from the next invoice only.
  - [ ] The tax line names the exemption.
- **Test plan:** a pending test; a verified test; a no-retroactive test.
- **Sources:** our design.
- **Baseline:** `[ ]` no exemption claim exists.
- **Arabic and RTL:** The claim screen is translated; identifiers keep their script.

### TXE-002 The states are claimed, verified, rejected and expired, and each one is visible

- **Parent / sub-features:** TXE-001. Children TXE-002.1 (the state machine), TXE-002.2 (expiry).
- **What it does:** A claim moves through four stated states, each visible on the billing screen with its date, so the exemption's standing is never a support question.
- **Rules and edge cases:**
  - 1. The states are claimed (pending), verified, rejected and expired, each with its date, shown where the claim lives, because a tax status that hides is a tax status that surprises.
  - 2. A rejection carries the stated reason class (evidence insufficient, identifier invalid, not applicable) in plain words, and a new claim can be filed, because "no" without a why is a dead end.
  - 3. A verified claim that carries an expiry (some authorities issue them with one) shows its expiry date from the start, and a stated reminder fires before it, because an exemption that lapses silently becomes a tax bill with no warning.
  - 4. An expired claim stops applying from the invoice after its expiry, and the screen says so with the date, because the boundary is the authority's, not ours.
  - 5. Every state change writes an audit row (PRM-040), because tax status is exactly the kind of fact an auditor asks about later.
  - 6. A test walks all four states and asserts the screen and the audit rows.
  - 7. A test expires a claim and asserts the reminder and the post-expiry invoices.
- **Data:** the claim rows (TXE-001).
- **API and events:** part of TXE-001's routes. Events `tax_exemption.expired`.
- **UI:** the state display and the expiry reminder.
- **Repo placement:** core `packages/core/src/billing/tax-exemption.ts` (`new`), tests (`new`).
- **Dependencies:** TXE-001, PRM-040.
- **Acceptance:**
  - [ ] Four states with dates, visible.
  - [ ] Rejections carry a plain reason class.
  - [ ] Expiry is shown from the start with a reminder.
  - [ ] Expiry applies from the next invoice, stated.
  - [ ] Every change is audited.
- **Test plan:** a state-walk test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no exemption states exist.
- **Arabic and RTL:** The states are translated; dates use the locale's format.

### TXE-003 Wrong exemptions are fixed by corrections, and the record keeps both stories

- **Parent / sub-features:** TXE-001. Children TXE-003.1 (the correction path), TXE-003.2 (the audit trail).
- **What it does:** When an invoice's tax was wrong because of a claim's timing or a rejected claim that had applied, the fix is a correction document under `20-invoice-corrections.md`; the claim record and the correction cross-reference each other.
- **Rules and edge cases:**
  - 1. A wrong-taxed or wrongly-untaxed invoice is corrected only through the correction path (20's file), which issues its document with the provider's references; this file adds nothing to that machinery, only the link from the claim.
  - 2. The claim's screen lists the corrections that reference it, and the correction names the claim where one caused it, so the two records answer for each other.
  - 3. A claim found to have been wrongly verified is set to a stated revoked state with the reason and date, and future invoices tax as usual from that point, because the record must show both that it applied and that it stopped.
  - 4. Revocation triggers no automatic recalculation of past invoices; those go through corrections, per the rule that history is amended by documents, not by edits.
  - 5. The whole trail, claim, states, corrections, is part of the billing record kept under the billing retention rules (RET-001's family).
  - 6. A test revokes a verified claim and asserts the revoked state, the reason and the forward-only tax change.
  - 7. A test follows the cross-references between claim and correction both ways.
- **Data:** the claim rows (TXE-001).
- **API and events:** part of TXE-001's routes. Events `tax_exemption.revoked`.
- **UI:** the claim screen's corrections list.
- **Repo placement:** core `packages/core/src/billing/tax-exemption.ts` (`new`), tests (`new`).
- **Dependencies:** TXE-001, TXE-002, PRM-040, RET-001.
- **Acceptance:**
  - [ ] Corrections run through 20's file only.
  - [ ] Claim and correction cross-reference.
  - [ ] Revocation is stated, reasoned and dated.
  - [ ] Past invoices change by document, never by edit.
  - [ ] The trail is kept under billing retention.
- **Test plan:** a revocation test; a cross-reference test.
- **Sources:** our design.
- **Baseline:** `[ ]` no exemption record exists.
- **Arabic and RTL:** The record is translated; references keep their original form.
