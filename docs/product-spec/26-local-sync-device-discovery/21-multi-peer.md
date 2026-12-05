# 26. Local sync: multiple peers

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per multi-peer concern: concurrency, convergence, fairness and scoping.

### LSYN-050 Concurrent sessions

- **Parent / sub-features:** LSYN-003.
- **What it does:** How many sync sessions run at once and how they are limited.
- **Rules and edge cases:**
  1. At most proposal 2 sessions run concurrently per device; further ready peers queue in trusted-first order (proposal).
  2. Two sessions never run between the same pair of devices; a second request joins the running session's queue (new rule).
  3. Incoming and outgoing sessions count equally toward the limit (new rule).
  4. A queued session shows as waiting in the indicator (LSYN-036) with its position.
- **Data:** Session queue in memory.
- **API and events:** Queue position events.
- **UI:** Waiting state on the indicator.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-003, LSYN-036.
- **Acceptance:**
  - [ ] The concurrency cap holds under a flood of requests.
  - [ ] Same-pair duplicates join the queue.
- **Test plan:** Concurrency stress test with the simulated peer harness (LSYN-046).
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Waiting copy localized.

### LSYN-051 Convergence across many peers

- **Parent / sub-features:** LSYN-007.
- **What it does:** Guaranteeing every device ends with the same state regardless of sync order.
- **Rules and edge cases:**
  1. Merging is commutative and associative: syncing peer A then B yields the same state as B then A (property under test; new rule).
  2. A device that syncs with two peers who never meet still converges once both have synced with it (new rule).
  3. Convergence checks run in the test suite with three simulated peers in all six orderings (LSYN-046).
  4. A detected divergence (same record ID, same HLC, different content) is logged as a serious anomaly and surfaced to support through diagnostics; it never self-repairs by picking a side silently (new rule).
- **Data:** None new.
- **API and events:** Divergence anomaly event.
- **UI:** None; support surface only.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-007, LSYN-046.
- **Acceptance:**
  - [ ] All six three-peer orderings converge in tests.
  - [ ] Divergence is logged and reported, never silently resolved.
- **Test plan:** Property tests over orderings; divergence injection.
- **Sources:** Our design; HLC basis `../research/local-discovery-sync-08.md` section 4.4 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-052 Sync fairness and priority

- **Parent / sub-features:** LSYN-050.
- **What it does:** Which waiting peer syncs first when capacity frees.
- **Rules and edge cases:**
  1. Priority order: manual user-initiated sync first, then on-meeting auto-sync, then scheduled (new rule).
  2. Within a class, the peer with the oldest last-successful sync goes first (new rule).
  3. A peer that failed its last session waits one proposal 2 minute cooldown before re-entering the queue, so a failing peer cannot starve others (new rule).
  4. Priority never preempts a running session; it only orders the queue (new rule).
- **Data:** Cooldown and queue state in memory.
- **API and events:** Queue events (LSYN-050).
- **UI:** None beyond the indicator.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-050, LSYN-005.
- **Acceptance:**
  - [ ] Manual sync jumps the queue.
  - [ ] A failing peer cannot starve others.
- **Test plan:** Queue ordering tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-053 What syncs with which peer

- **Parent / sub-features:** LSYN-006.
- **What it does:** Scoping rules: which content a given peer receives.
- **Rules and edge cases:**
  1. Local sync moves only content already shared with that peer through the sharing model; pairing alone shares nothing (new rule; pairing is transport trust, not content access).
  2. Removing a share stops future sync of that content with the peer; already-synced copies are governed by the sharing lane's revocation rules, not this folder (cross-reference only).
  3. The chunk protocol requests carry workspace and share scope identifiers, and the responder validates them against its own sharing state before sending (LSYN-008 validation applies).
  4. A peer never receives records outside its scope, even if it asks; out-of-scope requests are rejected and logged (defense in depth with rule 1).
- **Data:** Scope identifiers on chunk requests (`new`).
- **API and events:** Out-of-scope rejection log line.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-006, LSYN-008; sharing model owned by the sharing lane.
- **Acceptance:**
  - [ ] A crafted out-of-scope request is rejected and logged.
  - [ ] Pairing alone moves no content.
- **Test plan:** Scope fuzz tests with the harness.
- **Sources:** Our design; bounded-body validation basis `packages/core/src/share-channels/bounded-body.ts` (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
