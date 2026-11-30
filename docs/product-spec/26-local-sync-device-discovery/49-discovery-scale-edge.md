# 26. Local sync: discovery at scale

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per scale failure mode. Base discovery rules live in 01-discovery-mdns-dnssd and 25-scale-and-edge-networks; these entries cover what happens when networks, peer counts and churn grow.

### DISC-128 Many peers on one network

- **Parent / sub-features:** 25-scale-and-edge-networks.
- **What it does:** Discovery on networks with many app instances.
- **Rules and edge cases:**
  1. Discovery scales to 50 visible instances (proposal) without UI or network degradation (new rule).
  2. The peer list groups by vault membership so other people's instances never mix with the user's devices (new rule).
  3. Instances not in the user's trust set show as undiscoverable; the list only ever shows trusted devices (aligns with 06-pairing-trust) (new rule).
  4. Announcement traffic from many instances is absorbed by the rate limits in DISC-109 (new rule).
- **Data:** Peer list with trust filtering.
- **API and events:** None.
- **UI:** Peer list grouping.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-109.
- **Acceptance:**
  - [ ] 50-instance networks stay responsive.
- **Test plan:** 50-instance lab simulation.
- **Sources:** Scale target is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Grouping labels localized.

### DISC-129 Many devices in one vault

- **Parent / sub-features:** DISC-128.
- **What it does:** One vault with many paired devices.
- **Rules and edge cases:**
  1. A vault supports 10 paired devices (proposal) as the tested bound (new rule).
  2. Beyond the bound, pairing warns that the setup is untested, and does not block (new rule).
  3. Device list UI stays performant at the bound; virtualization kicks in per the list rules (new rule).
  4. Sync topology stays pairwise; no device count changes the protocol (new rule).
- **Data:** Device records.
- **API and events:** None.
- **UI:** Device list, pairing warning.
- **Repo placement:** `packages/core/src/local-sync/devices.ts` (`new`).
- **Dependencies:** DISC-128.
- **Acceptance:**
  - [ ] 10-device vaults pair, list and sync normally.
- **Test plan:** 10-device vault rig.
- **Sources:** Bound is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### DISC-130 Peer churn on unstable networks

- **Parent / sub-features:** DISC-128.
- **What it does:** Peers appearing and vanishing rapidly.
- **Rules and edge cases:**
  1. Peer add and remove events debounce (proposal 2 seconds) so flapping interfaces do not churn the UI (new rule).
  2. Churning peers do not trigger sync attempts until stable for one debounce window (new rule).
  3. Last-seen updates on every sighting feed LSYN-091 staleness (new rule).
  4. Churn counters log per network for observability (new rule).
- **Data:** Debounce timers.
- **API and events:** Peer add and remove events.
- **UI:** Stable peer list.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-128, LSYN-091.
- **Acceptance:**
  - [ ] Flapping peers never flicker the list or storm syncs.
- **Test plan:** Scripted peer flapping.
- **Sources:** Debounce window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-131 Duplicate service names on one network

- **Parent / sub-features:** 26-service-naming-and-standby.
- **What it does:** Two devices announcing the same service name.
- **Rules and edge cases:**
  1. Name conflicts resolve per mDNS renaming rules; the instance identity, not the name, identifies the device (aligns with 26-service-naming-and-standby).
  2. Renamed instances update the peer list identity without user visibility (new rule).
  3. A device that cannot secure any unique name still syncs; names are display-only (new rule).
  4. Persistent conflicts log for diagnostics with instance IDs only (new rule).
- **Data:** Instance identity mapping.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** 26-service-naming-and-standby entries.
- **Acceptance:**
  - [ ] Name conflicts never break identification.
- **Test plan:** Forced name collision.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-132 mDNS cache growth bounds

- **Parent / sub-features:** 09-mdns-querier.
- **What it does:** Keeping the discovery cache bounded.
- **Rules and edge cases:**
  1. The cache holds at most 500 records (proposal) with LRU eviction (new rule).
  2. Evicted records re-resolve on demand; eviction is invisible (new rule).
  3. Cache memory stays under 5 MB (proposal) regardless of network size (new rule).
  4. Cache stats feed the diagnostics bundle counters (new rule).
- **Data:** Bounded cache.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** 09-mdns-querier entries.
- **Acceptance:**
  - [ ] Cache bounds hold on saturated networks.
- **Test plan:** Saturated announcement environment.
- **Sources:** Bounds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-133 Stale cache entry expiry

- **Parent / sub-features:** DISC-132.
- **What it does:** Removing dead records.
- **Rules and edge cases:**
  1. Records expire per their TTL; expired records re-query before use (new rule).
  2. Goodbye packets flush records immediately where the network delivers them (new rule).
  3. A record that fails re-resolution three times (proposal) is dropped entirely (new rule).
  4. Expiry never removes trusted device identity, only reachability state (new rule).
- **Data:** TTL state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-132.
- **Acceptance:**
  - [ ] Stale records never produce connections to dead peers.
- **Test plan:** TTL and goodbye scenarios.
- **Sources:** Retry count is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-134 Announcement storm containment

- **Parent / sub-features:** DISC-109.
- **What it does:** The device itself misbehaving and over-announcing.
- **Rules and edge cases:**
  1. Self-announcement rate is capped (proposal 1 per second sustained) regardless of state churn (new rule).
  2. State flapping lengthens the announcement interval per the backoff in DISC-015 (new rule).
  3. A watchdog detects announcement loops and falls back to quiet mode with a log (new rule).
  4. Quiet mode exits on the next network change or app restart (new rule).
- **Data:** Announcement rate state.
- **API and events:** Watchdog log event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-015, DISC-109.
- **Cross-references:** Overlapping but distinct: DISC-319 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] A buggy state loop never floods the network.
- **Test plan:** Forced state-flap loop.
- **Sources:** Rate cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-135 Large device list performance

- **Parent / sub-features:** DISC-129.
- **What it does:** Device list rendering and lookup at the tested bound.
- **Rules and edge cases:**
  1. Device list operations (lookup, update, render) stay O(log n) or better by index, never linear scans (new rule).
  2. The list renders within one frame at the DISC-129 bound on reference devices (new rule).
  3. Sorting is stable by last-seen then name; reorder storms are debounced (new rule).
  4. Performance is regression-tested in CI with synthetic large lists (new rule).
- **Data:** Indexed device records.
- **API and events:** None.
- **UI:** Device list.
- **Repo placement:** `packages/core/src/local-sync/devices.ts` (`new`).
- **Dependencies:** DISC-129.
- **Acceptance:**
  - [ ] Bound-size lists render in one frame.
- **Test plan:** Synthetic 10-device-plus list benchmark.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** List strings localized.
