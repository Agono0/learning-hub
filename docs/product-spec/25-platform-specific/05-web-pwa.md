# 25. Platform-specific: Web and PWA

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `apps/web/tests/clipboard.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The web app is the core product surface and the same code runs inside the native shells. PWA pieces: `apps/web/public/manifest.webmanifest`, `sw.js`, `offline.html` (existing), glue in `apps/web/src/platform/pwa.ts` (existing).

### PLAT-080 Web app manifest and installability

- **Parent / sub-features:** PLAT-000. Children: PLAT-081 to PLAT-087.
- **What it does:** The app is installable as a PWA with a complete manifest: name, icons, theme and standalone display.
- **Rules and edge cases:**
  1. Manifest fields (existing): name and short_name Learning HUB, `start_url` and `scope` `/`, `display: standalone`, background `#0a0a0b`, theme `#4f46e5`, icons 192, 512 (any maskable) and SVG (any).
  2. The description in the manifest names the core methods (existing text); it is marketing copy and must stay honest and short.
  3. Install prompts are never forced: the app shows its own gentle install affordance at most once per device (new rule).
  4. Icons ship at the listed sizes; a missing size is a build failure (new check).
- **Data:** None.
- **API and events:** None.
- **UI:** Install affordance in settings and, once, on the home screen.
- **Repo placement:** `apps/web/public/manifest.webmanifest` (existing).
- **Dependencies:** PLAT-081.
- **Acceptance:**
  - [ ] A Lighthouse-style installability check passes.
  - [ ] The install prompt never appears twice on one device.
- **Test plan:** Manifest validation in CI; manual install on Android Chrome and desktop Chrome.
- **Sources:** `apps/web/public/manifest.webmanifest` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Manifest name and description localized per platform support.

### PLAT-081 Service worker lifecycle

- **Parent / sub-features:** PLAT-080.
- **What it does:** A service worker caches the app shell for offline use and upgrades cleanly between versions.
- **Rules and edge cases:**
  1. Registration runs in production only; the dev server and a caching SW fight over HMR, so dev never registers (existing `pwa.ts` comment and gate).
  2. Registration failure logs a warning and the app keeps working online (existing catch).
  3. The worker is `sw.js` (existing, 157 lines); its caching contract (what is precached versus runtime-cached) is documented in its file header (verify at implementation review, `unknown` here).
  4. A new version activates promptly; the app offers a reload toast instead of silently running stale code (new rule).
  5. The worker never caches authenticated API responses with personal data beyond the session (new rule).
- **Data:** None.
- **API and events:** `registerServiceWorker()` (existing).
- **UI:** Reload toast on update.
- **Repo placement:** `apps/web/public/sw.js` (existing), `apps/web/src/platform/pwa.ts` (existing).
- **Dependencies:** PLAT-083.
- **Acceptance:**
  - [ ] Dev mode registers no worker.
  - [ ] A version bump triggers the reload toast.
- **Test plan:** Update-flow e2e; offline smoke test.
- **Sources:** `apps/web/src/platform/pwa.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Toast copy localized.

### PLAT-082 Offline page and offline behavior

- **Parent / sub-features:** PLAT-081.
- **What it does:** With no network, the app keeps working on local data and shows a dedicated offline page only for routes that truly need the network.
- **Rules and edge cases:**
  1. `offline.html` (existing) is the fallback for uncached navigations.
  2. Core flows (notes, review, today, planner) work fully offline against the local database (existing architecture; the service worker supports it).
  3. Actions that need network (cloud sync, sharing, AI) queue or fail with a clear offline state, never a generic error (new rule).
  4. The offline page states what still works offline, in plain words (new content rule).
  5. Coming back online resumes queued work automatically (LSYN-004 for sync; queue rule for other actions).
- **Data:** None new.
- **API and events:** Online and offline events drive the status pill.
- **UI:** Offline page, offline status pill in the shell.
- **Repo placement:** `apps/web/public/offline.html` (existing), status pill in `apps/web/src/components/` (`unknown`: confirm).
- **Dependencies:** PLAT-081.
- **Acceptance:**
  - [ ] Every core route works with the network off.
  - [ ] The offline page lists what works.
- **Test plan:** Offline e2e per core route.
- **Sources:** `apps/web/public/offline.html` (existing).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Offline page localized and RTL-correct.

### PLAT-083 Web push notifications

- **Parent / sub-features:** PLAT-080.
- **What it does:** Browsers can subscribe to web push for reminders, with VAPID keys and a permission-gated flow.
- **Rules and edge cases:**
  1. Support detection requires serviceWorker, PushManager and Notification (existing `isPushSupported`).
  2. Subscription flow (existing `subscribeToPush`): request Notification permission, get the SW registration, reuse an existing subscription or create one with `userVisibleOnly: true` and the server VAPID key (base64url-decoded).
  3. A denied or unsupported path returns null; the UI shows the honest state (existing contract).
  4. Push subscriptions are device-local credentials: they never sync or export (existing DEVICE_LOCAL_TABLES includes `push_subscriptions`, with the reason: exporting them leaks credentials and a foreign row would send reminders to someone else's endpoint).
  5. Unsubscribe on sign-out or on user toggle removes the server record and the browser subscription (new completeness rule).
- **Data:** `push_subscriptions` (existing, device-local).
- **API and events:** Subscription JSON sent to the server push handlers (existing, referenced in `pwa.ts`).
- **UI:** Push toggle in the Permission Center.
- **Repo placement:** `apps/web/src/platform/pwa.ts` (existing), `packages/db/src/backup.ts` (existing exclusion).
- **Dependencies:** PLAT-003, LSYN-011.
- **Acceptance:**
  - [ ] Denied permission yields the honest denied state.
  - [ ] Subscriptions never appear in a backup or sync payload (schema test).
- **Test plan:** Push e2e with a test server; exclusion schema test.
- **Sources:** `apps/web/src/platform/pwa.ts`, `packages/db/src/backup.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Push toggle copy localized.

### PLAT-084 Focus presentation: fullscreen and screen wake lock

- **Parent / sub-features:** PLAT-080.
- **What it does:** During Max Focus on mobile web and shells, the app can go fullscreen and keep the screen awake so a timer or reading view does not dim.
- **Rules and edge cases:**
  1. `requestFocusPresentation()` requests fullscreen (if not already) and a screen wake lock, best effort (existing `pwa.ts`).
  2. Failures never block a focus session (existing comment): both are niceties.
  3. `releaseFocusPresentation()` releases the wake lock and exits fullscreen, idempotent (existing).
  4. The wake lock is re-requested on visibility return if the session is still active (new rule; browsers drop locks on tab hide).
  5. No wake lock is held outside an active session (battery rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None direct.
- **Repo placement:** `apps/web/src/platform/pwa.ts` (existing).
- **Dependencies:** PLAT-023.
- **Acceptance:**
  - [ ] Screen stays awake during a session on a supported phone.
  - [ ] Session end always releases the lock.
- **Test plan:** Manual device run; visibility-hide cycle test.
- **Sources:** `apps/web/src/platform/pwa.ts` (existing code).
- **Baseline:** [x] Exists; re-request on visibility return is [ ].
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-085 Browser vibration and notification APIs

- **Parent / sub-features:** PLAT-080.
- **What it does:** On browsers, haptics fall back to the Vibration API and notifications to the Web Notifications API, behind the same feature gates as native.
- **Rules and edge cases:**
  1. Vibration runs only when `navigator.vibrate` exists and patterns match the native ones (existing `haptics.ts` fallback); blocked vibration is ignored silently.
  2. Web notification permission flows through the same adapter and catalog as native (PLAT-003); the browser prompt appears at most once per the browser's own rules.
  3. Browser-level denials (site settings) show the manual recovery path with per-browser instructions (new copy).
  4. Session-only mode shows a persistent banner that data will not survive the browser session, with the install or sign-in path that would persist it.
  5. Sign-out in a session-only context needs no storage cleanup because nothing persisted; the sign-out still clears in-memory state per rule 3.
- **Data:** As PLAT-003.
- **API and events:** None.
- **UI:** Permission Center with browser-specific recovery help.
- **Repo placement:** `apps/web/src/platform/haptics.ts`, `permissions.ts`, `reminders.ts` (existing).
- **Dependencies:** PLAT-002, PLAT-003.
- **Acceptance:**
  - [ ] A browser without vibration runs without errors.
  - [ ] Site-level denial shows recovery instructions.
- **Test plan:** Browser matrix (Chrome, Firefox, Safari) for both APIs.
- **Sources:** `apps/web/src/platform/haptics.ts` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Recovery copy localized.

### PLAT-086 Browser support matrix

- **Parent / sub-features:** PLAT-080.
- **What it does:** The project publishes which browsers and versions are supported and what degrades where, dated per release.
- **Rules and edge cases:**
  1. Matrix (new doc): Chrome and Edge (Chromium), Firefox, Safari on macOS and iOS, with columns for service worker, push, wake lock, vibration, filesystem access.
  2. A capability the browser lacks degrades per the entries above; the matrix names each degradation.
  3. The matrix is dated and re-verified per release (new checklist item), never described as universal support.
  4. Known browser bugs that affect the app get a row with a workaround or an honest none.
- **Data:** None.
- **API and events:** None.
- **UI:** Support page link from settings.
- **Repo placement:** `docs/support/browser-matrix.md` (`new`).
- **Dependencies:** PLAT-080 to PLAT-085.
- **Acceptance:**
  - [ ] The matrix exists, is dated, and matches a tested pass.
- **Test plan:** Release-time manual verification.
- **Sources:** Our design; API behaviors from `apps/web/src/platform/pwa.ts` and `haptics.ts` (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Matrix doc ships in English and Arabic.

### PLAT-087 Web clipboard, file and sharing APIs

- **Parent / sub-features:** PLAT-080.
- **What it does:** Copy, export and share actions use the best available web API with graceful fallbacks per browser.
- **Rules and edge cases:**
  1. Copy uses the async Clipboard API with a fallback for older browsers (new rule); clipboard writes of secrets (pairing codes, keys) clear after a timeout (proposal: 60 seconds) where the platform allows (cross-ref the encryption lane).
  2. Export downloads use a blob and an anchor download in the browser (the `dialog:allow-save` capability path is native-only, existing).
  3. Web Share API, where present, offers the system share sheet; absence falls back to copy (new rule).
  4. File import uses an input picker; the File System Access API is progressive enhancement only, never required (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Copy confirmations; share sheet where supported.
- **Repo placement:** `apps/web/src/lib/clipboard.ts` (`new`), export flows in `apps/web` (`unknown`: confirm handlers).
- **Dependencies:** PLAT-080.
- **Acceptance:**
  - [ ] Copy works in every supported browser (matrix).
  - [ ] Secret clipboard clears on schedule.
- **Test plan:** Browser matrix tests; clipboard timer unit test.
- **Sources:** Our design; native capability `apps/native/src-tauri/capabilities/default.json` (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Confirmations localized.
