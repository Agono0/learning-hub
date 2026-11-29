# 25. Platform: browser extension edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per extension-platform failure mode. Basics live in 08-browser-extension; these entries cover store review, API changes, CSP, messaging races and per-browser divergence.

### PLAT-682 Extension manifest updates

- **Parent / sub-features:** 08-browser-extension.
- **What it does:** Chrome Manifest V3 changes and Firefox equivalent requirements.
- **Rules and edge cases:**
  1. Manifest changes trigger store re-review; release plans account for review latency (proposal: days) (new rule).
  2. Breaking platform API changes track via browser release notes and an extension owner assignment (new rule).
  3. Deprecated API usage is a release blocker with a recorded migration plan (new rule).
  4. A migration plan is a `workstreams/` note with steps and testing per browser (new rule).
- **Data:** Migration notes.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-477.
- **Acceptance:**
  - [ ] No deprecated API ships without a migration record.
- **Test plan:** Release checklist check.
- **Sources:** Store review latency unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-683 Content script injection limits

- **Parent / sub-features:** 13-content-scripts.
- **What it does:** Pages where the extension cannot run.
- **Rules and edge cases:**
  1. Restricted pages (store pages, internal pages, other extensions) fail silently with a log (new rule).
  2. CSP-blocked injection shows a capture-failure state per PLAT-150 rules (new rule).
  3. Dynamic injection failures retry once, then record (new rule).
  4. Injection failure rates feed compatibility records per site class (aligns with PLAT-490) (new rule).
- **Data:** Failure records.
- **API and events:** None.
- **UI:** Capture failure state.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-150, PLAT-490.
- **Acceptance:**
  - [ ] Injection failures never crash the page or extension.
- **Test plan:** Restricted-page test matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Failure state localized.

### PLAT-684 Extension messaging races

- **Parent / sub-features:** PLAT-479.
- **What it does:** Popup, background and content script message races.
- **Rules and edge cases:**
  1. Messages carry ids; responses match ids; orphan responses drop with a log (new rule).
  2. Popup teardown cancels its pending requests (new rule).
  3. Background restarts (service worker suspend) lose in-flight state; callers retry idempotently (aligns with PLAT-480) (new rule).
  4. Message schema versions bump with extension releases; old messages drop safely (new rule).
- **Data:** None.
- **API and events:** Extension messaging.
- **UI:** None.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-479, PLAT-480.
- **Acceptance:**
  - [ ] Races never produce duplicate captures or lost actions.
- **Test plan:** Chaos messaging tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-685 Extension storage limits

- **Parent / sub-features:** 08-browser-extension.
- **What it does:** chrome.storage quotas.
- **Rules and edge cases:**
  1. Local storage quota is monitored; near-limit (>80 percent, proposal) triggers compaction or eviction per policy (new rule).
  2. Sync storage is not used for large data (unverified current quotas) (new rule).
  3. Quota overflow fails the write with a user-visible error, never silent loss (aligns with PLAT-326) (new rule).
  4. Eviction policy prefers oldest derived data, never source data (aligns with PLAT-362) (new rule).
- **Data:** Usage stats.
- **API and events:** None.
- **UI:** Overflow error.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-326, PLAT-362.
- **Acceptance:**
  - [ ] Quota issues never lose source data silently.
- **Test plan:** Quota exhaustion test.
- **Sources:** Quota values unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error localized.

### PLAT-686 Firefox versus Chrome API gaps

- **Parent / sub-features:** PLAT-141, PLAT-143.
- **What it does:** Divergent extension APIs.
- **Rules and edge cases:**
  1. API differences live behind an abstraction layer; feature code never branches on browser (new rule).
  2. Unsupported APIs degrade with a recorded feature flag per browser (aligns with PLAT-244) (new rule).
  3. Divergences document in platform records (44-platform-version-records) (new rule).
  4. CI runs extension tests on both browsers (aligns with PLAT-627) (new rule).
- **Data:** Capability records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-141, PLAT-143, PLAT-244, PLAT-627.
- **Acceptance:**
  - [ ] Divergences degrade without breakage.
- **Test plan:** Per-browser matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-687 Extension store review constraints

- **Parent / sub-features:** PLAT-682.
- **What it does:** Store policy compliance.
- **Rules and edge cases:**
  1. Permission requests justify in store listings; unused permissions remove (new rule).
  2. Remote code execution policies prohibit eval-style patterns; violations block release (new rule).
  3. Privacy disclosures match actual data behavior (aligns with PLAT-550) (new rule).
  4. Review rejections get owner, fix and resubmission notes in the release record (new rule).
- **Data:** Review records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-550, PLAT-682.
- **Acceptance:**
  - [ ] Releases pass review without policy violations.
- **Test plan:** Pre-submission checklist.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-688 Extension tab lifecycle

- **Parent / sub-features:** 13-content-scripts.
- **What it does:** Tab discard, reload and hibernation during capture.
- **Rules and edge cases:**
  1. Discarded tabs lose content script state; capture restarts on reload idempotently (new rule).
  2. Reload during capture resumes from a checkpoint marker (aligns with LSYN-081 pattern) (new rule).
  3. Tab closure mid-capture records a partial-capture state, never a completed one (aligns with DISC-161 pattern) (new rule).
  4. Hibernated tabs resume capture on wake (unverified per browser) (new rule).
- **Data:** Checkpoint markers.
- **API and events:** Tab events.
- **UI:** None.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-683.
- **Acceptance:**
  - [ ] Tab lifecycle never corrupts captures.
- **Test plan:** Discard and reload test matrix.
- **Sources:** Hibernation behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-689 Extension background service worker limits

- **Parent / sub-features:** PLAT-480.
- **What it does:** Service worker suspension and wakeup cost.
- **Rules and edge cases:**
  1. Long-running work moves out of the service worker into the page or native host (new rule).
  2. Wakeup latency budgets (proposal: <500ms) are measured in CI performance tests (new rule).
  3. Alarms API schedules periodic work within platform minimums (unverified current minimums) (new rule).
  4. State persistence before suspension is mandatory; suspend events flush per PLAT-421 pattern (new rule).
- **Data:** None.
- **API and events:** Worker lifecycle events.
- **UI:** None.
- **Repo placement:** `apps/extension/` (`unknown`).
- **Dependencies:** PLAT-421, PLAT-480.
- **Acceptance:**
  - [ ] Suspension never loses unsaved state.
- **Test plan:** Forced suspension tests.
- **Sources:** Alarm minimums unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
