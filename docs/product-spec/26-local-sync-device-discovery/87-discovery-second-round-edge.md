# 26. Discovery: second-round edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per discovery failure mode beyond the first round. Basics live in 01-discovery (DISC-001, DISC-002, DISC-010, DISC-012, DISC-015, DISC-017, DISC-030); these entries cover cache churn, dense networks, stale peers and scan budgets.

### DISC-316 Cache growth under churn

- **Parent / sub-features:** DISC-132, DISC-133.
- **What it does:** Peer caches filling with dead entries.
- **Rules and edge cases:**
  1. Cache size bounds per DISC-132 with eviction by staleness (new rule).
  2. Stale entries expire per DISC-133, never persist across app restarts beyond a bound (proposal: 24h) (new rule).
  3. Churn-heavy networks (cafes, offices) stress-test cache bounds per DISC-130 (new rule).
  4. Cache eviction never removes a paired device record (aligns with LSYN-207 boundaries) (new rule).
- **Data:** Peer cache.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-132, DISC-133, DISC-130, LSYN-207.
- **Acceptance:**
  - [ ] Caches never grow unbounded.
- **Test plan:** Churn simulation per LSYN-049.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-317 Dense-network scan budgets

- **Parent / sub-features:** DISC-128, DISC-062.
- **What it does:** Hundreds of devices on one network.
- **Rules and edge cases:**
  1. Scan budgets adapt to peer density per DISC-062 (new rule).
  2. Nearby sheet caps displayed peers with an overflow affordance per DISC-010 (proposal: 20 shown) (new rule).
  3. Large device lists follow DISC-135 performance rules (new rule).
  4. Dense networks never raise advertisement rates per DISC-061 (new rule).
- **Data:** Peer records.
- **API and events:** None.
- **UI:** Nearby sheet.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-128, DISC-062, DISC-010, DISC-135, DISC-061.
- **Acceptance:**
  - [ ] Dense networks stay usable and polite.
- **Test plan:** Density simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized.

### DISC-318 Duplicate service name resolution

- **Parent / sub-features:** DISC-131.
- **What it does:** Two devices claiming the same name.
- **Rules and edge cases:**
  1. Name conflicts resolve per DISC-131 with deterministic renaming (new rule).
  2. Renamed instances keep their identity keys, names are display-only (aligns with LSYN-023) (new rule).
  3. Conflict churn (two devices flip-flopping) debounces (proposal: 5s) (new rule).
  4. Users see the resolved name, never the conflict mechanics (new rule).
- **Data:** Name records.
- **API and events:** None.
- **UI:** Device names.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-131, LSYN-023.
- **Acceptance:**
  - [ ] Name conflicts never confuse pairing.
- **Test plan:** Conflict simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Names localized.

### DISC-319 Announcement storm containment

- **Parent / sub-features:** DISC-134, DISC-109.
- **What it does:** Floods of mDNS announcements.
- **Rules and edge cases:**
  1. Inbound announcement rates cap per DISC-134 (new rule).
  2. Flooding sources quarantine per DISC-109 (new rule).
  3. Our own announcements stay within DISC-061 limits under every retry path (new rule).
  4. Storm events log per LSYN-039 with rate data only (new rule).
- **Data:** Rate records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-134, DISC-109, DISC-061, LSYN-039.
- **Cross-references:** Overlapping but distinct: DISC-134 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Storms never degrade the device.
- **Test plan:** Flood simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-320 Battery-driven scan duty cycling

- **Parent / sub-features:** DISC-015, LSYN-220.
- **What it does:** Scanning within a power budget.
- **Rules and edge cases:**
  1. Scan intervals stretch under battery pressure per DISC-015 (new rule).
  2. Duty-cycle budgets follow LSYN-220 with documented bounds (new rule).
  3. Charging restores full scan rates per LSYN-067 (new rule).
  4. Users see degraded discovery honestly in the nearby sheet per DISC-010 (new rule).
- **Data:** Scan state.
- **API and events:** None.
- **UI:** Discovery status.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-015, LSYN-220, LSYN-067, DISC-010.
- **Acceptance:**
  - [ ] Power saving never silently kills discovery.
- **Test plan:** Battery simulation per LSYN-049.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-321 Sleep and standby re-entry

- **Parent / sub-features:** DISC-066.
- **What it does:** Waking to a changed network.
- **Rules and edge cases:**
  1. Wake triggers re-probing per DISC-002, never trusts cached peers (new rule).
  2. Sleep-duration heuristics invalidate stale state per DISC-066 (new rule).
  3. Network-change events on wake restart discovery per DISC-112 rules (new rule).
  4. Wake storms (lid open/close loops) debounce per DISC-318-class debounce rules (new rule).
- **Data:** Discovery state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-066, DISC-002, DISC-112, DISC-318.
- **Acceptance:**
  - [ ] Wake always re-discovers cleanly.
- **Test plan:** Sleep-cycle matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-322 Platform responder coexistence

- **Parent / sub-features:** DISC-070, DISC-071.
- **What it does:** Sharing the network with other mDNS users.
- **Rules and edge cases:**
  1. System responders coexist per DISC-070, never restart or preempt them (new rule).
  2. Unrelated traffic ignores per DISC-071 with bounded parsing cost (new rule).
  3. Reflectors and gateways follow DISC-119 (new rule).
  4. Coexistence failures log per LSYN-039 without raw packet payloads (aligns with LSYN-146 redaction rules) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-070, DISC-071, DISC-119, LSYN-039, LSYN-146.
- **Acceptance:**
  - [ ] We are a good mDNS citizen.
- **Test plan:** Coexistence lab.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-323 Discovery observability limits

- **Parent / sub-features:** DISC-075, LSYN-039.
- **What it does:** What discovery logs may contain.
- **Rules and edge cases:**
  1. Event logs follow LSYN-039 with no personal data per DISC-075 and LSYN-014 (new rule).
  2. Recorder captures follow LSYN-047 with retention per LSYN-176 (new rule).
  3. Log rotation bounds follow LSYN-145 (new rule).
  4. Exports redact per LSYN-146 and LSYN-040 (new rule).
- **Data:** Log records.
- **API and events:** None.
- **UI:** Diagnostics export.
- **Repo placement:** `packages/local-sync/` diagnostics layer (`unknown`).
- **Dependencies:** DISC-075, LSYN-039, LSYN-047, LSYN-176, LSYN-145, LSYN-146, LSYN-040.
- **Acceptance:**
  - [ ] Discovery logs never contain personal data.
- **Test plan:** Redaction audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Export UI localized.
