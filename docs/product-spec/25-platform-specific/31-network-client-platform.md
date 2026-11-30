# 25. Platform-specific: network client behavior

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per general networking concern. Local-sync network behavior lives in folder 26; these entries cover cloud and general traffic.

### PLAT-350 HTTP client and proxy support

- **Parent / sub-features:** PLAT-001, PLAT-040, PLAT-080.
- **What it does:** How the app reaches the network on each platform.
- **Rules and edge cases:**
  1. Each platform uses its native HTTP stack; the desktop shell uses the system proxy configuration automatically, never a hard-coded direct connection (new rule).
  2. Proxy authentication challenges surface through the platform's own dialog; the app never handles proxy credentials itself (new rule).
  3. Request timeouts are proposal 15 seconds for reads and 60 seconds for uploads, with retry only for idempotent requests (proposal numbers; new rule).
  4. Every request carries the app version in a user agent; no device identifiers ride any header (aligns with DISC-016).
- **Data:** None.
- **API and events:** None.
- **UI:** Proxy dialogs from the platform.
- **Repo placement:** Platform network layers (`unknown`: confirm per platform).
- **Dependencies:** DISC-016.
- **Acceptance:**
  - [ ] System proxies work without app settings.
  - [ ] No device identifier in headers.
- **Test plan:** Proxy walkthrough; header audit.
- **Sources:** Platform HTTP conventions; timeouts are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-351 Offline detection per platform

- **Parent / sub-features:** PLAT-350.
- **What it does:** How each platform decides the app is offline.
- **Rules and edge cases:**
  1. Offline state comes from failed requests plus the platform connectivity hint, never the hint alone: a captive portal can report connected (aligns with DISC-045) (new rule).
  2. The offline indicator appears within proposal 2 seconds of detection and clears on the first successful request (new rule).
  3. Web uses the browser online event plus request failure; the event alone never flips the state (new rule).
  4. Offline never blocks local features: local sync (folder 26) and local data stay fully usable (aligns with LSYN-056).
- **Data:** Connectivity state in memory.
- **API and events:** Offline-change event.
- **UI:** Offline indicator.
- **Repo placement:** Platform network layers (`unknown`).
- **Dependencies:** DISC-045, LSYN-056.
- **Acceptance:**
  - [ ] Captive portals do not read as online.
  - [ ] Local features work offline.
- **Test plan:** Portal and airplane-mode walkthroughs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator localized.

### PLAT-352 TLS requirements per platform

- **Parent / sub-features:** PLAT-350.
- **What it does:** Transport security floors for app traffic.
- **Rules and edge cases:**
  1. All cloud traffic is TLS-only on every platform; cleartext is never enabled, including for local development builds against production (new rule).
  2. iOS App Transport Security exceptions: none in the shipped app (new rule).
  3. Android cleartext opt-in: disabled in the shipped manifest (new rule).
  4. Certificate pinning is out of scope for v1; the platform trust store is the floor (scope rule).
  5. Local sync TLS for loopback and LAN sessions follows DISC-021 and DISC-012, which are separate from this entry.
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform manifests and network config (existing, extend).
- **Dependencies:** DISC-021, DISC-012.
- **Acceptance:**
  - [ ] No cleartext path exists in shipped builds.
- **Test plan:** Manifest audit; MITM walkthrough.
- **Sources:** Platform ATS and cleartext conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-353 Background network access per platform

- **Parent / sub-features:** PLAT-003, PLAT-021, PLAT-350.
- **What it does:** When the app may use the network in the background.
- **Rules and edge cases:**
  1. Background network work runs only through the platform schedulers (WorkManager, BGTaskScheduler, desktop idle timers); no raw background sockets (aligns with PLAT-003 and PLAT-021).
  2. Background transfers are resumable and budget-aware; a killed transfer resumes without re-sending acknowledged data (aligns with LSYN-011).
  3. The app never keeps a wake lock solely for network polling; push and scheduler wakes drive background work (new rule).
  4. Metered connections reduce background transfer sizes automatically (aligns with DISC-048 rule 3).
- **Data:** None new.
- **API and events:** Scheduler events.
- **UI:** None.
- **Repo placement:** Platform schedulers (`unknown`: confirm locations).
- **Dependencies:** PLAT-003, PLAT-021, LSYN-011, DISC-048.
- **Acceptance:**
  - [ ] No raw background sockets exist.
  - [ ] Killed transfers resume without duplication.
- **Test plan:** Background walkthroughs per platform.
- **Sources:** Platform scheduler conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
