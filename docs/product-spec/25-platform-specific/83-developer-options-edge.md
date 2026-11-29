# 25. Platform: developer options edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per developer-options failure mode. Basics live in 37-developer-options (PLAT-410..412); these entries cover safe defaults, leak prevention, support misuse and beta channel boundaries.

### PLAT-794 Developer mode discoverability versus safety

- **Parent / sub-features:** 37-developer-options.
- **What it does:** Who can reach developer settings.
- **Rules and edge cases:**
  1. Developer mode unlocks via a deliberate gesture (aligns with PLAT-410) (new rule).
  2. Dangerous toggles group behind a second confirmation naming the risk (new rule).
  3. Developer state is visible in the UI chrome when active (new rule).
  4. Enterprise-managed devices can disable developer mode per policy (aligns with 23-enterprise-policy) (new rule).
- **Data:** Developer state.
- **API and events:** None.
- **UI:** Developer settings.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-410.
- **Acceptance:**
  - [ ] Casual users never stumble into danger.
- **Test plan:** Discoverability review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-795 Verbose logging leak prevention

- **Parent / sub-features:** PLAT-411.
- **What it does:** Verbose logs capturing too much.
- **Rules and edge cases:**
  1. Verbose mode warns that logs include sensitive paths (aligns with PLAT-411) (new rule).
  2. Redaction rules apply even in verbose mode (aligns with PLAT-533) (new rule).
  3. Verbose mode auto-disables after a bound (proposal: 24 hours) (new rule).
  4. Shared verbose logs remind the user to review before sending (new rule).
- **Data:** Verbose state.
- **API and events:** None.
- **UI:** Warning.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-411, PLAT-533.
- **Acceptance:**
  - [ ] Verbose logs never leak secrets.
- **Test plan:** Log content audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### PLAT-796 Beta channel boundaries

- **Parent / sub-features:** PLAT-412.
- **What it does:** What beta users sign up for.
- **Rules and edge cases:**
  1. Beta enrollment states data and stability expectations in plain language (aligns with PLAT-412) (new rule).
  2. Beta feedback routes to the beta channel, never to public reviews (new rule).
  3. Beta builds report version and channel in diagnostics (aligns with PLAT-591) (new rule).
  4. Leaving beta restores stable data compatibility or warns (new rule).
- **Data:** Channel state.
- **API and events:** None.
- **UI:** Beta settings.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-412, PLAT-591.
- **Acceptance:**
  - [ ] Beta terms are honest.
- **Test plan:** Enrollment flow review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Enrollment localized.

### PLAT-797 Feature flag safety

- **Parent / sub-features:** PLAT-410.
- **What it does:** Flags breaking production users.
- **Rules and edge cases:**
  1. Flags default off in release builds (aligns with PLAT-410) (new rule).
  2. Flag state never syncs to other devices (aligns with LSYN-136 boundaries in folder 26) (new rule).
  3. Flag changes log with timestamps for support (new rule).
  4. Stale flags (no owner, no plan) remove per release audit (new rule).
- **Data:** Flag state.
- **API and events:** None.
- **UI:** Flag list.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-410, LSYN-136.
- **Acceptance:**
  - [ ] Flags never leak into stable behavior.
- **Test plan:** Flag audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-798 Support-directed misuse

- **Parent / sub-features:** 37-developer-options.
- **What it does:** Users following bad advice into developer settings.
- **Rules and edge cases:**
  1. Support scripts that use developer settings document the exact toggles and their risks (new rule).
  2. Destructive developer actions (reset, clear) require typed confirmation (new rule).
  3. Developer actions that lose data say so before running (new rule).
  4. Support-used toggles surface in diagnostics for the support team (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Confirmations.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-410.
- **Acceptance:**
  - [ ] Support flows never hide their cost.
- **Test plan:** Support script audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Confirmations localized.

### PLAT-799 Simulated environment tools

- **Parent / sub-features:** PLAT-410.
- **What it does:** Faking networks, clocks and devices.
- **Rules and edge cases:**
  1. Simulation tools (slow network, clock skew, low memory) exist per platform (aligns with DISC-227 fixtures in folder 26) (new rule).
  2. Active simulations show a persistent indicator (new rule).
  3. Simulations never persist across reinstalls (new rule).
  4. Simulation state excludes from diagnostics bundles unless relevant (new rule).
- **Data:** Simulation state.
- **API and events:** None.
- **UI:** Indicator.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-410, DISC-227.
- **Acceptance:**
  - [ ] Simulations never fake production silently.
- **Test plan:** Indicator tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator localized.

### PLAT-800 Internal tooling exposure limits

- **Parent / sub-features:** 37-developer-options.
- **What it does:** Internal builds leaking into the wild.
- **Rules and edge cases:**
  1. Internal builds expire and refuse to run after a date (proposal: 90 days) (new rule).
  2. Internal-only features compile out of release builds (new rule).
  3. Internal build distribution records who has what (aligns with PLAT-103 distribution rules) (new rule).
  4. Leaked internal builds identify via build markers (new rule).
- **Data:** Build records.
- **API and events:** None.
- **UI:** Expiry notice.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-103, PLAT-410.
- **Acceptance:**
  - [ ] Internal builds cannot become permanent.
- **Test plan:** Expiry tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-801 Developer documentation accuracy

- **Parent / sub-features:** 37-developer-options.
- **What it does:** Docs matching the toggles.
- **Rules and edge cases:**
  1. Every developer option documents behavior, risk and reset path (new rule).
  2. Documentation generates from flag definitions where possible (new rule).
  3. Undocumented options are a release checklist finding (aligns with PLAT-737 matrix rules) (new rule).
  4. Removed options keep a deprecation note for one major version (new rule).
- **Data:** Documentation.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` developer docs (`unknown`).
- **Dependencies:** PLAT-410, PLAT-737.
- **Acceptance:**
  - [ ] No undocumented developer options ship.
- **Test plan:** Doc audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
