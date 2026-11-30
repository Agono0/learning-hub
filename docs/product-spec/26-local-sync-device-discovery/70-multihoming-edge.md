# 26. Local sync: multihoming and coexistence edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per multihoming failure mode. Basics live in 28-multihoming-and-coexistence (DISC-068..070); these entries cover address selection, VPN interplay, interface flapping and responder coexistence.

### DISC-228 Multiple usable addresses per peer

- **Parent / sub-features:** 28-multihoming-and-coexistence.
- **What it does:** A peer reachable on several interfaces.
- **Rules and edge cases:**
  1. Addresses are tried in parallel with a short stagger; the first good connection wins (aligns with DISC-068) (new rule).
  2. The winning address is remembered per network session (aligns with transport memory in LSYN-127) (new rule).
  3. Losers are cancelled cleanly; no duplicate sessions form (new rule).
  4. Address quality feeds back into ordering for the next session (new rule).
- **Data:** Address quality records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/connect.ts` (`new`).
- **Dependencies:** DISC-068, LSYN-127.
- **Acceptance:**
  - [ ] Multihomed peers connect fast without duplicates.
- **Test plan:** Multi-address race tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-229 VPN interfaces in discovery results

- **Parent / sub-features:** DISC-228.
- **What it does:** Tunnel interfaces advertising unusable addresses.
- **Rules and edge cases:**
  1. Tunnel and VPN interface addresses deprioritize below physical interfaces (new rule).
  2. Addresses that never answer are pruned after a bounded attempt count (aligns with DISC-228 rule 3) (new rule).
  3. A full-tunnel VPN that blocks LAN shows the same guidance as isolation (aligns with DISC-114) (new rule).
  4. Split-tunnel configurations work without special handling (new rule).
- **Data:** Interface classification.
- **API and events:** None.
- **UI:** Isolation guidance.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-114, DISC-228.
- **Acceptance:**
  - [ ] VPN presence never breaks discovery.
- **Test plan:** VPN topology matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### DISC-230 Interface flapping during sessions

- **Parent / sub-features:** DISC-112.
- **What it does:** Wi-Fi and cellular toggling repeatedly.
- **Rules and edge cases:**
  1. Interface changes migrate sessions per LSYN-128 (new rule).
  2. Flapping detection (proposal: 4 changes per minute) holds migrations until stable (new rule).
  3. Held sessions survive on checkpoints per LSYN-081 (new rule).
  4. Flapping events feed LSYN-133 metrics with the interface types involved (new rule).
- **Data:** Interface event log.
- **API and events:** Interface events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-112, LSYN-081, LSYN-128, LSYN-133.
- **Acceptance:**
  - [ ] Flapping never loses acknowledged data.
- **Test plan:** Flapping simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-231 IPv6-only and dual-stack peers

- **Parent / sub-features:** DISC-228.
- **What it does:** Address-family mismatches between peers.
- **Rules and edge cases:**
  1. Peers advertise all families; connection tries both per DISC-228 (new rule).
  2. A family mismatch (v4-only to v6-only) fails discovery visibly in diagnostics (new rule).
  3. Link-local v6 addresses carry the zone identifier or are skipped (unverified per platform stack) (new rule).
  4. NAT64-style translation networks behave as ordinary IPv4 (new rule).
- **Data:** Address families per peer.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/connect.ts` (`new`).
- **Dependencies:** DISC-228.
- **Acceptance:**
  - [ ] Family mismatches never hang silently.
- **Test plan:** Family matrix tests.
- **Sources:** Zone handling unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-232 Coexistence with system mDNS responders

- **Parent / sub-features:** DISC-070.
- **What it does:** Sharing multicast with the OS responder.
- **Rules and edge cases:**
  1. The app uses the system responder where available; a private responder is the fallback (aligns with DISC-070) (new rule).
  2. Responder conflicts (port 5353 in use) log and fall back without user visibility (new rule).
  3. Private responders stop when the feature is disabled (aligns with 11-settings) (new rule).
  4. Coexistence behavior documents per platform in 44-platform-version-records in folder 25 (new rule).
- **Data:** Responder mode.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-070.
- **Cross-references:** Overlapping but distinct: DISC-070 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Coexistence conflicts resolve silently.
- **Test plan:** Responder conflict tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-233 Congested multicast mitigation

- **Parent / sub-features:** DISC-069.
- **What it does:** Multicast storms drowning announcements.
- **Rules and edge cases:**
  1. Announcement intervals back off under measured congestion (aligns with DISC-069) (new rule).
  2. Query suppression (known-answer) is honored to reduce storm contribution (new rule).
  3. Congestion measurements feed the announcement scheduler (new rule).
  4. The app never retries announcements aggressively enough to add materially to a storm (aligns with DISC-134) (new rule).
- **Data:** Congestion samples.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-069, DISC-134.
- **Acceptance:**
  - [ ] The app is never a storm amplifier.
- **Test plan:** Congestion simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-234 Hotspot and tethering topologies

- **Parent / sub-features:** DISC-229.
- **What it does:** Peers across a phone hotspot.
- **Rules and edge cases:**
  1. Hotspot hosts may isolate clients; detection follows DISC-114 rules (new rule).
  2. Tethered interfaces classify as physical for address ordering (aligns with DISC-229) (new rule).
  3. Metered rules apply to tethered traffic per LSYN-080 (new rule).
  4. Topology notes record in diagnostics for support (new rule).
- **Data:** Topology notes.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-114, DISC-229, LSYN-080.
- **Acceptance:**
  - [ ] Hotspot topologies degrade predictably.
- **Test plan:** Tethering matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-235 Corporate network proxies and LAN sync

- **Parent / sub-features:** DISC-229.
- **What it does:** HTTP proxies that do not apply to LAN sync.
- **Rules and edge cases:**
  1. LAN sync sockets never route through HTTP proxies (aligns with LSYN-001 transport rules) (new rule).
  2. PAC and WPAD evaluation is skipped for direct peer connections (new rule).
  3. Proxy misconfiguration symptoms surface as ordinary unreachable peers per DISC-103 (new rule).
  4. Admin documentation lists the direct-connection requirement (aligns with PLAT-625) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/connect.ts` (`new`).
- **Dependencies:** DISC-229, LSYN-001, PLAT-625.
- **Acceptance:**
  - [ ] Proxies never intercept LAN sync.
- **Test plan:** Proxied-network test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
