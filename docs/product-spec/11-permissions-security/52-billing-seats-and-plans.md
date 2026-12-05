# 11.52 Billing, seats, and what a plan changes

A plan is a permission boundary in disguise. These entries keep a billing change from silently changing what people can do.

### PRM-560 Who can see and change billing

- **Parent / sub-features:** children PRM-561 (seats), PRM-562 (downgrade), PRM-563 (records), PRM-569 (limits)
- **What it does:** Billing is a permission of its own, and seeing an invoice is separate from changing a plan.
- **Rules and edge cases:**
  - 1. Two permissions exist: `view_billing` and `manage_billing`, and the owner role holds both by default.
  - 2. A person with view billing sees invoices, the current plan, and the seat count, and no payment method details.
  - 3. A person with manage billing changes the plan, the payment method, and the billing address.
  - 4. Payment method details are shown masked, with the last four digits and the expiry month, to manage billing holders only.
  - 5. A machine identity cannot hold either permission, because a job cannot consent to a charge.
  - 6. Every billing change writes an audit row with the person and the amounts, and the row is readable by view billing holders.
  - 7. A person who loses manage billing keeps their other workspace permissions, and the plan does not change.
- **Data:** the two permission ids and a masked payment method record.
- **API and events:** billing read and write endpoints behind the two permissions.
- **UI:** The billing page with the two visibility levels.
- **Repo placement:** `packages/core/src/permissions/billing.ts` (new).
- **Dependencies:** PRM-050, PRM-441, PRM-563.
- **Acceptance:**
  - [ ] Both permission ids exist.
  - [ ] View billing shows no payment details.
  - [ ] Manage billing covers the three changes.
  - [ ] Payment details are masked.
  - [ ] A machine identity is refused both.
  - [ ] Every change writes a row with amounts.
  - [ ] Losing manage billing changes nothing else.
- **Test plan:** a permission matrix test, a masking test.
- **Sources:** our design.
- **Baseline:** `[ ]` no billing permissions exist in `packages/core/src/permissions/index.ts`.
- **Arabic and RTL:** Amounts use the workspace currency and the reader's locale, with the currency code kept in Latin characters.

### PRM-561 Seats and what happens at the cap

- **Parent / sub-features:** parent PRM-560
- **What it does:** A seat cap blocks new members without touching existing ones, and the message says what to do about it.
- **Rules and edge cases:**
  - 1. The plan states a seat count, and a workspace at the cap cannot invite another member.
  - 2. The invite form shows the cap and the current count before the person fills in an address.
  - 3. A guest does not count as a seat unless the plan says it does, and the plan states which.
  - 4. A machine identity does not count as a seat.
  - 5. Removing a member frees a seat at once, and the count updates without a page reload.
  - 6. A person already invited but not joined does not hold a seat until they accept, so a pending invitation is not counted.
  - 7. A workspace over the cap, because the plan was lowered, keeps every member and blocks new invitations until it is under again.
- **Data:** a seat count on the plan and a computed current count.
- **API and events:** the invite endpoint refuses at the cap with a code.
- **UI:** The invite form with the count and the cap.
- **Repo placement:** `packages/core/src/permissions/seats.ts` (new).
- **Dependencies:** PRM-560, PRM-110, PRM-441.
- **Acceptance:**
  - [ ] The cap blocks invitations.
  - [ ] The count and cap show before the address field.
  - [ ] The guest rule is stated by the plan.
  - [ ] Machine identities are not counted.
  - [ ] Removal frees a seat immediately.
  - [ ] Pending invitations do not count.
  - [ ] An over cap workspace keeps its members.
- **Test plan:** a seat counting test per case, a cap refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no seats module exists.
- **Arabic and RTL:** The count and cap use Arabic digits with the word for seats.

### PRM-562 What a downgrade changes

- **Parent / sub-features:** parent PRM-560
- **What it does:** A downgrade lists the features that will stop working before it happens, and nothing is deleted on the way down.
- **Rules and edge cases:**
  - 1. The downgrade preview names each feature that will stop, with a count of what it affects, such as the number of items above the new storage cap.
  - 2. Nothing is deleted at a downgrade; features become read only or unavailable, and content stays.
  - 3. A feature that becomes unavailable keeps its data readable, so a person can still open what they made.
  - 4. The workspace gets 30 days at the higher tier after a downgrade request, so the preview can be acted on.
  - 5. A downgrade that would put the workspace over its seat cap keeps the members and blocks new invitations, per the seat rule.
  - 6. The preview requires a confirmation that lists the features, not a single checkbox that says I understand.
  - 7. A person with manage billing sees the same preview an owner sees, because the consequence is the same.
- **Data:** a downgrade request record with the previewed feature list.
- **API and events:** the downgrade endpoint returning a preview then a scheduled change.
- **UI:** The preview with the feature list and the 30 day window.
- **Repo placement:** `packages/core/src/permissions/plan-change.ts` (new).
- **Dependencies:** PRM-560, PRM-561, PRM-563.
- **Acceptance:**
  - [ ] The preview names features and counts.
  - [ ] Nothing is deleted.
  - [ ] Unavailable features stay readable.
  - [ ] The 30 day window exists.
  - [ ] The seat rule applies on downgrade.
  - [ ] The confirmation lists the features.
  - [ ] Both roles see the same preview.
- **Test plan:** a preview fixture test per feature, a window test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The feature list is Arabic with the counts in Arabic digits.

### PRM-563 Billing in the audit log

- **Parent / sub-features:** parent PRM-560; children PRM-100
- **What it does:** Billing changes are recorded with amounts and people, and the rows are visible to the right roles only.
- **Rules and edge cases:**
  - 1. Each row carries the kind of change, the old and new values, the person, and the time.
  - 2. Amounts are recorded in the currency's minor unit as an integer, so no rounding is introduced by the log.
  - 3. The rows are readable by view billing holders and by workspace owners, and not by other members.
  - 4. The export includes the rows for a view billing holder, and the amounts keep their currency code.
  - 5. Retention is 400 days, longer than most billing cycles, so a year over year question can be answered.
  - 6. The rows never contain payment method numbers, only the masked last four.
  - 7. A failed payment attempt is recorded as a row with the code and no card details, so a person can see the history.
- **Data:** billing rows in the audit table with an amount in minor units and a currency code.
- **API and events:** the audit filter for billing kinds.
- **UI:** The billing history view.
- **Repo placement:** `packages/core/src/permissions/audit.ts` (new).
- **Dependencies:** PRM-100, PRM-560, PRM-562.
- **Acceptance:**
  - [ ] All four fields are on the row.
  - [ ] Amounts are integers in minor units.
  - [ ] Only two roles can read them.
  - [ ] The export keeps currency codes.
  - [ ] Retention is 400 days.
  - [ ] Only masked digits appear.
  - [ ] Failed payments are recorded with a code.
- **Test plan:** a row shape test, a rounding test, an access test per role.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no billing kinds.
- **Arabic and RTL:** Amounts render in the reader's locale and the currency code stays Latin.

### PRM-564 A plan feature that gates a permission

- **Parent / sub-features:** parent PRM-560
- **What it does:** A plan can gate a feature but never removes a permission silently, and a gated feature says which plan has it.
- **Rules and edge cases:**
  - 1. A gated feature shows in the UI as unavailable with the plan that includes it, rather than hidden, so a person knows it exists.
  - 2. The permission behind a gated feature is still held; it simply has no effect while the plan lacks the feature.
  - 3. An API call to a gated feature returns a code that names the feature and the plan, and not a generic forbidden.
  - 4. A plan upgrade makes the feature available without any permission change, and the person sees it on the next load.
  - 5. A plan downgrade leaves the permission in place and the feature unavailable, so a later upgrade restores it without an admin step.
  - 6. The gate is checked in one function, so a new route cannot forget it.
  - 7. The gate never affects reading existing content, only creating new content with the feature.
- **Data:** a features list per plan and a gate function.
- **API and events:** a refusal code naming feature and plan.
- **UI:** The unavailable state with the plan name.
- **Repo placement:** `packages/core/src/permissions/plan-gate.ts` (new).
- **Dependencies:** PRM-560, PRM-562, PRM-125.
- **Acceptance:**
  - [ ] Gated features are shown, not hidden.
  - [ ] The permission stays held.
  - [ ] The refusal code names feature and plan.
  - [ ] Upgrade needs no permission change.
  - [ ] Downgrade keeps the permission.
  - [ ] One gate function is used.
  - [ ] Reading existing content is unaffected.
- **Test plan:** a gate test per feature, an upgrade test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The plan name is shown as stored and the refusal is one Arabic sentence.

### PRM-565 A payment failure and access

- **Parent / sub-features:** parent PRM-560
- **What it does:** A failed payment never locks people out of their content on the first day, and the sequence is stated.
- **Rules and edge cases:**
  - 1. A failed payment starts a 14 day grace period during which the workspace works as before.
  - 2. During grace, owners and manage billing holders see a banner with the retry action, and other members see nothing.
  - 3. After grace, the workspace becomes read only, and nothing is deleted.
  - 4. Read only means no new items, no new members, and no shares, and reading, exporting, and leaving still work.
  - 5. A payment success at any point restores the full state within a minute, with no admin step.
  - 6. The notice to owners names the amount, the date, and the retry action, and it is sent at day 1, day 7, and day 13.
  - 7. A workspace read only for 90 days is archived, and the archive rules apply, with a notice 7 days before.
- **Data:** a grace end time and a read only state on the workspace.
- **API and events:** the payment state and the notices.
- **UI:** The owner banner and the read only state for members.
- **Repo placement:** `packages/core/src/permissions/payment-state.ts` (new).
- **Dependencies:** PRM-560, PRM-190, PRM-518.
- **Acceptance:**
  - [ ] The 14 day grace exists.
  - [ ] The banner is owner and billing only.
  - [ ] Read only deletes nothing.
  - [ ] The read only definition is enforced.
  - [ ] Success restores within a minute.
  - [ ] Notices go at days 1, 7, and 13.
  - [ ] The 90 day archive with a 7 day notice exists.
- **Test plan:** a state test per day with a fake clock, a read only action test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice names the amount and date with the currency code in Latin characters.

### PRM-566 Billing on a workspace that changes owner

- **Parent / sub-features:** parent PRM-560; children PRM-130
- **What it does:** A transfer of ownership also moves the billing permissions, and the old owner loses them at the transfer.
- **Rules and edge cases:**
  - 1. The transfer moves view billing and manage billing to the new owner and removes them from the old one.
  - 2. The payment method stays attached to the workspace, not to the person, and the new owner sees it masked.
  - 3. The old owner can keep view billing if the new owner grants it, and cannot keep manage billing.
  - 4. The transfer notice names the plan, the next charge date, and the amount, so the new owner is not surprised.
  - 5. A transfer cannot proceed while a payment is failing, and the message names the outstanding amount.
  - 6. The transfer writes one audit row with both people and the plan details.
  - 7. An annual plan's remaining period carries to the new owner, and the notice states the end date.
- **Data:** the plan and next charge date read at transfer time.
- **API and events:** the transfer endpoint and the notice.
- **UI:** The transfer confirmation with the plan and charge details.
- **Repo placement:** `packages/core/src/permissions/ownership-transfer.ts` (new).
- **Dependencies:** PRM-130, PRM-560, PRM-563.
- **Acceptance:**
  - [ ] Both permissions move and are removed from the old owner.
  - [ ] The payment method stays with the workspace.
  - [ ] View billing can be granted back and manage cannot.
  - [ ] The notice names plan, date, and amount.
  - [ ] A failing payment blocks the transfer with the amount.
  - [ ] One audit row records both people.
  - [ ] The annual end date is stated.
- **Test plan:** a transfer fixture test, a failing payment block test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ownership transfer module exists.
- **Arabic and RTL:** The charge date renders in the reader's timezone and the currency code stays Latin.

### PRM-567 Invoices and what they contain

- **Parent / sub-features:** parent PRM-560
- **What it does:** An invoice names the workspace and the period and never lists the people or the content.
- **Rules and edge cases:**
  - 1. An invoice names the workspace, the billing address, the period, the seat count, and the amount.
  - 2. It never lists member names, item counts, or feature usage beyond the seat count.
  - 3. The invoice is available to view billing holders as a download, and it is not attached to an email by default.
  - 4. A person can request a copy by email, and the copy is a link that needs a sign in rather than an attachment.
  - 5. The invoice number is stable and never reused, so two invoices cannot share a number after a correction.
  - 6. A corrected invoice keeps the original number with a correction suffix and a note, and the original stays available.
  - 7. Invoices are kept for the operator's required period, stated as at least 7 years, and the workspace can download them until the workspace is purged.
- **Data:** invoices with a stable number and a correction link.
- **API and events:** invoice download and request.
- **UI:** The invoice list with the download action.
- **Repo placement:** `packages/core/src/permissions/invoices.ts` (new).
- **Dependencies:** PRM-560, PRM-563, PRM-510.
- **Acceptance:**
  - [ ] The five fields are on the invoice.
  - [ ] No people or content are listed.
  - [ ] Downloads are for view billing holders.
  - [ ] Email copies are links, not attachments.
  - [ ] Numbers are stable and never reused.
  - [ ] Corrections keep the original.
  - [ ] The 7 year retention is stated.
- **Test plan:** an invoice content test, a correction numbering test.
- **Sources:** our design.
- **Baseline:** `[ ]` no invoice module exists.
- **Arabic and RTL:** The invoice renders right to left with amounts in the reader's locale.

### PRM-568 Trial and what happens when it ends

- **Parent / sub-features:** parent PRM-560
- **What it does:** A trial ends on a stated date with a stated consequence, and it never charges a card without an explicit action.
- **Rules and edge cases:**
  - 1. The trial's end date is shown in the workspace from the first day, not only in an email.
  - 2. The trial never converts to a paid plan automatically, and a person must choose a plan and a payment method.
  - 3. At the end, the workspace becomes read only per the payment state rules, and nothing is deleted.
  - 4. The notices go at day 1, 3 days before the end, and on the end date, to owners and manage billing holders.
  - 5. A trial can be extended once by an owner, by 14 days, and the extension is recorded.
  - 6. The trial's seat cap and feature set are the plan being trialled, and the workspace sees which plan that is.
  - 7. A person who chooses a plan during the trial keeps the trial's data and the plan starts at the choice, with no gap.
- **Data:** a trial end date and an extension record.
- **API and events:** the trial state and the notices.
- **UI:** The trial banner with the end date and the plan name.
- **Repo placement:** `packages/core/src/permissions/trial.ts` (new).
- **Dependencies:** PRM-560, PRM-565, PRM-561.
- **Acceptance:**
  - [ ] The end date is shown from day one.
  - [ ] No automatic conversion.
  - [ ] Read only at the end, nothing deleted.
  - [ ] Three notices to the two roles.
  - [ ] One 14 day extension, recorded.
  - [ ] The trialled plan is named.
  - [ ] Choosing a plan has no gap.
- **Test plan:** a fake clock trial test, an extension test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The end date renders in the reader's timezone with the date written out.

### PRM-569 What billing changes cannot do

- **Parent / sub-features:** parent PRM-560
- **What it does:** The limits are stated, because a plan change looks like it can only affect money.
- **Rules and edge cases:**
  - 1. A downgrade cannot delete content, and a person who expected deletion will be surprised in the other direction.
  - 2. A plan change cannot grant a permission a person did not have, and an upgrade only makes a held permission effective.
  - 3. A payment failure cannot remove access on the first day, and the grace rules govern the sequence.
  - 4. Billing cannot be managed by a machine identity or by an API key without a person's session.
  - 5. A workspace cannot hide the plan or the seat count from its members, because a person should know what they are using.
  - 6. The product cannot refund outside its stated policy, and the policy is linked rather than paraphrased.
  - 7. Nothing here weakens a permission check, and a conflict between a plan feature and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text on the billing help.
- **Repo placement:** `packages/core/src/permissions/billing.ts` (new).
- **Dependencies:** PRM-560, PRM-562, PRM-565.
- **Acceptance:**
  - [ ] The no deletion rule is stated.
  - [ ] The no new permission rule is stated.
  - [ ] The grace rule is stated.
  - [ ] The machine and API key rule is stated.
  - [ ] The plan visibility rule is stated.
  - [ ] The refund policy is linked.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a billing page render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
