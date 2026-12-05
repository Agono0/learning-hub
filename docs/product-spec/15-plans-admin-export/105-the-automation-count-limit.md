# 15.105 The automation count limit

Header: repo read at branch head `a7375859` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns how many automations a workspace may hold per plan, and the counting rule that decides what a "held" automation is. Run metering is `../14-forms-sites-automations/05-automation-engine.md` (AUE-009); entitlements and the refusal shape are `02-entitlements-and-plan-limits.md` (ENT-001's family); the automation index is `../14-forms-sites-automations/119-the-automation-index.md` (AIX-001).

Read in the tree before writing:

- `02-entitlements-and-plan-limits.md` (the entitlement model this limit joins)

### ACL-001 The plan caps live automations, and a disabled rule never counts

- **Parent / sub-features:** ENT-001's family.
- **What it does:** Each plan states a number of live (enabled) automations per workspace; enabling beyond the number is refused with the upgrade path, and disabling a rule frees its slot immediately.
- **Rules and edge cases:**
  - 1. Only enabled rules count, because counting a disabled rule against the plan is charging for a switch's position, not for anything that can run; a workspace keeps its whole library of off rules at any plan level.
  - 2. The refusal lands at the enable moment, not at create: building and saving a rule is always allowed, because a half-built rule is the owner's thinking and no plan meters thought (Airtable's count-disabled-toward-the-cap pattern, read and refused).
  - 3. At the cap, the enable refusal names the count and links the automation index (AIX-001) filtered to enabled rules, so the way back under is one click of honest work, never a scavenger hunt.
  - 4. Downgrading over the count follows DGL-001's shape: existing enabled rules keep running, enabling new ones is refused, and the downgrade screen names the number to disable, because read-only-not-deleted is the house rule for every over-limit state.
  - 5. The count is workspace-wide, not per form, because a per-form cap invites form-splitting games that hurt the owner more than the meter helps us.
  - 6. A test covers enable refusal at the cap, the immediate free-slot on disable, and the downgrade-over state.
- **Data:** none; the count is a query over rules by state.
- **API and events:** the enable path checks the entitlement; event `automation.enable.refused` with the plan's cap.
- **UI:** the plan screen's automation row; the refusal sheet with the filtered index link.
- **Repo placement:** the entitlement check beside ENT-001's gate (`apps/web`, `edit`), the plan row (`edit`).
- **Dependencies:** ENT-001's family; DGL-001; AIX-001; AUE-009.
- **Acceptance:**
  - [ ] Only enabled rules count; enable is refused at the cap with the way out; downgrade keeps running rules.
- **Test plan:** the three cases.
- **Sources:** `../research/airtable-inventory-01-views-automations-interfaces.md` section 2 (unique-automation caps that count disabled rules; the pattern refused) and our design.
- **Baseline:** [ ] no automation count entitlement exists.
- **Arabic and RTL:** the refusal and plan rows localize.

### ACL-002 The count is stated where rules are listed, so the ceiling is never a surprise

- **Parent / sub-features:** ACL-001.
- **What it does:** The automation index header shows "N of M enabled," and approaching the cap warns there once, per 24's limit-approaching discipline.
- **Rules and edge cases:**
  - 1. The header count is live, not cached past a state change, because an owner clearing a slot and seeing the old number will click enable twice and distrust both answers.
  - 2. The approaching warning follows 24's rules: thresholds, once per period, never a modal, because a quota is not an alarm (24's family owns the pattern).
  - 3. A test covers the live count and the warning's once-per-period.
- **Data:** none.
- **API and events:** none.
- **UI:** the header count and the warning.
- **Repo placement:** with AIX-001's page (`edit`).
- **Dependencies:** ACL-001; 24's family; AIX-001.
- **Acceptance:**
  - [ ] The count is live; the warning follows 24's discipline.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the count uses the reader's digits.
