# 26. Local sync: service naming and standby edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per naming and standby failure mode. Basics live in 26-service-naming-and-standby (DISC-065..067); these entries cover name collisions, standby wake behavior and multi-instance identity.

### DISC-260 Service type registration conflicts

- **Parent / sub-features:** 26-service-naming-and-standby.
- **What it does:** Our service type colliding with another app.
- **Rules and edge cases:**
  1. The service type string is unique to the app and versioned (aligns with DISC-065) (new rule).
  2. A foreign service with our type string is detected by TXT record shape and ignored (aligns with DISC-073) (new rule).
  3. Subtype registration failures log and degrade to base type (new rule).
  4. Type registration never retries in a tight loop on conflict (aligns with DISC-134) (new rule).
- **Data:** Registration state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-065, DISC-073, DISC-134.
- **Acceptance:**
  - [ ] Foreign services never confuse discovery.
- **Test plan:** Collision simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-261 Instance name stability

- **Parent / sub-features:** DISC-065.
- **What it does:** The advertised name changing over time.
- **Rules and edge cases:**
  1. Instance names derive from stable device identity, not hostnames (aligns with DISC-095) (new rule).
  2. Name conflicts on the LAN resolve with deterministic suffixes per DISC-003 (new rule).
  3. User-visible device names separate from wire instance names (new rule).
  4. Rename propagation updates the advertisement once, not per query (new rule).
- **Data:** Name records.
- **API and events:** None.
- **UI:** Device naming.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-003, DISC-065, DISC-095.
- **Acceptance:**
  - [ ] Names never flap on the wire.
- **Test plan:** Rename propagation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Device names support Arabic.

### DISC-262 Standby advertisement honesty

- **Parent / sub-features:** DISC-066.
- **What it does:** Advertising while unable to serve.
- **Rules and edge cases:**
  1. A device entering standby withdraws or marks its advertisement per platform capability (aligns with DISC-066) (new rule).
  2. Peers treat a standby-advertised device as unavailable, not lost (aligns with LSYN-091) (new rule).
  3. Wake-on-LAN style wakeups are never assumed to work (aligns with DISC-205) (new rule).
  4. Standby transitions log for diagnostics (new rule).
- **Data:** Standby state.
- **API and events:** None.
- **UI:** Last-seen display.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-066, DISC-205, LSYN-091.
- **Acceptance:**
  - [ ] Standby devices never show as online.
- **Test plan:** Standby transition tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Display localized.

### DISC-263 Multiple app instances on one machine

- **Parent / sub-features:** DISC-067.
- **What it does:** Two profiles or work profile plus personal.
- **Rules and edge cases:**
  1. Instances advertise distinct identities per profile (aligns with DISC-067) (new rule).
  2. Instances on one machine prefer loopback-free LAN transport between each other per LSYN-001 (new rule).
  3. Instance collisions during pairing disambiguate by instance id (new rule).
  4. Port allocation between instances follows LSYN-117 conflict rules (new rule).
- **Data:** Instance ids.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-067, LSYN-001, LSYN-117.
- **Cross-references:** Overlapping but distinct: DISC-067 is canonical for the general two-installs case; LSYN-190 covers the LAN-server single-instance angle. This entry owns the two-profile (work plus personal) angle.
- **Acceptance:**
  - [ ] Instances never confuse pairing.
- **Test plan:** Dual-instance tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-264 TXT record size and shape

- **Parent / sub-features:** DISC-065.
- **What it does:** Metadata in advertisements.
- **Rules and edge cases:**
  1. TXT records carry only discovery metadata, never user data (aligns with DISC-075) (new rule).
  2. Size stays within conservative bounds (proposal: 400 bytes) for compatibility (new rule).
  3. Unknown TXT keys from newer versions are ignored per LSYN-196 rules (new rule).
  4. Malformed TXT records reject per DISC-105 handling (new rule).
- **Data:** TXT schema.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-065, DISC-075, DISC-105, LSYN-196.
- **Acceptance:**
  - [ ] TXT records never leak content.
- **Test plan:** Malformed TXT tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-265 Hostname changes mid-session

- **Parent / sub-features:** DISC-261.
- **What it does:** The OS renaming the machine.
- **Rules and edge cases:**
  1. Hostname changes never affect instance identity (aligns with DISC-261) (new rule).
  2. Advertisements re-publish on hostname change events where the platform reports them (unverified per platform) (new rule).
  3. Peers resolve identity via instance id, not name (aligns with DISC-095) (new rule).
  4. Hostname churn logs for diagnostics (new rule).
- **Data:** None.
- **API and events:** Hostname events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-095, DISC-261.
- **Acceptance:**
  - [ ] Renames never break sessions.
- **Test plan:** Hostname change tests.
- **Sources:** Event availability unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-266 Sleep proxy and standby announcements

- **Parent / sub-features:** DISC-066.
- **What it does:** Other devices answering for a sleeper.
- **Rules and edge cases:**
  1. Proxied advertisements resolve per DISC-205 rules (new rule).
  2. The app distinguishes proxy presence from live presence via connection attempt outcomes (new rule).
  3. Failed wake attempts mark the device last-seen per LSYN-091 (new rule).
  4. Proxy behavior records per network in diagnostics (new rule).
- **Data:** Proxy observations.
- **API and events:** None.
- **UI:** Last-seen.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-066, DISC-205, LSYN-091.
- **Acceptance:**
  - [ ] Proxies never fake availability.
- **Test plan:** Proxy network tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-267 Naming in diagnostics and support

- **Parent / sub-features:** 26-service-naming-and-standby.
- **What it does:** Making names debuggable.
- **Rules and edge cases:**
  1. Diagnostics show instance id, wire name and display name together (new rule).
  2. Support flows ask for the display name, never the wire name (new rule).
  3. Name history keeps the last few renames for support (proposal: 5) (new rule).
  4. Names redact in shared diagnostics per privacy rules (aligns with PLAT-533 in folder 25) (new rule).
- **Data:** Name history.
- **API and events:** None.
- **UI:** Diagnostics display.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** PLAT-533.
- **Acceptance:**
  - [ ] Support can map names to devices.
- **Test plan:** Diagnostics review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Display localized.
