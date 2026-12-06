# 13.50 Offline mode settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: OFF-001, OFF-002, OFF-003, OFF-004, OFF-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### OFF-001 Offline-first guarantee statement

- **Parent / sub-features:** SET-001.
- **What it does:** settings include a plain-language statement of what works offline: reviewing, editing, notes, exams in progress; and what does not: sync, AI, shares.
- **Rules and edge cases:**
  1. The statement is generated from a capability registry, not hand-written copy that can drift.
  2. Each listed capability links its settings section.
  3. The statement shows in settings and in the offline banner.
  4. Changes to capabilities fail a test until the statement updates.
- **Data:** Capability registry in code.
- **API and events:** Local.
- **UI:** Statement screen; banner.
- **Repo placement:** Settings.
- **Dependencies:** SET-001, SYN-001.
- **Acceptance:**
  - [ ] Registry and statement match (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Statement translates through TWF.

### OFF-002 Media download policy

- **Parent / sub-features:** OFF-001.
- **What it does:** the learner chooses when card media downloads: always, Wi-Fi only, or on demand.
- **Rules and edge cases:**
  1. On demand shows placeholders with a tap-to-download per item and a download-all per deck (MED block).
  2. The policy applies to new media; already-downloaded files stay.
  3. A storage estimate shows before download-all, using the media module's sizes (verified `media.ts`).
  4. The policy syncs per account.
- **Data:** Policy enum in settings store.
- **API and events:** Media module.
- **UI:** Policy picker; estimate.
- **Repo placement:** Settings; media.
- **Dependencies:** MED-001, OFF-001.
- **Acceptance:**
  - [ ] Wi-Fi only policy blocks mobile-data downloads (handler test).
- **Test plan:** Handler; manual.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### OFF-003 Sync-now action and last-sync display

- **Parent / sub-features:** OFF-001.
- **What it does:** settings show the last successful sync time and a manual sync-now action with its outcome.
- **Rules and edge cases:**
  1. The time renders relative and absolute on tap, locale-correct (FMT block).
  2. Sync-now reports outcome: synced, partial with reason, or failed with reason.
  3. A sync in progress shows progress and disables the action.
  4. The display never claims sync succeeded when conflicts remain (SYN block states surface here).
- **Data:** Sync status rows.
- **API and events:** Sync engine.
- **UI:** Status row; action.
- **Repo placement:** Settings; sync.
- **Dependencies:** FMT-001, OFF-001, SYN-001.
- **Acceptance:**
  - [ ] Conflict state shows instead of success (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [~] sync exists; [ ] status surface.
- **Arabic and RTL:** Times and strings localize.

### OFF-004 Offline exam availability

- **Parent / sub-features:** OFF-001.
- **What it does:** exam attempts already started or downloaded (ARE-301 packets) remain fully usable offline; the setting lists them.
- **Rules and edge cases:**
  1. The list shows each offline-capable exam with its packet state.
  2. Exams requiring live proctoring (ARE-275 block) are marked online-only and never listed as offline-capable.
  3. Removing a packet asks whether to keep in-progress attempts (ARE-302).
  4. The list links storage details (STG block).
- **Data:** Packet rows.
- **API and events:** Local file handling.
- **UI:** Offline exam list.
- **Repo placement:** Settings; exams.
- **Dependencies:** ARE-275, ARE-301, ARE-302, OFF-001.
- **Acceptance:**
  - [ ] Online-only exams never appear in the list (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### OFF-005 Degraded-network behavior

- **Parent / sub-features:** OFF-001.
- **What it does:** on slow connections the app prefers offline behavior: local-first reads, queued writes, no spinners over 2 seconds (`proposal`).
- **Rules and edge cases:**
  1. Reads never block on network when local data exists.
  2. Write queues show in the sync status (OFF-003) with counts.
  3. The 2-second spinner cap applies everywhere; after it, a cancel or offline-continue choice appears.
  4. Detection uses actual request outcomes, not the OS network flag alone.
- **Data:** Queue counts.
- **API and events:** Sync engine; local stores.
- **UI:** Spinner cap; queue counts.
- **Repo placement:** Global.
- **Dependencies:** OFF-001, OFF-003, SYN-001.
- **Acceptance:**
  - [ ] No screen spins over the cap in simulated slow network (CI test).
- **Test plan:** CI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
