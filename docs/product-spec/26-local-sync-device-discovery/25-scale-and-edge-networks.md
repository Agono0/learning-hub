# 26. Local sync: scale and edge networks

**Status:** reachable - `packages/core/src/discovery/network-state.ts` exists and the import graph reaches it; `packages/core/tests/discovery-browse-responder.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per scale or edge-network concern.

### LSYN-062 First sync of a large library

- **Parent / sub-features:** LSYN-006, LSYN-012.
- **What it does:** The first full sync between two devices with a large existing library.
- **Rules and edge cases:**
  1. First sync moves metadata newest-first so the recent library is usable within seconds; older chunks follow in the background (new rule).
  2. The indicator shows first-sync mode explicitly with an estimate in items, not bytes (LSYN-036 exception; new rule).
  3. First sync obeys the same budget and pause rules (LSYN-012); a paused first sync resumes as a first sync, still newest-first (new rule).
  4. The app stays fully usable during first sync; reads never wait for the transfer (new rule).
- **Data:** First-sync flag per pair (`new`).
- **API and events:** First-sync progress events.
- **UI:** Indicator mode.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-006, LSYN-012, LSYN-036.
- **Acceptance:**
  - [ ] Recent items are usable within seconds.
  - [ ] Reads never block on the transfer.
- **Test plan:** Large-library simulation (proposal: 50k items) with the harness.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator copy localized.

### LSYN-063 IPv6-only and dual-stack networks

- **Parent / sub-features:** DISC-022.
- **What it does:** Discovery and sync on IPv6-only or mixed networks.
- **Rules and edge cases:**
  1. mDNS works over IPv6 link-local (ff02::fb) exactly as over IPv4 (224.0.0.251); the responder binds both where available (RFC 6762 section 3 via research section 4.1; verified addresses).
  2. An IPv6-only network is fully supported; no rule anywhere assumes IPv4 literals (new rule).
  3. Session URLs carry interface addresses from the responder, never hard-coded families (DISC-021 loopback guidance applies to LAN sessions too; new rule).
  4. Logs record the address family per session for diagnostics (LSYN-039).
- **Data:** None new.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/responder.ts` (`new`).
- **Dependencies:** DISC-022, DISC-021.
- **Acceptance:**
  - [ ] Discovery and sync work on an IPv6-only LAN.
- **Test plan:** IPv6-only network walkthrough.
- **Sources:** RFC 6762 via `../research/local-discovery-sync-08.md` (verified addresses); rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-064 Mesh and multi-hop networks

- **Parent / sub-features:** DISC-022.
- **What it does:** Discovery on mesh Wi-Fi systems with multiple access points.
- **Rules and edge cases:**
  1. Consumer mesh systems forward multicast between nodes; discovery treats the mesh as one LAN (new rule).
  2. Some mesh systems filter multicast between bands or nodes; symptoms and fallback match client isolation (DISC-047) and the same error copy applies (new rule).
  3. A device roaming between mesh nodes mid-session follows the network-change rules (DISC-049).
  4. The app never recommends mesh settings changes; fallback paths (LSYN-042) are the answer (aligns with DISC-047 rule 3).
- **Data:** None.
- **API and events:** None.
- **UI:** None beyond DISC-047 copy.
- **Repo placement:** `packages/core/src/discovery/network-state.ts` (`new`).
- **Dependencies:** DISC-047, DISC-049, LSYN-042.
- **Acceptance:**
  - [ ] Mesh filtering surfaces the isolation copy.
- **Test plan:** Two-node mesh walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-064 Airplane mode with local radios

- **Parent / sub-features:** DISC-022, LSYN-056.
- **What it does:** Local sync when the device is in airplane mode with Wi-Fi or Bluetooth re-enabled.
- **Rules and edge cases:**
  1. Airplane mode with Wi-Fi re-enabled is a valid sync network: discovery and sessions proceed normally (new rule).
  2. Airplane mode with only Bluetooth re-enabled limits the session to BLE rules (LSYN-043).
  3. Full airplane mode (no radios) shows the Nearby sheet in offline-mode state (LSYN-035) with copy explaining local sync needs Wi-Fi or Bluetooth, not internet (new rule).
  4. The app never asks the user to disable airplane mode; it asks only to enable a local radio (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Sheet state copy.
- **Repo placement:** `packages/core/src/discovery/network-state.ts` (`new`).
- **Dependencies:** LSYN-035, LSYN-043, LSYN-056.
- **Acceptance:**
  - [ ] Sync completes in airplane mode with Wi-Fi on.
  - [ ] Copy asks for a local radio, never internet.
- **Test plan:** Airplane-mode walkthroughs in all three radio states.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.
