# 26. Local sync: background execution limits

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per platform background limit. Duty cycling and battery rules: DISC-015 and DISC-061. These entries cover what discovery and sync can and cannot do while the app is not foreground.

### DISC-098 iOS background discovery limits

- **Parent / sub-features:** DISC-015.
- **What it does:** Discovery behavior under iOS suspension rules.
- **Rules and edge cases:**
  1. Background mDNS browsing stops with app suspension; discovery resumes on foreground return (unverified exact behavior per iOS version).
  2. The spec assumes zero background discovery on iOS; any background execution credit is a bonus, not a plan (new rule).
  3. Foreground return triggers an immediate discovery burst within the duty-cycle rules (DISC-015) (new rule).
  4. Push-based wake for local sync is out of scope; local sync requires the app open or recently opened (aligns with 35-scope-out).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** DISC-015.
- **Acceptance:**
  - [ ] No background discovery is ever relied upon on iOS.
- **Test plan:** Background the app, verify discovery stops and resumes.
- **Sources:** iOS background behavior unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-099 Android doze and app standby buckets

- **Parent / sub-features:** DISC-015.
- **What it does:** Discovery behavior under doze and standby buckets.
- **Rules and edge cases:**
  1. In doze, discovery pauses; maintenance windows allow short scans within the duty cycle (unverified per OEM).
  2. App standby bucket demotion lengthens the scan interval per bucket, recorded in the matrix evidence (new rule).
  3. Battery exemption (PLAT-441 family) restores normal duty cycling when the user grants it (new rule).
  4. Foreground service for active sessions follows the DISC-026 family rules; idle discovery never uses a foreground service (new rule).
- **Data:** Bucket state in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** DISC-015.
- **Acceptance:**
  - [ ] Bucket demotion lengthens intervals without stopping discovery entirely.
- **Test plan:** Bucket simulation via adb on matrix devices.
- **Sources:** Bucket behavior unverified per OEM.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-100 Windows background task constraints

- **Parent / sub-features:** DISC-015.
- **What it does:** Discovery behavior on Windows when the app is not foreground.
- **Rules and edge cases:**
  1. Background discovery uses ordinary timers while the app runs; minimized-to-tray counts as running (aligns with folder 25, 19-window-and-shell).
  2. Modern standby may suspend timers; discovery state re-validates on wake (unverified per hardware) (new rule).
  3. A suspended-then-resumed machine runs a discovery burst within duty-cycle rules (DISC-015) (new rule).
  4. A closed app means no discovery; the tray opt-in is the only always-on path (new rule).
- **Data:** None.
- **API and events:** Power events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** DISC-015.
- **Cross-references:** Overlapping but distinct: DISC-278 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Resume from standby revalidates discovery state.
- **Test plan:** Modern standby cycle on reference hardware.
- **Sources:** Standby behavior unverified per hardware.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-101 macOS app nap

- **Parent / sub-features:** DISC-015.
- **What it does:** Discovery behavior under app nap.
- **Rules and edge cases:**
  1. App nap may throttle timers for hidden windows; active sessions use non-napping activity options (unverified API details).
  2. Idle discovery accepts nap throttling; the radio-cost rules (DISC-061) make throttling harmless (new rule).
  3. Un-hiding a window triggers an immediate re-scan burst within the duty cycle (new rule).
  4. Fully quit means no discovery, same as the Windows closed state (new rule).
- **Data:** None.
- **API and events:** Nap state events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` macOS layer (`unknown`).
- **Dependencies:** DISC-015, DISC-061.
- **Acceptance:**
  - [ ] Active sessions never nap; idle discovery tolerates nap.
- **Test plan:** Hide window, verify throttle; unhide, verify burst.
- **Sources:** App nap APIs unverified per macOS version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-099 Foreground catch-up after background suspension

- **Parent / sub-features:** LSYN-005.
- **What it does:** Sync behavior right after the app returns to foreground.
- **Rules and edge cases:**
  1. On foreground return, a catch-up session starts within 5 seconds (proposal) when changes are known outstanding (new rule).
  2. Catch-up prioritizes the most recently used peer, then the rest in last-seen order (new rule).
  3. Catch-up sessions obey the same byte budgets (LSYN-012); no foreground exemption (new rule).
  4. The indicator shows catch-up as ordinary syncing; no special UI (new rule).
- **Data:** Outstanding-change flags.
- **API and events:** None.
- **UI:** Indicator syncing state.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-005, LSYN-012.
- **Acceptance:**
  - [ ] Catch-up starts promptly and respects budgets.
- **Test plan:** Background with outstanding changes, foreground, measure.
- **Sources:** Delay is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### LSYN-100 Browser tab throttling for the web app

- **Parent / sub-features:** LSYN-005.
- **What it does:** Sync scheduling under browser background-tab throttling.
- **Rules and edge cases:**
  1. Background tabs throttle timers to about 1 Hz (unverified per browser); sync scheduling accounts for it (new rule).
  2. The web app performs no local network discovery at all (aligns with folder 25 web limits); this entry covers sync scheduling only (new rule).
  3. A throttled tab delays scheduled windows; manual sync on return runs immediately (new rule).
  4. The PWA shows last-sync time honestly, including throttled gaps (new rule).
- **Data:** None.
- **API and events:** Visibility events.
- **UI:** Last-sync display.
- **Repo placement:** `apps/web/src/platform/` sync scheduler (`unknown`).
- **Dependencies:** LSYN-005.
- **Acceptance:**
  - [ ] Throttled gaps show in last-sync time.
- **Test plan:** Background the tab, return, verify.
- **Sources:** Throttle rates unverified per browser.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Display strings localized.

### LSYN-101 Background transfer completion promises

- **Parent / sub-features:** LSYN-011, LSYN-081.
- **What it does:** What the app guarantees about finishing transfers in the background.
- **Rules and edge cases:**
  1. A session started in the foreground continues to completion in the background where the OS allows (iOS background tasks, Android foreground service), within OS time limits (unverified per version) (new rule).
  2. When the OS time limit nears, the session checkpoints (LSYN-081) and pauses cleanly (new rule).
  3. The app never claims background completion it cannot guarantee; the indicator reflects possible interruption (new rule).
  4. Completion promises are per platform and listed in the sync section of the permission matrix (folder 25, 09-permission-matrix) (new rule).
- **Data:** Checkpoint state per session.
- **API and events:** None.
- **UI:** Indicator interruption hint.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-011, LSYN-081.
- **Cross-references:** Overlapping but distinct: DISC-282 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Background time-limit approach triggers clean checkpoint pause.
- **Test plan:** Background with expiring OS credit.
- **Sources:** OS time limits unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hint text localized.

### LSYN-102 Linux session and suspend handling

- **Parent / sub-features:** LSYN-099.
- **What it does:** Suspend, hibernate and logout handling on Linux.
- **Rules and edge cases:**
  1. Suspend and hibernate end active sessions with checkpoint pause; resume triggers catch-up (LSYN-099) (new rule).
  2. Lid-close behavior follows the desktop environment policy; the app adds none of its own (new rule).
  3. Session-lock screens never pause sync; lock is not suspend (aligns with folder 25, 17-app-lock-and-protection) (new rule).
  4. Systemd user-session teardown ends sessions cleanly on logout (unverified across distros) (new rule).
- **Data:** None.
- **API and events:** Logind signals.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** LSYN-099.
- **Acceptance:**
  - [ ] Suspend-resume cycles never corrupt a session.
- **Test plan:** Suspend cycle on the reference distro.
- **Sources:** Logind behavior unverified across distros.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
