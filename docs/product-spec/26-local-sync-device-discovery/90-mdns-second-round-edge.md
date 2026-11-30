# 26. mDNS: second-round edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per mDNS failure mode beyond the first round. Basics live in 06-mdns (DISC-002, DISC-070, DISC-071, DISC-119); these entries cover probing conflicts, cache poisoning resistance, segmentation behavior and evil-twin networks.

### DISC-332 Probing conflict resolution

- **Parent / sub-features:** DISC-002.
- **What it does:** Name probing colliding at startup.
- **Rules and edge cases:**
  1. Startup probing follows DISC-002 with conflict renaming per DISC-318 (new rule).
  2. Probe retries back off per DISC-061 rate limits (new rule).
  3. Persistent conflicts (same name reclaimed repeatedly) alert once, then resolve deterministically (new rule).
  4. Probe behavior on congested networks follows DISC-134 containment (new rule).
- **Data:** Probe records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-002, DISC-318, DISC-061, DISC-134.
- **Acceptance:**
  - [ ] Probing never loops or floods.
- **Test plan:** Conflict simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-333 Cache poisoning resistance

- **Parent / sub-features:** DISC-132, DISC-136.
- **What it does:** Malicious records entering caches.
- **Rules and edge cases:**
  1. Cache entries validate against paired identity before use (aligns with DISC-136 evil-twin rules) (new rule).
  2. Unsolicited records never promote to trusted state (new rule).
  3. Cache growth bounds per DISC-132 limit poisoning surface (new rule).
  4. Suspicious record patterns log per LSYN-039 with redaction per LSYN-146 (new rule).
- **Data:** Cache records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-132, DISC-136, LSYN-039, LSYN-146.
- **Cross-references:** Overlapping but distinct: DISC-270 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Poisoned records never reach pairing.
- **Test plan:** Adversarial simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-334 Segmented network behavior

- **Parent / sub-features:** DISC-115.
- **What it does:** VLANs hiding peers from each other.
- **Rules and edge cases:**
  1. Segmentation detects and reports honestly per DISC-115 (new rule).
  2. Reflector and gateway paths follow DISC-119 when available (new rule).
  3. Cross-subnet peers fall back to cloud-assisted discovery per LSYN-218 (new rule).
  4. Segmented states show in the nearby sheet per DISC-010 (new rule).
- **Data:** Network records.
- **API and events:** None.
- **UI:** Nearby sheet.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-115, DISC-119, LSYN-218, DISC-010.
- **Acceptance:**
  - [ ] Segmentation never looks like an empty network.
- **Test plan:** Segmentation lab.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized.

### DISC-335 IPv6 and link-local discovery

- **Parent / sub-features:** DISC-116.
- **What it does:** Discovery on modern address families.
- **Rules and edge cases:**
  1. IPv6-only networks follow DISC-116 and LSYN-063 (new rule).
  2. Link-local addressing works without any infrastructure (aligns with LSYN-016 honesty rules) (new rule).
  3. Dual-stack preference order documents per LSYN-042 (new rule).
  4. Address-family churn mid-session follows LSYN-128 migration rules (new rule).
- **Data:** Address records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-116, LSYN-063, LSYN-016, LSYN-042, LSYN-128.
- **Acceptance:**
  - [ ] Discovery works on every address family.
- **Test plan:** Address-family matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-336 Firewall and prompt handling

- **Parent / sub-features:** DISC-117.
- **What it does:** OS firewalls blocking our traffic.
- **Rules and edge cases:**
  1. Firewall prompts follow DISC-117 with honest explanations (new rule).
  2. Denied firewall rules degrade discovery visibly per DISC-010 states (new rule).
  3. Enterprise-managed firewalls document remediation per DISC-118 (new rule).
  4. Firewall state changes re-detect per PLAT-850-class revalidation sweeps (new rule).
- **Data:** Firewall state.
- **API and events:** None.
- **UI:** Permission prompts.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-117, DISC-010, DISC-118, PLAT-850.
- **Acceptance:**
  - [ ] Firewall blocks always explain themselves.
- **Test plan:** Firewall matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.

### DISC-337 Rogue AP containment

- **Parent / sub-features:** DISC-136.
- **What it does:** Evil twins on the network path.
- **Rules and edge cases:**
  1. Peer identity verifies by keys, never by network name per DISC-136 (new rule).
  2. TLS floor follows LSYN-134 on every transport (new rule).
  3. Captive portal interaction follows LSYN-079 (new rule).
  4. Downgrade attempts follow DISC-138 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Security warnings.
- **Repo placement:** `packages/local-sync/` security layer (`unknown`).
- **Dependencies:** DISC-136, LSYN-134, LSYN-079, DISC-138.
- **Acceptance:**
  - [ ] Evil twins cannot impersonate a paired peer.
- **Test plan:** Adversarial lab.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warnings localized.

### DISC-338 mDNS on constrained devices

- **Parent / sub-features:** DISC-015.
- **What it does:** Discovery on weak hardware.
- **Rules and edge cases:**
  1. Constrained devices follow LSYN-225 rate limits (new rule).
  2. Discovery CPU cost bounds per the power rules in DISC-015 and LSYN-065 (new rule).
  3. Weak devices advertise less but remain discoverable per LSYN-024 settings (new rule).
  4. Performance regressions guard per LSYN-226 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` discovery layer (`unknown`).
- **Dependencies:** DISC-015, LSYN-225, LSYN-065, LSYN-024, LSYN-226.
- **Acceptance:**
  - [ ] Weak devices still discover and get discovered.
- **Test plan:** Constrained-device lab.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-339 Discovery during migration

- **Parent / sub-features:** LSYN-090.
- **What it does:** Discovery while state rebuilds.
- **Rules and edge cases:**
  1. Discovery pauses during vault migration per LSYN-182 (new rule).
  2. State rebuild follows LSYN-090 before advertising resumes (new rule).
  3. Migration chains follow LSYN-181 without advertising partial state (new rule).
  4. Interruption atomicity follows LSYN-179 (new rule).
- **Data:** Migration state.
- **API and events:** None.
- **UI:** Migration progress.
- **Repo placement:** `packages/local-sync/` migration layer (`unknown`).
- **Dependencies:** LSYN-090, LSYN-182, LSYN-181, LSYN-179.
- **Acceptance:**
  - [ ] Migration never advertises a broken identity.
- **Test plan:** Migration matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress localized.
