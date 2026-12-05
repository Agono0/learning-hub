# 25. Platform: network client edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per network-client failure mode. Basics live in 31-network-client-platform (PLAT-350..353); these entries cover proxy auth, TLS failures, captive portals, background limits and certificate pinning policy.

### PLAT-754 Proxy authentication flows

- **Parent / sub-features:** 31-network-client-platform.
- **What it does:** Proxies requiring credentials.
- **Rules and edge cases:**
  1. System proxy settings are the default; manual proxy config is an advanced setting (aligns with PLAT-350) (new rule).
  2. Proxy credential prompts integrate with OS credential storage per PLAT-263 (new rule).
  3. Proxy auth failures distinguish from server auth failures in error copy (new rule).
  4. Authenticated proxies on mobile networks document as unsupported when the platform API lacks support (unverified per platform) (new rule).
- **Data:** Proxy config.
- **API and events:** None.
- **UI:** Proxy settings.
- **Repo placement:** `packages/core/src/net/` (`unknown`).
- **Dependencies:** PLAT-263, PLAT-350.
- **Acceptance:**
  - [ ] Proxy auth failures are diagnosable.
- **Test plan:** Authenticated proxy test rig.
- **Sources:** Mobile proxy support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.

### PLAT-755 TLS failure taxonomy

- **Parent / sub-features:** PLAT-352.
- **What it does:** Distinct TLS failures, distinct copy.
- **Rules and edge cases:**
  1. Expired, untrusted, mismatched and revoked certificates produce distinct error copy (aligns with PLAT-352) (new rule).
  2. Corporate MITM interception detection shows specific guidance (new rule).
  3. TLS errors never offer an insecure-continue option (new rule).
  4. TLS failure details include enough for admin support (fingerprint, chain length) in diagnostics (aligns with PLAT-533 consent rules) (new rule).
- **Data:** None.
- **API and events:** TLS error classes.
- **UI:** Error copy.
- **Repo placement:** `packages/core/src/net/` (`unknown`).
- **Dependencies:** PLAT-352, PLAT-533.
- **Acceptance:**
  - [ ] TLS failures never silently downgrade.
- **Test plan:** TLS failure matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-756 Captive portal detection for cloud traffic

- **Parent / sub-features:** PLAT-351.
- **What it does:** Portals intercepting API calls.
- **Rules and edge cases:**
  1. Portal detection for cloud traffic uses a dedicated probe endpoint (aligns with PLAT-351) (new rule).
  2. Detected portals switch the app to a waiting state, not an error state (aligns with LSYN-079 in folder 26) (new rule).
  3. The waiting state clears automatically after portal login (new rule).
  4. Portal detection never counts as a server error in metrics (new rule).
- **Data:** Portal state.
- **API and events:** Probe results.
- **UI:** Waiting state.
- **Repo placement:** `packages/core/src/net/` (`unknown`).
- **Dependencies:** PLAT-351, LSYN-079.
- **Acceptance:**
  - [ ] Portals never look like outages.
- **Test plan:** Portal simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.

### PLAT-757 Background network access limits

- **Parent / sub-features:** PLAT-353.
- **What it does:** Platforms throttling background traffic.
- **Rules and edge cases:**
  1. Background transfers use the platform's designated APIs (aligns with PLAT-353) (new rule).
  2. Throttled states surface in sync status as deferred, not failed (new rule).
  3. Foreground resume continues deferred work immediately (new rule).
  4. Per-platform background budgets document in 44-platform-version-records (new rule).
- **Data:** Deferred work queue.
- **API and events:** None.
- **UI:** Deferred status.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-353.
- **Acceptance:**
  - [ ] Throttling never reads as failure.
- **Test plan:** Background matrix per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### PLAT-758 Certificate pinning policy

- **Parent / sub-features:** PLAT-352.
- **What it does:** Whether and how we pin.
- **Rules and edge cases:**
  1. Pinning policy (pin set, rotation plan, failure behavior) documents in the security notes (new rule).
  2. Pin failure copy distinguishes from generic TLS failure per PLAT-755 (new rule).
  3. Pin rotation ships ahead of certificate changes with overlap windows (new rule).
  4. Debugging overrides exist only in developer builds (aligns with 37-developer-options) (new rule).
- **Data:** Pin set.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/net/` (`unknown`).
- **Dependencies:** PLAT-352, PLAT-755.
- **Acceptance:**
  - [ ] Pins never strand users on rotation.
- **Test plan:** Rotation rehearsal.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-759 Offline detection accuracy

- **Parent / sub-features:** PLAT-351.
- **What it does:** Distinguishing offline from broken.
- **Rules and edge cases:**
  1. Offline state requires agreement of platform signal and probe failure (aligns with PLAT-351) (new rule).
  2. Server-down distinguishes from client-offline in status copy (new rule).
  3. Flapping detection (proposal: 4 transitions per minute) holds state changes until stable (new rule).
  4. Offline entry and exit log for diagnostics (new rule).
- **Data:** Connectivity log.
- **API and events:** Connectivity events.
- **UI:** Offline state.
- **Repo placement:** `packages/core/src/net/` (`unknown`).
- **Dependencies:** PLAT-351.
- **Acceptance:**
  - [ ] Offline detection never flaps visibly.
- **Test plan:** Flapping simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.

### PLAT-760 Request retry and idempotency

- **Parent / sub-features:** 31-network-client-platform.
- **What it does:** Retrying safely.
- **Rules and edge cases:**
  1. Mutating requests carry idempotency keys; retries are safe (new rule).
  2. Retry budgets per request class document (proposal: 3 attempts, exponential) (new rule).
  3. User-initiated actions show progress during retries, never a silent hang (new rule).
  4. 5xx and network errors retry; 4xx never retries without change (new rule).
- **Data:** Retry state.
- **API and events:** None.
- **UI:** Progress state.
- **Repo placement:** `packages/core/src/net/` (`unknown`).
- **Dependencies:** PLAT-350.
- **Acceptance:**
  - [ ] Retries never double-apply.
- **Test plan:** Retry safety tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress localized.

### PLAT-761 Network client observability

- **Parent / sub-features:** 31-network-client-platform.
- **What it does:** Metrics without leaking content.
- **Rules and edge cases:**
  1. Request metrics record host, class, latency and outcome, never paths with user data or bodies (aligns with PLAT-533) (new rule).
  2. Slow-request logging (proposal: over 5s) captures timing breakdowns (new rule).
  3. Error rates per endpoint class feed reliability review (aligns with LSYN-041 in folder 26) (new rule).
  4. Verbose mode follows PLAT-411 and redacts per policy (new rule).
- **Data:** Metrics.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/net/` (`unknown`).
- **Dependencies:** PLAT-411, PLAT-533, LSYN-041.
- **Acceptance:**
  - [ ] Metrics never contain user content.
- **Test plan:** Log audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
