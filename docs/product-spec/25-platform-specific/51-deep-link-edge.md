# 25. Platform specific: deep link edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per deep-link failure mode. Deep-link basics live in 15-deep-links; these entries cover malformed, stale, hostile and mistimed links.

### PLAT-538 Malformed deep links

- **Parent / sub-features:** 15-deep-links.
- **What it does:** Links that fail to parse or validate.
- **Rules and edge cases:**
  1. Malformed links land on the home view with no error dialog; the failure logs to diagnostics (new rule).
  2. Links with unknown actions are ignored the same way (new rule).
  3. Links are validated before any navigation or data lookup happens (new rule).
  4. Extremely long links (over 8 KB, proposal) are rejected before parsing (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Silent fallback to home.
- **Repo placement:** Shared routing layer (`unknown`).
- **Dependencies:** 15-deep-links entries.
- **Acceptance:**
  - [ ] Garbage links never crash or expose anything.
- **Test plan:** Malformed link corpus.
- **Sources:** Length cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-539 Links to deleted or moved items

- **Parent / sub-features:** PLAT-538.
- **What it does:** A valid link whose target is gone.
- **Rules and edge cases:**
  1. Dead links land on a graceful not-found view with a search affordance (new rule).
  2. The not-found view never reveals whether the item ever existed (privacy, aligns with 22-security-hardening) (new rule).
  3. Moved items resolve through their stable ID where the format supports it (new rule).
  4. Not-found views are reachable by keyboard and screen reader (aligns with PLAT-493) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Not-found view.
- **Repo placement:** Shared routing layer (`unknown`).
- **Dependencies:** PLAT-493, PLAT-538.
- **Acceptance:**
  - [ ] Dead links never strand or leak.
- **Test plan:** Delete-then-open-link test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Not-found copy localized.

### PLAT-540 Deep links into a locked app

- **Parent / sub-features:** PLAT-538, 17-app-lock-and-protection.
- **What it does:** Links arriving while the vault is locked.
- **Rules and edge cases:**
  1. Links queue until unlock, then navigate (aligns with 15-deep-links queuing rules) (new rule).
  2. The lock screen shows nothing about the link target (new rule).
  3. A queued link expires after 5 minutes (proposal) if never unlocked (new rule).
  4. Multiple queued links collapse to the most recent (new rule).
- **Data:** Queued link in memory.
- **API and events:** None.
- **UI:** Lock screen neutrality.
- **Repo placement:** Shared routing layer (`unknown`).
- **Dependencies:** PLAT-538.
- **Cross-references:** Overlapping but distinct: PLAT-748 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Locked links queue, unlock navigates.
- **Test plan:** Link while locked, then unlock.
- **Sources:** Expiry is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-541 Deep links during onboarding

- **Parent / sub-features:** PLAT-540.
- **What it does:** Links arriving before setup completes.
- **Rules and edge cases:**
  1. Links during first-run onboarding queue behind setup completion (new rule).
  2. Links to features needing an account wait for sign-in, then navigate (new rule).
  3. Abandoned onboarding drops queued links silently (new rule).
  4. Onboarding never blocks on link handling; links are a side queue (new rule).
- **Data:** Queued link.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared routing layer (`unknown`).
- **Dependencies:** PLAT-540.
- **Acceptance:**
  - [ ] Links survive onboarding or drop cleanly.
- **Test plan:** Link mid-onboarding.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-542 Universal link fallback failures

- **Parent / sub-features:** PLAT-538.
- **What it does:** When universal links do not open the app.
- **Rules and edge cases:**
  1. iOS and Android universal links fall back to the web app when the app is missing (unverified association-file behavior) (new rule).
  2. The web fallback opens the same content where web supports it; otherwise it shows an install prompt (new rule).
  3. Broken association files are monitored; a broken file pages the release process (new rule).
  4. Custom-scheme links never fall back to web; they fail silently per PLAT-538 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Web fallback or install prompt.
- **Repo placement:** `apps/web/` and association hosting (`unknown`).
- **Dependencies:** PLAT-538.
- **Acceptance:**
  - [ ] Missing-app taps land on web or install, never a dead end.
- **Test plan:** Association file check in CI.
- **Sources:** Association behavior unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Fallback copy localized.

### PLAT-543 Deep link spoofing resistance

- **Parent / sub-features:** PLAT-538.
- **What it does:** Links crafted to make the app do something harmful.
- **Rules and edge cases:**
  1. Links can navigate and prefill, never mutate; every mutating action needs in-app confirmation (new rule).
  2. Links carrying credentials or secrets are rejected (new rule).
  3. The link handler runs with no special privileges; it is ordinary input validation (new rule).
  4. Security review covers the link action registry on every addition (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Confirmation dialogs.
- **Repo placement:** Shared routing layer (`unknown`).
- **Dependencies:** PLAT-538.
- **Acceptance:**
  - [ ] No link mutates data without confirmation.
- **Test plan:** Crafted-link security review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-544 Expired and revoked share links

- **Parent / sub-features:** PLAT-539.
- **What it does:** Shared links past their lifetime.
- **Rules and edge cases:**
  1. Expired links show an expired state distinct from not-found (PLAT-539) where the share service reports it (new rule).
  2. Revoked links show the same expired state; no reason detail leaks (new rule).
  3. Expiry times are enforced server-side or by expiry metadata, never by the client clock alone (aligns with LSYN-085) (new rule).
  4. The sharer sees expiry in the share management UI (new rule).
- **Data:** Expiry metadata.
- **API and events:** None.
- **UI:** Expired state view.
- **Repo placement:** Shared routing layer (`unknown`).
- **Dependencies:** LSYN-085, PLAT-539.
- **Acceptance:**
  - [ ] Expired and revoked links state the same thing.
- **Test plan:** Expiry boundary tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Expired copy localized.

### PLAT-545 Deep link rate limiting

- **Parent / sub-features:** PLAT-538.
- **What it does:** A flood of links hammering the app.
- **Rules and edge cases:**
  1. Link handling rate-limits to 10 per second (proposal); excess drops silently (new rule).
  2. Rate limiting never applies to user-initiated taps in practice; it targets automation floods (new rule).
  3. Dropped links log counts only (new rule).
  4. The limit is per source app where the OS reports it (unverified per platform) (new rule).
- **Data:** Rate counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared routing layer (`unknown`).
- **Dependencies:** PLAT-538.
- **Acceptance:**
  - [ ] Link floods never hang the app.
- **Test plan:** Automated link flood.
- **Sources:** Rate is a proposal; source attribution unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
