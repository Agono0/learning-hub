# 16.71 Offline use across the app

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/downloads.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what works offline in each area and how the interface says so. Core accessibility is 16.1.

### OFS-001 Offline capability table

- **Parent / sub-features:** OFS-000 offline use. Children OFS-002 to OFS-008.
- **What it does:** A table lists each feature as full, limited or unavailable offline.
- **Rules and edge cases:**
  1. All features listed.
  2. Reasons for limits.
  3. Shown in help.
  4. Updated per release.
  5. Both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/table.ts` (new), tests `packages/core/tests/table.test.ts` (new)
- **Dependencies:** HLD-002
- **Acceptance:**
  - [ ] Every feature has a row.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-002 Offline reader

- **Parent / sub-features:** OFS-001.
- **What it does:** Downloaded documents open and annotate offline.
- **Rules and edge cases:**
  1. Download state shown.
  2. Annotations queue.
  3. Search local.
  4. Space use shown.
  5. Remove download.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/reader.ts` (new), tests `packages/core/tests/reader.test.ts` (new)
- **Dependencies:** OFL-001
- **Acceptance:**
  - [ ] Annotate offline works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-003 Offline search

- **Parent / sub-features:** OFS-001.
- **What it does:** Local search covers titles, notes and extracted text.
- **Rules and edge cases:**
  1. Local index.
  2. Index state shown.
  3. Rebuild.
  4. Size cap.
  5. Arabic normalization.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** OFS-001
- **Acceptance:**
  - [ ] Index state shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-004 Offline downloads manager

- **Parent / sub-features:** OFS-001.
- **What it does:** One screen shows downloaded items with sizes and actions.
- **Rules and edge cases:**
  1. Sort by size.
  2. Remove many.
  3. Download again.
  4. Wi Fi only option.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/downloads.ts` (new), tests `packages/core/tests/downloads.test.ts` (new)
- **Dependencies:** OFS-002
- **Acceptance:**
  - [ ] Remove many works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-005 Stale data labels

- **Parent / sub-features:** OFS-001.
- **What it does:** Data last updated times show where it may be old.
- **Rules and edge cases:**
  1. Time in text.
  2. Refresh.
  3. Offline label.
  4. No guessing.
  5. Zone.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/stale.ts` (new), tests `packages/core/tests/stale.test.ts` (new)
- **Dependencies:** OFS-001
- **Acceptance:**
  - [ ] Time shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-006 Offline errors

- **Parent / sub-features:** OFS-001.
- **What it does:** Actions needing a network explain and queue when possible.
- **Rules and edge cases:**
  1. Queue or refuse clearly.
  2. Reason.
  3. Retry on reconnect.
  4. Count.
  5. Announce.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** HLD-002
- **Acceptance:**
  - [ ] Clear refusal text.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-007 Reconnect behavior

- **Parent / sub-features:** OFS-001.
- **What it does:** On reconnect the app syncs in a calm order with a short summary.
- **Rules and edge cases:**
  1. Order rules.
  2. Summary toast.
  3. Conflicts listed.
  4. Battery respect.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/offlineuse/reconnect.ts` (new), tests `packages/core/tests/reconnect.test.ts` (new)
- **Dependencies:** OFL-003
- **Acceptance:**
  - [ ] Summary shown.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OFS-008 Offline tests

- **Parent / sub-features:** OFS-001.
- **What it does:** Offline tests that run each row of the offline table with the network off, using the real service worker behavior as the oracle.
- **Rules and edge cases:**
  1. Oracle from `apps/web/public/sw.js` (read): navigation to a visited page returns the cached page; navigation to an unvisited page returns `/offline.html`; API GET with a cached copy returns it; API GET without a copy returns 503 `{ok:false,error:'offline'}`; a non GET request is not handled and fails as a network error.
  2. Case: visit `/review`, go offline, reload; expected the cached page and no offline page.
  3. Case: offline, open `/never-visited`; expected `/offline.html` with one `h1`.
  4. Case: offline, GET `/api/cards` with no cache; expected status 503 and the single offline notice (PWS-004), announced once.
  5. Case: offline, create a capture; expected it appears as 'waiting to send' and 1 item in the outbox (SWK-002); going online sends it once.
  6. Case: offline, edit a note; expected the note is not shown as saved and a retry control is shown.
  7. Airplane mode script on a device: toggle, run the 5 cases above in order, toggle back, check the queue drains within 30 seconds.
- **Data:** Test table `offline_rows.json`: 6 rows with route, cached flag and expected outcome.
- **API and events:** Browser harness with a service worker and a network switch (`context.setOffline(true)` in Playwright).
- **UI:** Checks: offline page structure, one notice per screen, 'waiting to send' label, retry control.
- **Repo placement:** `packages/core/src/offlineuse/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** OFS-001
- **Acceptance:**
  - [ ] The 6 rows give the listed outcomes.
  - [ ] Exactly one announcement for 20 failed requests.
  - [ ] The outbox drains within 30 seconds after reconnect.
  - [ ] No offline write is displayed as saved.
- **Test plan:** Playwright `apps/web/tests/e2e/offline.spec.ts`: `visited_page_served_from_cache`, `unvisited_route_offline_page`, `api_without_cache_503_notice_once`, `offline_capture_waiting_then_sent_once`, `offline_note_edit_not_marked_saved`, `outbox_drains_within_30s`. The airplane mode run is manual on one Android and one iOS device.
- **Sources:** our design
- **Baseline:** `[~]` the worker behavior used as oracle exists (`apps/web/public/sw.js`, read). The harness, notice and outbox are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
