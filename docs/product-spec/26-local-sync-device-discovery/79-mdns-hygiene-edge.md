# 26. Local sync: mDNS hygiene edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per mDNS hygiene failure mode. Basics live in 30-mdns-hygiene (DISC-071..073); these entries cover TTL handling, cache poisoning resistance, goodbye packets and query discipline.

### DISC-268 TTL expiry and renewal

- **Parent / sub-features:** 30-mdns-hygiene.
- **What it does:** Records aging out of caches.
- **Rules and edge cases:**
  1. Records refresh at 80 percent of TTL per convention (aligns with DISC-072) (new rule).
  2. Expired records evict silently; active sessions re-resolve on demand (new rule).
  3. TTLs from peers are clamped to sane bounds (proposal: 10s to 2h) (new rule).
  4. Renewal failures degrade the peer to last-seen per LSYN-091 (new rule).
- **Data:** Cache entries.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-072, LSYN-091.
- **Acceptance:**
  - [ ] Expiry never disrupts active sessions.
- **Test plan:** TTL expiry tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-269 Goodbye packet handling

- **Parent / sub-features:** DISC-072.
- **What it does:** Peers announcing departure.
- **Rules and edge cases:**
  1. Goodbye packets (zero TTL) flush the record immediately (aligns with DISC-072) (new rule).
  2. Goodbyes from spoofed sources verify against the record source before flushing (aligns with DISC-073) (new rule).
  3. Missed goodbyes age out via TTL per DISC-268 (new rule).
  4. Goodbye storms rate-limit per DISC-134 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-072, DISC-073, DISC-134, DISC-268.
- **Acceptance:**
  - [ ] Goodbyes flush fast and safely.
- **Test plan:** Goodbye injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-270 Cache poisoning resistance

- **Parent / sub-features:** DISC-073.
- **What it does:** Malicious records on the LAN.
- **Rules and edge cases:**
  1. Records are provisional until verified by connection and handshake (aligns with DISC-073) (new rule).
  2. Conflicting records for one instance id quarantine both (aligns with DISC-039) (new rule).
  3. Poisoning attempts log as security events (aligns with 50-security-edge) (new rule).
  4. Cache entries never grant trust; trust comes from pairing (aligns with LSYN-134) (new rule).
- **Data:** Quarantine list.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-039, DISC-073, LSYN-134.
- **Cross-references:** Overlapping but distinct: DISC-333 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Poisoned caches never grant access.
- **Test plan:** Poisoning rig tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-271 Query discipline on busy networks

- **Parent / sub-features:** DISC-071.
- **What it does:** Being a good multicast citizen.
- **Rules and edge cases:**
  1. Queries use known-answer suppression and exponential intervals (aligns with DISC-071) (new rule).
  2. One-shot queries for user actions are direct and bounded (new rule).
  3. Continuous querying never runs in the background (aligns with DISC-015) (new rule).
  4. Query traffic volume feeds LSYN-133 metrics (new rule).
- **Data:** Query stats.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-015, DISC-071, LSYN-133.
- **Acceptance:**
  - [ ] Our queries never add materially to noise.
- **Test plan:** Traffic measurement tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-272 Duplicate record handling

- **Parent / sub-features:** DISC-073.
- **What it does:** Same service, multiple records.
- **Rules and edge cases:**
  1. Duplicates merge by instance id with newest-first ordering (aligns with DISC-073) (new rule).
  2. Address conflicts within duplicates resolve per DISC-228 ordering (new rule).
  3. Persistent duplicates log as a network anomaly (new rule).
  4. Duplicate-driven flapping damps per DISC-134 (new rule).
- **Data:** Record sets.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-073, DISC-134, DISC-228.
- **Acceptance:**
  - [ ] Duplicates never flap the UI.
- **Test plan:** Duplicate injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-273 Legacy unicast responses

- **Parent / sub-features:** 30-mdns-hygiene.
- **What it does:** QU-bit and legacy unicast quirks.
- **Rules and edge cases:**
  1. Legacy unicast responses are accepted when valid (unverified per responder) (new rule).
  2. Our responder supports QU queries where the platform stack allows (unverified) (new rule).
  3. Responder capabilities record per platform in diagnostics (new rule).
  4. Failures fall back to ordinary multicast behavior (new rule).
- **Data:** Capability records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-071.
- **Acceptance:**
  - [ ] Unicast quirks never break discovery.
- **Test plan:** Responder matrix.
- **Sources:** Stack behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-274 mDNS across VLAN boundaries

- **Parent / sub-features:** 30-mdns-hygiene.
- **What it does:** Reflectors and repeaters between VLANs.
- **Rules and edge cases:**
  1. Reflected mDNS works when the reflector preserves record shape; failures follow isolation detection per DISC-114 (new rule).
  2. Reflected records mark as reflected in diagnostics when detectable (new rule).
  3. The app never depends on reflector presence (new rule).
  4. Admin guidance covers reflector configuration per PLAT-625 in folder 25 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-114, PLAT-625.
- **Acceptance:**
  - [ ] VLAN setups get clear guidance.
- **Test plan:** Reflector lab test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### DISC-275 Record flush on network change

- **Parent / sub-features:** DISC-112.
- **What it does:** Cache validity after switching networks.
- **Rules and edge cases:**
  1. Network change flushes interface-scoped records immediately (aligns with DISC-112) (new rule).
  2. Instance-identity records persist across networks (they are identity, not location) (aligns with DISC-095) (new rule).
  3. Post-change rediscovery runs a bounded burst per DISC-015 (new rule).
  4. Flush and rediscovery events log for diagnostics (new rule).
- **Data:** Cache partitions.
- **API and events:** Network events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-015, DISC-095, DISC-112.
- **Acceptance:**
  - [ ] Stale records never survive a network switch.
- **Test plan:** Network switch tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
