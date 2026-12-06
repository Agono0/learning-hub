# 13.106 Sleep and background behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SLP-001, SLP-002, SLP-003, SLP-004, SLP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SLP-001 Background task inventory

- **Parent / sub-features:** OFF-001.
- **What it does:** one settings screen lists every background behavior (sync, backup, download, notification checks) with its OS-granted status.
- **Rules and edge cases:**
  1. Each row shows what the task does, when it runs, and its OS permission state.
  2. Denied OS permissions show with the exact OS setting path to change them.
  3. The screen states that background execution is OS-managed and intervals are requests, not guarantees.
  4. Rows link their owning settings surfaces (SYN, BKS, DLY blocks).
  5. The inventory is generated from registered tasks; drift fails CI.
- **Data:** Registered task registry.
- **API and events:** OS background APIs.
- **UI:** Background inventory.
- **Repo placement:** Settings; advanced.
- **Dependencies:** BKS-001, DLY-001, DEV-005, NTF-001, SYN-001.
- **Acceptance:**
  - [ ] Inventory matches registry (CI test).
  - [ ] Permission states accurate (integration test where supported).
- **Test plan:** CI; integration.
- **Sources:** Repo code (sync, backup verified); OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SLP-002 Battery honesty copy

- **Parent / sub-features:** SLP-001.
- **What it does:** each background task row states its expected battery cost class (negligible, low, moderate) with the reason.
- **Rules and edge cases:**
  1. Cost classes derive from measured profiles per platform where available, else marked estimate.
  2. The screen links the OS battery stats for actual numbers.
  3. Copy never promises zero impact.
  4. Changes to task behavior that alter the class update the copy in the same change, checked in review.
  5. The classes render with plain words, not color alone.
- **Data:** Cost class per task.
- **API and events:** OS battery APIs.
- **UI:** Cost labels.
- **Repo placement:** Settings; advanced.
- **Dependencies:** ACC-001, SLP-001.
- **Acceptance:**
  - [ ] Classes present per row (UI test).
  - [ ] Estimate marking (UI test).
- **Test plan:** UI.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SLP-003 Sleep-state study rules

- **Parent / sub-features:** SLP-001.
- **What it does:** study timers handle device sleep per documented rules: focus sessions pause, exam timers follow exam policy, playback stops.
- **Rules and edge cases:**
  1. The rules table lists each timer type and its sleep behavior.
  2. Focus sessions (verified focus-timer) pause on sleep and offer resume with elapsed-time honesty.
  3. Exam timers keep running or pause per the exam's policy (ARE-451), stated pre-start.
  4. Playback stops on sleep; resume is manual, stated.
  5. The table shows in settings and in the focus module's help.
- **Data:** None.
- **API and events:** Focus timer; exam routes; audio.
- **UI:** Sleep rules table.
- **Repo placement:** Settings; study.
- **Dependencies:** ARE-451, FCS-001, PLY-003, SLP-001.
- **Acceptance:**
  - [ ] Focus pause exact (unit test).
  - [ ] Table matches behavior (UI test set).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (focus-timer verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SLP-004 Wake-source behavior

- **Parent / sub-features:** SLP-001.
- **What it does:** the app never holds wake locks except during active media playback and graded exam attempts, stated and test-covered.
- **Rules and edge cases:**
  1. The wake-lock inventory lists the two cases with their release conditions.
  2. A stuck wake lock triggers a watchdog release and a diagnostics log entry (DVO-002).
  3. The settings screen shows current wake-lock state live for support.
  4. Platform differences (DEV-005) note per row.
  5. No third-party component may add wake locks without registry entry, enforced by review checklist.
- **Data:** Wake-lock registry.
- **API and events:** OS power APIs.
- **UI:** Wake state display.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DEV-005, DVO-002, SLP-001.
- **Acceptance:**
  - [ ] Watchdog releases (unit test).
  - [ ] Registry complete (CI test).
- **Test plan:** Unit; CI.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SLP-005 Background data usage display

- **Parent / sub-features:** SLP-001.
- **What it does:** background network usage reports per task with 7-day and 30-day totals where the OS provides them.
- **Rules and edge cases:**
  1. Numbers present as OS-reported estimates, labeled.
  2. Wi-Fi versus metered splits show where the OS reports them (TTL-003).
  3. The screen links the OS data-usage page for ground truth.
  4. Per-task toggles link to their owning settings, not duplicated here.
  5. No historical data exists before the feature ships; the screen says so on first run.
- **Data:** OS usage stats.
- **API and events:** OS network APIs.
- **UI:** Usage display.
- **Repo placement:** Settings; advanced.
- **Dependencies:** SLP-001, TTL-003.
- **Acceptance:**
  - [ ] Estimate labeling (UI test).
  - [ ] Links work (UI test).
- **Test plan:** UI.
- **Sources:** OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
