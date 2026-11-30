# 16.45 Web app install and offline

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover installability, service worker updates, share target, storage persistence, background sync, web push and browser support. Core mobile is 16.2.

### PWA-001 Installable web app basics

- **Parent / sub-features:** PWA-000 web install. Children PWA-002 to PWA-008.
- **What it does:** The web app is installable with a manifest, icons and an offline shell, and says so plainly.
- **Rules and edge cases:**
  1. Manifest has name, short name, start url, display and theme tokens.
  2. Icons exist in required sizes including a maskable one.
  3. The install prompt is user triggered from settings, not shown on load.
  4. An offline shell loads from the service worker.
  5. Install state is shown (installed or not).
  6. Uninstall steps are listed in help.
- **Data:** manifest file.
- **API and events:** none.
- **UI:** an install entry in settings.
- **Repo placement:** `packages/core/src/web/install.ts` (new), tests `packages/core/tests/install.test.ts` (new)
- **Dependencies:** ONM-001, CLR-001
- **Acceptance:**
  - [ ] Manifest valid.
  - [ ] Icons present.
  - [ ] No prompt on load.
  - [ ] Offline shell loads.
- **Test plan:** manual in two browsers.
- **Sources:** `apps/web/public/sw.js` (verified); manifest file not read (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWA-002 Service worker update flow

- **Parent / sub-features:** PWA-001.
- **What it does:** A new service worker version updates without surprising the user or breaking an open session.
- **Rules and edge cases:**
  1. New version waits until tabs close or the user taps update.
  2. A banner says an update is ready.
  3. Cache names carry versions.
  4. Old caches are removed on activate.
  5. A failed update keeps the old version working.
  6. Data schema changes follow HLT-004.
- **Data:** caches.
- **API and events:** event `sw.update_ready`.
- **UI:** an update banner.
- **Repo placement:** `packages/core/src/web/sw-update.ts` (new), tests `packages/core/tests/sw-update.test.ts` (new)
- **Dependencies:** PWA-001, HLT-004
- **Acceptance:**
  - [ ] Waits for tabs.
  - [ ] Banner.
  - [ ] Old caches removed.
  - [ ] Failure safe.
- **Test plan:** manual with two versions.
- **Sources:** `apps/web/public/sw.js` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWA-003 Web share target

- **Parent / sub-features:** PWA-001.
- **What it does:** Installed web app receives shared text, links and files through the web share target where the browser allows.
- **Rules and edge cases:**
  1. Share target declared in the manifest.
  2. Shared items go to the confirm card (SYS-001).
  3. Files are limited by the rules.
  4. Unsupported browsers fall back to the bookmarklet.
  5. Support list stated.
  6. Nothing saves without confirm.
- **Data:** manifest.
- **API and events:** none.
- **UI:** a confirm card.
- **Repo placement:** `packages/core/src/web/share-target.ts` (new), tests `packages/core/tests/share-target.test.ts` (new)
- **Dependencies:** SYS-001, BKL-001
- **Acceptance:**
  - [ ] Declared.
  - [ ] Confirm card.
  - [ ] Fallback.
  - [ ] Support list.
- **Test plan:** manual.
- **Sources:** browser support differs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWA-004 Storage persistence and eviction

- **Parent / sub-features:** PWA-001.
- **What it does:** The app asks for persistent storage and explains what happens if the browser clears data.
- **Rules and edge cases:**
  1. Request persistence after the first capture, in context.
  2. Show granted or not.
  3. State the risk when not granted.
  4. Offer an export reminder when not granted.
  5. Eviction detected on start and reported.
  6. Local only items warn strongly.
- **Data:** none.
- **API and events:** event `storage.persist_result`.
- **UI:** a storage notice.
- **Repo placement:** `packages/core/src/web/persist.ts` (new), tests `packages/core/tests/persist.test.ts` (new)
- **Dependencies:** CLN-002, HLT-007
- **Acceptance:**
  - [ ] Request in context.
  - [ ] State shown.
  - [ ] Export reminder.
  - [ ] Eviction reported.
- **Test plan:** manual.
- **Sources:** browser behavior varies (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWA-005 Background sync on the web

- **Parent / sub-features:** PWA-001.
- **What it does:** Queued changes send when the browser allows background sync, and on next open otherwise.
- **Rules and edge cases:**
  1. Feature detection, no assumptions.
  2. Fallback sends on open.
  3. Status chip shows pending.
  4. No silent loops.
  5. Retries use backoff.
  6. Tested with the network toggled.
- **Data:** queue.
- **API and events:** none.
- **UI:** a pending badge.
- **Repo placement:** `packages/core/src/web/bg-sync.ts` (new), tests `packages/core/tests/bg-sync.test.ts` (new)
- **Dependencies:** ONM-003
- **Acceptance:**
  - [ ] Detection.
  - [ ] Fallback.
  - [ ] Backoff.
  - [ ] Toggle test.
- **Test plan:** manual.
- **Sources:** support limited in some browsers (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWA-006 Web notifications

- **Parent / sub-features:** PWA-001.
- **What it does:** Web push is optional, asked in context, and follows categories and quiet hours.
- **Rules and edge cases:**
  1. Ask when the first reminder is set.
  2. Categories match settings.
  3. Content shows titles only unless allowed.
  4. Unsubscribe is in settings.
  5. No push without consent.
  6. Free push options only (choice open).
- **Data:** subscription row.
- **API and events:** `POST /api/push/subscribe`.
- **UI:** a push setting.
- **Repo placement:** `packages/core/src/web/push.ts` (new), tests `packages/core/tests/push.test.ts` (new)
- **Dependencies:** SYS-006, LKS-003
- **Acceptance:**
  - [ ] In context ask.
  - [ ] Categories.
  - [ ] Titles only default.
  - [ ] Unsubscribe.
- **Test plan:** manual.
- **Sources:** push service choice open (no paid service).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWA-007 Browser support matrix

- **Parent / sub-features:** PWA-001.
- **What it does:** A matrix lists supported browsers and versions with known limits.
- **Rules and edge cases:**
  1. Rows: Chrome, Safari, Firefox, Edge (proposal).
  2. Columns: install, offline, share target, push, ink.
  3. Default untested.
  4. Dated.
  5. Limits stated plainly in help.
  6. Only real runs change cells.
- **Data:** markdown.
- **API and events:** none.
- **UI:** a support page.
- **Repo placement:** `packages/core/src/web/support.ts` (new), tests `packages/core/tests/support.test.ts` (new)
- **Dependencies:** AXR-003
- **Acceptance:**
  - [ ] Matrix.
  - [ ] Default untested.
  - [ ] Help page.
  - [ ] Dated.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PWA-008 Web performance hygiene

- **Parent / sub-features:** PWA-001.
- **What it does:** Images, fonts and scripts follow loading rules so the web app stays fast on weak connections.
- **Rules and edge cases:**
  1. Fonts use swap with fallbacks.
  2. Images have sizes and lazy loading.
  3. No render blocking third party scripts.
  4. Preload only the main route.
  5. Compression on.
  6. Checked per SPD-003.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/web/hygiene.ts` (new), tests `packages/core/tests/hygiene.test.ts` (new)
- **Dependencies:** SPD-003
- **Acceptance:**
  - [ ] Font swap.
  - [ ] Lazy images.
  - [ ] No third party blocking.
  - [ ] Compression.
- **Test plan:** CI report.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
