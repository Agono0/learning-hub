# 26. Local sync: Apple discovery edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per Apple-specific discovery failure mode. Basics live in 05-apple-local-network and 01-discovery-mdns-dnssd; these entries cover Bonjour quirks, AWDL, managed networks and privacy-manifest constraints.

### DISC-204 Local network permission granularity

- **Parent / sub-features:** 05-apple-local-network.
- **What it does:** The iOS local network permission in detail.
- **Rules and edge cases:**
  1. Denial disables mDNS entirely; the app detects denial by API state, not by timeout guesses (unverified per iOS version) (new rule).
  2. Denial shows a banner with a settings deep link (aligns with DISC-110 and PLAT-451) (new rule).
  3. Permission resets after OS upgrades follow PLAT-498 (new rule).
  4. The permission prompt is only requested when the user enables local sync (aligns with education rules in 58-first-run-education-edge) (new rule).
- **Data:** Permission state.
- **API and events:** Permission events.
- **UI:** Banner and deep link.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** DISC-110, PLAT-451, PLAT-498.
- **Acceptance:**
  - [ ] Denial is detected and explained, never silent.
- **Test plan:** Permission state matrix.
- **Sources:** Detection APIs unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.

### DISC-205 Bonjour sleep proxy interactions

- **Parent / sub-features:** 26-service-naming-and-standby.
- **What it does:** Macs sleeping while advertised.
- **Rules and edge cases:**
  1. Sleep-proxied advertisements (Apple TV, HomePod answering for a sleeping Mac) resolve to a waking or unreachable host; unreachability follows ordinary rules (DISC-103) (new rule).
  2. The app never depends on proxy wake behavior (unverified per network) (new rule).
  3. A sleeping Mac shows as last-seen, not as online (aligns with LSYN-091) (new rule).
  4. Wake on network access is the OS's decision; the app never forces it (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Last-seen display.
- **Repo placement:** `apps/native/src-tauri` macOS layer (`unknown`).
- **Dependencies:** DISC-103, LSYN-091.
- **Acceptance:**
  - [ ] Sleeping devices never show as online.
- **Test plan:** Sleep-proxy network test.
- **Sources:** Proxy behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-206 AWDL interference with infrastructure Wi-Fi

- **Parent / sub-features:** DISC-205.
- **What it does:** Apple Wireless Direct Link disrupting throughput.
- **Rules and edge cases:**
  1. AWDL (AirDrop and similar) can degrade Wi-Fi throughput; sync adapts rate per LSYN-082 (new rule).
  2. The app never toggles AWDL; it is the OS's subsystem (new rule).
  3. Throughput dips correlated with AWDL log as environmental, not errors (new rule).
  4. Persistent degradation falls back per transport rules without user visibility (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-205, LSYN-082.
- **Acceptance:**
  - [ ] AWDL interference never fails sessions.
- **Test plan:** AWDL-active transfer test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-207 Managed network multicast filtering

- **Parent / sub-features:** DISC-114.
- **What it does:** Enterprise Apple networks filtering multicast.
- **Rules and edge cases:**
  1. Filtered multicast behaves like client isolation (DISC-114) and shows the same education state (new rule).
  2. MDM-configured networks may allow specific services; the app cannot influence that (new rule).
  3. Manual connect (32-manual-connect) is the fallback (new rule).
  4. Documentation for admins lists the needed multicast and port allowances (aligns with PLAT-625) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Education state.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-114, PLAT-625.
- **Acceptance:**
  - [ ] Filtered networks fall back with guidance.
- **Test plan:** Filtered multicast lab network.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education localized.

### DISC-208 Personal hotspot interference

- **Parent / sub-features:** DISC-206.
- **What it does:** iPhone hotspot mode changing network behavior.
- **Rules and edge cases:**
  1. A device in hotspot mode may isolate clients; behavior follows DISC-114 detection (new rule).
  2. Hotspot-connected devices sync to the hotspot host where permitted (unverified per iOS version) (new rule).
  3. Metered rules (LSYN-080) apply to hotspot traffic (new rule).
  4. Hotspot transitions count as network changes (DISC-112) (new rule).
- **Data:** None.
- **API and events:** Network events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-112, DISC-114, LSYN-080.
- **Acceptance:**
  - [ ] Hotspot scenarios degrade predictably.
- **Test plan:** Hotspot topology tests.
- **Sources:** Behavior unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-209 Apple mDNS noise from other devices

- **Parent / sub-features:** DISC-134.
- **What it does:** Homes full of Apple devices announcing.
- **Rules and edge cases:**
  1. The querier filters to the app's service type at the API level; other services never process (aligns with 09-mdns-querier) (new rule).
  2. High announcement rates from unrelated devices are absorbed by DISC-109 and DISC-134 limits (new rule).
  3. Cache bounds (DISC-132) assume noisy Apple-rich networks as the common case (new rule).
  4. Noise levels log in diagnostics counters (new rule).
- **Data:** Noise counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-109, DISC-132, DISC-134.
- **Acceptance:**
  - [ ] Noisy networks never degrade discovery.
- **Test plan:** High-noise network simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-210 macOS versus iOS discovery differences

- **Parent / sub-features:** DISC-204.
- **What it does:** Same framework, different behavior.
- **Rules and edge cases:**
  1. macOS has no local-network prompt of the iOS kind; behavior differences document per platform (unverified per version) (new rule).
  2. Background limits differ per DISC-098 and DISC-101; discovery expectations differ accordingly (new rule).
  3. Test matrices cover both platforms independently (new rule).
  4. A behavior assumed identical but differing is a spec bug; matrix evidence decides (aligns with PLAT-452 records) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** DISC-098, DISC-101, DISC-204, PLAT-452.
- **Acceptance:**
  - [ ] Platform differences are recorded, not assumed.
- **Test plan:** Per-platform matrix runs.
- **Sources:** Behavior unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-211 Privacy manifest and declaration compliance

- **Parent / sub-features:** DISC-204.
- **What it does:** App-store privacy rules around local networking.
- **Rules and edge cases:**
  1. Local network usage declares in the privacy manifest and App Store answers accurately (new rule).
  2. Multicast entitlement, if used, is justified and documented (unverified requirement status) (new rule).
  3. Declarations update when discovery features change (new rule).
  4. Compliance review is part of release checklist (65-signing-distribution-edge in folder 25) (new rule).
- **Data:** Declaration records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** App metadata (`unknown`).
- **Dependencies:** DISC-204, PLAT-657.
- **Acceptance:**
  - [ ] Declarations match actual behavior.
- **Test plan:** Release checklist audit.
- **Sources:** Entitlement requirement unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
