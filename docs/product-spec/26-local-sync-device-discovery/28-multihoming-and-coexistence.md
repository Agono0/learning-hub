# 26. Local sync: multihoming and coexistence

**Status:** reachable - `packages/core/src/discovery/querier.ts` exists and the import graph reaches it; `packages/core/tests/discovery-browse-responder.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per multi-interface concern.

### DISC-068 Multihomed devices

- **Parent / sub-features:** DISC-002, DISC-022.
- **What it does:** Devices with several active interfaces (Ethernet plus Wi-Fi, docked laptops).
- **Rules and edge cases:**
  1. The responder registers on every active interface, not just the default route's interface (RFC 6762 multihoming guidance via research section 4.1; verified basis).
  2. A peer reachable on multiple interfaces produces one Nearby row, not one per interface (DISC-020 dedupe by device identity; new rule).
  3. Session setup picks the interface with the best measured path, preferring wired over wireless when both work (proposal preference order).
  4. An interface going away mid-session follows the network-change rules (DISC-049).
- **Data:** Interface list per session.
- **API and events:** None new.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/responder.ts` (`new`).
- **Dependencies:** DISC-002, DISC-020, DISC-049.
- **Acceptance:**
  - [ ] All interfaces register.
  - [ ] Multi-interface peers show one row.
- **Test plan:** Dual-interface walkthrough.
- **Sources:** RFC 6762 via `../research/local-discovery-sync-08.md` (verified basis); preference order ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-069 Congested multicast networks

- **Parent / sub-features:** DISC-002, DISC-062.
- **What it does:** Discovery reliability on busy networks with multicast loss.
- **Rules and edge cases:**
  1. Queries and announcements retransmit per RFC 6762 intervals (research section 4.1, verified); the app never invents faster retry timing.
  2. Known-answer suppression is respected: the querier does not repeat questions already answered by others on the wire (RFC behavior; verified basis).
  3. A peer that vanishes from answers without a goodbye is kept for proposal 3 missed query rounds before removal (new rule; single lost packets never remove a row).
  4. The Nearby sheet never flickers rows during transient loss (aligns with LSYN-035 rule 2).
- **Data:** Miss counters per peer in memory.
- **API and events:** None new.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/querier.ts` (`new`).
- **Dependencies:** DISC-002, DISC-004, DISC-062, LSYN-035.
- **Acceptance:**
  - [ ] One lost packet never removes a peer row.
  - [ ] Timing follows the RFC, never faster.
- **Test plan:** Packet-loss simulation.
- **Sources:** RFC 6762 via `../research/local-discovery-sync-08.md` section 4.1 (verified); miss budget ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-070 Coexistence with system mDNS responders

- **Parent / sub-features:** DISC-002, PLAT-153.
- **What it does:** Sharing port 5353 and the multicast group with the OS and other software.
- **Rules and edge cases:**
  1. The app uses the platform responder API where one exists (Android NSD, Apple Network framework, Avahi on Linux); it never binds port 5353 itself on those platforms (research sections 3.1 to 3.3; verified basis).
  2. Where no platform API exists (Windows without a system responder), the app may run its own responder that shares the port per RFC 6762 coexistence rules (verified basis; align with DISC-021).
  3. A port or group conflict with another mDNS stack logs a diagnostic and retries with backoff; it never fights for the socket (new rule).
  4. Uninstall removes all registrations; no orphan records persist on the network (aligns with PLAT-203 rule 2).
- **Data:** None.
- **API and events:** Conflict diagnostics lines.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/responder.ts` (`new`).
- **Dependencies:** DISC-002, DISC-021, PLAT-153.
- **Cross-references:** Overlapping but distinct: DISC-232 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] The app never owns port 5353 where a platform API exists.
  - [ ] Uninstall leaves no orphan records.
- **Test plan:** Coexistence walkthroughs per platform.
- **Sources:** `../research/local-discovery-sync-08.md` sections 3 and 4 (verified basis); conflict rule ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
