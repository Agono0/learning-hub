# 26. Local sync: NAT, firewall and network segmentation

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per network-topology failure mode. Network environment basics live in 17-network-environments; these entries cover segmentation, filtering and addressing edge cases.

### DISC-114 AP client isolation

- **Parent / sub-features:** 17-network-environments.
- **What it does:** Guest networks and APs that block client-to-client traffic.
- **Rules and edge cases:**
  1. When client isolation blocks peer traffic, discovery answers time out and the peer set stays empty (new rule).
  2. The app detects probable isolation (mDNS visible, TCP unreachable) and shows the network-blocked education state from 18-first-run-education (new rule).
  3. The education copy suggests using the main network, never asks the user to reconfigure the router (new rule).
  4. Isolation detection retries on each network change; a fixed network clears the state automatically (new rule).
- **Data:** Isolation suspicion flag per network.
- **API and events:** None.
- **UI:** Network-blocked education state.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** 18-first-run-education entries.
- **Acceptance:**
  - [ ] Isolated networks produce the education state, not silent emptiness.
- **Test plan:** Isolated AP test rig.
- **Sources:** Detection heuristic is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education copy localized.

### DISC-115 VLAN and subnet segmentation

- **Parent / sub-features:** DISC-114.
- **What it does:** Devices on different subnets or VLANs of one network.
- **Rules and edge cases:**
  1. mDNS does not cross subnet boundaries without a reflector; cross-subnet peers are unreachable by default (new rule).
  2. Manual connect (32-manual-connect) is the supported path across segments (new rule).
  3. The app never attempts multicast across subnets; it does not spoof or tunnel (new rule).
  4. Segmentation symptoms share the DISC-114 education state, with copy that mentions VLANs on networks that identify as segmented (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Education state variant.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-114, 32-manual-connect entries.
- **Acceptance:**
  - [ ] Cross-subnet pairs fall back to manual connect.
- **Test plan:** Two-subnet lab network.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education copy localized.

### DISC-116 IPv6-only and link-local-only networks

- **Parent / sub-features:** 01-discovery-mdns-dnssd.
- **What it does:** Discovery on networks without IPv4.
- **Rules and edge cases:**
  1. Discovery and sync work on IPv6 link-local alone; IPv4 is never required (new rule).
  2. Dual-stack networks prefer the path that answers first; preference never hard-codes an address family (new rule).
  3. Manual connect (32-manual-connect) accepts IPv6 literals with zone identifiers where the platform requires them (new rule).
  4. An address family that disappears mid-session triggers the network-change rules (DISC-112) (new rule).
- **Data:** Per-peer address list with family.
- **API and events:** None.
- **UI:** Manual connect field.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-112.
- **Acceptance:**
  - [ ] IPv6-only networks discover and sync.
- **Test plan:** IPv6-only lab network.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-117 Firewall prompts and rules

- **Parent / sub-features:** 10-lan-sync-server.
- **What it does:** OS firewalls blocking the LAN sync server.
- **Rules and edge cases:**
  1. Platforms that prompt (Windows firewall, macOS application firewall) get a single, well-named rule request at first server start (new rule).
  2. A denied firewall rule puts the server in the same education state as DISC-114 with firewall-specific copy (new rule).
  3. The server binds only the documented port and the loopback plus LAN interfaces; it never requests broad rules (new rule).
  4. Firewall state is re-checked after OS upgrades per PLAT-496 and PLAT-497 (new rule).
- **Data:** Firewall rule state.
- **API and events:** None.
- **UI:** Education state variant.
- **Repo placement:** `apps/native/src-tauri` (`unknown`).
- **Dependencies:** PLAT-496, PLAT-497.
- **Acceptance:**
  - [ ] Denied firewall produces guidance, not silent failure.
- **Test plan:** Deny and allow firewall per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education copy localized.

### DISC-118 Corporate proxies and content filters

- **Parent / sub-features:** DISC-114.
- **What it does:** Sync on networks with intercepting proxies.
- **Rules and edge cases:**
  1. Device-to-device traffic never goes through HTTP proxies; sessions bind directly to peer addresses (new rule).
  2. Proxy environment variables are ignored for peer connections; honoring them would break direct addressing (new rule).
  3. Networks that block all peer traffic fall into the DISC-114 education state (new rule).
  4. Cloud fallback, when enabled, is the only path that may traverse proxies (aligns with 22-lan-and-cloud-interaction) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-114.
- **Acceptance:**
  - [ ] Peer connections never traverse proxies.
- **Test plan:** Proxy-forced environment simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-119 mDNS reflectors and enterprise mDNS gateways

- **Parent / sub-features:** DISC-115.
- **What it does:** Networks that run mDNS reflectors across segments.
- **Rules and edge cases:**
  1. Reflected announcements work unchanged; reflection is transparent to the querier (new rule).
  2. Reflected peers resolve to routable addresses; unresolvable reflections fall back to manual connect (new rule).
  3. The app never depends on a reflector existing; it is a bonus path only (new rule).
  4. Duplicate announcements from reflector loops are deduplicated by service instance identity (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-115.
- **Acceptance:**
  - [ ] Reflected networks discover without special handling.
- **Test plan:** Reflector-equipped lab network.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-115 Hairpin NAT on the same LAN

- **Parent / sub-features:** DISC-116.
- **What it does:** Peers reaching each other through a router that lacks hairpinning.
- **Rules and edge cases:**
  1. Peers always prefer LAN addresses over any external address; hairpin NAT is never the chosen path (new rule).
  2. If only an external address is known and hairpinning fails, the session falls back per 16-transport-selection (new rule).
  3. Manual connect entries with external addresses show a hint that LAN addresses work better (new rule).
  4. Hairpin failures log with address types, never full addresses, in diagnostics (aligns with LSYN-040 privacy) (new rule).
- **Data:** Address preference order.
- **API and events:** None.
- **UI:** Manual connect hint.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-116.
- **Acceptance:**
  - [ ] LAN addresses always win over external ones.
- **Test plan:** Address preference ordering test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hint text localized.

### LSYN-116 Captive enterprise TLS inspection

- **Parent / sub-features:** DISC-118.
- **What it does:** TLS-inspecting middleboxes on the LAN.
- **Rules and edge cases:**
  1. Peer TLS uses pinned device certificates from pairing; inspection breaks the handshake and fails closed (new rule).
  2. TLS-inspection failures present as ordinary connection failures; no special scary copy (new rule).
  3. Repeated inspection failures on one network feed the DISC-114 education state (new rule).
  4. The app never offers to trust inspector certificates for peer traffic (new rule).
- **Data:** Failure counters per network.
- **API and events:** Observability event.
- **UI:** Education state variant.
- **Repo placement:** `packages/core/src/local-sync/tls.ts` (`new`).
- **Dependencies:** DISC-114, DISC-118.
- **Acceptance:**
  - [ ] Inspection fails closed, never prompts trust.
- **Test plan:** TLS-inspecting middlebox rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-117 Port conflicts on the LAN server

- **Parent / sub-features:** 10-lan-sync-server.
- **What it does:** Another service holding the sync port.
- **Rules and edge cases:**
  1. If the documented port is taken, the server picks an ephemeral port and announces it via discovery TXT records (new rule).
  2. The documented port is preferred; ephemeral ports are per-run, never persisted (new rule).
  3. A port conflict logs the occupying process name where the OS exposes it (unverified per platform) (new rule).
  4. Manual connect accepts any port, so ephemeral-port peers remain reachable (new rule).
- **Data:** Bound port per run.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` server layer (`unknown`).
- **Dependencies:** 10-lan-sync-server entries.
- **Acceptance:**
  - [ ] Occupied documented port degrades gracefully to ephemeral.
- **Test plan:** Occupy the port, start the server.
- **Sources:** Process-name availability unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-118 Network profile changes (public, private, metered)

- **Parent / sub-features:** DISC-112, LSYN-080.
- **What it does:** Windows network profile flips and similar reclassifications.
- **Rules and edge cases:**
  1. A network reclassified as public applies the strict firewall and discovery rules for public networks (new rule).
  2. Reclassification mid-session ends sessions per DISC-112 and re-derives the peer set (new rule).
  3. Metered reclassification applies LSYN-080 deferral from the next session start (new rule).
  4. Profile changes log the new classification only, never network names, in diagnostics (new rule).
- **Data:** Profile per network.
- **API and events:** Profile change events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** DISC-112, LSYN-080.
- **Acceptance:**
  - [ ] Profile flips apply the right policy immediately.
- **Test plan:** Profile flip simulation on Windows.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
