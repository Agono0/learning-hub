# 26. Local sync: testing and simulation hooks

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per testing facility. These exist so every rule in this folder is checkable without two physical devices.

### LSYN-046 Simulated peer harness

- **Parent / sub-features:** DISC-020.
- **What it does:** A test harness that simulates nearby devices without real radios.
- **Rules and edge cases:**
  1. The harness registers fake peers into the responder registry with controllable fields: name, features, transport support, trust state (new rule).
  2. Simulated peers never appear outside debug builds; the harness is compiled out of release builds (new rule).
  3. The harness can script peer behavior: appear, vanish, change TXT record, drop mid-session (covers DISC-002 through DISC-004 and LSYN-011 tests).
  4. Every scripted scenario is declarative and kept in the repo next to the tests (new rule).
- **Data:** None persisted.
- **API and events:** Debug-only registry injection API.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/test-harness.ts` (`new`, debug-gated).
- **Dependencies:** DISC-020, DISC-002.
- **Acceptance:**
  - [ ] Release builds contain no harness code.
  - [ ] Scenarios cover appear, vanish, change, drop.
- **Test plan:** The harness is the test plan for this folder.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-047 Discovery traffic recorder

- **Parent / sub-features:** LSYN-039.
- **What it does:** Capturing discovery traffic for test assertions.
- **Rules and edge cases:**
  1. Debug builds can record raw advertisement and probe traffic to a file, with the same redaction as diagnostics (DISC-016) applied on write (new rule).
  2. Recordings power the acceptance tests that assert exact packet behavior (goodbye packets, probing, duty cycling) (new rule).
  3. Recording is off by default and time-boxed to proposal 10 minutes per capture (new rule).
  4. Recordings never leave the device except as user-initiated exports (LSYN-040 rules apply).
- **Data:** Capture files in the debug log directory.
- **API and events:** None.
- **UI:** Debug menu toggle.
- **Repo placement:** `packages/core/src/discovery/recorder.ts` (`new`, debug-gated).
- **Dependencies:** DISC-016, LSYN-039.
- **Acceptance:**
  - [ ] Captures are redacted and time-boxed.
- **Test plan:** Capture content audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-048 Clock skew simulator

- **Parent / sub-features:** LSYN-007.
- **What it does:** Testing HLC merge under controlled clock skew.
- **Rules and edge cases:**
  1. Tests can inject a clock offset per simulated device from minus 5 minutes to plus 5 minutes, matching the rejection window in LSYN-007 rule 4 (new rule).
  2. The simulator covers: skew inside the window, at the boundary, and beyond it (new rule).
  3. All merge acceptance tests (LSYN-029 through LSYN-032) run once per skew class (new rule).
  4. Injected skew never touches the real device clock; it wraps the HLC source inside the merge layer only, so logs keep real timestamps.
  5. The simulator is compiled out of release builds like the rest of the harness (LSYN-046 rule 2).
- **Data:** None.
- **API and events:** Debug-only clock injection.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/test-clock.ts` (`new`, debug-gated).
- **Dependencies:** LSYN-007, LSYN-029..032.
- **Acceptance:**
  - [ ] Merge tests pass at every skew class boundary.
- **Test plan:** The simulator runs the merge suites.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-049 Network condition simulator

- **Parent / sub-features:** DISC-045..049.
- **What it does:** Simulating the network environments of file 17 of this folder.
- **Rules and edge cases:**
  1. Simulates: captive portal (internet checks fail, link-local works), VPN capture, client isolation, mid-session network change, and flapping (new rule list).
  2. Each simulation drives the real state machine in `network-state.ts`, not a mock of it, so tests exercise production code (new rule).
  3. Simulations are debug-only and scriptable per LSYN-046.
  4. Each scripted simulation names the file-17 entry whose acceptance criteria it drives, so coverage gaps show as unmapped entries.
- **Data:** None.
- **API and events:** Debug-only network state injection.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/network-state.ts` (`new`).
- **Dependencies:** DISC-045..049, LSYN-046.
- **Acceptance:**
  - [ ] Every file-17 environment has a scripted simulation.
- **Test plan:** The simulations run the file-17 suites.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
