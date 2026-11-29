# 26. Local sync: background limits edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per background-limit failure mode. Basics live in 42-background-limits (DISC-098..102, LSYN-099..102); these entries cover per-platform background quirks, catch-up behavior and completion promises.

### DISC-276 iOS background task expiry

- **Parent / sub-features:** 42-background-limits.
- **What it does:** Background tasks getting cut short.
- **Rules and edge cases:**
  1. Expiration handlers checkpoint immediately per LSYN-081 (aligns with DISC-098) (new rule).
  2. Expiry mid-transfer resumes on next opportunity per LSYN-099 (new rule).
  3. Task requests use realistic earliest-begin times to avoid system penalties (new rule).
  4. Expiry rates feed LSYN-133 metrics (new rule).
- **Data:** Task records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** DISC-098, LSYN-081, LSYN-099, LSYN-133.
- **Acceptance:**
  - [ ] Expiry never loses acknowledged data.
- **Test plan:** Expiry simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-277 Android doze and standby buckets

- **Parent / sub-features:** DISC-099.
- **What it does:** Deferral under doze.
- **Rules and edge cases:**
  1. Doze defers work to maintenance windows (aligns with DISC-099) (new rule).
  2. Standby bucket changes adapt scheduling aggressiveness (new rule).
  3. User-initiated sync explains deferral when doze is active (new rule).
  4. Exemption requests follow PLAT-734 special-access rules in folder 25 (new rule).
- **Data:** Bucket state.
- **API and events:** None.
- **UI:** Deferral note.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** DISC-099, PLAT-734.
- **Acceptance:**
  - [ ] Doze never reads as failure.
- **Test plan:** Doze simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Note localized.

### DISC-278 Windows background task constraints

- **Parent / sub-features:** DISC-100.
- **What it does:** Background task quotas on Windows.
- **Rules and edge cases:**
  1. Background work stays within CPU and time quotas per DISC-100 (new rule).
  2. Quota exhaustion defers to the next window with a log (new rule).
  3. Modern Standby behavior follows PLAT-432 in folder 25 (new rule).
  4. Desktop-bridge specifics document in 39-windows-deep-dive in folder 25 (new rule).
- **Data:** Quota state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** DISC-100, PLAT-432.
- **Cross-references:** Overlapping but distinct: DISC-100 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Quotas never abort work mid-chunk.
- **Test plan:** Quota tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-279 macOS app nap and sudden termination

- **Parent / sub-features:** DISC-101.
- **What it does:** The OS napping the app.
- **Rules and edge cases:**
  1. Nap participation disables during active transfers (aligns with DISC-101) (new rule).
  2. Sudden termination is enabled only when no unsaved work exists (new rule).
  3. Nap entry checkpoints state per LSYN-081 (new rule).
  4. Nap and termination behavior documents in 04-macos-linux in folder 25 (new rule).
- **Data:** Activity tokens.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` macOS layer (`unknown`).
- **Dependencies:** DISC-101, LSYN-081.
- **Acceptance:**
  - [ ] Naps never interrupt transfers.
- **Test plan:** Nap simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-280 Browser tab throttling

- **Parent / sub-features:** LSYN-100.
- **What it does:** Background tabs losing timers.
- **Rules and edge cases:**
  1. Timer throttling detection treats missed beats as throttled, not offline (aligns with LSYN-100) (new rule).
  2. Critical timers move to the service worker where possible (aligns with PLAT-081 in folder 25) (new rule).
  3. Hidden-tab sync work defers per budget rules (new rule).
  4. Visibility-change resumes catch up per LSYN-099 (new rule).
- **Data:** Timer stats.
- **API and events:** Visibility events.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** LSYN-099, LSYN-100, PLAT-081.
- **Acceptance:**
  - [ ] Throttling never fakes offline.
- **Test plan:** Throttling simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-281 Foreground catch-up behavior

- **Parent / sub-features:** LSYN-099.
- **What it does:** Catching up after suspension.
- **Rules and edge cases:**
  1. Catch-up runs prioritized: user-visible data first, then bulk (aligns with LSYN-099) (new rule).
  2. Catch-up progress shows in sync status per LSYN-036 (new rule).
  3. Catch-up work yields to user interaction (new rule).
  4. Long suspensions summarize what synced, not a flood of events (aligns with DISC-237) (new rule).
- **Data:** Catch-up queue.
- **API and events:** None.
- **UI:** Catch-up status.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-036, LSYN-099, DISC-237.
- **Acceptance:**
  - [ ] Catch-up is fast and quiet.
- **Test plan:** Long-suspension tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-282 Background transfer completion promises

- **Parent / sub-features:** LSYN-101.
- **What it does:** Finishing what the user started.
- **Rules and edge cases:**
  1. User-initiated transfers request extended background time per platform (aligns with LSYN-101) (new rule).
  2. Completion notifications fire only on true completion per DISC-237 (new rule).
  3. Transfers that cannot finish in background checkpoint and notify honestly (new rule).
  4. Promise outcomes feed LSYN-133 metrics (new rule).
- **Data:** Transfer records.
- **API and events:** None.
- **UI:** Completion notification.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** LSYN-101, LSYN-133, DISC-237.
- **Cross-references:** Overlapping but distinct: LSYN-101 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Completion promises are kept or explained.
- **Test plan:** Background completion tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notification localized.

### DISC-283 Linux suspend and session handling

- **Parent / sub-features:** LSYN-102.
- **What it does:** Suspend mid-sync on Linux.
- **Rules and edge cases:**
  1. Suspend preparation checkpoints transfers per LSYN-081 (aligns with LSYN-102) (new rule).
  2. Resume revalidates network state per DISC-112 (new rule).
  3. Session-manager integration varies per distro; unsupported ones degrade to signal handling (aligns with 43-linux-distros in folder 25) (new rule).
  4. Suspend-resume cycles log for diagnostics (new rule).
- **Data:** Suspend records.
- **API and events:** Suspend events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** LSYN-081, LSYN-102, DISC-112.
- **Acceptance:**
  - [ ] Suspend never loses acknowledged data.
- **Test plan:** Suspend-resume tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
