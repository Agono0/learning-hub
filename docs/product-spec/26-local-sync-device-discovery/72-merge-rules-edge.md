# 26. Local sync: merge rules edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per merge-rule failure mode. Basics live in 12-merge-rules (LSYN-029..034) and 43-conflict-storms (LSYN-104..110); these entries cover list ordering, tombstone races, attachment edge cases and surfacing boundaries.

### LSYN-203 List reorder conflicts

- **Parent / sub-features:** 12-merge-rules.
- **What it does:** Two devices reordering the same list.
- **Rules and edge cases:**
  1. List order merges with fractional or equivalent positions, never by whole-list replacement (aligns with LSYN-029) (new rule).
  2. Concurrent reorders interleave deterministically; no items duplicate or vanish (new rule).
  3. Position values rebalance when precision runs out (new rule).
  4. Reorder storms rate-limit per LSYN-105 (new rule).
- **Data:** Position values.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-029, LSYN-105.
- **Acceptance:**
  - [ ] Concurrent reorders never lose items.
- **Test plan:** Concurrent reorder matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-204 Tombstone resurrection races

- **Parent / sub-features:** LSYN-031.
- **What it does:** A delete racing a delayed update.
- **Rules and edge cases:**
  1. Deletes win over concurrent updates per LSYN-008 with the tombstone carrying causal metadata (aligns with LSYN-031) (new rule).
  2. An update arriving after its item's tombstone drops with a log, never resurrects silently (new rule).
  3. User-visible resurrection requires explicit undelete, which writes a new item version (aligns with LSYN-106) (new rule).
  4. Tombstone retention follows LSYN-119 under churn (new rule).
- **Data:** Tombstones.
- **API and events:** None.
- **UI:** Undelete affordance.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-008, LSYN-031, LSYN-106, LSYN-119.
- **Acceptance:**
  - [ ] Deletes never lose to late updates silently.
- **Test plan:** Delete-update race tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Undelete UI localized.

### LSYN-205 Attachment reference orphans

- **Parent / sub-features:** LSYN-032.
- **What it does:** Metadata pointing at missing binaries.
- **Rules and edge cases:**
  1. An item whose attachment binary is missing shows a placeholder with retry (aligns with LSYN-032) (new rule).
  2. Orphan detection runs lazily on access and in a background sweep (new rule).
  3. Orphans never block item sync; the reference and binary sync independently (new rule).
  4. Sweep findings feed LSYN-041 sync health metrics (new rule).
- **Data:** Orphan records.
- **API and events:** None.
- **UI:** Placeholder with retry.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-032, LSYN-041.
- **Acceptance:**
  - [ ] Orphans surface and recover without blocking.
- **Test plan:** Orphan injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Placeholder localized.

### LSYN-206 Conflict surfacing fatigue

- **Parent / sub-features:** LSYN-033.
- **What it does:** Too many conflicts shown at once.
- **Rules and edge cases:**
  1. Conflict surfacing batches per sync session, one summary instead of per-item prompts (aligns with LSYN-033) (new rule).
  2. Auto-resolved conflicts never prompt; only genuine ambiguity surfaces (aligns with LSYN-110 guarantee verification) (new rule).
  3. Surfacing frequency limits per LSYN-108 telemetry and fatigue rules (new rule).
  4. The conflict center lists unresolved items with age and device origin (new rule).
- **Data:** Conflict queue.
- **API and events:** None.
- **UI:** Conflict center.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-033, LSYN-108, LSYN-110.
- **Acceptance:**
  - [ ] Surfacing is batched and rare.
- **Test plan:** Conflict flood tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Conflict center localized.

### LSYN-207 Device-local data boundaries

- **Parent / sub-features:** LSYN-034.
- **What it does:** Data that must never leave the device.
- **Rules and edge cases:**
  1. Device-local flags are part of the schema and survive merges untouched (aligns with LSYN-034) (new rule).
  2. A sync payload containing device-local fields fails validation per LSYN-195 rules (new rule).
  3. The boundary audits per release against the schema (new rule).
  4. Examples (session state, local caches) document in the merge notes (new rule).
- **Data:** Local flags.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-034, LSYN-195.
- **Acceptance:**
  - [ ] Device-local data never appears on the wire.
- **Test plan:** Schema leak audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-208 Item event history bounds

- **Parent / sub-features:** LSYN-030.
- **What it does:** Unbounded event history growth.
- **Rules and edge cases:**
  1. Per-item history compacts after a bound (proposal: 100 events) keeping the latest state intact (aligns with LSYN-030) (new rule).
  2. Compaction is deterministic so all peers converge (new rule).
  3. History needed for audit features marks separately and never compacts (new rule).
  4. Compaction metrics feed LSYN-041 (new rule).
- **Data:** Compacted history.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-030, LSYN-041.
- **Acceptance:**
  - [ ] History bounds never diverge peers.
- **Test plan:** Convergence-under-compaction tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-209 Merge storm circuit breaking

- **Parent / sub-features:** 43-conflict-storms.
- **What it does:** Two peers fighting over the same item.
- **Rules and edge cases:**
  1. Per-item merge frequency above a threshold (proposal: 10 per minute) trips a circuit breaker per LSYN-105 (new rule).
  2. Tripped items pin the current winner and queue changes for a cooldown (new rule).
  3. The user sees the pinned state in the conflict center (aligns with LSYN-206) (new rule).
  4. Breaker trips feed LSYN-133 metrics (new rule).
- **Data:** Breaker state.
- **API and events:** None.
- **UI:** Pinned state.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-105, LSYN-133, LSYN-206.
- **Acceptance:**
  - [ ] Storms break instead of burning the battery.
- **Test plan:** Storm simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Pinned state localized.

### LSYN-210 Merge correctness verification

- **Parent / sub-features:** LSYN-110.
- **What it does:** Proving convergence in testing.
- **Rules and edge cases:**
  1. Randomized convergence tests run with shuffled operation orders per LSYN-110 (new rule).
  2. Any divergence is a release blocker with a minimized repro recorded (new rule).
  3. Model checks cover delete-update races, reorder storms and compaction interplay (new rule).
  4. Results record per release in the testing notes (new rule).
- **Data:** Test records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-110.
- **Acceptance:**
  - [ ] Convergence is proven, not assumed.
- **Test plan:** Convergence suite runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
