# 13.128 Safety-net confirmations depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SFT-001, SFT-002, SFT-003, SFT-004, SFT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SFT-001 Irreversibility classification

- **Parent / sub-features:** TRS-002.
- **What it does:** every destructive or hard-to-reverse action carries a class (recoverable from trash, recoverable from backup, irreversible) shown in its confirm.
- **Rules and edge cases:**
  1. The class names the recovery path (trash 30 days, backup restore, none) in the confirm body.
  2. The classification registry lists every destructive action; unregistered actions fail CI.
  3. Irreversible actions always require typed confirmation.
  4. The class definitions render in the help docs.
  5. The registry versions with features; changes note in release notes.
- **Data:** Action classification registry.
- **API and events:** All mutation routes.
- **UI:** Confirm bodies.
- **Repo placement:** Global.
- **Dependencies:** DLG-003, TRS-001, TRS-002, UPG-003.
- **Acceptance:**
  - [ ] Registry complete (CI test).
  - [ ] Class shown in confirm (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### SFT-002 Pre-action state capture

- **Parent / sub-features:** SFT-001.
- **What it does:** bulk destructive actions capture a state summary (counts, sample titles) into the audit log before running.
- **Rules and edge cases:**
  1. The summary stores locally and syncs with the audit trail pattern (ARE-170).
  2. The confirm screen shows the same summary before commit.
  3. The summary supports support investigations; it contains titles only, no content bodies.
  4. Retention of summaries follows the audit trail retention.
  5. The capture never slows the action beyond a stated bound.
- **Data:** Pre-action summary rows.
- **API and events:** All mutation routes.
- **UI:** Confirm summaries.
- **Repo placement:** Global.
- **Dependencies:** ARE-170, SFT-001.
- **Acceptance:**
  - [ ] Summary accuracy (unit test).
  - [ ] Bound on capture time (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SFT-003 Undo windows

- **Parent / sub-features:** EDT-001.
- **What it does:** where undo exists, its window (time or action count) states in the UI; expired undo states what recovery path remains.
- **Rules and edge cases:**
  1. Undo affordances show remaining window where meaningful.
  2. Expired undo links the relevant recovery (trash, backup) with its limits.
  3. The undo model per action type documents in the registry (SFT-001).
  4. Undo never spans sync boundaries silently; cross-device state notes in the docs (SYN block).
  5. The settings screen lists undo behavior per area.
- **Data:** Undo state.
- **API and events:** All mutation routes.
- **UI:** Undo affordances.
- **Repo placement:** Global.
- **Dependencies:** BKS-003, EDT-001, SFT-001, SYN-001, TRS-001.
- **Acceptance:**
  - [ ] Window display (UI test).
  - [ ] Recovery link correct (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SFT-004 Multi-device destructive sync

- **Parent / sub-features:** SFT-001.
- **What it does:** destructive actions sync as operations with their confirmations noted; the docs state the propagation timing honestly.
- **Rules and edge cases:**
  1. The confirm states that other devices apply the action on next sync.
  2. Held-sync devices (PND-003) delay the action's propagation, stated.
  3. Conflict between a delete and an edit resolves per SYN policy, with keep-both not applying to deletes, stated.
  4. Trash restore works from any device for synced items (TRS-001).
  5. The behavior has integration tests across two simulated devices.
- **Data:** Operation rows.
- **API and events:** Sync engine.
- **UI:** Confirm copy.
- **Repo placement:** Global.
- **Dependencies:** PND-003, SFT-001, SYN-001, TRS-001.
- **Acceptance:**
  - [ ] Propagation correct (integration test).
  - [ ] Delete-edit conflict per policy (integration test).
- **Test plan:** Integration.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SFT-005 Safety-net bypass honesty

- **Parent / sub-features:** SFT-001.
- **What it does:** Advanced settings (DVO block) can shorten confirmations for specific flows; each bypass lists its risk in plain words.
- **Rules and edge cases:**
  1. Bypasses are per flow, never global, and list in one screen.
  2. Each bypass states what protection it removes.
  3. Irreversible-class actions never bypass; the toggle does not exist for them.
  4. Bypasses are per device and never sync.
  5. The screen links the classification docs (SFT-001).
- **Data:** Bypass prefs on device.
- **API and events:** Settings store.
- **UI:** Bypass settings.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-001, SFT-001.
- **Acceptance:**
  - [ ] Irreversible never bypassable (unit test).
  - [ ] Per-device scope (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
