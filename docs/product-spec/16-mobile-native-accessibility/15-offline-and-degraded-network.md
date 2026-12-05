# 16.15 Offline and degraded network in the native shell

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `apps/web/tests/connectivity.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what the shell does when there is no network, a slow network, or a network that lies about being connected. Offline shell behaviour is also touched in 16/08 (UPD) for updates and in 17.8 (CRL) for the capture queue; this file owns the connection state itself. Verified anchors: `apps/web/public/sw.js` and `apps/web/public/offline.html` exist, and `apps/web/src/platform/` holds the shims this file extends. Research: `research/gap7-platform-accessibility-performance.md` (verified).

### ODN-001 One connection state, honestly derived

- **Parent / sub-features:** ODN-000 connectivity. Children ODN-002 banner, ODN-003 what works, ODN-004 queue, ODN-005 reconnect, ODN-006 slow network, ODN-007 captive portal, ODN-008 stale data marks.
- **What it does:** The shell keeps one connection state that says offline only when a request has actually failed, and online again only after a request succeeds.
- **Rules and edge cases:**
  1. The browser online flag is a hint, not the state; a failed request moves the state to offline.
  2. Recovery requires one successful request, not the flag changing.
  3. The state has three values: online, degraded and offline, where degraded means requests succeed but slowly.
  4. Degraded is entered after three requests over three seconds (proposal) and left after three fast ones.
  5. The state is shared by every screen through one store, so two screens never disagree.
  6. A state change is logged with the reason, not with any url content.
  7. The state is exposed to assistive technology through one polite live region, not per screen.
- **Data:** none stored.
- **API and events:** a fetch wrapper updates the store; event `shell.connectivity_changed`.
- **UI:** one banner and one store; no screen keeps its own copy.
- **Repo placement:** `apps/web/src/platform/connectivity.ts` (new), tests `apps/web/tests/connectivity.test.ts` (new).
- **Dependencies:** MOB-001, DSK-001, CRL-001.
- **Acceptance:**
  - [ ] A failed request moves to offline even when the browser flag says online.
  - [ ] Recovery needs a successful request.
  - [ ] Degraded is entered and left by the stated rule.
  - [ ] One live region announces the state.
- **Test plan:** unit on the state machine with a fake fetch, manual airplane mode, manual throttled network.
- **Sources:** `apps/web/public/sw.js` (verified), `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[~]` the state rule is core's (`connectivityFrom` in `packages/core/src/platform-network/network.ts`, verified) and `apps/web/src/platform/connectivity.ts` is now the web owner that holds it: `observeConnection` takes the platform signal, the probe and our own API answer, holds the visible state through a flap, and returns the state, whether it changed and the banner to show. `apps/web/tests/connectivity.test.ts` covers it with 9 cases (verified by running). Still open: `OfflineBanner` still reads `navigator.onLine` directly, so no surface calls `observeConnection` yet.
- **Arabic and RTL:** the banner follows interface direction.

### ODN-002 The banner that does not nag

- **Parent / sub-features:** ODN-001.
- **What it does:** A thin banner states the connection problem and what still works, appears once per state change, and never covers content the user is reading.
- **Rules and edge cases:**
  1. The banner is one line with an icon and text, and it pushes content down instead of covering it.
  2. It appears on a state change only, not on every failed request.
  3. Its text names what still works: saved pages can be read and captures are kept for later.
  4. In degraded state it says pages may load slowly and offers nothing else.
  5. It is dismissible, and a dismissed banner returns only after a state change.
  6. It is not a modal and never blocks an action.
  7. Its height is included in the layout so a fixed toolbar does not sit under it.
- **Data:** none.
- **API and events:** reads the connectivity store.
- **UI:** a banner component mounted once in the shell layout.
- **Repo placement:** `apps/web/src/components/ConnectivityBanner.tsx` (new), tests `apps/web/tests/connectivity-banner.test.ts` (new).
- **Dependencies:** ODN-001, ODN-003.
- **Acceptance:**
  - [ ] The banner appears once per change and pushes content down.
  - [ ] Its text names what still works.
  - [ ] A dismissed banner returns only after a change.
  - [ ] No toolbar overlaps it.
- **Test plan:** UI test on the three states, visual check at 320 px, manual dismiss and reconnect.
- **Sources:** our design.
- **Baseline:** `[~]` the banner decision exists as `bannerFor` and `keepsQueuedWrites` in `apps/web/src/platform/connectivity.ts` (verified by running, 9 cases): offline, a server problem and online read differently, and a state that is not online keeps a queued write rather than failing it. Still open: the visible banner component and its one action, which is the part a person sees.
- **Arabic and RTL:** the banner mirrors in RTL and its icon sits on the leading edge.

### ODN-003 What works offline, and what says it cannot

- **Parent / sub-features:** ODN-001.
- **What it does:** Every screen answers the offline question in its own words instead of failing generically, and the set of offline-capable features is a stated list.
- **Rules and edge cases:**
  1. Reading a downloaded document works offline, including its annotations and ink.
  2. Creating a highlight, a note or a drawing works offline and syncs later.
  3. Capture into the inbox works offline and queues (CRL-002).
  4. Starting a review session works offline for cards already on the device.
  5. Search across the library works offline for the local index.
  6. Import, export, account changes and anything needing the server are disabled with the reason and the action kept visible.
  7. A disabled action states offline in one line and does not look like a bug.
- **Data:** none.
- **API and events:** each screen asks the connectivity store and its own capability list.
- **UI:** disabled states with a reason line and a retry when the connection returns.
- **Repo placement:** `packages/core/src/offline/capabilities.ts` (new), tests `packages/core/tests/offline-capabilities.test.ts` (new).
- **Dependencies:** ODN-001, CRL-002, UPD-001.
- **Acceptance:**
  - [ ] The six offline-capable features work with the network off.
  - [ ] Disabled actions state the reason.
  - [ ] A retry appears when the connection returns.
  - [ ] Nothing fails with a generic error offline.
- **Test plan:** manual airplane mode run through all six features, check of each disabled action.
- **Sources:** our design.
- **Baseline:** `[~]` per feature behaviour is now stated once, in `packages/core/src/offline/capabilities.ts` with `packages/core/tests/offline-capabilities.test.ts` (11 cases, verified by running): nine features, each marked as working, queueing, read-only or blocked, with a catalog key for the line a blocked or read-only one shows and whether the action returns on reconnect. A feature nobody listed is blocked with its own reason rather than assumed to work. Still open: no screen reads the table yet, so the six features are not verified with the network off, and the disabled states with their reason line are unbuilt.
- **Arabic and RTL:** reason lines follow interface language.

### ODN-004 The write queue and its visible state

- **Parent / sub-features:** ODN-001.
- **What it does:** Writes made offline are queued, ordered, shown as pending, and never lost or applied twice.
- **Rules and edge cases:**
  1. Queued writes are per item and per kind, and their order is the order the user made them.
  2. A pending item shows a pending mark, and the mark is text plus icon, not color alone.
  3. A queued write keeps its input id so a retry cannot duplicate it (CRL-001).
  4. Two writes to the same item offline collapse into the last one when they are the same field.
  5. A queued write that the server refuses on reconnect is marked failed with the reason and kept for the user to retry or discard.
  6. The queue survives an app restart.
  7. A queued write older than 30 days is reported once and kept until the user decides.
- **Data:** `write_queue` (id, kind, payload, created at, attempts, state), migration `052` (placeholder).
- **API and events:** the fetch wrapper enqueues; events `queue.enqueued`, `queue.flushed`, `queue.failed`.
- **UI:** a pending mark on items and a queue section in settings with counts by state.
- **Repo placement:** `packages/core/src/offline/queue.ts` (new), tests `packages/core/tests/write-queue.test.ts` (new).
- **Dependencies:** ODN-001, CRL-001, CRL-002.
- **Acceptance:**
  - [ ] Queue order matches the order of user actions.
  - [ ] A retry never duplicates a write.
  - [ ] A refused write is kept with the reason.
  - [ ] The queue survives a restart.
- **Test plan:** unit on ordering, collapsing and retry, manual offline edit and reconnect, restart with a non-empty queue.
- **Sources:** our design; idempotency per CRL-001.
- **Baseline:** `[~]` the queue itself is built in `packages/core/src/offline/queue.ts` with `packages/core/tests/write-queue.test.ts` (17 cases, verified by running): order follows the reader's actions, a second edit to the same field of the same item collapses into the last one and keeps the first write's id and idempotency key so a retry cannot duplicate it, a write the server refuses is kept with its reason, and a write older than thirty days is reported once and still kept. Nothing here sends or stores anything: it is pure functions over an immutable array. Still open: no persistence, so rule 6 (survives a restart) is not met; no fetch wrapper enqueues into it; and the pending mark and the settings queue section do not exist yet.
- **Arabic and RTL:** marks and counts follow interface direction.

### ODN-005 Reconnect that drains calmly

- **Parent / sub-features:** ODN-001.
- **What it does:** When the connection returns, queued work drains in a bounded, visible way, and the user is told the outcome once.
- **Rules and edge cases:**
  1. The drain runs at most three requests at a time.
  2. Progress is shown as a count in the banner or the queue section, not a spinner over the screen.
  3. One summary line reports the outcome: twelve saved, one failed.
  4. A failure during the drain does not stop the rest.
  5. The drain pauses when the app goes to the background and resumes on return.
  6. A second reconnect while draining does not start a second drain.
  7. The summary is announced politely and is dismissible.
- **Data:** reads the write queue.
- **API and events:** drain on connectivity change; events `queue.drain_started`, `queue.drain_finished`.
- **UI:** a count in the banner and one summary line at the end.
- **Repo placement:** `packages/core/src/offline/drain.ts` (new), tests `packages/core/tests/queue-drain.test.ts` (new).
- **Dependencies:** ODN-004, ODN-002.
- **Acceptance:**
  - [ ] At most three concurrent requests.
  - [ ] A failure does not stop the drain.
  - [ ] One summary line reports the outcome.
  - [ ] A second reconnect does not double drain.
- **Test plan:** unit with a mixed success and failure queue, manual reconnect with thirty queued writes.
- **Sources:** our design.
- **Baseline:** `[~]` the drain's decisions are now owned by `packages/core/src/offline/drain.ts` (verified by running, 15 cases in `packages/core/tests/queue-drain.test.ts`): `nextBatch` sends the oldest pending writes, never more than `DRAIN_CONCURRENCY` (3); `drainProgressText` is a count rather than a spinner; `recordDrainOutcomes` counts a refusal and keeps going; `pauseDrain`/`resumeDrain` stop and restart the batches while the app is in the background; `canStartDrain` refuses a second drain while one runs; and `drainSummary` is the one line, announced politely and dismissible, with `queue.drain_started` and `queue.drain_finished` as the events. Still open: nothing calls it, so no reconnect actually drains, and no surface shows the count or the summary line yet.
- **Arabic and RTL:** the summary follows interface language and counts format per locale.

### ODN-006 Slow network mode

- **Parent / sub-features:** ODN-001.
- **What it does:** On a slow connection the shell stops loading heavy extras, keeps the reading view usable, and says it is doing so.
- **Rules and edge cases:**
  1. In degraded state, thumbnails and covers load at a smaller size and only when visible.
  2. Fonts fall back to the local stack rather than waiting on a download.
  3. Images in a document are placeholders with a load action until tapped.
  4. Background sync and prefetch pause.
  5. A long request shows a progress line with a cancel, not an indefinite spinner.
  6. The mode is stated once in the banner and is not repeated per screen.
  7. Leaving degraded state restores normal loading without a reload.
- **Data:** none.
- **API and events:** reads the connectivity store; no route.
- **UI:** lighter loading states across the reading surfaces.
- **Repo placement:** `apps/web/src/platform/connectivity.ts` (extend), tests `apps/web/tests/slow-network.test.ts` (new).
- **Dependencies:** ODN-001, PRF-001, RDG-001.
- **Acceptance:**
  - [ ] Thumbnails shrink and prefetch pauses in degraded state.
  - [ ] Images wait for a tap.
  - [ ] A long request can be cancelled.
  - [ ] Recovery needs no reload.
- **Test plan:** manual throttled network run through the reader and shelf, unit on the loading decisions.
- **Sources:** `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[~]` the loading decisions are now owned by `apps/web/src/platform/connectivity.ts` (verified by running, 11 cases in `apps/web/tests/slow-network.test.ts`): `loadingModeFor` calls a link reduced when the reader asked to save data, when the browser reports `slow-2g`/`2g`/`3g`, when a round trip passes `SLOW_RTT_MS` (2000 ms), or when the connection is not online; and `thumbnailWidth`, `usesLocalFonts`, `defersDocumentImages`, `pausesBackgroundWork` and `offersCancelForLongRequests` say what changes once it is reduced. Still open: nothing reads the mode yet, so no shelf, reader or banner surface actually loads lighter, and rule 6 (stated once in the banner) and rule 7 (restoring without a reload) are unbuilt.
- **Arabic and RTL:** font fallback uses a stack that includes an Arabic capable face.

### ODN-007 A network that lies: captive portals

- **Parent / sub-features:** ODN-001.
- **What it does:** When a network intercepts requests, the shell says the network needs a sign in instead of reporting a server error.
- **Rules and edge cases:**
  1. A response that is a portal page rather than ours is detected by a redirected host or an unexpected content type.
  2. The state becomes captive, and the banner offers open network sign in, which opens the portal in the system browser.
  3. Requests are not retried in a loop while captive.
  4. Returning from the system browser triggers one check request.
  5. A captive state never marks queued writes as failed; they stay pending.
  6. The state is cleared only by a successful request to our own host.
  7. No credentials for the network are ever entered in the app.
- **Data:** none.
- **API and events:** the fetch wrapper classifies the response; event `shell.captive_detected`.
- **UI:** a banner variant with one action to open the network sign in page.
- **Repo placement:** `apps/web/src/platform/connectivity.ts` (extend), tests `apps/web/tests/captive-portal.test.ts` (new).
- **Dependencies:** ODN-001, ODN-004.
- **Acceptance:**
  - [ ] A portal response is classified as captive, not as a server error.
  - [ ] No retry loop runs while captive.
  - [ ] Queued writes stay pending.
  - [ ] The state clears only on a real success.
- **Test plan:** unit with a fake portal response, manual hotel or cafe network if available, simulated portal in a test server.
- **Sources:** our design.
- **Baseline:** `[ ]` no captive detection exists.
- **Arabic and RTL:** the banner follows interface direction.

### ODN-008 Stale data is marked, never hidden

- **Parent / sub-features:** ODN-001.
- **What it does:** Anything shown from a cache says when it was cached, so a user never mistakes old numbers for current ones.
- **Rules and edge cases:**
  1. A cached view shows one line with the last successful update time in relative words.
  2. The line appears only when the data is from cache, not when it is fresh.
  3. A stale count, such as due reviews, is marked stale rather than shown as if current.
  4. A stale view offers refresh, which is enabled as soon as the connection returns.
  5. Cached data is used only for reads; no write is ever replayed from cache without the queue (ODN-004).
  6. A cached document is marked as a downloaded copy with its download date.
  7. Cache age over seven days adds a stronger line asking the user to refresh when they can.
- **Data:** cache entries carry their write time.
- **API and events:** reads return a source field (`live`, `cache`); no event.
- **UI:** a line per stale view and a refresh action.
- **Repo placement:** `apps/web/src/platform/cache.ts` (new), tests `apps/web/tests/stale-data.test.ts` (new).
- **Dependencies:** ODN-001, ODN-003.
- **Acceptance:**
  - [ ] Stale views show their last update time.
  - [ ] Stale counts are marked, not presented as current.
  - [ ] Refresh enables on reconnect.
  - [ ] No write is replayed from cache.
- **Test plan:** unit on the source field, manual offline view of a cached screen, check of the seven day line.
- **Sources:** our design.
- **Baseline:** `[~]` the marking is now owned by `apps/web/src/platform/cache.ts` (verified by running, 9 cases in `apps/web/tests/stale-data.test.ts`): `staleNotice` returns the one line with the age in relative words and nothing at all for a live read, `ageWords` builds that phrase with `Intl.RelativeTimeFormat` in the reader's language, `markedCount` marks a cached count instead of showing it as current, `refreshEnabled` offers refresh only while the connection is online, `documentCopy` dates a downloaded copy, `mayReplayWrite` is false for every source because writes belong to the offline queue (ODN-004), and past `STALE_AFTER_DAYS` (7) the line gets stronger. The wording is catalog keys in `packages/core/src/i18n/catalogs/lanes/a16-offline-stale.ts`, English and Arabic. Still open: the read paths do not set a source yet, so no screen shows the line, the refresh action or the stale count mark.
- **Arabic and RTL:** relative times use locale wording and the line follows interface direction.
