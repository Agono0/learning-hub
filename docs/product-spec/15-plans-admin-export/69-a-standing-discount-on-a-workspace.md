# 15.69 A standing discount on a workspace

Header: repo read at branch head `eb818542` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the discount a team member attaches to one workspace directly - the nonprofit rate, the grandfathered price - with no code and no expiry unless one is stated. Customer-redeemed codes are 67's file (PCM-001's family); support grants of days are SUP-003's family; invoices are BIL-001's family; the audit view is PRM-040.

Read in the tree before writing:

- PCM-001's code is self-service and term-limited; the standing discount is the opposite shape: team-applied, indefinite by default, and exactly the thing that gets forgotten, so its rules are about visibility and review.
- SUP-003's catalog grants days of entitlement, never a price change; a discount changes money, so it lives here, not in the support catalog.

### DSC-001 A team member can attach a stated discount to a workspace, with a reason and an optional end date, and the act is audited

- **Parent / sub-features:** root of 15.69. Children DSC-002 (how it bills), DSC-003 (reviewing and ending it).
- **What it does:** A named team member attaches a percent or fixed-amount discount to a workspace's subscription, stating why and optionally when it ends; the workspace's owner sees it on their billing screen.
- **Rules and edge cases:**
  - 1. The discount states its kind (percent or fixed amount), its value, a written reason, and an optional end date, because "special pricing" with no recorded reason is a favor nobody can defend at renewal time.
  - 2. The act is team-only and writes the audit view (PRM-040) with actor, time and terms, because a discount is revenue given away and the giver must be on the record, per the same discipline as PCM-003's issuance.
  - 3. The owner sees the discount on their billing screen with its reason and end date, because a hidden discount breeds distrust when it ends, and a visible one is simply honest pricing.
  - 4. One standing discount per workspace at a time: attaching a second replaces the first with both on the record, per PCM-001's no-stacking rule, because two discounts stacking silently is a pricing bug dressed as generosity.
  - 5. A discount never changes the entitlement set, per ENT-002's rule and PCM-001 rule 5, because price and features are separate axes and crossing them quietly corrupts both.
  - 6. A test attaches a discount and asserts the audit row, the owner's screen and the terms.
  - 7. A test attaches a second and asserts replacement with both recorded.
  - 8. A test asserts no entitlement change.
- **Data:** `workspace_discounts(id, workspace_id, kind, value, reason, ends_at, created_by, created_at, ended_at, ended_by)` (`new` table, migration number placeholder).
- **API and events:** the admin write path. Events `discount.attached`, `discount.replaced`.
- **UI:** the team's workspace billing panel and the owner's billing screen section.
- **Repo placement:** core `packages/core/src/billing/discounts.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-002, BIL-001, PCM-001, PRM-040.
- **Acceptance:**
  - [ ] Kind, value, reason and optional end required-shaped.
  - [ ] Team-only, audited.
  - [ ] Visible to the owner.
  - [ ] No stacking, no entitlement change.
- **Test plan:** an attach test; a replacement test; an entitlement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no standing discount exists.
- **Arabic and RTL:** The owner's section is translated with amounts per BIL-003; the reason is the team's words, shown as written.

### DSC-002 A standing discount shows on every invoice it touches, as stated figures, until its stated end

- **Parent / sub-features:** DSC-001. Children DSC-002.1 (the invoice shape), DSC-002.2 (the end).
- **What it does:** While the discount runs, every invoice shows the gross, the discount and the net with the reason named; when the end date passes, billing returns to the plan's price with the change stated in advance.
- **Rules and edge cases:**
  - 1. The three-figure shape (gross, discount, net) is the same as PCM-002's discounted invoice, because the customer's question - what would this cost, what did I save, what do I pay - is the same whatever the discount's origin.
  - 2. The discount's reason appears on the invoice line, because "nonprofit rate" on the paper is what the customer's own auditors need, and a bare "-30%" starts a ticket.
  - 3. At the stated end date the discount simply stops applying; there is no auto-renewal of generosity and no warning needed to us, but the owner sees the upcoming full price one period ahead, per CNL-002's visible-end discipline.
  - 4. A discount with no end date runs until ended by hand (DSC-003), stated on the owner's screen as "no end date", because open-ended is a legitimate choice as long as nobody pretends otherwise.
  - 5. The ledger carries the discount as its own line kind, per CEX-001's event shape, so the books show the reduction as a fact, not a smaller charge.
  - 6. A test bills a discounted period and asserts the three figures and the reason.
  - 7. A test crosses the end date and asserts the full-price invoice and the advance panel.
- **Data:** invoice line fields for the discount (`new` columns, nullable, migration placeholder); the discount row (DSC-001).
- **API and events:** the billing read path. Event `discount.ended`.
- **UI:** the invoice lines and the owner's billing section with the upcoming price.
- **Repo placement:** core `packages/core/src/billing/discounts.ts` (`new`), invoice shaping beside BIL-001's family, tests (`new`).
- **Dependencies:** DSC-001, BIL-001, CNL-002, CEX-001, PCM-002.
- **Acceptance:**
  - [ ] Three figures plus reason on every invoice.
  - [ ] End date honored, full price previewed.
  - [ ] Open-ended stated plainly.
- **Test plan:** a billing test; an end-date test.
- **Sources:** our design.
- **Baseline:** `[ ]` no discounted invoicing for standing discounts exists.
- **Arabic and RTL:** The invoice lines and the panel are translated and formatted per BIL-003.

### DSC-003 Standing discounts are reviewed on a stated cadence and ended by hand with the owner told before the next invoice

- **Parent / sub-features:** DSC-001. Children DSC-003.1 (the review), DSC-003.2 (ending).
- **What it does:** The team's screen lists every running standing discount with its age; ending one takes effect on the next invoice, and the owner is notified before that invoice issues.
- **Rules and edge cases:**
  - 1. The review list shows every running discount with its workspace, terms, reason and age, sortable by age, because indefinite discounts are how pricing integrity dies, and a list nobody looks at is how they stay indefinite (`proposal`).
  - 2. Ending is team-only, audited with actor and reason, and takes effect from the next invoice, never mid-period, per CNL-001's period-edge discipline, because a price that changes inside a paid period is a refund conversation.
  - 3. The owner is notified of the ending through the billing contact's channel (BCT-003's family) before the first full-price invoice issues, per IDO-002's once-plainly discipline, because the first full-price invoice must never be the notification.
  - 4. The ended discount stays on the record with both its attach and end facts, per the append-only history discipline, because "was this workspace ever discounted, and why" is a real audit question.
  - 5. A test ends a discount and asserts the audit row, the notification and the next-invoice effect.
  - 6. A test asserts the record keeps both ends of the history.
- **Data:** the discount row's end fields (DSC-001).
- **API and events:** the admin write path. Events `discount.ended`, `discount.end_notified`.
- **UI:** the team's review list and the owner's notification.
- **Repo placement:** core `packages/core/src/billing/discounts.ts` (`new`), tests (`new`).
- **Dependencies:** DSC-001, DSC-002, BCT-003, IDO-002, PRM-040.
- **Acceptance:**
  - [ ] A review list with ages.
  - [ ] Period-edge ending, audited.
  - [ ] The owner is told before the invoice.
  - [ ] History keeps both ends.
- **Test plan:** an ending test; a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` no review or ending path exists.
- **Arabic and RTL:** The notification and the record words are translated.
