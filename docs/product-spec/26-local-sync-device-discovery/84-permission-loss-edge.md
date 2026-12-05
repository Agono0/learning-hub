# 26. Local sync: permission loss edge cases

**Status:** reachable - `packages/core/src/local-sync/power.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-power-thermal.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per permission-loss failure mode. Basics live in 45-permission-loss (DISC-110..113, LSYN-111..114); these entries cover revocation timing, partial function modes, re-grant flows and layered losses.

### DISC-300 Revocation detection latency

- **Parent / sub-features:** 45-permission-loss.
- **What it does:** Not noticing revocation immediately.
- **Rules and edge cases:**
  1. Revocation detection uses platform events where available, else checks on next use (aligns with DISC-110) (new rule).
  2. Between revocation and detection, operations fail with typed errors, not hangs (new rule).
  3. Detection latency bounds document per platform (unverified per version) (new rule).
  4. Detection feeds the PLAT-730 denial-state records in folder 25 (new rule).
- **Data:** Permission state.
- **API and events:** Permission events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-110, PLAT-730.
- **Acceptance:**
  - [ ] Revocation never hangs operations.
- **Test plan:** Revocation injection tests.
- **Sources:** Latency unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-301 Partial function under missing permissions

- **Parent / sub-features:** DISC-110.
- **What it does:** What still works without the local network permission.
- **Rules and edge cases:**
  1. Cloud sync continues unaffected by local permission loss (aligns with LSYN-054) (new rule).
  2. Manual connect may still work where allowed; the UI explains the difference (aligns with 32-manual-connect) (new rule).
  3. The feature impact list shows in settings per DISC-239 (new rule).
  4. Partial modes never pretend to be full modes (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Impact list.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-110, LSYN-054, DISC-239.
- **Acceptance:**
  - [ ] Partial function is explicit.
- **Test plan:** Partial-mode matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** List localized.

### DISC-302 Re-grant flow friction

- **Parent / sub-features:** DISC-110.
- **What it does:** Getting the permission back.
- **Rules and edge cases:**
  1. Re-grant deep links go to the exact settings pane per platform (aligns with DISC-204) (new rule).
  2. Post-grant return resumes discovery without app restart (new rule).
  3. Re-grant success confirms with a visible state change (new rule).
  4. Repeated re-grant failures escalate to troubleshooting (aligns with DISC-291) (new rule).
- **Data:** None.
- **API and events:** Permission events.
- **UI:** Deep link and confirmation.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** DISC-110, DISC-204, DISC-291.
- **Acceptance:**
  - [ ] Re-grant is one tap plus system steps.
- **Test plan:** Re-grant flow tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### DISC-303 Radio-off versus permission-off distinction

- **Parent / sub-features:** DISC-111, DISC-112.
- **What it does:** Telling apart radio state from permission state.
- **Rules and edge cases:**
  1. Radio-off states explain the toggle to flip (aligns with DISC-111, DISC-112) (new rule).
  2. Permission-off states explain the settings path (aligns with DISC-302) (new rule).
  3. The two never share copy; wrong guidance is a bug class (new rule).
  4. Combined states present one ordered checklist (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** State notices.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** DISC-111, DISC-112, DISC-302.
- **Acceptance:**
  - [ ] Users never get the wrong fix.
- **Test plan:** State matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### DISC-304 Layered permission losses

- **Parent / sub-features:** 45-permission-loss.
- **What it does:** Several permissions lost at once.
- **Rules and edge cases:**
  1. Multiple losses present as one impact summary, not stacked banners (aligns with DISC-239) (new rule).
  2. Ordering prioritizes the permission blocking the user's current task (new rule).
  3. Mass revocation after OS upgrades follows PLAT-498 in folder 25 (new rule).
  4. Each loss logs individually for diagnostics (new rule).
- **Data:** Permission states.
- **API and events:** None.
- **UI:** Impact summary.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** DISC-239, PLAT-498.
- **Acceptance:**
  - [ ] Layered losses read as one story.
- **Test plan:** Multi-loss tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Summary localized.

### DISC-305 Battery saver versus sync promises

- **Parent / sub-features:** LSYN-111.
- **What it does:** Saver mode breaking completion promises.
- **Rules and edge cases:**
  1. Saver engagement mid-session checkpoints work per LSYN-081 (aligns with LSYN-111) (new rule).
  2. Deferred work states explain the saver cause (aligns with DISC-252) (new rule).
  3. User-initiated work proceeds with a saver note per DISC-252 (new rule).
  4. Saver-related deferrals never count as failures in metrics (aligns with LSYN-133) (new rule).
- **Data:** Deferral records.
- **API and events:** None.
- **UI:** Deferral state.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** LSYN-081, LSYN-111, LSYN-133, DISC-252.
- **Acceptance:**
  - [ ] Saver never looks like breakage.
- **Test plan:** Saver mid-session tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.

### DISC-306 App lock during active sessions

- **Parent / sub-features:** LSYN-112.
- **What it does:** Locking while syncing.
- **Rules and edge cases:**
  1. Active sessions continue through the lock per PLAT-752 in folder 25 (aligns with LSYN-112) (new rule).
  2. Completion notifications respect lock-screen privacy per PLAT-728 (new rule).
  3. Sessions needing UI interaction pause with a resume-on-unlock state (new rule).
  4. Lock events log for diagnostics (new rule).
- **Data:** Session state.
- **API and events:** Lock events.
- **UI:** Resume state.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-112, PLAT-728, PLAT-752.
- **Acceptance:**
  - [ ] Locks never kill sessions.
- **Test plan:** Lock mid-session tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.

### DISC-307 Sign-out and quiescence cleanup

- **Parent / sub-features:** LSYN-113, LSYN-114.
- **What it does:** Account events ending local sync.
- **Rules and edge cases:**
  1. Sign-out ends sessions per LSYN-113 and clears pairing per the trust rules in 06-pairing-trust (new rule).
  2. OS quiescence periods pause discovery per LSYN-114 and resume after (new rule).
  3. Both paths checkpoint in-flight work per LSYN-081 (new rule).
  4. Post-event recovery states distinguish sign-out from quiescence (new rule).
- **Data:** Session records.
- **API and events:** Account events.
- **UI:** Recovery states.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-081, LSYN-113, LSYN-114.
- **Acceptance:**
  - [ ] Account events never strand work.
- **Test plan:** Sign-out mid-session tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.
