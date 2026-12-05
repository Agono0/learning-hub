# 26. Local sync: network environment edge cases

**Status:** reachable - `packages/core/src/local-sync/trust.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-trust.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per network-environment failure mode. Basics live in 17-network-environments (DISC-045..049); these entries cover hotel and airport networks, enterprise proxies, double NAT, carrier-grade NAT and roaming.

### DISC-244 Hotel and airport Wi-Fi

- **Parent / sub-features:** 17-network-environments.
- **What it does:** Hostile captive-portal networks.
- **Rules and edge cases:**
  1. These networks commonly isolate clients; detection follows DISC-114 (new rule).
  2. Portal interaction follows DISC-045 and DISC-222 (new rule).
  3. Session timers on such networks (proposal: renew checks hourly) detect mid-stay disconnects (new rule).
  4. The environment class records for support diagnostics (new rule).
- **Data:** Environment class.
- **API and events:** None.
- **UI:** Guidance state.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-045, DISC-114, DISC-222.
- **Acceptance:**
  - [ ] Hostile venues degrade with guidance.
- **Test plan:** Venue simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### DISC-245 Enterprise 802.1X networks

- **Parent / sub-features:** DISC-047.
- **What it does:** Authenticated enterprise LANs.
- **Rules and edge cases:**
  1. 802.1X networks may filter multicast; detection follows DISC-207 rules (new rule).
  2. Certificate-based network auth is the OS's concern; the app never handles it (new rule).
  3. Admin documentation lists requirements per PLAT-625 in folder 25 (new rule).
  4. Enterprise policy restrictions follow 23-enterprise-policy in folder 25 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-047, DISC-207, PLAT-625.
- **Acceptance:**
  - [ ] Enterprise networks have a documented path.
- **Test plan:** Enterprise lab network.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### DISC-246 Double NAT home networks

- **Parent / sub-features:** 46-nat-and-firewall.
- **What it does:** Router behind router.
- **Rules and edge cases:**
  1. Double NAT within one household usually keeps multicast working; failures follow ordinary isolation detection (aligns with DISC-114) (new rule).
  2. Peers on different NAT segments behave as isolated networks (new rule).
  3. The diagnostics bundle records the NAT topology hint (proposal: gateway count) (new rule).
  4. Guidance copy covers the common double-router fix (new rule).
- **Data:** Topology hints.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-114.
- **Acceptance:**
  - [ ] Double NAT gets a clear explanation.
- **Test plan:** Double-NAT lab.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### DISC-247 Carrier-grade NAT and cellular

- **Parent / sub-features:** DISC-046.
- **What it does:** Cellular-only scenarios.
- **Rules and edge cases:**
  1. Cellular interfaces skip mDNS discovery entirely; cloud relay is the path (aligns with 22-lan-and-cloud-interaction) (new rule).
  2. Metered rules apply per LSYN-080 (new rule).
  3. Hotspot-host devices may bridge cellular to local clients; detection follows DISC-234 (new rule).
  4. Cellular-only peer pairs never attempt LAN discovery cycles (aligns with DISC-015 budgets) (new rule).
- **Data:** Interface class.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-015, DISC-234, LSYN-080.
- **Acceptance:**
  - [ ] Cellular never wastes battery on mDNS.
- **Test plan:** Cellular-only tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-248 Roaming between home access points

- **Parent / sub-features:** DISC-049.
- **What it does:** Mesh Wi-Fi handoffs.
- **Rules and edge cases:**
  1. AP roaming appears as a brief network change; sessions survive per LSYN-078 (new rule).
  2. Roam detection avoids full rediscovery; caches hold for a grace period (proposal: 30s) (aligns with DISC-132 cache rules) (new rule).
  3. Roam mid-transfer resumes per LSYN-081 (new rule).
  4. Roam frequency feeds LSYN-133 metrics (new rule).
- **Data:** Roam events.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-049, DISC-132, LSYN-078, LSYN-081, LSYN-133.
- **Acceptance:**
  - [ ] Roams are invisible to the user.
- **Test plan:** Roam simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-249 VPN split-tunnel detection

- **Parent / sub-features:** DISC-046.
- **What it does:** Knowing when LAN traffic bypasses the tunnel.
- **Rules and edge cases:**
  1. Split-tunnel detection compares interface routes; LAN-bound traffic classification follows DISC-229 (new rule).
  2. Full-tunnel detection triggers the VPN guidance state (aligns with DISC-046) (new rule).
  3. The user-facing copy names split tunneling as the fix without setup instructions (new rule).
  4. VPN state changes follow DISC-112 network-change rules (new rule).
- **Data:** VPN state.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-046, DISC-112, DISC-229.
- **Acceptance:**
  - [ ] VPN states classify correctly.
- **Test plan:** VPN matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### DISC-250 Public networks and pairing warnings

- **Parent / sub-features:** 17-network-environments.
- **What it does:** Pairing on untrusted networks.
- **Rules and edge cases:**
  1. Pairing on a network classified as public shows a one-time caution (aligns with 06-pairing-trust) (new rule).
  2. The caution never blocks; it informs (new rule).
  3. Sync encryption is unchanged by network class (aligns with LSYN-134) (new rule).
  4. The caution records in diagnostics (new rule).
- **Data:** Caution state.
- **API and events:** None.
- **UI:** Caution copy.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** LSYN-134.
- **Acceptance:**
  - [ ] Public pairing warns without blocking.
- **Test plan:** Public-network pairing test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Caution localized.

### DISC-251 Environment classification accuracy

- **Parent / sub-features:** 17-network-environments.
- **What it does:** Keeping environment guesses honest.
- **Rules and edge cases:**
  1. Environment classes (home, public, enterprise, cellular) are heuristics and labeled as such in diagnostics (new rule).
  2. Wrong classifications self-correct on new evidence (new rule).
  3. Classification never gates security decisions (aligns with LSYN-134) (new rule).
  4. Classification inputs document in the diagnostics notes (new rule).
- **Data:** Classification record.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** LSYN-134.
- **Acceptance:**
  - [ ] Misclassification never weakens security.
- **Test plan:** Misclassification tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
