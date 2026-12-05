# 26. Local sync: power and thermal behavior

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per power concern. Battery-saver and duty-cycle rules are DISC-015; these entries cover measurement, thermals and charging state.

### LSYN-065 Power cost measurement budget

- **Parent / sub-features:** DISC-015.
- **What it does:** The power budget discovery and local sync must stay within.
- **Rules and edge cases:**
  1. Continuous discovery with duty cycling (DISC-015) targets no measurable battery impact over an 8-hour idle day, proposal threshold: under 1 percent attributed battery use per platform battery stats (proposal).
  2. Active sync sessions may use full throughput; the budget applies to idle discovery, not transfers (new rule).
  3. The budget is verified per platform on reference devices before release, and results are recorded in the spec's test evidence (new rule).
  4. If the budget is exceeded on a platform, the duty cycle lengthens automatically per DISC-015's low-battery behavior until measurement is back in budget (new rule).
- **Data:** Measurement results in test evidence docs.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Test harness and platform battery profiling (LSYN-046, LSYN-047).
- **Dependencies:** DISC-015.
- **Acceptance:**
  - [ ] Reference-device measurement meets the budget.
- **Test plan:** Battery profiling runs per platform.
- **Sources:** Budget numbers are proposals; platform battery-stats APIs unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-066 Thermal throttling behavior

- **Parent / sub-features:** LSYN-065, LSYN-012.
- **What it does:** What sync does when the device reports thermal pressure.
- **Rules and edge cases:**
  1. Under thermal pressure, transfer rate reduces and chunked transfers lengthen their inter-chunk gaps (new rule; platform thermal-state APIs, unverified per platform).
  2. Severe thermal state pauses sessions with the same resume semantics as network pause (LSYN-011); the indicator shows the thermal reason (new rule).
  3. Discovery duty cycling halves again under thermal pressure, stacked with battery-saver behavior (DISC-015) (new rule).
  4. Thermal rules never apply to plugged-in devices with no thermal pressure; charging state alone is not a trigger (new rule).
- **Data:** None persisted.
- **API and events:** Thermal-state subscription per platform.
- **UI:** Indicator reason.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-015, LSYN-011, LSYN-012.
- **Acceptance:**
  - [ ] Sessions pause and resume under severe thermal state.
  - [ ] Charging alone never triggers throttling.
- **Test plan:** Thermal-state simulation per platform.
- **Sources:** Platform thermal APIs unverified; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator reason localized.

### LSYN-067 Charging-state sync boosts

- **Parent / sub-features:** LSYN-005, LSYN-066.
- **What it does:** Whether charging changes sync behavior.
- **Rules and edge cases:**
  1. On charger, scheduled auto-sync (LSYN-005) may run immediately instead of waiting for its window (new rule).
  2. On charger, the byte budget per session stays; charging never lifts LSYN-012 (new rule).
  3. Background scanning duty cycle stays the same on charger; discovery cost is radio cost, not just battery (aligns with DISC-061) (new rule).
  4. Unplugging mid-session never fails the session: scheduling returns to normal windows, and a running session continues under ordinary budgets.
- **Data:** Charging state in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-005, LSYN-012, DISC-061.
- **Acceptance:**
  - [ ] Scheduled sync runs promptly on charger.
  - [ ] Budgets never lift on charger.
- **Test plan:** Charging-state simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
