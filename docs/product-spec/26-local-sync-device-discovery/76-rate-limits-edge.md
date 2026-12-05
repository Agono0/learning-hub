# 26. Local sync: rate limit edge cases

**Status:** reachable - `packages/core/src/local-sync/trust.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-trust.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per rate-limit failure mode. Basics live in 24-rate-limits (DISC-061..063, LSYN-061); these entries cover limit tuning, unfair peers, user overrides and observability.

### LSYN-219 Advertisement limit tuning

- **Parent / sub-features:** 24-rate-limits.
- **What it does:** Choosing announcement rates.
- **Rules and edge cases:**
  1. Announcement rates adapt to network congestion per DISC-233 (new rule).
  2. Limits tighten in battery-saving states per DISC-015 (new rule).
  3. Limits loosen during active pairing flows within a bound (proposal: 2x for 60s) (aligns with DISC-061) (new rule).
  4. Current effective limits log in diagnostics (new rule).
- **Data:** Limit state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-015, DISC-061, DISC-233.
- **Acceptance:**
  - [ ] Rates adapt without starving discovery.
- **Test plan:** Congested-network tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-220 Scan budget under duty cycling

- **Parent / sub-features:** DISC-062.
- **What it does:** Scanning within power budgets.
- **Rules and edge cases:**
  1. Scans share a duty-cycle budget across transports per DISC-015 (new rule).
  2. Foreground pairing flows get a larger budget share (aligns with DISC-062) (new rule).
  3. Exhausted budgets schedule the next window visibly in verbose diagnostics (new rule).
  4. Budget accounting feeds LSYN-065 power measurement (new rule).
- **Data:** Budget state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** DISC-015, DISC-062, LSYN-065.
- **Acceptance:**
  - [ ] Budgets hold under continuous use.
- **Test plan:** Budget exhaustion tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-221 Pairing attempt abuse

- **Parent / sub-features:** DISC-063.
- **What it does:** Repeated pairing attempts from one source.
- **Rules and edge cases:**
  1. Per-source attempt budgets apply with exponential backoff (aligns with DISC-063) (new rule).
  2. Budget exhaustion shows the requester a wait message, never silent failure (new rule).
  3. Successful pairing resets the source's budget (new rule).
  4. Abuse patterns log for security review (aligns with 50-security-edge) (new rule).
- **Data:** Attempt counters.
- **API and events:** None.
- **UI:** Wait message.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-063.
- **Acceptance:**
  - [ ] Abuse slows without blocking legitimate retries.
- **Test plan:** Attempt flood tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Message localized.

### LSYN-222 Session rate limit fairness

- **Parent / sub-features:** LSYN-061.
- **What it does:** One peer hogging sessions.
- **Rules and edge cases:**
  1. Per-peer session limits apply (aligns with LSYN-061) with fair queuing across peers (new rule).
  2. A queued peer sees its position, not a generic wait (new rule).
  3. Priority classes (user-initiated over background) share the limit with weights (proposal: 3:1) (new rule).
  4. Starvation detection (proposal: queued over 5 minutes) boosts the starved peer (new rule).
- **Data:** Queue state.
- **API and events:** None.
- **UI:** Queue position.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-061.
- **Acceptance:**
  - [ ] No peer starves permanently.
- **Test plan:** Contention tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Queue display localized.

### LSYN-223 Rate limit observability

- **Parent / sub-features:** 24-rate-limits.
- **What it does:** Seeing limits at work.
- **Rules and edge cases:**
  1. Limit hits count per limit class in LSYN-133 metrics (new rule).
  2. Verbose mode (PLAT-411 in folder 25) logs every limit decision with cause (new rule).
  3. Limit configs appear in the diagnostics bundle (new rule).
  4. Persistent limit saturation raises a diagnostics warning (new rule).
- **Data:** Limit counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/observability.ts` (`new`).
- **Dependencies:** LSYN-133, PLAT-411.
- **Acceptance:**
  - [ ] Saturation is visible in diagnostics.
- **Test plan:** Saturation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-224 User override of rate limits

- **Parent / sub-features:** 24-rate-limits.
- **What it does:** Power users relaxing limits.
- **Rules and edge cases:**
  1. A developer-settings toggle relaxes discovery limits with a battery warning (aligns with 37-developer-options in folder 25) (new rule).
  2. Overrides never disable security-relevant limits (pairing attempts) (aligns with LSYN-221) (new rule).
  3. Overrides reset on app update (new rule).
  4. Override state shows in diagnostics (new rule).
- **Data:** Override flags.
- **API and events:** None.
- **UI:** Developer toggle.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** LSYN-221.
- **Acceptance:**
  - [ ] Overrides never weaken security limits.
- **Test plan:** Override tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle localized.

### LSYN-225 Rate limits on constrained devices

- **Parent / sub-features:** 24-rate-limits.
- **What it does:** Weaker devices needing tighter limits.
- **Rules and edge cases:**
  1. Device class (RAM, CPU) adjusts default limits (aligns with PLAT-506 in folder 25) (new rule).
  2. Thermal pressure tightens limits per LSYN-066 (new rule).
  3. Adjustments record in diagnostics for support (new rule).
  4. Constrained defaults still meet the pairing UX timing targets (new rule).
- **Data:** Device class.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** LSYN-066, PLAT-506.
- **Acceptance:**
  - [ ] Constrained devices stay responsive.
- **Test plan:** Low-end device tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-226 Rate limit regression guards

- **Parent / sub-features:** 24-rate-limits.
- **What it does:** Keeping tuned limits tuned.
- **Rules and edge cases:**
  1. Limit values live in one config file with per-limit rationale comments (new rule).
  2. Limit changes require a test demonstrating the new behavior (new rule).
  3. A periodic review (proposal: per release) compares limits against field metrics (aligns with LSYN-133) (new rule).
  4. Emergency limit tightening ships via config, not code, where the platform supports it (new rule).
- **Data:** Config file.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/config.ts` (`new`).
- **Dependencies:** LSYN-133.
- **Acceptance:**
  - [ ] Limits never drift without review.
- **Test plan:** Config review checklist.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
