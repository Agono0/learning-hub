# 25. Platform-specific: browser deep dive

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per browser family. Base web rules are file 05; storage limits are file 36.

### PLAT-480 Chrome and Edge (Chromium)

- **Parent / sub-features:** PLAT-080, PLAT-194.
- **What it does:** Chromium-specific behaviors.
- **Rules and edge cases:**
  1. Chromium is the reference web target: install prompt (PLAT-082), wake lock where used, and the richest storage behavior (proposal reference).
  2. Storage quota and eviction follow PLAT-400 and PLAT-401; Chromium's per-origin quota is read live, never assumed (aligns with PLAT-400 rule 2).
  3. Idle detection and heavy-throttling of background tabs affect timers; scheduled work uses the service worker or visible-tab checks, never long background timers (new rule).
  4. Failure case: a Chromium feature the app uses gets deprecated; feature detection (PLAT-080 rule 1) degrades the surface with a notice, never a crash (new rule).
- **Data:** Feature detection at runtime.
- **API and events:** None.
- **UI:** Degradation notices.
- **Repo placement:** `apps/web/src/platform/` (existing, extend).
- **Dependencies:** PLAT-080, PLAT-082, PLAT-400, PLAT-401.
- **Test plan:** Current and previous Chromium versions per release.
- **Acceptance:**
  - [ ] No background work depends on long timers.
- **Sources:** Chromium platform conventions; specifics unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-481 Firefox

- **Parent / sub-features:** PLAT-080.
- **What it does:** Firefox-specific behaviors.
- **Rules and edge cases:**
  1. Firefox has no PWA install prompt parity with Chromium; the install affordance hides per PLAT-082 rule 4 and the settings page explains manual options (new rule).
  2. Service worker lifecycle differences (update timing, devtools behavior) are handled by the registration code (PLAT-083); Firefox-specific quirks found in testing are recorded here (process rule).
  3. Enhanced Tracking Protection can block third-party embeds; the app ships no third-party embeds, and any future one must degrade with a named placeholder (new rule).
  4. Failure case: IndexedDB in private windows is session-only; behavior follows PLAT-085 (aligns).
- **Data:** None.
- **API and events:** None.
- **UI:** Install explanation, placeholders.
- **Repo placement:** `apps/web/src/platform/` (existing, extend).
- **Dependencies:** PLAT-082, PLAT-083, PLAT-085.
- **Test plan:** Current Firefox per release including private windows.
- **Acceptance:**
  - [ ] No feature hard-depends on Chromium-only APIs.
- **Sources:** Firefox platform conventions; specifics unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-482 Safari and WebKit

- **Parent / sub-features:** PLAT-080.
- **What it does:** Safari-specific behaviors on macOS and the WebKit basis of all iOS browsers.
- **Rules and edge cases:**
  1. Safari storage eviction for unused origins is aggressive; the app warns when data is web-only and unvisited for proposal 7 days, offering export (proposal window; new rule).
  2. All iOS browsers are WebKit; iOS Chrome and Firefox follow Safari rules, not their desktop namesakes (new rule).
  3. Safari PWA (added to dock) has its own storage partition in some versions; the app treats each partition as a separate origin and says so where data appears missing (unverified per version; new rule).
  4. Failure case: Intelligent Tracking Prevention deleting storage mid-use surfaces the PLAT-400 quota and PLAT-401 persistence guidance, never silent data loss (new rule).
- **Data:** Visit-age tracking for the warning.
- **API and events:** None.
- **UI:** Warning banner.
- **Repo placement:** `apps/web/src/platform/` (existing, extend).
- **Dependencies:** PLAT-085, PLAT-400, PLAT-401.
- **Test plan:** Safari macOS and iOS walkthroughs including eviction simulation.
- **Acceptance:**
  - [ ] Eviction never loses data silently.
- **Sources:** WebKit storage conventions; specifics unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.

### PLAT-483 WebView-based in-app browsers

- **Parent / sub-features:** PLAT-080.
- **What it does:** Links opened inside social or chat apps' in-app browsers.
- **Rules and edge cases:**
  1. In-app browsers are detected heuristically (feature and storage probing, not user-agent parsing; aligns with PLAT-194 rule 2) and get a banner offering "open in browser" (new rule).
  2. Storage in in-app browsers is treated as session-only regardless of API answers; the app never encourages storing data there (new rule).
  3. Sign-in inside an in-app browser still works but the banner recommends the full browser for reliability (new rule).
  4. Failure case: an in-app browser that breaks service workers gets the no-SW fallback path with reduced offline capability, named in the banner (new rule).
- **Data:** Detection result per session.
- **API and events:** None.
- **UI:** Banner.
- **Repo placement:** `apps/web/src/platform/` (existing, extend).
- **Dependencies:** PLAT-083, PLAT-085, PLAT-194.
- **Test plan:** In-app browser walkthroughs from major social apps.
- **Acceptance:**
  - [ ] In-app browsers never hold the only copy of data.
- **Sources:** In-app browser behavior reports (unverified per app version).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.
