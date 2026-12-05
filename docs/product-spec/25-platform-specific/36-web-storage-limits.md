# 25. Platform-specific: web storage limits

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per browser-storage concern. Web storage basics are PLAT-080 and PLAT-165; these entries cover quotas and eviction.

### PLAT-400 Storage quota behavior per browser

- **Parent / sub-features:** PLAT-080, PLAT-165.
- **What it does:** How the app behaves under browser storage quotas.
- **Rules and edge cases:**
  1. The app reads its quota estimate where the platform API exists and shows remaining space in settings when it drops below proposal 10 percent (new rule).
  2. Quotas differ per browser and storage mode; the app never assumes a fixed number, it asks the API (unverified: exact quota policies per browser change over time).
  3. Approaching quota pauses non-essential caching first (thumbnails, offline media), never user data (new rule).
  4. Quota-exceeded write failures surface per PLAT-165 rule 4 and never corrupt partial writes (aligns with PLAT-246 atomicity).
- **Data:** Quota estimates read live.
- **API and events:** Storage estimate API.
- **UI:** Settings storage line, quota notice.
- **Repo placement:** `apps/web/src/platform/storage.ts` (existing, extend).
- **Dependencies:** PLAT-165, PLAT-246.
- **Acceptance:**
  - [ ] Quota pressure sheds caches before data.
  - [ ] Failed writes never corrupt.
- **Test plan:** Quota simulation per browser.
- **Sources:** Browser storage APIs; quota policies unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-401 Eviction resistance and persistence

- **Parent / sub-features:** PLAT-400.
- **What it does:** Asking the browser not to evict app data.
- **Rules and edge cases:**
  1. The app requests persistent storage where the API exists; denial is silent and the app degrades per PLAT-400 (new rule).
  2. Persistence is requested only after the user has real data stored, never on first visit (new rule).
  3. Private or incognito mode never requests persistence; session-only behavior follows PLAT-085 (new rule).
  4. Eviction risk states show in settings: persistent, best-effort, session-only (new rule).
- **Data:** Persistence state read live.
- **API and events:** Persistence API.
- **UI:** Settings state line.
- **Repo placement:** `apps/web/src/platform/storage.ts` (existing, extend).
- **Dependencies:** PLAT-085, PLAT-400.
- **Acceptance:**
  - [ ] No persistence request on first visit or in private mode.
- **Test plan:** Persistence walkthroughs per browser.
- **Sources:** Browser persistence APIs; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State labels localized.

### PLAT-402 Multi-tab storage contention

- **Parent / sub-features:** PLAT-400, PLAT-085.
- **What it does:** Several tabs of the app writing at once.
- **Rules and edge cases:**
  1. Writes coordinate through a leader-election or lock API per origin; one tab leads writes, others follow (proposal mechanism; new rule).
  2. A follower tab that sees newer data reloads its view state without losing unsaved input (new rule).
  3. Leadership loss (tab crash) hands over within proposal 2 seconds (proposal; new rule).
  4. Sync sessions (cloud or local) run from the leader tab only (new rule).
- **Data:** None new.
- **API and events:** Leadership events.
- **UI:** None.
- **Repo placement:** `apps/web/src/platform/storage.ts` (existing, extend).
- **Dependencies:** PLAT-085.
- **Acceptance:**
  - [ ] Two tabs never double-write.
  - [ ] Followers keep unsaved input on reload.
- **Test plan:** Multi-tab walkthroughs.
- **Sources:** Browser multi-tab APIs; mechanism proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
