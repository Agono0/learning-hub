# 26. Local sync: mDNS hygiene on busy networks

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per hygiene concern when the network carries heavy mDNS chatter from other devices.

### DISC-071 Ignoring unrelated mDNS traffic

- **Parent / sub-features:** DISC-001, DISC-065.
- **What it does:** Keeping printers, TVs and other devices out of discovery results.
- **Rules and edge cases:**
  1. The querier filters on the app service type (DISC-065) at the earliest layer the platform API allows; unrelated records never reach app logic (new rule).
  2. Unrelated traffic still consumes radio time; the duty cycle (DISC-015) bounds total cost regardless of chatter volume (new rule).
  3. Heavy chatter never starves app queries: the RFC's retransmission timing (DISC-069) is followed without acceleration (new rule).
  4. Diagnostics count unrelated-record volume per session for support, without storing any record content (aligns with DISC-016).
- **Data:** Chatter counters in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/querier.ts` (`new`).
- **Dependencies:** DISC-001, DISC-015, DISC-065, DISC-069.
- **Acceptance:**
  - [ ] Unrelated devices never appear in results.
  - [ ] Chatter volume changes no app timing.
- **Test plan:** Busy-network simulation with recorded traffic.
- **Sources:** Our design; timing rules from RFC 6762 via `../research/local-discovery-sync-08.md` (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-072 Record TTL and cache eviction

- **Parent / sub-features:** DISC-020.
- **What it does:** How long discovery records live without refresh.
- **Rules and edge cases:**
  1. Records follow their advertised TTL per RFC 6762; at 80 percent of TTL the querier re-queries, per the RFC refresh rule (research section 4.1, verified).
  2. A record that expires without refresh moves the peer to the stale state (DISC-020), never deletes it outright; deletion follows the miss budget (DISC-069 rule 3) (new rule).
  3. TTL values from peers are clamped to proposal 2 to 120 minutes; absurd TTLs never extend a peer's life (new rule).
  4. Goodbye packets evict immediately per DISC-004, regardless of TTL (aligns with DISC-004).
- **Data:** Record expiry times in memory.
- **API and events:** Stale and evict events.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/registry.ts` (`new`).
- **Dependencies:** DISC-004, DISC-020, DISC-069.
- **Acceptance:**
  - [ ] Refresh happens at 80 percent of TTL.
  - [ ] TTL clamping holds.
- **Test plan:** TTL simulation tests.
- **Sources:** RFC 6762 via `../research/local-discovery-sync-08.md` section 4.1 (verified refresh rule); clamp values ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-073 Duplicate and spoofed record handling

- **Parent / sub-features:** DISC-020, DISC-012.
- **What it does:** When the wire shows conflicting records for one device.
- **Rules and edge cases:**
  1. Two records claiming one device ID with different addresses merge per DISC-068 (multihoming); two different device IDs claiming one instance name follow DISC-003 conflict rules (new rule).
  2. A record whose device ID matches a trusted peer but whose address history churns rapidly (proposal: more than 5 changes in 60 seconds) is flagged in diagnostics; pairing and sessions still require the normal crypto checks (DISC-012), so spoofing grants nothing (new rule).
  3. Discovery results are never proof of identity; every sensitive action re-verifies through pairing keys (aligns with DISC-012).
  4. A spoofed goodbye (a TTL-0 record from another host) removes the row temporarily; the genuine responder's next announcement restores it, and no session trust ever derives from the record (DISC-012).
- **Data:** Churn counters per peer in memory.
- **API and events:** Diagnostics lines.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/registry.ts` (`new`).
- **Dependencies:** DISC-003, DISC-012, DISC-068.
- **Acceptance:**
  - [ ] Discovery data alone can never authorize a session.
  - [ ] Churn flags in diagnostics.
- **Test plan:** Spoof simulation with the harness.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
