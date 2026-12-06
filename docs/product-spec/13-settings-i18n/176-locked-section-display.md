# 13.176 Locked section display and behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VLT-001, VLT-002, VLT-003, VLT-004, VLT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VLT block: the locked section of the library (records under learner lock), its presentation and session behavior. Lock mechanics live in the LCK block; this file covers the section's surfaces. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VLT-001 Locked section visibility

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section.
- **What it does:** the locked section's presence in the library is itself hideable; the learner chooses whether the section row shows or stays behind a discreet entry.
- **Rules and edge cases:**
  1. Choices: visible section row, or hidden behind Settings entry; default visible.
  2. Hidden mode shows no hint of the section's size or existence on library surfaces, stated.
  3. The section always shows in Settings -> Privacy regardless, documented.
  4. The choice persists per device and never syncs (a synced hint would reveal it), stated.
  5. The docs state hiding is presentation-level privacy, not encryption.
- **Data:** Per-device visibility flag.
- **API and events:** Local persistence.
- **UI:** Visibility chooser.
- **Repo placement:** Settings -> Privacy -> Locked section; library.
- **Dependencies:** LCK-001, SYN-001.
- **Acceptance:**
  - [ ] No-hint hidden mode (UI test).
  - [ ] No sync (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VLT-002 Unlock session behavior

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section.
- **What it does:** unlocking opens the section for a session with a learner-chosen auto-lock timer; activity in the section keeps it open.
- **Rules and edge cases:**
  1. Timer choices: 1, 5, 15 minutes or until app close; default 5, documented.
  2. Activity (opens, edits) resets the timer; background app transitions lock immediately regardless, documented.
  3. Locking re-masks all surfaces instantly, tested.
  4. The timer state shows in the section header while unlocked.
  5. The choice persists per device.
- **Data:** Per-device timer choice; session state.
- **API and events:** Local persistence.
- **UI:** Timer chooser; session indicator.
- **Repo placement:** Settings -> Privacy -> Locked section; library.
- **Dependencies:** LCK-002, SPN-005, VLT-001.
- **Acceptance:**
  - [ ] Background lock (unit test).
  - [ ] Instant re-masking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VLT-003 Locked records in lists and search

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section.
- **What it does:** locked records render in lists per the masking rules (type only); the learner chooses whether masked rows show at all or lists filter them out while locked.
- **Rules and edge cases:**
  1. Choices: masked rows visible, or filtered out while locked; default masked visible.
  2. Search results follow the same choice (SRH surfaces).
  3. Counts on parent rows never reveal locked content counts in filtered mode, documented.
  4. The choice applies while locked; unlocked sessions show full rows.
  5. The choice persists per device.
- **Data:** Per-device list-behavior flag.
- **API and events:** Library reads under lock state.
- **UI:** List behavior chooser.
- **Repo placement:** Settings -> Privacy -> Locked section; library.
- **Dependencies:** LCK-001, RCL-001, SRH-002, VLT-002.
- **Acceptance:**
  - [ ] Count safety (unit test).
  - [ ] Mode switching (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VLT-004 Locking and unlocking records

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section.
- **What it does:** records move in and out of the locked section from their detail surfaces; the actions state their scope immediately.
- **Rules and edge cases:**
  1. Locking a record applies to the record and its attachments; the action states this.
  2. Locking a folder locks its contents, listed with counts in the confirm (DLG rules).
  3. Unlocking a record out of the section is equally explicit, with the consequence stated.
  4. Bulk lock and unlock follow bulk confirmation rules (PRB-003).
  5. The actions log locally without content (DGN rules).
- **Data:** Lock state rows.
- **API and events:** Library mutations.
- **UI:** Lock actions.
- **Repo placement:** Library surfaces; Settings -> Privacy -> Locked section.
- **Dependencies:** DLG-002, DGN-002, LCK-001, PRB-003.
- **Acceptance:**
  - [ ] Scope statement accuracy (UI test).
  - [ ] Bulk confirmation (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VLT-005 Locked section and sync

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Locked section.
- **What it does:** lock state syncs per the library sync choice; the docs state that locked records still sync their content under the sync encryption, the lock is a display-and-access layer.
- **Rules and edge cases:**
  1. Lock state carries in the sync envelope like other record flags.
  2. The docs state plainly that locking is not end-to-end secrecy from the sync backend beyond the app's standard encryption, and what that means.
  3. Devices unlock independently; unlocking on one device never unlocks another.
  4. Conflict on lock state resolves as locked-wins, documented.
  5. The behavior lists in Settings -> Sync as well.
- **Data:** Lock state in sync envelope.
- **API and events:** Sync envelope per crypto-sync.
- **UI:** Sync copy.
- **Repo placement:** Settings -> Privacy -> Locked section; Settings -> Sync.
- **Dependencies:** LCK-002, SYN-001, VLT-001.
- **Acceptance:**
  - [ ] Locked-wins resolution (unit test).
  - [ ] Independent unlock (unit test).
- **Test plan:** Unit.
- **Sources:** crypto-sync.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
