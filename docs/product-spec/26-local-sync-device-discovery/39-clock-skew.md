# 26. Local sync: clock skew and time handling

**Status:** reachable - `packages/core/src/local-sync/pairing.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-pairing-qr.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per time-related failure mode. Merge semantics live in 12-merge-rules; pairing trust lives in 06-pairing-trust. These entries cover what skewed, jumping or missing clocks do to discovery and sync.

### DISC-090 Clock skew detection during pairing

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Detecting clock disagreement between two pairing devices.
- **Rules and edge cases:**
  1. Pairing exchanges include a timestamp; skew beyond 5 minutes (proposal) is logged and flagged in observability.
  2. Skew detection never blocks pairing; it feeds expiry calculations (DISC-091, DISC-092) (new rule).
  3. Detected skew persists per peer in the device record (new migration, number assigned at implementation) (new rule).
  4. A peer whose skew changes sign between sessions is logged as a clock anomaly, not a security event (new rule).
- **Data:** Skew estimate per peer, persisted.
- **API and events:** Observability event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** 06-pairing-trust entries.
- **Acceptance:**
  - [ ] Pairing succeeds at 10 minutes of skew and records the estimate.
- **Test plan:** Offset one device clock by plus and minus 10 minutes.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-091 Certificate validity windows under skew

- **Parent / sub-features:** DISC-090.
- **What it does:** How certificate validity checks behave when peer clocks disagree.
- **Rules and edge cases:**
  1. Not-before and not-after checks use the local clock adjusted by the peer skew estimate when one exists (new rule).
  2. A certificate rejected only because of skew (within the skew estimate) produces a clock warning, not a trust failure (new rule).
  3. Certificates within 24 hours (proposal) of expiry are renewed opportunistically during any successful session (new rule).
  4. Skew-adjusted validation never extends real validity windows; it only prevents false rejections (new rule).
- **Data:** None beyond the skew estimate.
- **API and events:** None.
- **UI:** Clock warning.
- **Repo placement:** `packages/core/src/local-sync/tls.ts` (`new`).
- **Dependencies:** DISC-090.
- **Acceptance:**
  - [ ] Skew-only rejections surface as clock warnings.
- **Test plan:** Near-expiry certificate under skewed clocks.
- **Sources:** Renewal window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning text localized.

### DISC-092 Pairing token expiry under skew

- **Parent / sub-features:** DISC-090.
- **What it does:** Expiry checks for pairing tokens when clocks disagree.
- **Rules and edge cases:**
  1. Token expiry compares against the issuer timestamp plus a 10-minute skew allowance (proposal).
  2. A token rejected for skew-related expiry may be retried once immediately (new rule).
  3. Expiry messages distinguish expired from device clocks disagree, so support can route the fix (new rule).
  4. Token lifetimes stay short per 06-pairing-trust; the skew allowance never materially extends them (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Distinct expiry error text.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-090.
- **Acceptance:**
  - [ ] Skew expiry retries once and reports the right reason.
- **Test plan:** Expired token at skew 0, 5 and 15 minutes.
- **Sources:** Allowance is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error text localized.

### LSYN-084 Timestamp conflict resolution under skew

- **Parent / sub-features:** 12-merge-rules.
- **What it does:** How wall-time-based conflict resolution behaves under skew.
- **Rules and edge cases:**
  1. Last-writer-wins fields use the skew-adjusted timestamp when a skew estimate exists (new rule).
  2. When skew exceeds 5 minutes and no estimate is trusted, conflicts resolve by content-hash ordering instead of wall time (proposal).
  3. Resolution outcomes are identical on both devices for the same inputs, independent of local clocks (new rule).
  4. CRDT-merged data types never depend on wall time at all (aligns with 12-merge-rules).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** DISC-090.
- **Acceptance:**
  - [ ] Both devices resolve the same conflict identically under skew.
- **Test plan:** Concurrent edits at skew 0 and 10 minutes.
- **Sources:** Hash-ordering fallback is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-085 Monotonic clocks for durations

- **Parent / sub-features:** LSYN-084.
- **What it does:** Which clock type each timing decision uses.
- **Rules and edge cases:**
  1. All durations (timeouts, heartbeats, backoff) use monotonic clocks, never wall time (new rule).
  2. Wall time is used only for user-visible timestamps and conflict resolution (new rule).
  3. On platforms where monotonic clocks pause during sleep, suspend counts as one elapsed jump and is logged (unverified per platform) (new rule).
  4. Tests include a wall-clock jump during an active session to prove durations are unaffected (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/clock.ts` (`new`).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] A wall-clock jump never triggers or extends a timeout.
- **Test plan:** Clock jump injection mid-session.
- **Sources:** Platform monotonic behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-086 Timezone change mid-session

- **Parent / sub-features:** LSYN-085.
- **What it does:** What happens when the device timezone changes during sync.
- **Rules and edge cases:**
  1. A timezone change never affects sync logic, which runs on UTC and monotonic clocks (new rule).
  2. User-visible times re-render on timezone change without restarting the session (new rule).
  3. A device crossing timezones mid-sync keeps its UTC timestamps stable; only display shifts (new rule).
  4. The test matrix includes a timezone change during an active transfer (new rule).
- **Data:** None.
- **API and events:** Timezone-change event per platform.
- **UI:** Time display refresh.
- **Repo placement:** `packages/core/src/local-sync/clock.ts` (`new`).
- **Dependencies:** LSYN-085.
- **Acceptance:**
  - [ ] Sessions survive timezone changes untouched.
- **Test plan:** Timezone switch mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Time formatting per locale rules in folder 25, 24-time-date-locale.

### LSYN-087 DST transition handling

- **Parent / sub-features:** LSYN-086, LSYN-005.
- **What it does:** Scheduled sync behavior across daylight saving transitions.
- **Rules and edge cases:**
  1. Scheduled windows are stored in UTC; DST never double-runs or skips a window by more than its jitter allowance (new rule).
  2. A window falling in a DST gap runs at the first valid instant after the gap (new rule).
  3. A window falling in a DST overlap runs once, at the first occurrence (new rule).
  4. DST rules come from the OS timezone database; the app ships none of its own (new rule).
- **Data:** Windows stored in UTC.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-005, LSYN-086.
- **Acceptance:**
  - [ ] Gap and overlap transitions run each window exactly once.
- **Test plan:** Simulated DST gap and overlap.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-088 Skew reporting and user messaging

- **Parent / sub-features:** DISC-090, LSYN-084.
- **What it does:** When and how the user hears about clock problems.
- **Rules and edge cases:**
  1. Persistent skew beyond 5 minutes surfaces a one-time settings notice suggesting automatic date and time (new rule).
  2. The notice appears once per device pair per OS install, tracked by a dismissal flag (new rule).
  3. Sync continues during skew; the notice is advisory, never blocking (new rule).
  4. A dismissed notice reappears only if skew doubles beyond 30 minutes (proposal) (new rule).
- **Data:** Dismissal flag per pair.
- **API and events:** None.
- **UI:** Settings notice.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-090.
- **Acceptance:**
  - [ ] Notice shows once, never nags.
- **Test plan:** Persistent skew across restarts.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice text localized.
