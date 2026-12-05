# 26. Local sync: mDNS querier behavior

**Status:** reachable - `packages/core/src/discovery/browse.ts` exists and the import graph reaches it; `packages/core/tests/discovery-cache.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/local-discovery-sync-08.md` section 3 (RFC 6762, verified). The browsing side of discovery: how queries go out, how often they repeat, and how answers are trusted.

### DISC-037 Query transmission and repetition

- **Parent / sub-features:** DISC-001.
- **What it does:** Browsing sends multicast queries that repeat on a bounded schedule, so a busy network stays quiet while new peers still appear promptly.
- **Rules and edge cases:**
  1. Repetitions of the same question are at least one second apart, and the interval between repetitions at least doubles each time (RFC 6762 rule; probing in DISC-002 is the documented exception).
  2. Continuous browsing uses long-lived queries with known-answer sections, so responders suppress duplicates (DISC-006 rule 5).
  3. A one-shot scan (pull to refresh) sends at most a small burst (proposal: 3 queries, 1 second apart) and then relies on cache.
  4. mDNS response jitter rules (random delay before multicast responses) were not captured in the research and are marked `unverified`; our querier never depends on a specific responder jitter.
  5. Queries go only to the mDNS multicast group on the link; nothing is sent to unicast DNS for `.local.` names (DISC-005, RFC rule).
- **Data:** Query schedule state in memory.
- **API and events:** `DiscoveryController.scan(mode: continuous|oneshot)` (`new`).
- **UI:** Pull to refresh maps to oneshot; the Nearby sheet maps to continuous.
- **Repo placement:** `packages/core/src/discovery/browse.ts` (`new`).
- **Dependencies:** DISC-001, DISC-006.
- **Acceptance:**
  - [ ] Repetition intervals never shrink below one second and never shrink at all.
  - [ ] A oneshot scan sends at most the burst cap.
- **Test plan:** Packet-capture unit tests with a fake clock.
- **Sources:** `../research/local-discovery-sync-08.md` sections 3.2 and 11 (verified rule; jitter gap marked).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-038 QU questions and unicast responses

- **Parent / sub-features:** DISC-037.
- **What it does:** Queries ask for unicast responses where that helps (fresh joins, probes), so a quiet network is not stormed by multicast replies.
- **Rules and edge cases:**
  1. Probes are sent as QU questions so a defending host can answer immediately by unicast (RFC 6762 section 8.1, DISC-002 rule 5).
  2. The first query of a continuous browse may request unicast responses (QU) to fill the cache quickly (proposal; RFC-consistent).
  3. Later repetitions use ordinary multicast questions, so one answer serves every listener.
  4. Responders honor the QU bit per question, not per message; mixed messages are answered accordingly.
- **Data:** None.
- **API and events:** None new.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/browse.ts` (`new`).
- **Dependencies:** DISC-037.
- **Acceptance:**
  - [ ] Probes carry the QU bit.
  - [ ] Later repetitions are multicast questions.
- **Test plan:** Packet inspection tests.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.1 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-039 Trusting answers: conflict detection on the querier side

- **Parent / sub-features:** DISC-037.
- **What it does:** The browser watches for conflicting answers to names it cares about and treats them as a signal, not noise.
- **Rules and edge cases:**
  1. A response with the same name, type and class but inconsistent rdata is a conflict; identical rdata from another host is fine (proxies allowed) (RFC 6762 section 9).
  2. A conflict involving our own advertised name forces the DISC-003 rename path, even if the conflict arrives unsolicited.
  3. A conflict between two other hosts' records for a shared name is logged and the row is marked ambiguous; the UI shows the ambiguity rather than picking one silently.
  4. Ambiguous rows never auto-connect; the user picks a peer explicitly.
- **Data:** `discovered_peers.state` gains `ambiguous` (`new`).
- **API and events:** `ambiguous(instanceName)` event.
- **UI:** Ambiguous badge on the peer row.
- **Repo placement:** `packages/core/src/discovery/cache.ts` (`new`).
- **Dependencies:** DISC-003, DISC-005.
- **Acceptance:**
  - [ ] An unsolicited conflict on our name triggers rename.
  - [ ] An ambiguous peer cannot be auto-connected.
- **Test plan:** Scripted conflict sequences in unit tests.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.2 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Badge label localized.
