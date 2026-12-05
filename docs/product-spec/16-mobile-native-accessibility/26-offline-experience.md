# 16.26 Offline experience

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/queue-drain.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover offline status, pins, queue, storage, data saver, time and sessions. Core mobile is 16.2.

### ONM-001 Offline mode status

- **Parent / sub-features:** ONM-000 offline UX. Children ONM-002 to ONM-008.
- **What it does:** A clear status shows online, offline, syncing or error, with what still works.
- **Rules and edge cases:**
  1. Status shows as text and icon, not color alone.
  2. Offline lists what works: read, capture, review, ink.
  3. Online only features are disabled with a reason.
  4. Status changes are announced politely once.
  5. A manual sync action exists.
  6. Status is the same on every screen.
- **Data:** none.
- **API and events:** event `net.state_changed` local.
- **UI:** a status chip.
- **Repo placement:** `packages/core/src/offline/status.ts` (new), tests `packages/core/tests/status.test.ts` (new)
- **Dependencies:** VCT-005
- **Acceptance:**
  - [ ] Four states shown.
  - [ ] Reasons for disabled items.
  - [ ] Single announce.
  - [ ] Manual sync.
- **Test plan:** network simulation test.
- **Sources:** `apps/web/public/sw.js` (verified) for the offline base.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ONM-002 Offline availability per item

- **Parent / sub-features:** ONM-001.
- **What it does:** Each document and deck shows whether it is available offline and lets the user pin it.
- **Rules and edge cases:**
  1. States: available, downloading, not downloaded.
  2. Pin keeps an item through cache cleanup.
  3. Downloads show progress and size.
  4. Cancel is one action.
  5. Storage left is shown before a big download.
  6. Unpinned items may be evicted oldest first.
- **Data:** `offline_pins`, migration `072` (placeholder).
- **API and events:** event `offline.pinned`.
- **UI:** a download badge.
- **Repo placement:** `packages/core/src/offline/pins.ts` (new), tests `packages/core/tests/pins.test.ts` (new)
- **Dependencies:** ONM-001, CHR-003
- **Acceptance:**
  - [ ] Three states.
  - [ ] Pin survives cleanup.
  - [ ] Size shown first.
  - [ ] Cancel works.
- **Test plan:** unit and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ONM-003 Pending changes queue

- **Parent / sub-features:** ONM-001.
- **What it does:** Edits made offline show as pending and send in order when online.
- **Rules and edge cases:**
  1. Pending count is visible.
  2. Order is preserved per item.
  3. A failure on one item does not block others.
  4. Conflicts follow HND-004.
  5. The queue survives restart.
  6. A user can inspect the queue as a list.
- **Data:** local queue.
- **API and events:** event `sync.queue_flushed`.
- **UI:** a pending list.
- **Repo placement:** `packages/core/src/offline/queue.ts` (new), tests `packages/core/tests/queue.test.ts` (new)
- **Dependencies:** HND-004
- **Acceptance:**
  - [ ] Count visible.
  - [ ] Order kept.
  - [ ] Survives restart.
  - [ ] List inspectable.
- **Test plan:** offline test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ONM-004 Low storage behavior

- **Parent / sub-features:** ONM-001.
- **What it does:** When storage is low the app warns, frees cache first and never deletes user data.
- **Rules and edge cases:**
  1. Warning at 500 MB free (proposal).
  2. Cache is cleared before anything else.
  3. User data is never removed automatically.
  4. Large downloads are refused with a reason.
  5. The warning links to the usage page.
  6. Writes that fail keep the draft in memory and retry.
- **Data:** none.
- **API and events:** event `storage.low`.
- **UI:** a storage banner.
- **Repo placement:** `packages/core/src/offline/low-storage.ts` (new), tests `packages/core/tests/low-storage.test.ts` (new)
- **Dependencies:** CHR-003
- **Acceptance:**
  - [ ] Warning threshold.
  - [ ] Cache first.
  - [ ] No data deleted.
  - [ ] Draft kept.
- **Test plan:** simulation.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ONM-005 Slow and metered networks

- **Parent / sub-features:** ONM-001.
- **What it does:** A data saver setting limits downloads on metered or slow connections.
- **Rules and edge cases:**
  1. Data saver defers large files and images.
  2. Text always loads.
  3. The setting is off by default and follows the OS flag.
  4. A deferred item shows a load now action.
  5. Sync batches uploads on metered links.
  6. No background transfer happens in exams.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a data saver toggle.
- **Repo placement:** `packages/core/src/offline/data-saver.ts` (new), tests `packages/core/tests/data-saver.test.ts` (new)
- **Dependencies:** ONM-002
- **Acceptance:**
  - [ ] Large files deferred.
  - [ ] Text loads.
  - [ ] Load now works.
  - [ ] Follows OS flag.
- **Test plan:** simulation.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ONM-006 Time and clock changes offline

- **Parent / sub-features:** ONM-001.
- **What it does:** Schedules and reminders handle clock changes, time zones and daylight changes while offline.
- **Rules and edge cases:**
  1. Reminders are stored with zone and local time.
  2. A zone change moves reminders by the stated rule.
  3. Clock set back does not repeat reminders.
  4. Due dates use calendar dates for dates and instants for times.
  5. Sync merges by instant.
  6. Tests cover a zone change and a clock jump.
- **Data:** time fields.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/offline/time.ts` (new), tests `packages/core/tests/time.test.ts` (new)
- **Dependencies:** NFH-001
- **Acceptance:**
  - [ ] Zone stored.
  - [ ] No repeats.
  - [ ] Rules stated.
  - [ ] Tests exist.
- **Test plan:** unit with fake clock.
- **Sources:** `packages/core/src/reminders/index.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ONM-007 Offline first sign in

- **Parent / sub-features:** ONM-001.
- **What it does:** A signed in user can open the app offline, and expired sessions lock only sync, not local reading.
- **Rules and edge cases:**
  1. Local data opens offline after sign in once.
  2. An expired session shows a banner and keeps local access.
  3. Sensitive actions need a fresh sign in.
  4. Sign out clears local data after a warning.
  5. Biometric unlock follows platform rules.
  6. The banner says what to do.
- **Data:** session state.
- **API and events:** none.
- **UI:** a session banner.
- **Repo placement:** `packages/core/src/offline/session.ts` (new), tests `packages/core/tests/session.test.ts` (new)
- **Dependencies:** PRF-001
- **Acceptance:**
  - [ ] Local access offline.
  - [ ] Expired shows banner.
  - [ ] Sign out warns.
  - [ ] Sensitive needs fresh sign in.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ONM-008 Offline test suite

- **Parent / sub-features:** ONM-001.
- **What it does:** A suite runs key flows with the network cut, mid flow and on return.
- **Rules and edge cases:**
  1. Flows: capture, read, review, ink, settings.
  2. Cut mid save and check no data loss.
  3. Return online and check order.
  4. Runs in CI on web.
  5. Native runs are manual until set up (unverified).
  6. Results list passes honestly.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/offline/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** ONM-003
- **Acceptance:**
  - [ ] Five flows.
  - [ ] No data loss.
  - [ ] Order checked.
  - [ ] Honest results.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
