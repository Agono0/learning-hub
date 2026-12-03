# 12.05 Offline behavior and the app shell

Baseline read at commit 37105ab in `apps/web/public/sw.js`: version `lh-sw-v1`, three caches (`static`, `pages`, `api`), navigations network-first with the cached page then `/offline.html` as the floor, `/_next/static` and `/icon*` cache-first, same-origin `/api/` GETs network-first with a cached copy, non-GET never cached, and old caches deleted on activate. `apps/web/public/offline.html` and `apps/web/public/manifest.webmanifest` exist. Writes queue nothing at the service worker level; a failed write surfaces to the UI. Everything below either states that behavior precisely or adds rules around it.

### HIS-100 Cache strategy per request class

- **Parent / sub-features:** parent HIS-000, children HIS-100.1
- **What it does:** Fixes the caching rule for each kind of request so a change to one class cannot silently change another.
- **Rules and edge cases:**
  1. Navigations: network-first, cached page on failure, then the offline page, then a plain 503 body.
  2. Content-hashed build assets under `/_next/static/` and `/icon*`: cache-first, and a miss fetches and caches only on an `ok` response.
  3. Same-origin API GETs: network-first with a cached copy; a non-`ok` response is not cached.
  4. Same-origin API non-GET: never cached, never served from cache, failures surface to the UI.
  5. Cross-origin requests: not intercepted at all, so third-party requests behave normally.
  6. Range requests for audio and video: passed through, never cached, because partial caching breaks seeking.
  7. The cache name carries the shell version, and a version bump changes every cache name, so an upgrade never serves a stale shell with new assets.
- **Data:** none; cache names from the version constant.
- **API and events:** none.
- **UI:** none directly.
- **Dependencies:** HIS-101, HIS-103.
- **Acceptance:**
  - [ ] Each class in rules 1 to 6 has a test that asserts the strategy by inspecting the response source.
  - [ ] A non-`ok` API response is not cached, checked by cache inspection after a 500.
  - [ ] Range requests are not cached.
- **Test plan:** service worker unit tests with a mocked fetch; cache inspection tests.
- **Sources:** repo `apps/web/public/sw.js` header comment and fetch handler.
- **Baseline:** [x] Rules 1 to 5 match `sw.js` today. [ ] No range handling, no per-class tests.
- **Arabic and RTL:** No direction-specific behavior.

### HIS-101 Offline page and its contents

- **Parent / sub-features:** parent HIS-100, children HIS-101.1
- **What it does:** Makes the offline floor useful: what the user sees, what still works, and how to get back.
- **Rules and edge cases:**
  1. The offline page states which surfaces still work offline: review from the last loaded bundle, notes already loaded, settings.
  2. It shows the last successful sync time when known, from a cached value, and says when it is unknown.
  3. It offers a retry action that reloads the last requested URL, not the home page.
  4. It is cached at install time and never evicted by rotation of page caches.
  5. It is translated and follows the user's stored locale, because it renders without the app running.
  6. It never shows a spinner that can hang; the retry is a button with a result message.
- **Data:** the offline page reads a small cached JSON with the last sync time and locale.
- **API and events:** none.
- **UI:** offline page with the three statements, retry button, result message.
- **Dependencies:** HIS-100, HIS-033.
- **Acceptance:**
  - [ ] The offline page renders with the network off and the locale applied.
  - [ ] Retry reloads the original URL.
  - [ ] The last sync line says "unknown" when there is no cached value.
- **Test plan:** Playwright offline test; locale test with an Arabic locale; retry test.
- **Sources:** repo `apps/web/public/offline.html`.
- **Baseline:** [~] `offline.html` exists and is cached at install. No last sync line, no locale handling, no retry target.
- **Arabic and RTL:** The offline page is one of the few surfaces that must be right to left without the app bundle, so it ships its own direction and font stack per locale.

### HIS-102 Shell update and stale bundle

- **Parent / sub-features:** parent HIS-100, children HIS-102.1
- **What it does:** Delivers a new build without leaving a user on a stale shell or mixing two versions in one session.
- **Rules and edge cases:**
  1. A new service worker installs, waits, and the UI shows "update ready" with a reload action.
  2. Reload happens only on the user's action or on the next cold start, never mid-edit.
  3. If the user is mid-edit with unsaved changes, the prompt says the changes will be kept locally before reload.
  4. Activation deletes caches whose names do not start with the current version.
  5. A build mismatch between the page and an API response (version header differs) shows the update prompt instead of failing silently.
  6. A failed install keeps the old worker active and reports nothing to the user, because the old build still works.
- **Data:** a version constant shared by the service worker and the app build.
- **API and events:** none.
- **UI:** update-ready toast with reload.
- **Dependencies:** HIS-100, HIS-103.
- **Acceptance:**
  - [ ] A new build shows the prompt and does not reload on its own.
  - [ ] Activation removes old caches.
  - [ ] A version mismatch produces the prompt, not an error.
- **Test plan:** two-build simulation; cache inspection after activation; mismatch test.
- **Sources:** repo `sw.js` activate handler.
- **Baseline:** [~] `skipWaiting` and cache cleanup exist. No update prompt, no version header check.
- **Arabic and RTL:** The prompt is translated.

### HIS-103 Cache versioning and cleanup

- **Parent / sub-features:** parent HIS-100, children HIS-103.1
- **What it does:** Keeps the cache set small and predictable, and never deletes a cache it still needs.
- **Rules and edge cases:**
  1. Three cache families exist: static, pages, api, each prefixed with the shell version.
  2. Activation deletes only caches whose prefix is not the current version.
  3. The pages cache is capped at 50 entries (proposal); over the cap the oldest entry by insertion order is removed.
  4. The api cache is capped at 100 entries and never stores responses over 1 MB (proposal).
  5. A cache write failure is ignored and logged, never retried in a loop.
  6. A manual "clear cache" action in settings clears all three families and keeps the offline page, which is re-added on the next install.
- **Data:** cache entries; no database.
- **API and events:** none.
- **UI:** clear cache action in settings with a result message.
- **Dependencies:** HIS-100.
- **Acceptance:**
  - [ ] Activation leaves exactly the current three families.
  - [ ] Caps are enforced by tests with synthetic entries.
  - [ ] Clear cache leaves the app usable offline after the next load.
- **Test plan:** cache tests with mocked CacheStorage; manual clear test.
- **Sources:** repo `sw.js`.
- **Baseline:** [~] Versioned caches and cleanup on activate exist. No caps, no clear action.
- **Arabic and RTL:** The result message is translated.

### HIS-104 Offline writes and what the user is told

- **Parent / sub-features:** parent HIS-100, children HIS-104.1
- **What it does:** States exactly what happens to a write made with no connection, per surface, since the service worker does not queue writes.
- **Rules and edge cases:**
  1. Writes go to the local database first on every surface, so they succeed offline even though the API call fails.
  2. A write that needs the server (sharing, invites, AI requests, public API calls) fails visibly with an offline message and a retry action, and is never queued silently.
  3. The UI distinguishes "saved locally, will sync" from "could not be sent" in two different states, with different colors and icons.
  4. A retry action re-sends only that action, not the whole page.
  5. Nothing is retried automatically on reconnect unless the surface declares it (AI explicitly does not, COL-054 rule 3).
  6. A failed server write never leaves a local record in a state that looks synced; the record carries a pending flag.
- **Data:** pending flags on the affected rows.
- **API and events:** none.
- **UI:** two states with distinct labels and a retry action.
- **Dependencies:** HIS-034, HIS-033.
- **Acceptance:**
  - [ ] A local-only write succeeds offline and shows the saved-locally state.
  - [ ] A server write fails with the could-not-send state and a retry.
  - [ ] No failed server write is marked synced.
- **Test plan:** Playwright offline tests per surface; state assertion tests.
- **Sources:** repo `sw.js` non-GET rule.
- **Baseline:** [~] Non-GET requests are not cached and failures surface to the UI, and the app says what offline means for it: `apps/web/src/ui/OfflineBanner.tsx` renders nothing while online and, when the browser reports offline, a sticky banner that states saved data is viewable and writes will fail and toast on attempt. It is mounted in `apps/web/src/components/AppShell.tsx`, reappears on repeated drops and is dismissible for the session only. [ ] Missing: any indication of a write that is waiting rather than failed, since nothing queues.
- **Arabic and RTL:** Both state labels are translated and paired with distinct icons so color is not the only cue.

### HIS-105 Offline indicator

- **Parent / sub-features:** parent HIS-104, children HIS-105.1
- **What it does:** Tells the user they are offline before they hit a failure, without nagging.
- **Rules and edge cases:**
  1. The indicator appears when `navigator.onLine` is false or the last API call failed with a network error, and disappears after a successful request.
  2. It is a single line in the header, not a modal, and never blocks work.
  3. It states what still works in one short sentence and links to the offline page.
  4. It does not show for a single failed request while online; three failures in 30 seconds (proposal) switch it on.
  5. Under reduced motion it does not pulse.
  6. A screen reader hears it once per state change, not on every retry.
- **Data:** none.
- **API and events:** none.
- **UI:** header line with state.
- **Dependencies:** HIS-104.
- **Acceptance:**
  - [ ] A single failure does not switch the indicator on.
  - [ ] Three failures in 30 seconds do.
  - [ ] The screen reader hears one announcement per change.
- **Test plan:** unit test of the failure counter; screen reader check.
- **Sources:** none external.
- **Baseline:** [~] An offline indicator exists: `apps/web/src/ui/OfflineBanner.tsx` listens to the `online` and `offline` events, is mounted in the app chrome through `AppShell.tsx`, and is dismissible for the current session only. [ ] The rest of this entry's rules were not audited in this pass, so nothing further is claimed or denied.
- **Arabic and RTL:** The sentence is translated.

### HIS-106 Storage quota and eviction

- **Parent / sub-features:** parent HIS-100, children HIS-106.1
- **What it does:** Handles the browser taking storage away, without losing data the user believes is saved.
- **Rules and edge cases:**
  1. On start, the app requests persistent storage where the platform supports it, and records whether it was granted.
  2. The app reads `navigator.storage.estimate()` and shows usage on the storage page (HIS-074).
  3. A write that fails with a quota error shows a specific message naming the category and offering a purge, never a generic failure.
  4. Before a large import or a bulk generation, the app checks free space and refuses with a stated requirement rather than failing halfway.
  5. Cache eviction by the browser is not data loss: the local database is separate from the caches, and the offline page still loads.
  6. If persistent storage was denied, the settings page says the browser may clear local data and points to backups (HIS-050).
- **Data:** `storage_persisted` flag in settings.
- **API and events:** none.
- **UI:** storage page usage, quota error dialog, persistence state.
- **Dependencies:** HIS-074, HIS-050.
- **Acceptance:**
  - [ ] A quota error produces the specific message and a purge action.
  - [ ] A large import checks free space first.
  - [ ] The denied-persistence state is stated in settings.
- **Test plan:** mocked storage API tests; quota error simulation; manual check in a browser that denies persistence.
- **Sources:** none external. Storage APIs are `[unverified]` per browser until read (area 25).
- **Arabic and RTL:** Sizes use locale formatting.
- **Baseline:** [~] Storage is measured and shown: `apps/web/src/platform/storage-health.ts` (`StorageHealth`, `dismissPrivateBanner`), `apps/web/src/components/pages/StoragePressurePanel.tsx` and `apps/web/src/hub/worker.ts` all call `navigator.storage`, so the earlier claim that it is not called anywhere in `apps/web` is wrong. [ ] Missing: eviction handling and any request for persistent storage, which is what this entry's rules are about.

### HIS-107 First load offline

- **Parent / sub-features:** parent HIS-100, children HIS-107.1
- **What it does:** Handles the case where the very first visit happens with no connection, where there is no cache to serve.
- **Rules and edge cases:**
  1. With no cache, a navigation returns the offline page only if the worker is installed; a first-ever visit with no worker shows the browser's own error, and the app cannot fix that.
  2. The offline page explains that the app has not been loaded yet and asks the user to connect once.
  3. After the first successful load, the shell is cached and later offline visits work.
  4. A "save for offline" action on the offline page is not offered, because it would be a promise the browser cannot keep.
  5. The install prompt (HIS-108) is offered only after a successful load, never before.
- **Data:** none.
- **API and events:** none.
- **UI:** offline page variant for the no-cache case.
- **Dependencies:** HIS-101.
- **Acceptance:**
  - [ ] The no-cache variant appears only when there is no cached page.
  - [ ] No save-for-offline action exists.
  - [ ] The install prompt never appears before a successful load.
- **Test plan:** fresh-profile offline test; prompt gating test.
- **Sources:** repo `sw.js` install behavior.
- **Baseline:** [ ] No no-cache variant; the offline page is the same in both cases.
- **Arabic and RTL:** The variant is translated.

### HIS-108 Install prompt

- **Parent / sub-features:** parent HIS-100, children HIS-108.1
- **What it does:** Offers to install the app at a moment that makes sense, with the limits of a browser install stated.
- **Rules and edge cases:**
  1. The prompt appears only after a successful load and at most once per 30 days if dismissed (proposal).
  2. It is offered on the third visit or after the first completed review session, whichever comes first (proposal).
  3. It never appears on the offline page, in a published view, or while a modal is open.
  4. The prompt states what installing changes: a home screen icon and a standalone window, not more storage.
  5. Declining is one click and the prompt does not return within the window.
  6. On platforms where install is unsupported, no prompt is shown and the settings page does not claim otherwise.
- **Data:** `install_prompt_state(visits, last_dismissed_at, installed)` local.
- **API and events:** none.
- **UI:** install banner with install and dismiss.
- **Dependencies:** HIS-107.
- **Acceptance:**
  - [ ] The prompt respects the visit threshold and the dismissal window.
  - [ ] It never appears in the excluded contexts.
  - [ ] Unsupported platforms show nothing.
- **Test plan:** visit counter tests; context exclusion tests; manual platform check.
- **Sources:** none external.
- **Baseline:** [ ] No install prompt.
- **Arabic and RTL:** The banner is translated and mirrors.

### HIS-109 Offline feature matrix

- **Parent / sub-features:** parent HIS-104, children HIS-109.1
- **What it does:** States per feature whether it works offline, works read-only, or needs a connection, so no screen promises offline support it does not have.
- **Rules and edge cases:**
  1. Each feature is one of `full`, `read-only`, `needs-connection`, with a reason for the last two.
  2. Review, notes, cards, decks, planner, settings and history are `full`.
  3. AI features are `needs-connection` unless a local provider is configured (COL-054).
  4. Sharing, invites, public API, leagues and live rooms are `needs-connection`.
  5. The matrix is generated from one data file and drives the disabled states in the UI, so the two cannot disagree.
  6. A feature marked `full` has an offline test; a feature marked `needs-connection` has a disabled-state test.
- **Data:** `packages/core/src/offline/matrix.ts` (new).
- **API and events:** none.
- **UI:** disabled states and tooltips generated from the matrix.
- **Dependencies:** HIS-104, COL-054.
- **Acceptance:**
  - [ ] Every feature in the matrix has either an offline test or a disabled-state test.
  - [ ] The UI reads the matrix rather than hardcoding per screen.
- **Test plan:** matrix coverage test; UI generation test.
- **Sources:** repo `sw.js` behavior.
- **Baseline:** [ ] No offline matrix.
- **Arabic and RTL:** Reasons are translated from codes.

### HIS-110 Background sync limits

- **Parent / sub-features:** parent HIS-104, children HIS-110.1
- **What it does:** States what the app does not do in the background, so nobody assumes a queued write will fire while the app is closed.
- **Rules and edge cases:**
  1. The app does not register background sync or periodic background sync in the first version.
  2. Closing the tab ends pending work; a write that was not sent is reported on the next open, not retried invisibly.
  3. The desktop build may run scheduled backups and sync while running, and stops when the app quits (HIS-054, HIS-036).
  4. The mobile build does not run background sync, and the settings page says so.
  5. A future background sync feature needs its own entry with platform limits read from official docs, marked `[unverified]` until then.
- **Data:** none.
- **API and events:** none.
- **UI:** settings sentence about background behavior.
- **Dependencies:** HIS-104, HIS-036.
- **Acceptance:**
  - [ ] No background sync registration exists, checked by a service worker test.
  - [ ] The settings sentence matches the behavior.
- **Test plan:** service worker registration test; settings text check.
- **Sources:** none external.
- **Baseline:** [x] No background sync registration in `sw.js`. [ ] No settings statement.
- **Arabic and RTL:** The sentence is translated.
