# 15.75 Sending invoices to an extra recipient

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the accountant's inbox: invoices copied to addresses beyond the billing contact. The billing contact is 16's file (BCT-001's family); delivery states are INR-001's family; the mail discipline is MLG-001's family.

Read in the tree before writing:

- BCT-003 guarantees the billing contact always gets the invoice; the extra recipient is a copy, never a replacement, and this file keeps that hierarchy.

### CPY-001 The owner can name extra addresses that receive a copy of every issued invoice

- **Parent / sub-features:** root of 15.75. Children CPY-002 (the copy's shape and states), CPY-003 (removing and changing recipients).
- **What it does:** The billing settings carry a short list of extra recipient addresses; every issued invoice goes to the billing contact and to each listed address.
- **Rules and edge cases:**
  - 1. The list is owner-only to edit, bounded to a stated small count, re-authenticated on change like other billing acts, because every address on it receives the workspace's money documents.
  - 2. An address is stored only after a confirmation mail to it is answered, per the domain-verification discipline's spirit, because an invoice stream to a mistyped address is a data leak that renews itself monthly.
  - 3. The copy always rides with the billing contact's send, never instead of it, per BCT-003's rule, because the contact is the accountable recipient and the accountant is a convenience.
  - 4. The list is visible on the billing settings screen to the owner with each address's confirmation state, because a recipient nobody remembers adding is a leak nobody checks.
  - 5. A test adds an address, confirms it, issues an invoice and asserts both sends.
  - 6. A test adds an unconfirmed address and asserts it receives nothing.
  - 7. A test edits as a non-owner and asserts the refusal.
- **Data:** `invoice_extra_recipients(id, workspace_id, address, confirmed_at, added_by, created_at)` (`new` table, migration placeholder).
- **API and events:** the billing settings write path. Events `invoice.recipient_added`, `invoice.recipient_confirmed`.
- **UI:** the recipients list on the billing settings screen.
- **Repo placement:** core `packages/core/src/billing/recipients.ts` (`new`), the confirmation mail path (MLG-001's family), tests (`new`).
- **Dependencies:** BCT-003, PRM-040.
- **Acceptance:**
  - [ ] Owner-only, bounded, re-authenticated.
  - [ ] Confirmed before receiving.
  - [ ] Never replaces the billing contact.
- **Test plan:** a full-flow test; an unconfirmed test; a permission test.
- **Sources:** our design.
- **Baseline:** `[ ]` no extra recipient mechanism exists.
- **Arabic and RTL:** The settings screen and the confirmation mail are translated.

### CPY-002 The copy is the same document with the same delivery states, and its failures never block the billing contact's copy

- **Parent / sub-features:** CPY-001. Children CPY-002.1 (the send), CPY-002.2 (failure isolation).
- **What it does:** Each extra recipient gets the identical document; every send carries INR-001's stated delivery states per recipient, and one recipient's failure is its own event.
- **Rules and edge cases:**
  - 1. The document bytes are identical for every recipient, per INR-002's rule, because "which invoice did your accountant get" must have the answer "this one."
  - 2. Delivery state is tracked per recipient, and the invoice screen shows each recipient with their state, per INR-001's discipline, because a bounced accountant copy that nobody noticed is a month-end surprise.
  - 3. A failing extra recipient never retries into the billing contact's send path and never re-issues the invoice, per 50's file, because a copy's failure is a mail problem, not a billing event.
  - 4. A recipient whose sends keep failing is flagged on the settings screen with the stated failure count, and keeps its place until removed, because silently dropping a recipient is a change nobody made.
  - 5. A test fails one recipient and asserts the contact's send and the per-recipient states.
  - 6. A test asserts repeated failures flag the address without removing it.
- **Data:** per-recipient delivery rows tied to the invoice (MLG-001's family's mail states).
- **API and events:** the mail path's events per recipient.
- **UI:** the per-recipient states on the invoice screen and the settings flag.
- **Repo placement:** core `packages/core/src/billing/recipients.ts` (`new`), tests (`new`).
- **Dependencies:** CPY-001, INR-001, INR-002, BCT-003.
- **Acceptance:**
  - [ ] Identical bytes per recipient.
  - [ ] Per-recipient states shown.
  - [ ] Failures isolated and flagged.
- **Test plan:** a failure-isolation test; a flag test.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-recipient delivery tracking exists.
- **Arabic and RTL:** The state words are translated per the mail discipline.

### CPY-003 Removing or replacing a recipient is immediate, audited, and changes nothing already sent

- **Parent / sub-features:** CPY-001. Children CPY-003.1 (removal), CPY-003.2 (the record).
- **What it does:** The owner removes an address in one act; future invoices stop going to it, and the record of who received what stays.
- **Rules and edge cases:**
  - 1. Removal takes effect on the next issue, never on sent mail, per the mail-is-history rule, because a sent invoice cannot be unsent and pretending otherwise is theater.
  - 2. The act writes the audit view (PRM-040) with actor and time, per CPY-001's act class.
  - 3. Past invoices keep their per-recipient delivery rows after removal, because "did my old accountant get the March invoice" must stay answerable after the address leaves the list.
  - 4. Replacing an address is remove plus add with its own confirmation, never an edit in place, because an editable address field silently reroutes documents with no confirmation trail.
  - 5. A test removes and asserts future exclusion and preserved history.
  - 6. A test replaces and asserts the confirmation requirement.
- **Data:** the recipients table (CPY-001); delivery rows persist.
- **API and events:** the settings write path. Event `invoice.recipient_removed`.
- **UI:** the remove action with its confirm.
- **Repo placement:** core `packages/core/src/billing/recipients.ts` (`new`), tests (`new`).
- **Dependencies:** CPY-001, CPY-002, PRM-040.
- **Acceptance:**
  - [ ] Immediate, audited, future-only.
  - [ ] History preserved.
  - [ ] Replacement is remove-plus-add.
- **Test plan:** a removal test; a replacement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no removal path exists.
- **Arabic and RTL:** The confirm and audit words are translated.
