# 13.135 Cross-device state compare view (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CPR-001, CPR-002, CPR-003, CPR-004, CPR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CPR-001 Device state overview

- **Parent / sub-features:** DEV-005.
- **What it does:** one screen compares this device's sync state against the account's other devices: last sync, pending counts, schema versions.
- **Rules and edge cases:**
  1. Each device row shows last-sync age and pending-change count as last reported, labeled with its staleness.
  2. Schema version mismatches highlight with the update guidance (MGR-004).
  3. The screen states it shows last-known state, not live queries.
  4. Rows link the device management surfaces (DEV-004, SSN-001).
  5. The screen renders offline from local sync metadata.
- **Data:** Device state rows from sync metadata.
- **API and events:** Sync engine.
- **UI:** Compare screen.
- **Repo placement:** Settings; sync; advanced.
- **Dependencies:** DEV-004, MGR-004, PND-001, SSN-001, SYN-001.
- **Acceptance:**
  - [ ] Staleness labeled (UI test).
  - [ ] Mismatch highlight (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CPR-002 Per-area sync freshness

- **Parent / sub-features:** CPR-001.
- **What it does:** freshness breaks down per area (cards, notes, exams, settings) so the learner sees which areas lag.
- **Rules and edge cases:**
  1. Each area shows its last-synced change time per device.
  2. Areas define by their sync collections; the mapping documents.
  3. Lag warnings follow PND-004 thresholds per area.
  4. The breakdown never exposes content, only metadata, stated.
  5. The view exists in both locales.
- **Data:** Per-area freshness rows.
- **API and events:** Sync engine.
- **UI:** Freshness breakdown.
- **Repo placement:** Settings; sync.
- **Dependencies:** CPR-001, PND-004.
- **Acceptance:**
  - [ ] Per-area accuracy (unit test).
  - [ ] Metadata-only (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### CPR-003 Divergence explanation

- **Parent / sub-features:** CPR-001.
- **What it does:** when devices diverge (different pending states), the screen explains likely causes in plain words with resolution actions.
- **Rules and edge cases:**
  1. Cause classes list (offline device, held sync, failed target, clock skew) with checks per cause.
  2. Resolution actions link the relevant surfaces (queue, hold toggle, time settings).
  3. The explanation never blames; wording reviewed.
  4. Clock-skew detection states its method and limits.
  5. The explanations exist in both locales.
- **Data:** Computed divergence states.
- **API and events:** Sync engine.
- **UI:** Divergence explainer.
- **Repo placement:** Settings; sync.
- **Dependencies:** CPR-001, I18N-001, PND-003, QUE-001.
- **Acceptance:**
  - [ ] Cause checks actionable (UI test).
  - [ ] Neutral wording (copy review).
- **Test plan:** UI; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### CPR-004 Settings divergence report

- **Parent / sub-features:** CPR-001.
- **What it does:** since some settings are per-device, the compare view lists which settings differ across devices with their values.
- **Rules and edge cases:**
  1. Only non-sensitive settings list; the excluded categories (lock, consent) state their exclusion with the reason.
  2. Per-device versus synced settings mark per row (settings registry drives this).
  3. The report states values as display strings, never raw internals.
  4. The list exports as text for support (STG-005 scrub).
  5. The report renders offline.
- **Data:** Computed from settings store.
- **API and events:** Settings store; sync engine.
- **UI:** Settings divergence list.
- **Repo placement:** Settings; sync; advanced.
- **Dependencies:** CPR-001, SET-001, STG-005.
- **Acceptance:**
  - [ ] Sensitive exclusion (unit test).
  - [ ] Registry-driven marking (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CPR-005 Compare view privacy

- **Parent / sub-features:** CPR-001.
- **What it does:** the compare view shows only the account's own devices; nothing about other accounts or workspace members ever appears.
- **Rules and edge cases:**
  1. The view requires no network; it reads local sync metadata only, stated.
  2. Shared-device scenarios (LCK-004) state the view shows devices, not OS users.
  3. Diagnostics export of the view scrubs device names to aliases unless the learner keeps them, chosen at export.
  4. The view's data never leaves the device without an explicit export action.
  5. The docs state the view's data ages with sync, not real-time.
- **Data:** None beyond sync metadata.
- **API and events:** Sync engine; diagnostics.
- **UI:** Compare view.
- **Repo placement:** Settings; sync.
- **Dependencies:** CPR-001, LCK-004, STG-005.
- **Acceptance:**
  - [ ] Own-devices only (unit test).
  - [ ] Alias scrub option (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
