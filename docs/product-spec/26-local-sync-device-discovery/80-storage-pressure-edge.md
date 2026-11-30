# 26. Local sync: storage pressure edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per storage-pressure failure mode. Basics live in 41-storage-pressure (LSYN-093..098); these entries cover preflight accuracy, mid-sync exhaustion, temp hygiene, cache eviction and peer signaling.

### LSYN-227 Preflight accuracy

- **Parent / sub-features:** 41-storage-pressure.
- **What it does:** Estimating space before a transfer.
- **Rules and edge cases:**
  1. Preflight estimates include the payload plus working overhead (proposal: 110 percent) (aligns with LSYN-093) (new rule).
  2. Unknown-size transfers preflight against a configurable minimum (new rule).
  3. Preflight failures name required and available space (new rule).
  4. Estimates never block transfers that would fit; conservative only when unknown (new rule).
- **Data:** Estimates.
- **API and events:** None.
- **UI:** Preflight error.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-093.
- **Acceptance:**
  - [ ] Preflight never blocks a fitting transfer.
- **Test plan:** Boundary-size tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error localized.

### LSYN-228 Mid-sync disk full recovery

- **Parent / sub-features:** LSYN-094.
- **What it does:** Disk filling during transfer.
- **Rules and edge cases:**
  1. ENOSPC mid-sync pauses at the last checkpoint per LSYN-081 (aligns with LSYN-094) (new rule).
  2. The paused state names the space needed to continue (new rule).
  3. Resume re-preflights per LSYN-227 before continuing (new rule).
  4. Repeated ENOSPC on one peer records in transport memory (LSYN-127) (new rule).
- **Data:** Pause state.
- **API and events:** None.
- **UI:** Paused state.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-081, LSYN-094, LSYN-127, LSYN-227.
- **Acceptance:**
  - [ ] Full disks never corrupt partial transfers.
- **Test plan:** ENOSPC injection mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.

### LSYN-229 Temp file hygiene

- **Parent / sub-features:** LSYN-095.
- **What it does:** Transfer temp files leaking.
- **Rules and edge cases:**
  1. Temp files live in one known directory per platform (aligns with LSYN-095) (new rule).
  2. Startup sweeps stale temp files older than a bound (proposal: 24h) (new rule).
  3. Crash-interrupted transfers resume from or discard their temp files deterministically (new rule).
  4. Temp usage counts toward quota accounting per LSYN-097 (new rule).
- **Data:** Temp registry.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-095, LSYN-097.
- **Acceptance:**
  - [ ] Temp files never accumulate unboundedly.
- **Test plan:** Crash-then-sweep tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-230 Cache eviction ordering

- **Parent / sub-features:** LSYN-096.
- **What it does:** Choosing what to drop under pressure.
- **Rules and edge cases:**
  1. Eviction order: stale derived data, then old caches, then least-recently-used attachments (aligns with LSYN-096) (new rule).
  2. Source data and in-flight transfer state never evict (new rule).
  3. Eviction frees until a target headroom (proposal: 10 percent free) (new rule).
  4. Eviction runs log what was dropped (new rule).
- **Data:** Eviction log.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/storage.ts` (`new`).
- **Dependencies:** LSYN-096.
- **Acceptance:**
  - [ ] Eviction never drops user data.
- **Test plan:** Eviction ordering tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-231 Quota accounting honesty

- **Parent / sub-features:** LSYN-097.
- **What it does:** Keeping per-device quotas accurate.
- **Rules and edge cases:**
  1. Quota accounting reconciles against disk reality on startup (aligns with LSYN-097) (new rule).
  2. Drift between accounting and reality self-corrects with a log (new rule).
  3. Quota display in settings uses the reconciled numbers (new rule).
  4. Accounting never double-counts shared attachments (new rule).
- **Data:** Quota ledger.
- **API and events:** None.
- **UI:** Quota display.
- **Repo placement:** `packages/core/src/local-sync/storage.ts` (`new`).
- **Dependencies:** LSYN-097.
- **Acceptance:**
  - [ ] Quotas match the disk.
- **Test plan:** Drift injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Display localized.

### LSYN-232 Attachment fetch under pressure

- **Parent / sub-features:** LSYN-098.
- **What it does:** Fetching binaries when space is tight.
- **Rules and edge cases:**
  1. Attachment fetches preflight per LSYN-227 (aligns with LSYN-098) (new rule).
  2. Failed fetches leave the metadata intact with a retry affordance (aligns with LSYN-205) (new rule).
  3. Partial attachment downloads clean up per LSYN-229 (new rule).
  4. Fetches prefer eviction of stale caches over failing (aligns with LSYN-230) (new rule).
- **Data:** Fetch state.
- **API and events:** None.
- **UI:** Retry affordance.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-098, LSYN-205, LSYN-227, LSYN-229, LSYN-230.
- **Cross-references:** Overlapping but distinct: LSYN-098 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Pressure never loses attachment metadata.
- **Test plan:** Pressure fetch tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Affordance localized.

### LSYN-233 Peer exhaustion signaling

- **Parent / sub-features:** DISC-108.
- **What it does:** The other side running out of space.
- **Rules and edge cases:**
  1. Peers signal low-storage states in the protocol per DISC-108 (new rule).
  2. Senders pause large transfers to an exhausted peer with a clear state (new rule).
  3. The state clears when the peer signals recovery (new rule).
  4. Exhaustion signals feed LSYN-133 metrics (new rule).
- **Data:** Peer pressure state.
- **API and events:** Pressure signals.
- **UI:** Peer state.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-108, LSYN-133.
- **Acceptance:**
  - [ ] Exhausted peers never receive doomed transfers.
- **Test plan:** Signal exchange tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.

### LSYN-234 Storage pressure documentation

- **Parent / sub-features:** 41-storage-pressure.
- **What it does:** Users understanding space usage.
- **Rules and edge cases:**
  1. Settings break down usage by class (data, attachments, caches, temp) (aligns with LSYN-231) (new rule).
  2. Cleanup actions name what they remove and what stays (new rule).
  3. Low-space guidance links from every space error (aligns with LSYN-228) (new rule).
  4. Numbers format per locale (aligns with PLAT-523 in folder 25) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Storage settings.
- **Repo placement:** `packages/core/src/local-sync/storage.ts` (`new`).
- **Dependencies:** LSYN-228, LSYN-231, PLAT-523.
- **Acceptance:**
  - [ ] Users can act on space problems.
- **Test plan:** Settings review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.
