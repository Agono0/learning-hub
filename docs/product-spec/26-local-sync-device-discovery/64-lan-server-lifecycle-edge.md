# 26. Local sync: LAN server lifecycle edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per server lifecycle failure mode. Server basics live in 10-lan-sync-server; these entries cover start failures, draining, crashes and identity.

### LSYN-187 Server start failure

- **Parent / sub-features:** 10-lan-sync-server.
- **What it does:** The LAN server failing to start.
- **Rules and edge cases:**
  1. Start failure retries once on an ephemeral port per LSYN-117 (new rule).
  2. Persistent failure disables the server but never the app; outbound sync keeps working (new rule).
  3. The failure surfaces in settings with the plain cause where known (new rule).
  4. Failure classes log for diagnostics (new rule).
- **Data:** Server state.
- **API and events:** None.
- **UI:** Settings notice.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** LSYN-117.
- **Acceptance:**
  - [ ] Server failure never disables outbound sync.
- **Test plan:** Port and permission fault injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### LSYN-188 Server shutdown draining

- **Parent / sub-features:** LSYN-187.
- **What it does:** Closing the server with sessions in flight.
- **Rules and edge cases:**
  1. Shutdown drains: running sessions get a checkpoint opportunity per LSYN-081 (new rule).
  2. Drain time caps at 5 seconds (proposal); remaining sessions close by checkpoint rule (new rule).
  3. New session requests refuse during drain with a retry-later signal (new rule).
  4. Forced termination (OS kill) is handled by checkpoint rules, not drain (new rule).
- **Data:** None.
- **API and events:** Drain events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** LSYN-081, LSYN-187.
- **Acceptance:**
  - [ ] Shutdown never truncates data mid-chunk.
- **Test plan:** Shutdown during active sessions.
- **Sources:** Drain cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-189 Server crash and restart

- **Parent / sub-features:** LSYN-187.
- **What it does:** The server process dying mid-operation.
- **Rules and edge cases:**
  1. A crashed server restarts automatically once; a second crash disables it per LSYN-187 (new rule).
  2. Inbound sessions during downtime fail at the peer with retry per LSYN-083 (new rule).
  3. Discovery announcements stop while the server is down so peers do not dial a dead server (new rule).
  4. Restart re-registers discovery announcements (new rule).
- **Data:** Crash counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** LSYN-083, LSYN-187.
- **Acceptance:**
  - [ ] Announcements never point at a dead server.
- **Test plan:** Server kill testing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-190 Multiple app instances on one machine

- **Parent / sub-features:** LSYN-187.
- **What it does:** Two copies of the app on one host.
- **Rules and edge cases:**
  1. Single-instance rules (PLAT-241 family) prevent ordinary duplicates; permitted cases (work profile, dual app) run separate servers on separate ports (new rule).
  2. Instances are distinct identities per DISC-095 (new rule).
  3. Instances on one machine discover each other like any peers (new rule).
  4. Port allocation per LSYN-117 keeps instances conflict-free (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** DISC-095, LSYN-117, PLAT-241.
- **Cross-references:** Overlapping but distinct: DISC-067 is canonical for the general two-installs case; DISC-263 covers the two-profile angle. This entry owns the LAN-server single-instance rules.
- **Acceptance:**
  - [ ] Co-hosted instances coexist without conflicts.
- **Test plan:** Dual-instance run.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-191 Server resource limits

- **Parent / sub-features:** LSYN-187.
- **What it does:** Bounding server memory and connections.
- **Rules and edge cases:**
  1. Concurrent inbound sessions cap (proposal 4); excess requests queue or refuse with retry-later (new rule).
  2. Server memory stays bounded by streaming payloads, never buffering whole transfers (new rule).
  3. Connection leaks are guarded by idle timeouts (proposal 60 seconds) (new rule).
  4. Limit breaches log for diagnostics (new rule).
- **Data:** Connection table.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** LSYN-187.
- **Acceptance:**
  - [ ] Connection floods never exhaust the host.
- **Test plan:** Connection flood rig.
- **Sources:** Caps are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-192 Server during system sleep

- **Parent / sub-features:** LSYN-102, LSYN-187.
- **What it does:** The host sleeping with the server up.
- **Rules and edge cases:**
  1. Sleep ends the server per platform power rules; announcements stop per LSYN-189 (new rule).
  2. Wake restarts the server and announcements automatically (new rule).
  3. Wake-on-LAN style wakeups are never requested by the app (new rule).
  4. Sleep during drain completes the drain rules where the OS permits, else checkpoints (new rule).
- **Data:** None.
- **API and events:** Power events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** LSYN-102, LSYN-188, LSYN-189.
- **Acceptance:**
  - [ ] Sleep-wake cycles restore the server cleanly.
- **Test plan:** Sleep cycle testing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-193 Server identity and certificate rotation

- **Parent / sub-features:** DISC-091, LSYN-187.
- **What it does:** Rotating the server's TLS identity.
- **Rules and edge cases:**
  1. Rotation follows the opportunistic renewal in DISC-091 (new rule).
  2. Rotation mid-session never breaks the session; new sessions get the new identity (new rule).
  3. Peers pin by device keys, not leaf certificates, so rotation is invisible (new rule).
  4. Rotation events log for diagnostics (new rule).
- **Data:** Certificate records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/tls.ts` (`new`).
- **Dependencies:** DISC-091, LSYN-187.
- **Acceptance:**
  - [ ] Rotation is invisible to peers.
- **Test plan:** Rotation mid-session.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-194 Server telemetry

- **Parent / sub-features:** LSYN-133, LSYN-187.
- **What it does:** Measuring server health.
- **Rules and edge cases:**
  1. Metrics record session counts, durations, bytes and failure classes; no content (aligns with LSYN-040) (new rule).
  2. Server uptime and restart counts feed release evidence (new rule).
  3. Opt-out silences server metrics (LSYN-144) (new rule).
  4. Aggregation follows LSYN-133 rules (new rule).
- **Data:** Aggregated metrics.
- **API and events:** Metrics events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** LSYN-133, LSYN-144, LSYN-187.
- **Acceptance:**
  - [ ] Server metrics carry no content.
- **Test plan:** Metrics capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
