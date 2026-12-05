# 26. Local sync: peer failure edge cases

**Status:** reachable - `packages/core/src/local-sync/trust.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-trust.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per peer-failure mode beyond the basics. Basics live in 44-peer-failure-modes (DISC-102..109); these entries cover crash timing, disappearance detection, version drift, malformed input and impersonation response.

### DISC-284 Peer crash at pairing milestones

- **Parent / sub-features:** 44-peer-failure-modes.
- **What it does:** Crashes at the worst moments of pairing.
- **Rules and edge cases:**
  1. Crashes before confirmation leave no trust state (aligns with DISC-102) (new rule).
  2. Crashes after confirmation but before key exchange retry the exchange, not the whole pairing (new rule).
  3. Crashes after key exchange resume as known peers per DISC-103 rules (new rule).
  4. Each milestone boundary has an explicit recovery path in the protocol notes (new rule).
- **Data:** Pairing state machine.
- **API and events:** None.
- **UI:** Pairing states.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-102, DISC-103.
- **Acceptance:**
  - [ ] Every milestone has a defined recovery.
- **Test plan:** Crash-per-milestone matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.

### DISC-285 Disappearance detection timing

- **Parent / sub-features:** DISC-103.
- **What it does:** How fast we notice a peer is gone.
- **Rules and edge cases:**
  1. Active sessions detect loss via transport failure within seconds (aligns with DISC-103) (new rule).
  2. Idle peers age to last-seen per TTL rules in DISC-268 (new rule).
  3. Detection timing balances against false positives on poor networks per LSYN-076 (new rule).
  4. Detection events feed LSYN-133 metrics (new rule).
- **Data:** Peer state.
- **API and events:** None.
- **UI:** Last-seen.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-103, LSYN-076, LSYN-133, DISC-268.
- **Acceptance:**
  - [ ] Loss detection is fast and rarely wrong.
- **Test plan:** Disappearance timing tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Display localized.

### DISC-286 Peer version drift

- **Parent / sub-features:** DISC-104.
- **What it does:** Peers on old versions for months.
- **Rules and edge cases:**
  1. Version compatibility windows document per release (aligns with DISC-104) (new rule).
  2. Drifting peers approaching the window edge get an update nudge (new rule).
  3. Incompatible peers fail pairing with a clear version message (new rule).
  4. Drift rates feed rollout decisions per LSYN-167 (new rule).
- **Data:** Peer versions.
- **API and events:** None.
- **UI:** Update nudge.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-104, LSYN-167.
- **Acceptance:**
  - [ ] Drift surfaces before it breaks.
- **Test plan:** Version matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Nudge localized.

### DISC-287 Malformed input containment

- **Parent / sub-features:** DISC-105.
- **What it does:** Garbage from a peer or attacker.
- **Rules and edge cases:**
  1. Malformed frames fail per LSYN-195 corruption rules (aligns with DISC-105) (new rule).
  2. Repeated malformed input rate-limits the source per LSYN-221 patterns (new rule).
  3. Malformed content never reaches the merge layer (aligns with LSYN-207 validation) (new rule).
  4. Incidents log with class, not content (aligns with PLAT-533 in folder 25) (new rule).
- **Data:** Incident counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** DISC-105, LSYN-195, LSYN-207, LSYN-221, PLAT-533.
- **Acceptance:**
  - [ ] Malformed input never propagates.
- **Test plan:** Fuzz-driven malformed tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-288 Impersonation response

- **Parent / sub-features:** DISC-106.
- **What it does:** A device claiming another's identity.
- **Rules and edge cases:**
  1. Identity proof failures fail the session closed per LSYN-134 (aligns with DISC-106) (new rule).
  2. Duplicate identity detection follows DISC-095 (new rule).
  3. Repeated impersonation attempts from one source rate-limit and alert per LSYN-221 (new rule).
  4. Incidents surface in security review notes per 50-security-edge (new rule).
- **Data:** Incident records.
- **API and events:** Security events.
- **UI:** Security notice.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-095, DISC-106, LSYN-134, LSYN-221.
- **Acceptance:**
  - [ ] Impersonation never succeeds silently.
- **Test plan:** Impersonation rig tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### DISC-289 Clock anomaly signals

- **Parent / sub-features:** DISC-107.
- **What it does:** Weird peer clocks as a health signal.
- **Rules and edge cases:**
  1. Extreme skew flags in diagnostics per DISC-107 without blocking (new rule).
  2. Skew within tolerance follows DISC-213 handling (new rule).
  3. Anomalous time behavior patterns feed security review (aligns with DISC-288) (new rule).
  4. User messaging follows DISC-219 frequency rules (new rule).
- **Data:** Anomaly records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/clock.ts` (`new`).
- **Dependencies:** DISC-107, DISC-213, DISC-219, DISC-288.
- **Acceptance:**
  - [ ] Anomalies inform without blocking.
- **Test plan:** Anomaly injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-290 Rogue advertisement response

- **Parent / sub-features:** DISC-109.
- **What it does:** Floods from a bad actor or broken device.
- **Rules and edge cases:**
  1. Flood containment follows DISC-134 (aligns with DISC-109) (new rule).
  2. Contained sources list in diagnostics with first-seen time (new rule).
  3. Containment never blocks legitimate peers (new rule).
  4. Persistent floods suggest network investigation in guidance (new rule).
- **Data:** Containment list.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-109, DISC-134.
- **Acceptance:**
  - [ ] Floods never take down discovery.
- **Test plan:** Flood simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### DISC-291 Peer failure reporting UX

- **Parent / sub-features:** 44-peer-failure-modes.
- **What it does:** Telling the user about peer problems.
- **Rules and edge cases:**
  1. Failure reports name the peer, the failure class and the next step (aligns with DISC-239) (new rule).
  2. Transient failures never notify; persistent ones surface once (aligns with DISC-237) (new rule).
  3. Reports link to the troubleshooting flow in 18-first-run-education (new rule).
  4. All peer-failure copy reviews for blame-free tone (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Failure notices.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** DISC-237, DISC-239.
- **Acceptance:**
  - [ ] Reports are rare, clear and kind.
- **Test plan:** Copy review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.
