# 26. Local sync: power and thermal edge cases

**Status:** reachable - `packages/core/src/local-sync/power.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-power-thermal.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per power and thermal failure mode. Basics live in 27-power-and-thermal (LSYN-065..067); these entries cover battery-saver interaction, thermal pause behavior, charging boosts and measurement honesty.

### DISC-252 Battery saver interaction

- **Parent / sub-features:** 27-power-and-thermal.
- **What it does:** OS battery saver modes.
- **Rules and edge cases:**
  1. Battery saver detection per platform reduces discovery and background sync (aligns with DISC-015) (new rule).
  2. User-initiated sync still runs, with a note that saver is active (new rule).
  3. Saver entry and exit log for diagnostics (new rule).
  4. Saver-specific behavior documents per platform in 44-platform-version-records in folder 25 (new rule).
- **Data:** Saver state.
- **API and events:** Saver events.
- **UI:** Saver note.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** DISC-015.
- **Acceptance:**
  - [ ] Saver mode degrades without confusion.
- **Test plan:** Saver matrix per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Note localized.

### DISC-253 Thermal pause and resume

- **Parent / sub-features:** LSYN-066.
- **What it does:** Throttling pausing sync work.
- **Rules and edge cases:**
  1. Thermal pressure pauses transfers at checkpoints per LSYN-081 (aligns with LSYN-066) (new rule).
  2. Paused transfers show the thermal reason in status (aligns with DISC-243) (new rule).
  3. Resume is automatic when pressure clears (new rule).
  4. Thermal events count in LSYN-133 metrics (new rule).
- **Data:** Thermal state.
- **API and events:** Thermal events.
- **UI:** Pause reason.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** LSYN-066, LSYN-081, LSYN-133, DISC-243.
- **Acceptance:**
  - [ ] Thermal pauses never lose data.
- **Test plan:** Thermal simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Reason localized.

### DISC-254 Charging-state boosts

- **Parent / sub-features:** LSYN-067.
- **What it does:** Doing more while plugged in.
- **Rules and edge cases:**
  1. Charging raises discovery and sync budgets per LSYN-067 (new rule).
  2. Boosts apply to background work first, never to security-sensitive retries (aligns with LSYN-221) (new rule).
  3. Unplugging mid-boost finishes the current chunk, then reverts (new rule).
  4. Boost behavior is visible in verbose diagnostics (new rule).
- **Data:** Charging state.
- **API and events:** Charging events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** LSYN-067, LSYN-221.
- **Acceptance:**
  - [ ] Boosts never surprise the user.
- **Test plan:** Charging transition tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-255 Power measurement honesty

- **Parent / sub-features:** LSYN-065.
- **What it does:** Trusting our own power numbers.
- **Rules and edge cases:**
  1. Power cost measurements name their method and error bounds (aligns with LSYN-065) (new rule).
  2. Estimates never present as measurements in reports (new rule).
  3. Measurement runs document device, OS and conditions (new rule).
  4. Regression thresholds (proposal: 10 percent) flag releases with worse power cost (new rule).
- **Data:** Measurement records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** LSYN-065.
- **Acceptance:**
  - [ ] Power claims are backed by recorded runs.
- **Test plan:** Measurement protocol review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-256 Background execution budget sharing

- **Parent / sub-features:** 42-background-limits.
- **What it does:** Discovery competing with sync for background time.
- **Rules and edge cases:**
  1. Background time budgets allocate between discovery and sync with sync priority (aligns with 42-background-limits) (new rule).
  2. Starved discovery degrades to manual-refresh-first behavior (new rule).
  3. Budget splits log per platform (new rule).
  4. iOS and Android budget mechanics document per platform (aligns with DISC-098, DISC-099) (new rule).
- **Data:** Budget records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** DISC-098, DISC-099.
- **Acceptance:**
  - [ ] Background work never starves silently.
- **Test plan:** Budget competition tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-257 Wake lock discipline

- **Parent / sub-features:** 27-power-and-thermal.
- **What it does:** Holding the device awake for transfers.
- **Rules and edge cases:**
  1. Wake locks hold only during active transfers, never during idle discovery (new rule).
  2. Every wake lock has a timeout and a release audit (new rule).
  3. Stuck locks are a release-blocking bug class (new rule).
  4. Lock hold time feeds LSYN-133 metrics (new rule).
- **Data:** Lock records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** LSYN-133.
- **Acceptance:**
  - [ ] No stuck wake locks ship.
- **Test plan:** Lock leak tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-258 Low-battery hard limits

- **Parent / sub-features:** DISC-252.
- **What it does:** Behavior near empty battery.
- **Rules and edge cases:**
  1. Below a threshold (proposal: 10 percent) background sync and discovery pause (new rule).
  2. In-flight transfers checkpoint and pause per LSYN-081 (new rule).
  3. User-initiated sync asks for confirmation naming the battery level (new rule).
  4. Limits reset when charging resumes (aligns with DISC-254) (new rule).
- **Data:** Battery state.
- **API and events:** Battery events.
- **UI:** Confirmation.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** DISC-252, DISC-254, LSYN-081.
- **Acceptance:**
  - [ ] Low battery never kills mid-transfer work.
- **Test plan:** Low-battery simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Confirmation localized.

### DISC-259 Power regression test protocol

- **Parent / sub-features:** 37-release-testing.
- **What it does:** Catching power regressions before release.
- **Rules and edge cases:**
  1. A standardized idle-with-discovery scenario runs per release on reference devices (aligns with DISC-255) (new rule).
  2. Transfer-power scenarios cover small and large payloads (new rule).
  3. Results compare against the recorded baseline per DISC-255 (new rule).
  4. Regressions beyond threshold block release or document a waiver (aligns with LSYN-167 rollout gates) (new rule).
- **Data:** Test records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** LSYN-167, DISC-255.
- **Acceptance:**
  - [ ] Power regressions surface before release.
- **Test plan:** Release protocol runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
