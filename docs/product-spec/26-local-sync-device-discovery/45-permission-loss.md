# 26. Local sync: permission loss mid-operation

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per way required permissions or radios can vanish mid-operation. Platform permission surfaces live in folder 25, 09-permission-matrix; these entries cover runtime loss during discovery and sync.

### DISC-110 Local network permission revoked mid-session

- **Parent / sub-features:** 05-apple-local-network.
- **What it does:** iOS or macOS local network permission revoked while syncing.
- **Rules and edge cases:**
  1. Revocation ends active sessions with the permission-lost reason, checkpointed per LSYN-081 (new rule).
  2. Discovery stops immediately; the indicator shows the permission-needed state with a settings deep link (new rule).
  3. Re-granting permission restarts discovery automatically with a burst within the duty cycle (DISC-015) (new rule).
  4. Revocation during pairing aborts the ceremony cleanly per DISC-102 (new rule).
- **Data:** None.
- **API and events:** Permission status events.
- **UI:** Permission-needed indicator state with deep link.
- **Repo placement:** `apps/native/` Apple layer (`unknown`).
- **Dependencies:** DISC-015, DISC-102, LSYN-081.
- **Acceptance:**
  - [ ] Revocation and re-grant both recover without app restart.
- **Test plan:** Toggle permission mid-session.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator and link text localized.

### DISC-111 Bluetooth radio disabled mid-operation

- **Parent / sub-features:** 04-bluetooth-le.
- **What it does:** Bluetooth turned off during BLE discovery or pairing.
- **Rules and edge cases:**
  1. Radio-off ends BLE operations without error dialogs; BLE paths go quiet and other transports continue (new rule).
  2. Pairing over BLE aborts per DISC-102; the UI offers to continue over another transport where 16-transport-selection allows (new rule).
  3. Radio-on resumes BLE discovery within the duty cycle (DISC-015) (new rule).
  4. Airplane-mode entry and exit are handled as the same radio transitions, not special cases (new rule).
- **Data:** None.
- **API and events:** Radio state events.
- **UI:** None beyond transport indicator.
- **Repo placement:** `apps/native/` Bluetooth layer (`unknown`).
- **Dependencies:** DISC-015, DISC-102.
- **Acceptance:**
  - [ ] Radio toggles never produce error dialogs or stuck state.
- **Test plan:** Radio toggle mid-pairing and mid-discovery.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Transport strings localized.

### DISC-112 Wi-Fi disabled or network change mid-session

- **Parent / sub-features:** 17-network-environments.
- **What it does:** Wi-Fi off, or a network switch, during discovery or sync.
- **Rules and edge cases:**
  1. Wi-Fi off ends LAN sessions per LSYN-078 survival rules; cellular-only devices wait for a LAN or use cloud paths if enabled (22-lan-and-cloud-interaction) (new rule).
  2. A network switch (new SSID, new subnet) ends sessions and restarts discovery immediately on the new network (new rule).
  3. The peer set is re-derived per network; peers from the old network stay known but unreachable (new rule).
  4. VPN connect and disconnect count as network changes and re-derive the peer set (aligns with 17-network-environments) (new rule).
- **Data:** Peer reachability per network.
- **API and events:** Network change events.
- **UI:** Indicator reachability states.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** LSYN-078.
- **Acceptance:**
  - [ ] Network switches re-derive peers without stale reachability.
- **Test plan:** SSID switch and VPN toggle mid-session.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### DISC-113 Notification permission revoked

- **Parent / sub-features:** folder 25, 13-notifications.
- **What it does:** Sync behavior when notification permission is lost.
- **Rules and edge cases:**
  1. Sync never depends on notification permission; loss only silences sync-status notifications (new rule).
  2. No re-prompt happens from sync surfaces; notification education owns re-prompts (folder 25, 13-notifications) (new rule).
  3. In-app indicators remain the source of truth for sync state (aligns with 14-sync-status-ui) (new rule).
  4. Re-granting resumes notifications without a restart (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform notification layers (`unknown`).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] Sync is fully usable with notifications denied.
- **Test plan:** Deny notifications, run full sync flows.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-111 Battery saver engaged mid-session

- **Parent / sub-features:** DISC-015.
- **What it does:** OS battery saver turning on during sync.
- **Rules and edge cases:**
  1. Battery saver mid-session finishes the current chunk, then pauses per DISC-015 low-battery behavior (new rule).
  2. Discovery duty cycle lengthens immediately on saver engagement (new rule).
  3. Saver exit resumes sessions on the next auto-sync window (LSYN-005), not instantly (new rule).
  4. Manual sync during saver still runs; user intent overrides (aligns with LSYN-080 rule 2) (new rule).
- **Data:** Saver state in memory.
- **API and events:** Power mode events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** DISC-015, LSYN-005, LSYN-080.
- **Acceptance:**
  - [ ] Saver transitions never corrupt sessions.
- **Test plan:** Saver toggle mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-112 App lock engaged mid-session

- **Parent / sub-features:** folder 25, 17-app-lock-and-protection.
- **What it does:** The app locking while sync is running.
- **Rules and edge cases:**
  1. App lock never pauses or exposes sync; sessions continue while locked (aligns with folder 25, 17-app-lock-and-protection) (new rule).
  2. Lock-screen surfaces show no sync content, only a generic state where the platform requires one (new rule).
  3. Unlock restores the indicator to the live session state without re-querying the vault (new rule).
  4. Automation and share-sheet entry points still fail closed while locked (aligns with PLAT-422 rule) (new rule).
- **Data:** None.
- **API and events:** Lock state events.
- **UI:** Lock screen states.
- **Repo placement:** Shared lock layer (`unknown`).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] Locked sessions continue invisibly.
- **Test plan:** Lock and unlock mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Lock screen strings localized.

### LSYN-113 Account sign-out mid-session

- **Parent / sub-features:** folder 25, 29-auth-flows-platform.
- **What it does:** Signing out while local sync is active.
- **Rules and edge cases:**
  1. Sign-out ends all sessions immediately, checkpointed per LSYN-081 (new rule).
  2. Device trust records persist across sign-out; they are device-local, not account-bound (new rule).
  3. Re-sign-in resumes sync on the next auto-sync window; trust needs no re-pairing (new rule).
  4. Wipe-on-sign-out settings (if any) follow 23-data-lifecycle and are outside this entry (new rule).
- **Data:** Trust records persist.
- **API and events:** Auth state events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-081.
- **Acceptance:**
  - [ ] Sign-out never strands a session or loses trust.
- **Test plan:** Sign-out mid-transfer, sign-in, verify resume.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-114 OS-imposed network quiescence

- **Parent / sub-features:** DISC-098, DISC-099.
- **What it does:** Platforms freezing network activity without telling the app.
- **Rules and edge cases:**
  1. Silent network freezes (iOS suspension, doze) are detected by heartbeat timeout, not by OS callbacks alone (new rule).
  2. Heartbeat timeout triggers the survival rules in LSYN-078; the cause is logged as quiescence (new rule).
  3. On wake, a reachability probe precedes any session resume; stale sockets are redialed (new rule).
  4. Quiescence detection never relies on a single signal; heartbeat, reachability and OS callbacks combine (new rule).
- **Data:** Heartbeat timers.
- **API and events:** Quiescence log events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-098, DISC-099, LSYN-078.
- **Acceptance:**
  - [ ] Silent freezes recover via heartbeat detection.
- **Test plan:** Forced quiescence on each platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
