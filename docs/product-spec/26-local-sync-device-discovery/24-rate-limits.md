# 26. Local sync: rate limits and abuse resistance

**Status:** reachable - `packages/core/src/discovery/querier.ts` exists and the import graph reaches it; `packages/core/tests/discovery-browse-responder.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per rate limit. Numbers are proposals unless a source is named.

### DISC-061 Advertisement rate limiting

- **Parent / sub-features:** DISC-002.
- **What it does:** Bounding how often a device announces itself.
- **Rules and edge cases:**
  1. Probing and announcements follow RFC 6762 timing (research section 4.1, verified); the app never announces faster than the RFC allows.
  2. Re-announcements on change (name, features) are coalesced: at most proposal one announcement burst per 5 seconds regardless of how many fields changed (new rule).
  3. A flapping setting (toggled repeatedly) hits the same coalescing; the final state announces once (new rule).
  4. Duty-cycled background scanning never triggers extra announcements (DISC-015).
- **Data:** Last-announcement timestamps in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/responder.ts` (`new`).
- **Dependencies:** DISC-002, DISC-015.
- **Acceptance:**
  - [ ] Announcement timing never beats the RFC budget.
  - [ ] Rapid changes coalesce into one burst.
- **Test plan:** Capture-based timing tests (LSYN-047).
- **Sources:** RFC 6762 via `../research/local-discovery-sync-08.md` section 4.1 (verified); coalescing ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-062 Scan and query rate limiting

- **Parent / sub-features:** DISC-001.
- **What it does:** Bounding how often a device queries the network.
- **Rules and edge cases:**
  1. Continuous scanning respects the duty cycle (DISC-015); manual refreshes are limited to proposal one per 5 seconds per user action burst (new rule).
  2. Known-service queries repeat with exponential backoff per RFC 6762 (research section 4.1, verified).
  3. Pull-to-refresh during an active scan restarts the scan window instead of stacking queries (new rule).
  4. Query storms from misbehaving peers never raise this device's query rate; limits are self-side only (new rule).
- **Data:** Query timestamps in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/querier.ts` (`new`).
- **Dependencies:** DISC-001, DISC-015.
- **Acceptance:**
  - [ ] Manual refresh respects the burst limit.
  - [ ] Queries back off per the RFC.
- **Test plan:** Capture-based timing tests.
- **Sources:** RFC 6762 via `../research/local-discovery-sync-08.md` section 4.1 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-063 Pairing attempt budgets per source

- **Parent / sub-features:** DISC-036, DISC-011.
- **What it does:** Rate limiting pairing attempts against a hosting device.
- **Rules and edge cases:**
  1. The hosting device accepts at most proposal 5 pairing attempts per code (DISC-011 rule 5) and proposal 10 attempts per source device per hour across codes (new rule).
  2. A source over budget gets the generic `locked` failure (DISC-036); the response never reveals which budget was hit (aligns with DISC-036 rule 4).
  3. Budgets reset on successful pairing and after the window; they persist across app restarts (new rule).
  4. Advertising devices under sustained attempt floods keep serving legitimate pairings; the limiter never blocks first-try users (new rule).
- **Data:** Attempt counters per source, persisted (new migration, number assigned at implementation).
- **API and events:** `failed(locked)` per DISC-036.
- **UI:** None new.
- **Repo placement:** `packages/core/src/discovery/pairing.ts` (`new`).
- **Dependencies:** DISC-011, DISC-036.
- **Acceptance:**
  - [ ] Budgets persist across restarts.
  - [ ] Legitimate first-try pairing works during a flood.
- **Test plan:** Flood simulation with the harness (LSYN-046).
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-061 Session rate limits per peer

- **Parent / sub-features:** LSYN-003, LSYN-052.
- **What it does:** Bounding how often one peer may sync.
- **Rules and edge cases:**
  1. A peer may hold at most one active session and re-request at most proposal once per minute after a completed session (new rule).
  2. Failed sessions trigger the cooldown in LSYN-052 rule 3 before the peer may queue again.
  3. Manual user-initiated sync on this device overrides peer-side limits for the paired peer (the user is the authority on their own device) (new rule).
  4. Limits are per pair, not global; one aggressive peer never slows others (aligns with LSYN-052 rule 3).
- **Data:** Per-peer session timestamps in memory.
- **API and events:** Queue events (LSYN-050).
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-003, LSYN-050, LSYN-052.
- **Acceptance:**
  - [ ] One peer cannot starve others.
  - [ ] Manual sync overrides peer-side limits.
- **Test plan:** Rate-limit tests with the harness.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
