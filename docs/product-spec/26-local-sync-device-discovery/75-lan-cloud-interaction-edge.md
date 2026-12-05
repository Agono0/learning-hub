# 26. Local sync: LAN and cloud interaction edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per LAN-cloud interaction failure mode. Basics live in 22-lan-and-cloud-interaction (LSYN-054..057); these entries cover cursor divergence, precedence races, reconciliation timing and path switching.

### LSYN-211 Cursor divergence between paths

- **Parent / sub-features:** 22-lan-and-cloud-interaction.
- **What it does:** LAN and cloud cursors drifting apart.
- **Rules and edge cases:**
  1. Cursors are per path and never merged into one (aligns with LSYN-054) (new rule).
  2. A stale LAN cursor after long cloud-only periods catches up incrementally (new rule).
  3. Cursor resets are logged with cause (new rule).
  4. Divergence detection compares applied-operation sets, not timestamps (aligns with DISC-218) (new rule).
- **Data:** Per-path cursors.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-054, DISC-218.
- **Acceptance:**
  - [ ] Divergence heals without duplicates.
- **Test plan:** Divergence simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-212 Precedence races

- **Parent / sub-features:** LSYN-055.
- **What it does:** Both paths delivering at once.
- **Rules and edge cases:**
  1. LAN-preferred precedence never drops cloud-delivered operations (aligns with LSYN-055) (new rule).
  2. Duplicate delivery across paths dedupes by operation id (new rule).
  3. Precedence is about transport choice, not data authority; merge rules decide data (aligns with 12-merge-rules) (new rule).
  4. Path switches mid-session follow LSYN-128 migration (new rule).
- **Data:** Operation id set.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-055, LSYN-128.
- **Acceptance:**
  - [ ] Dual delivery never duplicates.
- **Test plan:** Dual-path delivery tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-213 Reconciliation after offline LAN period

- **Parent / sub-features:** LSYN-056.
- **What it does:** Cloud catching up after LAN-only days.
- **Rules and edge cases:**
  1. Cloud reconnect triggers a reconciliation pass, not a full re-sync (aligns with LSYN-056) (new rule).
  2. Reconciliation progress shows in sync status per LSYN-036 (new rule).
  3. Conflicts found in reconciliation follow LSYN-033 surfacing (new rule).
  4. Reconciliation is resumable after interruption per LSYN-081 (new rule).
- **Data:** Reconciliation state.
- **API and events:** None.
- **UI:** Progress state.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-033, LSYN-036, LSYN-056, LSYN-081.
- **Acceptance:**
  - [ ] Reconciliation converges visibly.
- **Test plan:** Offline-days simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### LSYN-214 Device leaving local sync

- **Parent / sub-features:** LSYN-057.
- **What it does:** A device unpairing or disabling local sync.
- **Rules and edge cases:**
  1. Remaining peers stop offering LAN paths for the departed device (aligns with LSYN-057) (new rule).
  2. The departed device falls back to cloud-only without data loss (new rule).
  3. Departure while a session runs ends the session per LSYN-078 (new rule).
  4. Departure records feed LSYN-091 orphan handling (new rule).
- **Data:** Departure records.
- **API and events:** Departure events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-057, LSYN-078, LSYN-091.
- **Acceptance:**
  - [ ] Departures never strand sessions.
- **Test plan:** Mid-session departure tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-215 Cloud outage with healthy LAN

- **Parent / sub-features:** 22-lan-and-cloud-interaction.
- **What it does:** Cloud down, LAN up.
- **Rules and edge cases:**
  1. Cloud outage never affects LAN sync operation (aligns with LSYN-054 independence) (new rule).
  2. Features requiring cloud degrade with clear per-feature states (new rule).
  3. The outage status distinguishes cloud-down from fully-offline (aligns with PLAT-759 in folder 25) (new rule).
  4. Recovery triggers LSYN-213 reconciliation (new rule).
- **Data:** Outage state.
- **API and events:** None.
- **UI:** Status state.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-054, LSYN-213, PLAT-759.
- **Acceptance:**
  - [ ] LAN keeps working through cloud outages.
- **Test plan:** Cloud-outage simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### LSYN-216 Path selection policy transparency

- **Parent / sub-features:** LSYN-055.
- **What it does:** Explaining which path carried what.
- **Rules and edge cases:**
  1. Diagnostics show per-session path usage (LAN bytes, cloud bytes) (aligns with LSYN-133) (new rule).
  2. The user-facing status names the active path when it matters (metered, slow) (new rule).
  3. Policy defaults (LAN preferred, cloud fallback) document in settings (new rule).
  4. Policy overrides per network class follow DISC-247 and LSYN-080 (new rule).
- **Data:** Path usage stats.
- **API and events:** None.
- **UI:** Path display.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-055, LSYN-080, LSYN-133, DISC-247.
- **Acceptance:**
  - [ ] Path choices are explainable.
- **Test plan:** Path display tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Display localized.

### LSYN-217 Simultaneous path failures

- **Parent / sub-features:** 22-lan-and-cloud-interaction.
- **What it does:** Both paths down.
- **Rules and edge cases:**
  1. Dual failure shows one unified offline state, not two errors (aligns with PLAT-351 in folder 25) (new rule).
  2. Recovery of either path resumes work per its own cursor (aligns with LSYN-211) (new rule).
  3. Dual-failure duration feeds LSYN-041 health metrics (new rule).
  4. Queued work persists across restarts (new rule).
- **Data:** Queue state.
- **API and events:** None.
- **UI:** Offline state.
- **Repo placement:** `packages/core/src/local-sync/coordinator.ts` (`new`).
- **Dependencies:** LSYN-041, LSYN-211, PLAT-351.
- **Acceptance:**
  - [ ] Dual failure is one clear state.
- **Test plan:** Dual-failure tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.

### LSYN-218 Cloud-assisted LAN discovery

- **Parent / sub-features:** 22-lan-and-cloud-interaction.
- **What it does:** Cloud hints helping LAN pairing.
- **Rules and edge cases:**
  1. Cloud may hint that a peer exists; LAN discovery still proves presence locally (new rule).
  2. Hints never substitute for LAN authentication (aligns with LSYN-134) (new rule).
  3. Stale hints expire (proposal: 24 hours) (new rule).
  4. Hints carry no content data (aligns with privacy rules in 08-limits-privacy-failures) (new rule).
- **Data:** Hint records.
- **API and events:** Hint payloads.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** LSYN-134.
- **Acceptance:**
  - [ ] Hints never bypass LAN trust.
- **Test plan:** Stale-hint tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
