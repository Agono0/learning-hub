# 26. LAN and cloud interplay: second-round edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per LAN-cloud failure mode beyond the first round. Basics live in 23-lan-cloud (LSYN-055, LSYN-056, LSYN-211..218); these entries cover path flapping, reconciliation races and transparency rules.

### DISC-340 Path flapping containment

- **Parent / sub-features:** LSYN-055, LSYN-212.
- **What it does:** LAN and cloud paths alternating rapidly.
- **Rules and edge cases:**
  1. Path switches hysteresis-dampen (proposal: 30s minimum dwell) (aligns with LSYN-055) (new rule).
  2. Precedence races resolve per LSYN-212 (new rule).
  3. Flapping never duplicates data per LSYN-211 cursor rules (new rule).
  4. Path switches log per LSYN-216 transparency rules (new rule).
- **Data:** Path records.
- **API and events:** None.
- **UI:** Sync status.
- **Repo placement:** `packages/local-sync/` path layer (`unknown`).
- **Dependencies:** LSYN-055, LSYN-212, LSYN-211, LSYN-216.
- **Acceptance:**
  - [ ] Flapping never corrupts or duplicates.
- **Test plan:** Flap simulation per LSYN-049.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-341 Offline LAN reconciliation

- **Parent / sub-features:** LSYN-056, LSYN-213.
- **What it does:** Rejoining the cloud after LAN-only operation.
- **Rules and edge cases:**
  1. Reconciliation follows LSYN-056 and LSYN-213 with cursor independence per LSYN-054 (new rule).
  2. Divergence between paths detects per LSYN-211 (new rule).
  3. Conflicts from the offline period follow LSYN-104 accumulation rules (new rule).
  4. Reconciliation progress surfaces per LSYN-036 indicator rules (new rule).
- **Data:** Cursor records.
- **API and events:** None.
- **UI:** Sync status.
- **Repo placement:** `packages/local-sync/` reconciliation layer (`unknown`).
- **Dependencies:** LSYN-056, LSYN-213, LSYN-054, LSYN-211, LSYN-104, LSYN-036.
- **Acceptance:**
  - [ ] LAN-only work always reconciles correctly.
- **Test plan:** Partition simulation per LSYN-153.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-342 Cloud outage behavior

- **Parent / sub-features:** LSYN-215.
- **What it does:** The cloud down, the LAN healthy.
- **Rules and edge cases:**
  1. LAN sync continues during cloud outage per LSYN-215 (new rule).
  2. Users see cloud status honestly per LSYN-216 (new rule).
  3. Queued cloud work bounds per LSYN-143-class buffer rules (new rule).
  4. Outage recovery reconciles per DISC-341 (new rule).
- **Data:** Queue records.
- **API and events:** None.
- **UI:** Cloud status.
- **Repo placement:** `packages/local-sync/` path layer (`unknown`).
- **Dependencies:** LSYN-215, LSYN-216, LSYN-143, DISC-341.
- **Acceptance:**
  - [ ] Cloud outage never stops local sync.
- **Test plan:** Outage simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-343 Simultaneous path failure

- **Parent / sub-features:** LSYN-217.
- **What it does:** Both paths down at once.
- **Rules and edge cases:**
  1. Dual failure follows LSYN-217 with local queueing (new rule).
  2. Queue bounds and user messaging follow LSYN-027 budget rules (new rule).
  3. Recovery order prefers LAN per LSYN-042 selection order (new rule).
  4. Failure duration metrics follow LSYN-041 health rules (new rule).
- **Data:** Queue records.
- **API and events:** None.
- **UI:** Sync status.
- **Repo placement:** `packages/local-sync/` path layer (`unknown`).
- **Dependencies:** LSYN-217, LSYN-027, LSYN-042, LSYN-041.
- **Acceptance:**
  - [ ] Dual failure never loses queued changes.
- **Test plan:** Failure matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-344 Cloud-assisted discovery limits

- **Parent / sub-features:** LSYN-218.
- **What it does:** Using the cloud to find LAN peers.
- **Rules and edge cases:**
  1. Cloud assistance follows LSYN-218 only when direct discovery fails (new rule).
  2. Assisted discovery never exposes content, only rendezvous data per LSYN-014 (new rule).
  3. Assistance states show honestly per LSYN-216 (new rule).
  4. Assistance failure falls back to manual connect per LSYN-072 (new rule).
- **Data:** Rendezvous records.
- **API and events:** None.
- **UI:** Discovery status.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** LSYN-218, LSYN-014, LSYN-216, LSYN-072.
- **Acceptance:**
  - [ ] Cloud assistance never leaks content.
- **Test plan:** Assistance matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-345 Device leaving mid-reconciliation

- **Parent / sub-features:** LSYN-214, LSYN-057.
- **What it does:** A peer departing during multi-path reconciliation.
- **Rules and edge cases:**
  1. Departure during reconciliation follows LSYN-214 with cursor preservation per LSYN-054 (new rule).
  2. Leaving-local-sync migration follows LSYN-057 (new rule).
  3. In-flight transfers abort per LSYN-045 (new rule).
  4. Tombstones from departed devices follow LSYN-119 retention (new rule).
- **Data:** Cursor records.
- **API and events:** None.
- **UI:** Device list.
- **Repo placement:** `packages/local-sync/` reconciliation layer (`unknown`).
- **Dependencies:** LSYN-214, LSYN-057, LSYN-054, LSYN-045, LSYN-119.
- **Acceptance:**
  - [ ] Departures never strand reconciliation state.
- **Test plan:** Departure matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** List localized.

### DISC-346 Path selection transparency

- **Parent / sub-features:** LSYN-216.
- **What it does:** Users understanding which path carries their data.
- **Rules and edge cases:**
  1. Active path shows in the sync UI per LSYN-216 (new rule).
  2. Path history available in diagnostics per LSYN-039 (new rule).
  3. Policy overrides follow LSYN-026 per-peer settings (new rule).
  4. Path claims in the UI match the actual transport per LSYN-216 (aligns with PLAT-103 honesty rules) (new rule).
- **Data:** Path records.
- **API and events:** None.
- **UI:** Sync status.
- **Repo placement:** `packages/local-sync/` path layer (`unknown`).
- **Dependencies:** LSYN-216, LSYN-039, LSYN-026, PLAT-103.
- **Acceptance:**
  - [ ] Users can always tell which path syncs.
- **Test plan:** UI audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-347 Metered cloud path rules

- **Parent / sub-features:** LSYN-080.
- **What it does:** Cloud sync on expensive connections.
- **Rules and edge cases:**
  1. Metered detection follows LSYN-080 with per-network profiles per LSYN-118 (new rule).
  2. LAN preference on metered uplinks follows LSYN-042 (new rule).
  3. Byte budgets follow LSYN-027 with user override per LSYN-224-class rules (new rule).
  4. Metered behavior documents per LSYN-234-class documentation rules (new rule).
- **Data:** Network profiles.
- **API and events:** None.
- **UI:** Network status.
- **Repo placement:** `packages/local-sync/` path layer (`unknown`).
- **Dependencies:** LSYN-080, LSYN-118, LSYN-042, LSYN-027, LSYN-224, LSYN-234.
- **Acceptance:**
  - [ ] Metered connections never burn budget silently.
- **Test plan:** Metered simulation per LSYN-049.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.
