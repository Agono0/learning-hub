# 26. Local sync: status surfaces

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per place the user sees local sync state. Every surface reads the same state machine; no surface invents its own status.

### LSYN-035 Nearby sheet states

- **Parent / sub-features:** DISC-001, DISC-020.
- **What it does:** The states the Nearby sheet can show and their exact behavior.
- **Rules and edge cases:**
  1. States: scanning, results, empty, permission-needed, unsupported, offline-mode; exactly one visible at a time (new rule).
  2. Scanning shows a spinner and never a fake peer list; results show live rows that update in place, never a full-list flicker (new rule).
  3. Empty after proposal 10 seconds of scanning shows the empty copy with a manual-refresh action and the pairing-code entry.
  4. Permission-needed and unsupported states deep-link per platform (PLAT-150 through PLAT-153).
  5. Row order is stable: trusted first, then by signal or recency; rows never reshuffle while the user is reading (new rule).
- **Data:** Discovery session state only.
- **API and events:** Responder registry events (DISC-020).
- **UI:** Nearby sheet.
- **Repo placement:** Sheet UI (`unknown`: confirm component location).
- **Dependencies:** DISC-020, PLAT-150, PLAT-151.
- **Acceptance:**
  - [ ] Exactly one state visible at a time.
  - [ ] List updates in place without flicker.
- **Test plan:** State machine unit tests; UI snapshot tests per state.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet fully localized and RTL-checked.

### LSYN-036 Sync-in-progress indicator

- **Parent / sub-features:** LSYN-006.
- **What it does:** The indicator shown while a LAN sync session runs.
- **Rules and edge cases:**
  1. Shows the peer name, direction, transferred and total bytes when known, and a cancel action; cancel is always available (LSYN-020 rule 3 covers teardown).
  2. Percent uses bytes, not record counts, so large attachments do not stall the bar (new rule).
  3. The indicator collapses to a tray item after proposal 5 seconds of no interaction and re-expands on tap.
  4. A stalled session (no progress for proposal 30 seconds) shows a stalled state, not a frozen bar.
- **Data:** Session stats from LSYN-020.
- **API and events:** Progress events per session.
- **UI:** Indicator plus tray item.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`) plus UI.
- **Dependencies:** LSYN-020, LSYN-006.
- **Acceptance:**
  - [ ] Cancel works at every point.
  - [ ] Stall shows a distinct state.
- **Test plan:** Progress and stall injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Byte formatting localized; indicator mirrors in RTL.

### LSYN-037 Sync completion and failure toasts

- **Parent / sub-features:** LSYN-020.
- **What it does:** The end-of-session messages.
- **Rules and edge cases:**
  1. Success shows records merged and duration; no toast for zero-change sessions (auto-sync stays silent, LSYN-005 rule 4).
  2. Failure names the stage that failed (connect, authenticate, transfer, merge) in plain words; raw error codes stay in logs (new rule).
  3. Failure toasts offer retry when the stage is retryable; merge-stage failures never auto-retry (a merge error needs a log look first) (new rule).
  4. Toast copy never contains peer IP addresses or ports.
- **Data:** None persisted.
- **API and events:** Session end events (LSYN-020).
- **UI:** Toasts.
- **Repo placement:** UI layer (`unknown`: confirm toast system).
- **Dependencies:** LSYN-020.
- **Acceptance:**
  - [ ] Zero-change auto-sync stays silent.
  - [ ] Failure toasts name the stage without codes.
- **Test plan:** Stage-failure injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toasts localized.

### LSYN-038 Local sync section in settings

- **Parent / sub-features:** LSYN-021 through LSYN-028.
- **What it does:** The settings group holding every local sync control.
- **Rules and edge cases:**
  1. Groups the toggles and pickers in this order: advertise, stealth, background scan, screen-off advertising, per-peer modes link, byte budget, attachments on demand, instance name (new rule; matches the settings entries).
  2. Every control shows its current effective state including overrides (battery saver, stealth) with the reason named inline.
  3. Settings changes apply live; none requires an app restart (new rule).
  4. The section is searchable in settings search by localized keywords (new rule).
- **Data:** Settings rows per the settings entries.
- **API and events:** As LSYN-021.
- **UI:** Settings section.
- **Repo placement:** `apps/web/app/settings` (`unknown`: confirm route).
- **Dependencies:** LSYN-021..028.
- **Acceptance:**
  - [ ] Overrides show with reasons inline.
  - [ ] All changes apply without restart.
- **Test plan:** Settings integration tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Section localized; search keywords localized.
