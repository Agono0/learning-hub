# 07.10 Design marketplace: offline browsing and queued installs

**Status:** reachable - `packages/core/src/online/index.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/online/index.ts` (`communityItemSchema`), `apps/worker/src/index.ts` (signed publish, 512 KB body cap) and `packages/core/src/plugin-loader.ts` (local plugin loading). Everything below is our design unless a Sources line says otherwise. All of it is local-first: nothing here needs a paid service.

### MKT-900 Offline browse cache

- **Parent / sub-features:** child of MKT-003, children MKT-900.1 (what is cached), MKT-900.2 (freshness), MKT-900.3 (limits)
- **What it does:** The marketplace keeps a small cache of recently viewed listings and search results, so browse works offline and the last search still opens.
- **Rules and edge cases:**
  - 1. Cached: the last 30 viewed theme detail pages (metadata and thumbnails only), the last 5 search result sets and the user's own installed list.
  - 2. Cached entries carry a fetch time; anything older than 7 days is dropped at start.
  - 3. Offline browse shows the cache with a clear offline line and the age of the list, never a fake empty state.
  - 4. Thumbnails are cached at the size they were displayed, not at full resolution.
  - 5. The cache holds no reviews, no publisher counts and no aggregate numbers, because those change fast and would mislead offline.
  - 6. Total cache size is capped at 8 MB with least recently used eviction.
  - 7. A theme removed from the marketplace disappears from the cache on the next successful refresh, not immediately offline.
- **Data:** `marketplace_cache` store with entries, fetch times and byte sizes.
- **API and events:** none.
- **UI:** offline line above the list with the age and a retry.
- **Repo placement:** web app cache module, marketplace screens.
- **Dependencies:** MKT-003, MKT-706.
- **Acceptance:**
  - [ ] Cached detail pages open offline.
  - [ ] No reviews or counts in the cache.
  - [ ] 8 MB cap with LRU eviction.
  - [ ] Offline line states the age.
- **Test plan:** unit (eviction, freshness), manual script (browse offline after a day).
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace cache.
- **Arabic and RTL:** Cached text keeps its own direction; the offline line is translated.

### MKT-901 Queued installs

- **Parent / sub-features:** child of MKT-900, children MKT-901.1 (queue), MKT-901.2 (flush), MKT-901.3 (failures)
- **What it does:** An install requested offline is queued, shown as pending in the installed list and completed when the connection returns, with a clear result either way.
- **Rules and edge cases:**
  - 1. The queue holds at most 10 pending installs, each with the theme id, version and a timestamp.
  - 2. A pending install shows in the list with a pending badge and a cancel action; it is not usable until it completes.
  - 3. Flush runs in queue order on reconnect, one at a time, with a 1 second gap to avoid a burst.
  - 4. Each queued install is idempotent by theme id and version, so a retry never double installs.
  - 5. A queued install that fails integrity or version checks is marked failed with the reason and removed from the queue.
  - 6. A queued install for a theme that was removed in the meantime fails with "no longer available".
  - 7. The queue survives an app restart and is stored per device.
- **Data:** `install_queue` with idempotency keys.
- **API and events:** events `theme.install.queued`, `theme.install.flushed`.
- **UI:** pending badge, cancel action and a result summary after flush.
- **Repo placement:** theme store module, offline queue.
- **Dependencies:** MKT-900, MKT-706.
- **Acceptance:**
  - [ ] Queue limit and order enforced.
  - [ ] Idempotent by theme and version.
  - [ ] Failures carry a reason.
  - [ ] Queue survives restart.
- **Test plan:** handler (flush with a removed theme and a bad hash), unit (idempotency), manual script (queue offline, restart, reconnect).
- **Sources:** our design.
- **Baseline:** `[ ]` no install queue.
- **Arabic and RTL:** Pending and failure text is translated; badges mirror.

### MKT-902 Package cache eviction

- **Parent / sub-features:** child of MKT-900, children MKT-902.1 (sizes), MKT-902.2 (policy), MKT-902.3 (protection)
- **What it does:** Installed theme packages are cached for offline rendering with a size cap and an eviction policy that never evicts the theme currently in use.
- **Rules and edge cases:**
  - 1. Package cache is capped at 40 MB total; each package counts its uncompressed bytes.
  - 2. Eviction is least recently used, but the active theme and any theme used by a page in the last 7 days are protected.
  - 3. An evicted theme stays installed in the record but renders from neutral tokens until it is refetched, and says so.
  - 4. Refetch happens on next online use, once, with a spinner in place of the page content for no longer than 300 ms before falling back.
  - 5. A package over 8 MB is never cached, only installed in memory for the session.
  - 6. The cache is per device and never synced.
  - 7. Eviction never touches the user's pages, layouts or notes.
- **Data:** package cache index with last used times and sizes.
- **API and events:** events `theme.cache.evicted` with theme id.
- **UI:** theme list shows a "cached for offline" state per theme.
- **Repo placement:** web app cache module.
- **Dependencies:** MKT-900, MKT-706.
- **Acceptance:**
  - [ ] Active theme is never evicted.
  - [ ] 40 MB cap enforced.
  - [ ] Evicted theme falls back visibly.
  - [ ] No user content is touched.
- **Test plan:** unit (eviction policy with protected themes), manual script (fill the cache, then open an evicted theme offline).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/plugin-loader.ts` loads local plugin bundles; theme package caching does not exist.
- **Arabic and RTL:** Neutral fallback uses the user's locale and direction; cache state labels are translated.

### MKT-903 Update queue offline

- **Parent / sub-features:** child of MKT-902, children MKT-903.1 (queue), MKT-903.2 (ordering), MKT-903.3 (skip)
- **What it does:** Theme updates found while online but not yet applied are queued, and the queue respects the update rules from MKT-702 including never applying a major automatically.
- **Rules and edge cases:**
  - 1. The queue holds pending updates with theme id, from version and to version.
  - 2. Automatic updates apply in queue order at the next app open, at most 3 per open so a first launch is not slow.
  - 3. A major update sits in the queue as "waiting for you" and never applies on its own.
  - 4. An update whose target version was removed is dropped from the queue with a notice.
  - 5. Applying an update offline is impossible because the package is not fetched yet; the queue waits for connectivity.
  - 6. A rollback removes any queued update for that theme.
  - 7. The queue is capped at 20 entries, dropping the oldest non major entry first.
  - 8. An update that arrives over the person's own edits does not apply: they see their version and the incoming one and choose, keeping both is one of the choices, and an update they leave alone waits rather than expiring into an overwrite.
- **Data:** `update_queue`.
- **API and events:** events `theme.update.queued`, `theme.update.applied`.
- **UI:** an updates section in the theme list with a per item state.
- **Repo placement:** theme store module.
- **Dependencies:** MKT-902, MKT-702.
- **Acceptance:**
  - [ ] Majors never auto apply.
  - [ ] At most 3 applies per open.
  - [ ] Removed targets are dropped with a notice.
  - [ ] Rollback clears the queued update.
  - [ ] An update over local edits waits for the person's choice and never overwrites.
- **Test plan:** unit (queue ordering and cap, an update over local edits), handler (apply path), manual script (queue an update, go offline).
- **Sources:** our design.
- **Baseline:** `[ ]` no update queue.
- **Arabic and RTL:** States are translated; version strings stay left to right.

### MKT-904 Offline integrity checks

- **Parent / sub-features:** child of MKT-902, children MKT-904.1 (check), MKT-904.2 (failure), MKT-904.3 (no network)
- **What it does:** Cached packages are verified against their recorded hashes offline before use, and a failure disables the theme without needing a network call.
- **Rules and edge cases:**
  - 1. Verification hashes the cached files and compares to the install record (MKT-706); no network is needed.
  - 2. Verification runs at app start for the active theme and on use for any other theme.
  - 3. A failed check disables rendering for that theme, keeps the record, and marks it "needs reinstall".
  - 4. Reinstall is offered as a single action that works when the connection returns, queued like an install (MKT-901).
  - 5. A theme with a failed check never blocks the app from starting; the default theme renders.
  - 6. Verification cost is bounded: files are hashed once per session per theme, not on every render.
  - 7. The failure reason is recorded locally with the file that failed.
- **Data:** verification results per theme per session.
- **API and events:** events `theme.integrity.failed` with the file name.
- **UI:** "needs reinstall" badge with a reinstall action.
- **Repo placement:** theme store and cache modules.
- **Dependencies:** MKT-902, MKT-706.
- **Acceptance:**
  - [ ] Verification needs no network.
  - [ ] Failure never blocks app start.
  - [ ] Hashing happens once per session.
  - [ ] Failing file is named.
- **Test plan:** unit (hash mismatch), manual script (tamper a cached file, restart offline).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline integrity check for themes.
- **Arabic and RTL:** Badge and reason are translated; file names stay left to right.

### MKT-905 Offline error states

- **Parent / sub-features:** child of MKT-900, children MKT-905.1 (browse), MKT-905.2 (detail), MKT-905.3 (install)
- **What it does:** Defines the exact offline message for each marketplace surface, so a user never sees a generic network error or an empty page that looks like no results.
- **Rules and edge cases:**
  - 1. Browse offline with cache: list plus one offline line with the cache age.
  - 2. Browse offline without cache: a short message, the reason and a retry that becomes enabled when online.
  - 3. Detail page offline with cache: full page, install action disabled with "needs a connection".
  - 4. Detail page offline without cache: the name from the last list plus a message that details need a connection.
  - 5. Install offline: queued (MKT-901) with a pending badge, never an error.
  - 6. Search offline runs against the cached result sets only and says it is showing saved results.
  - 7. No offline state ever says "not found", because offline is not the same as missing.
- **Data:** none new.
- **API and events:** none.
- **UI:** per surface message components with a retry.
- **Repo placement:** marketplace screens.
- **Dependencies:** MKT-900, MKT-901.
- **Acceptance:**
  - [ ] Every surface has a distinct offline state.
  - [ ] Offline never says not found.
  - [ ] Install queues instead of erroring.
  - [ ] Search states it is using saved results.
- **Test plan:** manual script (each surface offline with and without cache), UI (retry enabling).
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace offline states.
- **Arabic and RTL:** All messages translated and mirrored.

### MKT-906 Cache size controls

- **Parent / sub-features:** child of MKT-900, children MKT-906.1 (display), MKT-906.2 (clear), MKT-906.3 (limits)
- **What it does:** Settings show how much space the marketplace cache uses, per category, and let the user clear it without affecting installed themes or their own content.
- **Rules and edge cases:**
  - 1. Display breaks down listings, thumbnails, packages and queued installs, in whole MB.
  - 2. Clear actions are per category and all at once, each with a one line explanation of what is lost.
  - 3. Clearing packages does not uninstall themes; it only removes the offline copies, and the UI says so.
  - 4. Clearing queued installs cancels them, and the user is told the count before confirming.
  - 5. The cache never counts user documents or pages, so those numbers never appear here.
  - 6. Clearing runs immediately and the display updates without a reload.
  - 7. A device under storage pressure shows a notice with a one click clear of the largest category.
- **Data:** cache size report.
- **API and events:** events `marketplace.cache.cleared` with category.
- **UI:** a storage section in settings with per category rows.
- **Repo placement:** settings screen, cache module.
- **Dependencies:** MKT-900, MKT-902, MKT-901.
- **Acceptance:**
  - [ ] Breakdown per category.
  - [ ] Clearing packages never uninstalls.
  - [ ] Queued install count confirmed first.
  - [ ] Numbers update live.
- **Test plan:** UI (clear each category), unit (size reporting).
- **Sources:** our design.
- **Baseline:** `[ ]` no cache controls.
- **Arabic and RTL:** Sizes use locale digits and the section mirrors.
