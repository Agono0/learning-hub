# 25. Platform specific: crash recovery edge cases

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per crash-recovery failure mode. Reporting rules live in 26-crash-and-diagnostics-platform; these entries cover data safety, crash loops and restart behavior.

### PLAT-530 Crash during vault write

- **Parent / sub-features:** 26-crash-and-diagnostics-platform.
- **What it does:** Data safety when a write is interrupted.
- **Rules and edge cases:**
  1. All vault writes are atomic: write-temp-then-rename or journaled, per platform storage rules (11-storage-locations) (new rule).
  2. A crash mid-write leaves the last consistent state, never a torn file (new rule).
  3. Startup detects and discards orphaned temp files (aligns with LSYN-095) (new rule).
  4. Corruption beyond journal recovery restores from the newest peer or backup with user consent (new rule).
- **Data:** Journal and temp files.
- **API and events:** None.
- **UI:** Restore consent flow.
- **Repo placement:** `packages/db/src/` (`unknown`).
- **Dependencies:** 11-storage-locations entries.
- **Acceptance:**
  - [ ] Kill-during-write never produces a torn vault.
- **Test plan:** Kill-point injection across the write path.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Consent flow localized.

### PLAT-531 Crash loop detection and safe mode

- **Parent / sub-features:** PLAT-530.
- **What it does:** Breaking repeated crash-on-launch cycles.
- **Rules and edge cases:**
  1. Three crashes within 60 seconds of launch (proposal) trigger safe mode on the next start (new rule).
  2. Safe mode loads with plugins, sync and indexing disabled; core editing works (new rule).
  3. Safe mode offers diagnostics export and a reset-state action (new rule).
  4. Exiting safe mode requires a successful 5-minute session or an explicit user choice (proposal) (new rule).
- **Data:** Crash loop counter.
- **API and events:** None.
- **UI:** Safe mode screen.
- **Repo placement:** Shared startup layer (`unknown`).
- **Dependencies:** PLAT-530.
- **Acceptance:**
  - [ ] Crash loops land in safe mode, not a boot loop.
- **Test plan:** Forced crash loop.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Safe mode strings localized.

### PLAT-532 Watchdog for hangs

- **Parent / sub-features:** PLAT-531.
- **What it does:** Detecting and recovering from UI hangs.
- **Rules and edge cases:**
  1. The main thread unresponsive for 10 seconds (proposal) logs a hang report (new rule).
  2. Platforms with native hang killing (iOS watchdog) are respected; the app never fights them (unverified per platform) (new rule).
  3. Recoverable hangs offer a wait-or-restart dialog after 30 seconds (proposal) (new rule).
  4. Hang reports join crash reports with the same privacy rules (26-crash-and-diagnostics-platform) (new rule).
- **Data:** Hang reports.
- **API and events:** Watchdog events.
- **UI:** Wait-or-restart dialog.
- **Repo placement:** Shared (`unknown`).
- **Dependencies:** PLAT-531.
- **Acceptance:**
  - [ ] Hangs log and offer recovery.
- **Test plan:** Injected main-thread stall.
- **Sources:** Thresholds are proposals; platform watchdogs unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Dialog localized.

### PLAT-533 Crash report consent and privacy

- **Parent / sub-features:** 26-crash-and-diagnostics-platform.
- **What it does:** User control over crash reporting.
- **Rules and edge cases:**
  1. Crash reports send only with the user's opt-in; the setting lives with diagnostics settings (new rule).
  2. Reports contain no vault content, no file names, no paths with usernames (aligns with PLAT-302 and LSYN-040) (new rule).
  3. The user can inspect a report's content before sending where the platform flow allows (new rule).
  4. Opt-out is instant and retroactive for queued reports (new rule).
- **Data:** Consent setting.
- **API and events:** None.
- **UI:** Diagnostics settings.
- **Repo placement:** Shared diagnostics (`unknown`).
- **Dependencies:** 26-crash-and-diagnostics-platform entries, PLAT-302.
- **Acceptance:**
  - [ ] No report ever sends without consent.
- **Test plan:** Consent toggle audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings strings localized.

### PLAT-534 Crash during sync session

- **Parent / sub-features:** PLAT-530.
- **What it does:** Sync state after a crash mid-session.
- **Rules and edge cases:**
  1. Crashed sessions leave peers with a timed-out session that closes per DISC-103 (new rule).
  2. Local resume uses checkpoints (LSYN-081); no partial application occurs (new rule).
  3. The crash report, when consented, includes session stage, never content (new rule).
  4. Relaunch schedules catch-up per LSYN-099 (new rule).
- **Data:** Checkpoint state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-103, LSYN-081, LSYN-099, PLAT-530.
- **Acceptance:**
  - [ ] Crash mid-sync resumes with zero corruption.
- **Test plan:** Kill mid-session, relaunch, verify.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-535 Crash during update install

- **Parent / sub-features:** 07-native-updater.
- **What it does:** An update interrupted by a crash or power loss.
- **Rules and edge cases:**
  1. Update installs are staged and atomic where the platform allows; interrupted installs roll back to the prior version (unverified per platform) (new rule).
  2. A half-installed state re-runs the installer on next launch (new rule).
  3. The updater never leaves the app unlaunchable; rollback is always available (new rule).
  4. Update crashes report through the same consent flow (PLAT-533) (new rule).
- **Data:** Staged update state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** 07-native-updater entries, PLAT-533.
- **Acceptance:**
  - [ ] Interrupted updates roll back or complete on retry.
- **Test plan:** Kill mid-install per platform.
- **Sources:** Atomicity unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-536 Restart and session restoration

- **Parent / sub-features:** PLAT-530.
- **What it does:** Bringing the user back where they were.
- **Rules and edge cases:**
  1. After any restart (crash, update, user), open views restore per platform state-restoration rules (new rule).
  2. Unsaved edits persist in a recovery buffer written on every change, not on close (new rule).
  3. Restoration never re-triggers side effects (shares, syncs) from the previous session (new rule).
  4. Restoration failure falls back to the home view, never a blank screen (new rule).
- **Data:** Recovery buffer.
- **API and events:** None.
- **UI:** Restored views.
- **Repo placement:** Shared (`unknown`).
- **Dependencies:** PLAT-530.
- **Acceptance:**
  - [ ] No edit is ever lost to a restart.
- **Test plan:** Kill with unsaved edits per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-537 Diagnostics bundle assembly under failure

- **Parent / sub-features:** 26-crash-and-diagnostics-platform.
- **What it does:** Building the diagnostics export when things are already broken.
- **Rules and edge cases:**
  1. Bundle assembly works in safe mode (PLAT-531) (new rule).
  2. Assembly failures produce a partial bundle with a manifest of what is missing (new rule).
  3. The bundle contains no secrets or content per PLAT-533 rules (new rule).
  4. Bundle size caps (proposal 25 MB) with oldest-first trimming (new rule).
- **Data:** Diagnostics bundle.
- **API and events:** None.
- **UI:** Export flow.
- **Repo placement:** Shared diagnostics (`unknown`).
- **Dependencies:** PLAT-531, PLAT-533.
- **Acceptance:**
  - [ ] Partial bundles are still useful and honest.
- **Test plan:** Induced failures during assembly.
- **Sources:** Size cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Manifest labels localized.
