# 15.51 A spending cap with alerts

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns an owner-set ceiling on a workspace's variable charges, with warnings as spend approaches it. Entitlements and usage limits are `02-entitlements-and-plan-limits.md` and `03-usage-metering.md` (USG's family counts things, not money); the approaching-limit warnings for usage are `24-limit-approaching-warnings.md` (LWN's family), whose warning discipline this file follows for money. Prices themselves are never in the spec (PLN-005).

Read in the tree before writing:

- USG-001's family counts limited things per member per period; this file's subject is the money total across the workspace, which no existing entry covers.
- PLN-005 bans prices in the spec: the cap is a number the owner enters, never a price we state, and every surface shows the owner's own number.
- LWN's family (24's file) owns the warn-early, warn-once discipline for usage limits; the same discipline applies to the cap's alerts.

### SCP-001 An owner can set a monthly spending ceiling on variable charges, in the workspace's currency

- **Parent / sub-features:** root of 15.51. Children SCP-002 (the alerts), SCP-003 (what happens at the ceiling).
- **What it does:** The billing owner can set a cap on a billing period's variable charges (metered overage and similar, per 03's metering), shown in the workspace's billing currency, and see current spend against it.
- **Rules and edge cases:**
  - 1. The cap covers variable charges only: the plan's own renewal is never capped, because a ceiling that could block the base plan would be a cancellation wearing a safety net; the screen states this boundary in plain words.
  - 2. The cap is set and shown in the workspace's billing currency (CUC-001's family), and changing the currency asks what happens to the cap, because a number that survives a currency change unchanged is a different number.
  - 3. Current spend against the cap reads from the same metering the invoice will use (USG's family's sibling for money, BIL-001's totals), so the number the owner watches is the number they will be charged.
  - 4. The cap can be raised, lowered or removed at any time, and every change writes the audit view (AUD-001) with actor and time, because a spending control without a history is a rumor.
  - 5. Setting, changing or removing the cap is owner-only, and the action re-asks for the owner's sign-in like other billing changes (BIL-002's family discipline).
  - 6. A test sets a cap and asserts spend reads from the invoice's own basis.
  - 7. A test changes the currency and asserts the cap question is asked.
  - 8. A test changes the cap and asserts the audit entries.
- **Data:** `workspaces.spend_cap_amount, workspaces.spend_cap_currency` (`new` columns, nullable), migration number placeholder.
- **API and events:** part of the billing-settings routes. Events `billing.spend_cap.changed`.
- **UI:** the cap field and the spend-against-cap bar on the billing screen.
- **Repo placement:** core `packages/core/src/billing/spend-cap.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, BIL-002, CUC-001, AUD-001.
- **Acceptance:**
  - [ ] The cap covers variable charges only, and says so.
  - [ ] Currency changes re-ask about the cap.
  - [ ] Spend reads from the invoice's own basis.
  - [ ] Every change is audited.
- **Test plan:** a basis test; a currency test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no spending cap exists.
- **Arabic and RTL:** The boundary note is translated; amounts format per the locale.

### SCP-002 The cap warns early and once per threshold, to the billing contact

- **Parent / sub-features:** SCP-001. Children SCP-002.1 (the thresholds), SCP-002.2 (the message).
- **What it does:** As period spend crosses stated fractions of the cap, the workspace's billing contact is told, once per threshold per period.
- **Rules and edge cases:**
  - 1. The thresholds are stated fractions of the cap (a halfway and a near-full mark), fixed by the product, not owner-tunable, following LWN's family discipline that warning points are predictable.
  - 2. Each threshold tells once per period: a spend that hovers at a threshold never re-sends, per LWN's warn-once rule, because a spending alarm that nags teaches ignoring.
  - 3. The message goes to the billing contact (BCT-003's family) through the same mail path and state discipline as any workspace mail (MLG-001's family), and its delivery state shows on the billing screen.
  - 4. The message states the cap, the current spend, the period's end date and the owner's own words for what the cap covers, and it links the billing screen, because an alert without the levers is just anxiety.
  - 5. Alerts never go to members who are not the billing contact, because money state is the owner's business (contrast ANC-001's all-member announcements, which are deliberate).
  - 6. A test crosses each threshold and asserts one message each, with the stated content.
  - 7. A test hovers at a threshold and asserts no re-send.
- **Data:** `workspaces.spend_cap_alerts_sent` (`new` column, period-keyed record), migration number placeholder.
- **API and events:** a metering hook evaluates crossings. Events `billing.spend_cap.alerted`.
- **UI:** the billing screen shows which alerts went, with their delivery states.
- **Repo placement:** core `packages/core/src/billing/spend-cap.ts` (`new`), mail templates (`new`), tests (`new`).
- **Dependencies:** SCP-001, BCT-003, MLG-001, ANC-001.
- **Acceptance:**
  - [ ] Fixed, stated thresholds.
  - [ ] Once per threshold per period.
  - [ ] The message carries the levers.
  - [ ] Billing contact only.
- **Test plan:** a crossing test; a hover test.
- **Sources:** our design; the warn-once discipline follows 24's file.
- **Baseline:** `[ ]` no cap alerts exist.
- **Arabic and RTL:** The mail is translated; amounts keep their currency marks.

### SCP-003 At the ceiling, variable charges pause with a named date, and the owner's own actions stay open

- **Parent / sub-features:** SCP-001. Children SCP-003.1 (the pause), SCP-003.2 (the recovery).
- **What it does:** When period spend reaches the cap, the metered features that generate variable charges pause for the rest of the period, with the pause and its end named on the billing screen; everything already paid for keeps working.
- **Rules and edge cases:**
  - 1. The pause affects only the features whose use generates variable charges, and each affected feature says so on its own screen at the moment it is used, because a feature that fails silently at the cap reads as a bug (contrast LWN's family's approaching notices, which speak early).
  - 2. The plan, the data, and every already-paid entitlement keep working in full: the cap never removes what was bought, only what would add more charges, because a safety control that punishes is a penalty in disguise.
  - 3. The billing screen names the period's end date as the pause's end, and raising the cap lifts the pause immediately, with both events on the audit view.
  - 4. Reaching the cap tells the billing contact at once, through the same mail discipline as SCP-002, and this message is distinct from the threshold alerts, because the ceiling is a state change, not a warning.
  - 5. A workspace that spends nothing variable never sees any of this: no cap prompt, no empty bar, because a control for a charge the workspace can never incur is clutter (PLN-005's spirit: money surfaces stay honest).
  - 6. A test reaches the cap and asserts the pause scope, the named end date and the immediate lift on raise.
  - 7. A test with no variable usage asserts no cap surface appears.
- **Data:** `workspaces.spend_cap_paused_at` (`new` column, nullable), migration number placeholder.
- **API and events:** the metering hook sets and clears the pause. Events `billing.spend_cap.reached`, `billing.spend_cap.lifted`.
- **UI:** the pause banner on the billing screen and the affected features' own notices.
- **Repo placement:** core `packages/core/src/billing/spend-cap.ts` (`new`), tests (`new`).
- **Dependencies:** SCP-001, SCP-002, BIL-001, AUD-001.
- **Acceptance:**
  - [ ] Only variable-charge features pause, and each says so.
  - [ ] Paid entitlements are untouched.
  - [ ] The pause names its end date; raising the cap lifts it.
  - [ ] No cap surface for workspaces without variable charges.
- **Test plan:** a pause test; a lift test; an absent-feature test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ceiling behavior exists.
- **Arabic and RTL:** The banner and notices are translated.
