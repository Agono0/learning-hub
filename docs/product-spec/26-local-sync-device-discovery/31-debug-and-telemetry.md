# 26. Local sync: debug surface and telemetry stance

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per developer-surface and data-stance concern.

### DISC-074 Local sync debug panel

- **Parent / sub-features:** LSYN-039, LSYN-046.
- **What it does:** A debug build panel showing live discovery and session state.
- **Rules and edge cases:**
  1. Shows: live records with expiry, trusted peers, active sessions with transport and stage, counters from LSYN-041 (new rule).
  2. Offers actions: force re-announce, force scan, force session retry; each maps to a real API, no hidden test hooks (new rule).
  3. The panel exists only in debug builds and is compiled out of release (aligns with LSYN-046 rule 2).
  4. The panel shows identifiers the diagnostics log redacts (DISC-016); it never writes them to logs or exports (new rule).
- **Data:** None persisted.
- **API and events:** Debug read APIs.
- **UI:** Debug panel.
- **Repo placement:** `packages/core/src/discovery/debug.ts` (`new`, debug-gated).
- **Dependencies:** LSYN-039, LSYN-041, LSYN-046, DISC-016.
- **Acceptance:**
  - [ ] Release builds contain no panel code.
  - [ ] Panel data never reaches logs.
- **Test plan:** Build audit; panel walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Debug-only, English acceptable.

### DISC-075 No-telemetry guarantee for discovery data

- **Parent / sub-features:** DISC-016.
- **What it does:** The standing rule that discovery and local sync data never feeds analytics.
- **Rules and edge cases:**
  1. No analytics event carries peer names, device identifiers, network names, addresses or session details (new rule; extends DISC-016 to every telemetry path, not only logs).
  2. Aggregate counters (session counts, failure stages) may feed opt-in product analytics only after the opt-in exists; until then nothing leaves the device (aligns with LSYN-040 rule 3).
  3. The guarantee is tested: a network audit test asserts no discovery-derived strings leave the device (new rule).
  4. This rule survives feature growth: any new analytics event schema must pass review against it (new rule).
- **Data:** None.
- **API and events:** None external.
- **UI:** None.
- **Repo placement:** Telemetry review checklist plus audit test (`new`).
- **Dependencies:** DISC-016, LSYN-040.
- **Acceptance:**
  - [ ] The network audit test passes.
- **Test plan:** The audit test itself.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-071 Bandwidth estimation and display

- **Parent / sub-features:** LSYN-020, LSYN-036.
- **What it does:** Measuring and showing transfer speed during sessions.
- **Rules and edge cases:**
  1. Speed is measured as a rolling window of proposal 5 seconds of acknowledged bytes; the first 2 seconds of a session show no estimate (proposal numbers; new rule).
  2. The indicator shows the estimate in localized units (LSYN-036) and never a fake precision beyond two significant digits (new rule).
  3. Estimates never influence transfer decisions; only measured failure and stall states do (aligns with LSYN-036 rule 4).
  4. The estimate resets on transport changes and resumes (new rule).
- **Data:** Rolling counters in memory.
- **API and events:** Progress events (LSYN-020).
- **UI:** Indicator.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-020, LSYN-036.
- **Acceptance:**
  - [ ] No estimate before the window fills.
  - [ ] Estimates reset on resume.
- **Test plan:** Window and reset unit tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Units localized.
