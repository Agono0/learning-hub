# 16.74 PWA shell and offline page

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/sw-update.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the installed web app: offline page, manifest, update flow and offline responses, grounded in `apps/web/public/sw.js`, `apps/web/public/offline.html`, `apps/web/public/manifest.webmanifest` and `apps/web/src/platform/pwa.ts` (all read). Core accessibility is 16.1.

### PWS-001 Offline page accessibility

- **Parent / sub-features:** PWS-000 PWA shell. Children PWS-002 to PWS-004.
- **What it does:** The offline page the service worker serves when navigation fails is made readable, translatable and actionable, starting from the page that exists today.
- **Rules and edge cases:**
  1. Verified today: `apps/web/public/offline.html` is a static page with `lang="en"`, a viewport meta, a centered card with a heading and a paragraph, dark colors `#0e120f` background, `#d6ded7` heading text and `#8a938a` paragraph text.
  2. Computed contrast (WCAG formula): heading text on background is 13.75 to 1 and paragraph text is 5.95 to 1, both above the 4.5 AA floor, so colors stay as they are.
  3. New: the page contains the same message in English and Arabic, each block with its own `lang` and `dir` (`en` ltr, `ar` rtl), because a static file cannot read the app locale offline.
  4. New: a Try again button (a real `button`, 44 by 44 pixel minimum) that calls `location.reload()`, and a line that states what still works offline (open pages already visited, review).
  5. The page has one `h1`, uses `main` as its landmark, and its title text is plain with no decoration characters.
  6. The file is added to the page cache on install (`cache.add(OFFLINE_URL)`, verified) so it exists before the first offline navigation.
  7. The page must not need any other file: styles inline, no scripts except the reload handler, no web fonts.
- **Data:** No data. One static file; the cache key is the constant `OFFLINE_URL` = `/offline.html` (verified).
- **API and events:** No API. Served by the fetch handler when both the network and the page cache miss.
- **UI:** A single card: heading, two language blocks, retry button, a short list of what works offline.
- **Repo placement:** `packages/core/src/platform/offline-page.ts` (new), tests `packages/core/tests/offline-page.test.ts` (new)
- **Dependencies:** LNS-001, TRF-001
- **Acceptance:**
  - [ ] Heading and paragraph contrast stay at or above 4.5 to 1 (measured 13.75 and 5.95).
  - [ ] The Arabic block has `dir="rtl"` and `lang="ar"`.
  - [ ] The retry button is focusable, activates with Enter and Space and is at least 44 by 44 pixels.
  - [ ] With the network off and a never visited route, the offline page appears.
  - [ ] The page has exactly one `h1` and one `main`.
- **Test plan:** Component and static checks: `offline_page_has_lang_dir_blocks`, `offline_page_single_h1_main`, `offline_contrast_heading_13_75_body_5_95` (compute and assert at least 4.5), `retry_button_min_44px`. Manual: Chrome DevTools offline then open `/unvisited`.
- **Sources:** `apps/web/public/offline.html` and `apps/web/public/sw.js` (verified).
- **Baseline:** `[~]` the offline page, its install time caching and the fallback chain exist (`apps/web/public/offline.html`, `apps/web/public/sw.js`, verified). The Arabic block, retry button and offline capability list are `[ ]`.
- **Arabic and RTL:** Arabic text uses `dir="rtl"`; the retry button sits at the inline start of its block.

### PWS-002 Install and manifest rules

- **Parent / sub-features:** PWS-001.
- **What it does:** The web app manifest gets the fields that make install and launch accessible, keeping the current standalone setup.
- **Rules and edge cases:**
  1. Verified today: `apps/web/public/manifest.webmanifest` has `name` and `short_name` 'Learning HUB', `start_url` '/', `scope` '/', `display` 'standalone', `background_color` '#0a0a0b', `theme_color` '#4f46e5' and three icons: 192 and 512 PNG with purpose 'any maskable', and an SVG with purpose 'any'.
  2. New: `lang` and `dir` members so the install prompt and the launcher label use the right language; since one manifest serves all users, `lang` is `en` and a localized manifest per locale is a later option (not decided).
  3. New: a `shortcuts` list with two entries, New capture and Continue reading, each with a name and a URL, so the launcher long press can open them (proposal).
  4. Maskable icons need a safe zone: the important artwork stays inside the center 80 percent (a check on the icon file, not on code).
  5. `theme_color` `#4f46e5` is checked against the status bar text color for 4.5 to 1 in both light and dark system themes.
  6. Standalone mode has no browser back button, so every screen needs an in app back control (see PTN and TRF entries).
  7. No `related_applications` and no store links.
- **Data:** No data. Static manifest members: `lang`, `dir`, `shortcuts[{name, url}]`.
- **API and events:** Shortcut URLs open app routes, for example `/capture/new` and `/reading/continue` (route names are proposals).
- **UI:** The OS install prompt and launcher shortcuts.
- **Repo placement:** `packages/core/src/platform/manifest.ts` (new), tests `packages/core/tests/manifest.test.ts` (new)
- **Dependencies:** PWS-001
- **Acceptance:**
  - [ ] The manifest still validates in a manifest checker with the new members.
  - [ ] Both shortcuts open the named routes in standalone mode.
  - [ ] Maskable icon artwork stays within the center 80 percent.
  - [ ] Every screen reachable in standalone mode has a visible back control.
- **Test plan:** Static: `manifest_has_lang_dir_shortcuts`, `manifest_icons_have_192_512_and_maskable`, `shortcut_urls_are_same_scope`. Manual: install on Android Chrome and desktop Chrome, use both shortcuts.
- **Sources:** `apps/web/public/manifest.webmanifest` (verified).
- **Baseline:** `[~]` manifest, icons and standalone display exist (`apps/web/public/manifest.webmanifest`, verified). `lang`, `dir`, `shortcuts` and the safe zone check are `[ ]`.
- **Arabic and RTL:** Arabic launcher name is not set in v1; this is listed as a known gap.

### PWS-003 Service worker update without surprise

- **Parent / sub-features:** PWS-001.
- **What it does:** A new service worker version never swaps the app under a reader or a half typed capture; the user is told and chooses when.
- **Rules and edge cases:**
  1. Verified today: version string `lh-sw-v1`, caches `lh-sw-v1-static`, `lh-sw-v1-pages` and `lh-sw-v1-api`; install calls `skipWaiting()` and activate calls `clients.claim()` after deleting every cache whose name does not start with the current version.
  2. `skipWaiting` plus `clients.claim` takes control of open tabs at once; with content hashed static assets this can load a mismatched bundle in a tab that is mid session. The change: do not call `skipWaiting` on install; wait for a user message `SKIP_WAITING`.
  3. The page registers the worker with `registerServiceWorker()`, which only runs in production and swallows registration errors with a console warning (verified in `apps/web/src/platform/pwa.ts`).
  4. New: when a waiting worker exists the app shows a polite message 'An update is ready' with a Reload action; it never reloads by itself while a draft is dirty or a reading session is open.
  5. The version constant changes with each release and old caches are removed on activate, as today.
  6. If the update check fails (offline) nothing is shown.
  7. A failed registration is shown once in settings under 'Offline', not only in the console.
- **Data:** No table. Browser state: service worker registration and caches.
- **API and events:** Message API between page and worker: `postMessage({type:'SKIP_WAITING'})`; event `sw.update_ready`, `sw.update_applied`.
- **UI:** A polite banner with Reload and Later; the Offline settings row shows the worker version and registration state.
- **Repo placement:** `packages/core/src/platform/sw-update.ts` (new), tests `packages/core/tests/sw-update.test.ts` (new)
- **Dependencies:** LNS-001, PWS-001
- **Acceptance:**
  - [ ] With a new worker installed and a dirty draft, no reload happens until the user acts.
  - [ ] After pressing Reload, the new version controls the page and old caches are gone.
  - [ ] The banner is announced politely once.
  - [ ] A registration failure appears in settings, not only in the console.
- **Test plan:** Browser tests with a stubbed registration: `waiting_worker_shows_banner`, `dirty_draft_blocks_auto_reload`, `skip_waiting_message_activates_new_version`, `old_version_caches_deleted_on_activate`, `registration_failure_surfaced`. Manual: two builds, update while a note is open.
- **Sources:** `apps/web/public/sw.js` (install, activate) and `apps/web/src/platform/pwa.ts` (verified).
- **Baseline:** `[~]` versioned caches, old cache deletion, `skipWaiting` and `clients.claim` exist, and registration is production only (`apps/web/public/sw.js`, `apps/web/src/platform/pwa.ts`, verified). The waiting state, banner and message are `[ ]`.
- **Arabic and RTL:** Banner text is available in both languages and mirrors in RTL.

### PWS-004 Offline responses the interface can speak

- **Parent / sub-features:** PWS-001.
- **What it does:** Offline API answers are already a fixed JSON shape, and the UI turns them into one clear, announced state instead of a generic error.
- **Rules and edge cases:**
  1. Verified: a same origin GET to `/api/` is network first; a successful response is cached in `lh-sw-v1-api`; when the network fails the cached copy is returned, and if none exists the worker returns status 503 with body `{"ok":false,"error":"offline"}`.
  2. Non GET requests are never cached and are not handled by the worker, so a failed write reaches the page as a normal network error.
  3. New: one client helper recognizes status 503 with `error: 'offline'` and a thrown fetch error as the same state 'offline'.
  4. In that state the UI shows one offline notice per screen (not per request) and announces it once through the announcer queue (dedupe window 1500 ms, verified in LNS entries).
  5. A cached copy served offline is marked stale: the screen shows 'Showing saved data' with the time it was cached when the header `date` is known.
  6. Writes that fail while offline are offered to the capture retry queue (EXN-004, OFL-001) when they are captures, and show a plain failure for anything else.
     - **Carve-out, ruled:** settling a focus interval whose time has already elapsed counts as a capture for this rule, because the person cannot re-create the interval once the session has ended and a plain failure would drop the minutes they did. The settlement is queued and shown as pending, not failed. Two conditions hold: **(a)** the write goes through the app's single durable offline write queue, the same queue captures use, and is drained by that queue's pump, not an ad-hoc retry of its own; **(b)** the pending state is visible to the person on the screen that shows the session, not held only in memory.
  7. No fake success is ever shown for an offline write.
- **Data:** No table. Response shape `{ok:false, error:'offline'}`.
- **API and events:** Helper `isOfflineError(resOrError)`; event `net.offline_detected` once per transition.
- **UI:** A single notice 'You are offline' with 'Showing saved data' on read screens, and a 'Will send when online' note only for queued captures.
- **Repo placement:** `packages/core/src/platform/offline-state.ts` (new), tests `packages/core/tests/offline-state.test.ts` (new)
- **Dependencies:** LNS-001, OFL-001, EXN-004
- **Acceptance:**
  - [ ] A 503 with `error: 'offline'` and a thrown `TypeError` both produce the same single offline state.
  - [ ] Twenty failed requests on one screen produce one notice and one announcement.
  - [ ] A cached GET shows 'Showing saved data'.
  - [ ] An offline note edit is not shown as saved until the server confirms.
  - [ ] A capture write offline lands in the retry queue.
- **Test plan:** Unit: `offline_503_json_detected`, `thrown_fetch_error_detected`, `twenty_failures_one_notice`, `cached_get_marked_stale`, `non_get_failure_not_reported_as_saved`. Manual: DevTools offline on a list screen and on a capture.
- **Sources:** `apps/web/public/sw.js` (API fallback response, verified); `apps/web/src/platform/pwa.ts`.
- **Baseline:** `[~]` the 503 offline response and cache fallback exist (`apps/web/public/sw.js`, verified), and `apps/web/src/ui/OfflineBanner.tsx` already shows an English only offline banner from `navigator.onLine` (verified, see UIC-003). The shared detector for failed requests, stale marking and translation are `[ ]`.
- **Arabic and RTL:** Notice text exists in both languages.
