# 15.93 A free trial of a paid plan

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the trial: how a workspace tries a paid plan, what happens when it ends, and the honesty rules around the clock. Subscribing is PDS-001's family (72); limits and metering are 02's and 03's families; the mail discipline is MLG-001's family.

Read in the tree before writing:

- 02 entitlements and 03 metering exist; nothing defines trying before buying. The trial's design is mostly about the end: what the workspace learns before it arrives and what stops working when it does.

### TRI-001 A workspace can start a stated-length trial of a paid plan once, with no card taken, and the end date visible from day one

- **Parent / sub-features:** root of 15.93. Children TRI-002 (the end), TRI-003 (the reminders and the honesty rules).
- **What it does:** The owner starts a trial from the plan screen; the workspace gets the plan's limits for a stated number of days; the end date shows on the plan screen from the first moment.
- **Rules and edge cases:**
  - 1. No payment method at trial start, stated on the plan screen, because a trial that takes a card "just in case" is a subscription with a countdown, and calling it a trial is how trust dies at scale.
  - 2. One trial per workspace, ever, recorded, because trial-hopping is a plan-pricing exploit, and the refusal states it plainly rather than pretending the button broke.
  - 3. The trial plan's limits apply in full, per the entitlements family's rules, because a crippled trial teaches the owner the wrong product.
  - 4. The end date and the exact post-trial state (back to the free plan's limits) are stated on the plan screen from day one, per the announce-before-enforce discipline, because a trial whose ending is a surprise is a trap wearing a gift's ribbon.
  - 5. A test starts a trial and asserts the limits, the recorded once-per-workspace fact and the visible end date.
- **Data:** `workspaces.trial` fields (`new`: plan, started_at, ends_at; migration placeholder 076).
- **API and events:** `trial_start` mutation. Event `plan.trial_started`.
- **UI:** the plan screen's trial state.
- **Repo placement:** the billing service (`new`), tests (`new`).
- **Dependencies:** PLN-001, PDS-001.
- **Acceptance:**
  - [ ] No card taken.
  - [ ] Once per workspace, plain refusal after.
  - [ ] End date visible from day one.
- **Test plan:** a start test; a second-trial test.
- **Sources:** our design.
- **Baseline:** `[ ]` no trial exists.
- **Arabic and RTL:** The plan screen is translated.

### TRI-002 When the trial ends the workspace returns to the free plan's limits under the ordinary downgrade rules, and nothing is deleted

- **Parent / sub-features:** TRI-001. Children TRI-002.1 (the transition), TRI-002.2 (the over-limit state).
- **What it does:** At the end instant the workspace's limits become the free plan's; over-limit state follows the downgrade family's rules (15's file): nothing deleted, creation over the limit refused with the upgrade path.
- **Rules and edge cases:**
  - 1. The end is a state change at the recorded instant, not a job that might run late, per the stated-deadline discipline, because a trial that ends "whenever the cron wakes" ends at a different time for every observer.
  - 2. Existing content survives whole, per the downgrade family's no-deletion rule, because punishing a non-converting trialler with data loss is a ransom note, not a business model.
  - 3. The post-trial plan screen states plainly what stopped working (the paid features) and what is untouched (the data), one short list, because the morning after a trial ends is the moment the owner most needs facts over feelings.
  - 4. Subscribing during or after the trial follows PDS-001's ordinary path with no penalty and no bonus, because the trial is a look at the product, not a negotiation.
  - 5. A test ends a trial over-limit and asserts the data, the refusals and the stated list.
- **Data:** the trial record's end state.
- **API and events:** the plan read path. Event `plan.trial_ended`.
- **UI:** the post-trial plan screen.
- **Repo placement:** the billing service (`new`), tests (`new`).
- **Dependencies:** TRI-001, ENT-001, PDS-001.
- **Acceptance:**
  - [ ] Instant state change.
  - [ ] Nothing deleted.
  - [ ] Plain what-stopped list.
- **Test plan:** an end-over-limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no trial-end behavior exists.
- **Arabic and RTL:** The list is translated.

### TRI-003 Two reminder mails, no more: one midway, one before the end, each stating the date and the no-surprise fact

- **Parent / sub-features:** TRI-001. Children TRI-003.1 (the cadence), TRI-003.2 (the content rules).
- **What it does:** The billing contact gets a midway note and a note a stated few days before the end; each names the end date and states that no charge happens without subscribing.
- **Rules and edge cases:**
  - 1. Two mails per trial, per the mail discipline's one-decision-one-mail rule, because a trial drip campaign is marketing automation aimed at someone still deciding whether to trust us.
  - 2. Each mail states the end date, the plan, and the two facts that matter: nothing is charged without subscribing, and the data stays either way, per the no-surprise discipline, because those two sentences are the entire reason the mails exist.
  - 3. The mails stop the moment the workspace subscribes, checked at send time, per RNM-003's suppression discipline, because a "your trial is ending" mail to a paying customer is a contradiction in their inbox.
  - 4. The recipient follows the billing-contact rules (BCT-003's family), because trial mail is billing mail.
  - 5. A test runs the clock through both mails, asserts suppression on subscribe and the stated contents.
- **Data:** the mail log rows.
- **API and events:** a scheduler hook. Event `plan.trial_reminded`.
- **UI:** the mails.
- **Repo placement:** the billing service (`new`), tests (`new`).
- **Dependencies:** TRI-001, MLG-001, RNM-003, BCT-003.
- **Acceptance:**
  - [ ] Two mails only.
  - [ ] Date, no-charge, data-stays facts.
  - [ ] Suppressed on subscribe.
- **Test plan:** a cadence-and-suppression test.
- **Sources:** our design.
- **Baseline:** `[ ]` no trial mail exists.
- **Arabic and RTL:** The mails are translated per MLL-001's rules.
