# 13.173 Confirmation prompt frequency (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PRB-001, PRB-002, PRB-003, PRB-004, PRB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PRB block: which confirmation prompts the learner can quiet and which never quiet. Destructive-action rules (MNU-005, DLG block) own the safety floor; this file covers learner tuning above that floor. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PRB-001 Prompt tiers model

- **Parent / sub-features:** Parent surface: Settings -> General -> Confirmations.
- **What it does:** confirmation prompts sit in documented tiers: never-quiet (destructive, irreversible), default-on (routine safeguards), optional (convenience prompts); the settings surface lists them per tier.
- **Rules and edge cases:**
  1. The tier list renders with per-prompt descriptions of what it guards.
  2. Never-quiet prompts show as fixed with their reason, not as disabled mystery.
  3. The tiers document in help with the full list.
  4. Tier membership is app-defined, not learner-editable, stated.
  5. The list renders in both locales.
- **Data:** None; reads the prompt catalog.
- **API and events:** Prompt catalog.
- **UI:** Tier list.
- **Repo placement:** Settings -> General -> Confirmations.
- **Dependencies:** DLG-002, HLP-003, MNU-005.
- **Acceptance:**
  - [ ] Tier display accuracy (UI test).
  - [ ] Fixed-tier presentation (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### PRB-002 Quieting default-on prompts

- **Parent / sub-features:** Parent surface: Settings -> General -> Confirmations.
- **What it does:** default-on prompts can quiet per prompt; quieting means the action runs immediately with an undo affordance where available.
- **Rules and edge cases:**
  1. Quieting is per prompt, per device.
  2. Where no undo exists, quieting offers a shorter confirm (single tap) instead of skipping, documented.
  3. Quieted prompts list their state in the settings surface with a restore action.
  4. Quieting never applies to destructive tiers; the settings enforce the boundary (PRB-001).
  5. The docs state quieted prompts reactivate after app updates that change the action's behavior.
- **Data:** Per-device prompt flags.
- **API and events:** Local persistence.
- **UI:** Prompt toggles.
- **Repo placement:** Settings -> General -> Confirmations.
- **Dependencies:** DTA-003, PRB-001.
- **Acceptance:**
  - [ ] Boundary enforcement (unit test).
  - [ ] Reactivation on behavior change (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PRB-003 Bulk action prompts

- **Parent / sub-features:** Parent surface: Settings -> General -> Confirmations.
- **What it does:** bulk actions (select-all operations) always confirm with counts regardless of quieting; the rule is invariant.
- **Rules and edge cases:**
  1. The confirmation states the item count and the action, per DLG rules.
  2. The learner cannot quiet bulk confirmations; the settings surface states this where bulk actions are involved.
  3. Counts compute at confirm time, never cached from selection time, tested.
  4. The confirmation lists a sample of affected items where the count exceeds a documented threshold.
  5. The rule holds on all surfaces and platforms.
- **Data:** None.
- **API and events:** Flow state.
- **UI:** Bulk confirmations.
- **Repo placement:** All list surfaces.
- **Dependencies:** DLG-002, PRB-002, SWM-003.
- **Acceptance:**
  - [ ] Unquietable (code review check).
  - [ ] Fresh counts (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PRB-004 Prompt timing and focus

- **Parent / sub-features:** Parent surface: Settings -> General -> Confirmations.
- **What it does:** non-urgent prompts (convenience tier) defer during focus sessions and quiet hours, queueing for later.
- **Rules and edge cases:**
  1. Deferral follows FCS and NTF rules; urgent prompts (data-loss risk) still fire, stated.
  2. Queued prompts coalesce and present on session end in one review list.
  3. The review list lets the learner act per item or dismiss all.
  4. The behavior documents in both Confirmations and Focus settings.
  5. The queue clears on app restart, stated (no stale prompts across sessions).
- **Data:** Prompt queue state, session-scoped.
- **API and events:** Local state.
- **UI:** Queued prompt review.
- **Repo placement:** Settings -> General -> Confirmations; focus surfaces.
- **Dependencies:** FCS-002, NTF-004, PRB-002.
- **Acceptance:**
  - [ ] Coalescing (unit test).
  - [ ] Session scoping (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PRB-005 Prompt audit for the learner

- **Parent / sub-features:** Parent surface: Settings -> General -> Confirmations.
- **What it does:** the settings surface shows which prompts fired recently (type and time, no content) so the learner can tune quieting with evidence.
- **Rules and edge cases:**
  1. The list keeps the last 20 prompt events per device, documented.
  2. Entries show prompt type and time (FMT rules), never the acted-on content.
  3. Each entry links to its prompt's quieting control.
  4. The list clears with diagnostics data (DGN rules).
  5. The docs state the list is local and never uploaded.
- **Data:** Local prompt event log.
- **API and events:** Local persistence.
- **UI:** Prompt history list.
- **Repo placement:** Settings -> General -> Confirmations.
- **Dependencies:** DGN-002, FMT-003, PRB-002.
- **Acceptance:**
  - [ ] Content-free entries (code review check).
  - [ ] Cap enforcement (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
