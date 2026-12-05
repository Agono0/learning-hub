# 25. Platform: web storage edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per web-storage failure mode. Basics live in 36-web-storage-limits (PLAT-400..402); these entries cover quota eviction, multi-tab contention, private browsing and persistence requests.

### PLAT-786 Quota eviction recovery

- **Parent / sub-features:** 36-web-storage-limits.
- **What it does:** The browser evicting our data.
- **Rules and edge cases:**
  1. Eviction detection on launch compares expected versus actual state (aligns with PLAT-400) (new rule).
  2. Evicted sessions re-authenticate with a clear explanation (new rule).
  3. Cached content rebuilds lazily after eviction (aligns with PLAT-775 shedding rules) (new rule).
  4. Eviction events count for reliability review (new rule).
- **Data:** Eviction records.
- **API and events:** None.
- **UI:** Re-auth explanation.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-400, PLAT-775.
- **Acceptance:**
  - [ ] Eviction recovers without data loss claims.
- **Test plan:** Forced eviction tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.

### PLAT-787 Persistence request strategy

- **Parent / sub-features:** PLAT-401.
- **What it does:** Asking the browser to protect our storage.
- **Rules and edge cases:**
  1. Persistence requests happen after meaningful use, not on first load (aligns with PLAT-401) (new rule).
  2. Denial records and never re-prompts aggressively (aligns with PLAT-149-style guards) (new rule).
  3. Persistence status shows in diagnostics (new rule).
  4. Browsers without the API degrade silently (new rule).
- **Data:** Persistence state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-401.
- **Acceptance:**
  - [ ] Requests happen at the right moment.
- **Test plan:** Persistence matrix per browser.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-788 Multi-tab contention

- **Parent / sub-features:** PLAT-402.
- **What it does:** Two tabs writing at once.
- **Rules and edge cases:**
  1. Tabs elect a leader for writes per PLAT-402 (new rule).
  2. Leader death hands over within a bounded interval (proposal: 5s) (new rule).
  3. Read-only tabs stay fully functional without leadership (new rule).
  4. Contention events log in verbose mode per PLAT-411 (new rule).
- **Data:** Leadership state.
- **API and events:** Leadership events.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-402, PLAT-411.
- **Acceptance:**
  - [ ] Tabs never corrupt shared state.
- **Test plan:** Multi-tab tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-789 Private browsing degradation

- **Parent / sub-features:** 36-web-storage-limits.
- **What it does:** Storage that vanishes on close.
- **Rules and edge cases:**
  1. Private-mode detection shows a banner explaining session-only data (new rule).
  2. Features needing persistence list as unavailable in the banner (new rule).
  3. No attempt is made to persist across private sessions (new rule).
  4. Banner dismissal lasts the session (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Banner.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-400.
- **Acceptance:**
  - [ ] Private mode is honest about limits.
- **Test plan:** Private-mode matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.

### PLAT-790 Storage quota approaching limits

- **Parent / sub-features:** PLAT-400.
- **What it does:** Nearing the browser quota.
- **Rules and edge cases:**
  1. Usage above a threshold (proposal: 80 percent) triggers cache shedding per PLAT-771 ladder (new rule).
  2. The user sees a storage notice only when shedding cannot keep up (new rule).
  3. Quota estimates handle browser inaccuracy with safety margins (unverified per browser) (new rule).
  4. Usage stats show in settings (aligns with PLAT-743) (new rule).
- **Data:** Usage stats.
- **API and events:** None.
- **UI:** Storage notice.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-400, PLAT-743, PLAT-771.
- **Acceptance:**
  - [ ] Quota pressure sheds before failing.
- **Test plan:** Quota-fill tests.
- **Sources:** Estimate accuracy unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-791 Third-party cookie and storage blocking

- **Parent / sub-features:** 36-web-storage-limits.
- **What it does:** Trackers prevention breaking storage.
- **Rules and edge cases:**
  1. First-party operation never depends on third-party storage (new rule).
  2. Embedded contexts (iframes) detect blocking and show guidance (new rule).
  3. Storage Access API requests happen only in embedded contexts with user gesture (unverified per browser) (new rule).
  4. Blocking states log for support diagnostics (new rule).
- **Data:** Blocking state.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-400.
- **Acceptance:**
  - [ ] Blocking degrades with explanation.
- **Test plan:** Blocking matrix per browser.
- **Sources:** Storage Access unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-792 Web storage migration between versions

- **Parent / sub-features:** 36-web-storage-limits.
- **What it does:** Schema changes in IndexedDB and caches.
- **Rules and edge cases:**
  1. Migrations run on version upgrade with progress indication for large stores (new rule).
  2. Failed migrations roll back to the old version and report (aligns with PLAT-786 recovery) (new rule).
  3. Migrations are idempotent and resumable (new rule).
  4. Migration tests cover every version pair in the support window (new rule).
- **Data:** Schema version.
- **API and events:** None.
- **UI:** Migration progress.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-786.
- **Acceptance:**
  - [ ] Migrations never lose data.
- **Test plan:** Version-pair matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress localized.

### PLAT-793 Service worker cache consistency

- **Parent / sub-features:** PLAT-081.
- **What it does:** Cached app shell disagreeing with storage.
- **Rules and edge cases:**
  1. App shell and storage versions check on load; mismatches trigger a controlled refresh (aligns with PLAT-677) (new rule).
  2. Refresh loops detect and break with an error page (aligns with PLAT-531 safe mode rules) (new rule).
  3. Cache cleanup of old versions runs post-update (new rule).
  4. Version pairs log for update diagnosis (aligns with PLAT-591 honesty rules) (new rule).
- **Data:** Version pairs.
- **API and events:** None.
- **UI:** Error page.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-081, PLAT-531, PLAT-591, PLAT-677.
- **Acceptance:**
  - [ ] Version mismatch never loops forever.
- **Test plan:** Mismatch injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error page localized.
