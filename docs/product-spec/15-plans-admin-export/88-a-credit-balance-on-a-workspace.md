# 15.88 A credit balance on a workspace

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns money held on account: where credit comes from, how it applies, and how the owner sees it. Credit grants are SUP-001's family; credit notes are CRN-001's family; invoice settlement is INR-001's family.

Read in the tree before writing:

- SUP-001 grants credit as a support act and CRN-001 issues credit notes against invoices. Neither defines a balance: this file owns the running total and its rules. No new payment provider behavior is introduced; balance application rides the existing invoice settlement path.

### ACB-001 Credit from grants and credit notes collects into one stated balance per workspace

- **Parent / sub-features:** root of 15.88. Children ACB-002 (application at settlement), ACB-003 (the owner's view).
- **What it does:** Every credit grant (SUP-001's family) and credit note (CRN-001's family) increases one per-workspace balance in the billing currency; the balance is a ledger, never a cached number.
- **Rules and edge cases:**
  - 1. The balance derives from an append-only ledger of credit movements with reason and reference, per the append-only money discipline, because a balance field you can decrement wrong is a balance you cannot explain.
  - 2. One balance per workspace in the workspace's billing currency; a credit note in another currency is refused at issue with the reason, per the currency family's rules, because a multi-currency balance is an exchange-rate product we do not have.
  - 3. Every ledger entry names its source (grant id or credit-note id), because a balance whose parts cannot be traced is a number, not a record.
  - 4. The balance never goes negative: application clamps at zero and the remainder stays owed on the invoice, because a negative balance is a liability account, not a credit.
  - 5. A test grants, notes and asserts the ledger sum equals the shown balance with full references.
- **Data:** `credit_ledger` (`new` table: workspace, amount, source_kind, source_id, reason, timestamps; migration placeholder 067).
- **API and events:** internal credit-posting path. Event `billing.credit_posted` with the source.
- **UI:** the balance line on the billing overview.
- **Repo placement:** core billing (`new`), tests (`new`).
- **Dependencies:** SUP-001, CRN-001, BCT-001.
- **Acceptance:**
  - [ ] Append-only ledger, derived balance.
  - [ ] One currency, refused otherwise.
  - [ ] Never negative.
- **Test plan:** a ledger-sum test; a currency test.
- **Sources:** our design.
- **Baseline:** `[ ]` no credit balance exists; grants and credit notes do not define one.
- **Arabic and RTL:** The balance line is translated; figures follow BIL-003.

### ACB-002 Open credit applies automatically at settlement, oldest first, and the invoice says what was consumed

- **Parent / sub-features:** ACB-001. Children ACB-002.1 (the application rule), ACB-002.2 (the invoice display).
- **What it does:** When an invoice settles (INR-001's family), available credit applies to it automatically up to the full amount; the invoice lines show the credit consumed.
- **Rules and edge cases:**
  - 1. Application is automatic at settlement, never an owner chore, because store credit the customer must remember to spend is a breakage scheme, not a courtesy.
  - 2. Credit consumes oldest-entry-first, because oldest-first is the order an auditor expects and the order that prevents a forgotten grant from sitting unspent for years.
  - 3. An invoice fully covered by credit settles as paid with zero charged, and the document shows the credit line plainly, per the document's honesty rules (BIL-003's family), because a zero invoice that hides why it is zero reads as an error to the bookkeeper.
  - 4. Partial coverage leaves the remainder to the normal settlement path, with both parts visible, because an invoice half-paid by credit that looks fully unpaid is double-charging with extra steps.
  - 5. Credit never applies to one-off charges retroactively after settlement, because settled is settled and rewriting settled invoices is the numbering family's forbidden act.
  - 6. A test settles invoices against full and partial credit and asserts the documents and the ledger.
- **Data:** ledger entries link to the consuming invoice id.
- **API and events:** the settlement path. Event `billing.credit_applied` with invoice and amount.
- **UI:** the credit line on the invoice document and the payment screen.
- **Repo placement:** the settlement path beside INR-001's family (`new`), tests (`new`).
- **Dependencies:** ACB-001, INR-001, BIL-003.
- **Acceptance:**
  - [ ] Automatic, oldest-first.
  - [ ] Zero-invoice stated plainly.
  - [ ] No retroactive application.
- **Test plan:** a full and partial settlement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no automatic application exists.
- **Arabic and RTL:** The credit line is translated.

### ACB-003 The owner sees the balance and its history plainly, and expiring credit is warned about before it goes

- **Parent / sub-features:** ACB-001. Children ACB-003.1 (the view), ACB-003.2 (expiry).
- **What it does:** The billing overview shows the current balance with a movement history; grants with an expiry date (SUP-003's family) warn before they lapse.
- **Rules and edge cases:**
  - 1. The history lists every movement with its source and reason, most recent first, per the plain-history discipline, because a balance with no history is a number the owner must take on faith.
  - 2. Expiry dates come from the grant (SUP-003's family); the balance view separates "available" from "expiring soon" within a stated window, because a balance that silently shrinks is a balance that manufactures a support ticket.
  - 3. One warning mail per expiring grant, sent a stated number of days ahead, per the mail discipline (MLG-001's family), because weekly reminders about money are dunning in a trench coat.
  - 4. Expired credit writes a ledger entry reversing it with the reason `expired`, because disappearance without a line is the audit gap the ledger exists to prevent.
  - 5. A test expires a grant and asserts the reversal entry and the single warning.
- **Data:** the ledger rows carry `expires_at` where the source grants one.
- **API and events:** the balance read path. Event `billing.credit_expired`.
- **UI:** the balance line, the history, the expiring-soon marker.
- **Repo placement:** the billing overview and the ledger (`new`), tests (`new`).
- **Dependencies:** ACB-001, SUP-003, MLG-001.
- **Acceptance:**
  - [ ] Full movement history.
  - [ ] Expiring separated and warned once.
  - [ ] Expiry is a ledger entry.
- **Test plan:** an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no balance view or expiry handling exists.
- **Arabic and RTL:** The view and the mail are translated.
