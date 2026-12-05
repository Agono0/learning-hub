# 17.18 Feeds, video notes and read later

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/capture-queue-quick.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover feeds, timestamped video notes, social posts and the read later queue. Core capture is 17.1 to 17.16.

### FDV-001 Subscribe to a feed

- **Parent / sub-features:** FDV-000 feeds and video. Children FDV-002 to FDV-008.
- **What it does:** A user can add an RSS or Atom feed and receive new items in a feed inbox, without any paid service.
- **Rules and edge cases:**
  1. Feeds are fetched by our server on a schedule of at most once per hour per feed (proposal).
  2. A feed URL is validated and fetched with a size cap of 2 MB.
  3. Only http and https are allowed; private addresses are refused.
  4. Items store title, link and a text summary, never remote scripts.
  5. A failing feed backs off and shows its state.
  6. Unsubscribe deletes items not saved.
- **Data:** `feeds`, `feed_items`, migration `064` (placeholder).
- **API and events:** `POST /api/feeds`; event `feed.item_new`.
- **UI:** a feeds page.
- **Repo placement:** `packages/core/src/capture/feeds.ts` (new), tests `packages/core/tests/feeds.test.ts` (new)
- **Dependencies:** BKL-001
- **Acceptance:**
  - [ ] Feed added and fetched hourly.
  - [ ] Private addresses refused.
  - [ ] Size cap holds.
  - [ ] Backoff is shown.
- **Test plan:** fixture feed test, SSRF test.
- **Sources:** our design; no new web fetching was done for this spec.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FDV-002 Feed item to capture

- **Parent / sub-features:** FDV-001.
- **What it does:** A feed item becomes a capture or a reading item in one tap.
- **Rules and edge cases:**
  1. Save creates a capture with the source feed noted.
  2. Read opens the reader with article extraction.
  3. Dismiss hides the item and keeps the dedupe key.
  4. Bulk dismiss asks once.
  5. Saved items follow BKL-005.
  6. Unread counts are per feed.
- **Data:** item state column.
- **API and events:** event `feed.item_saved`.
- **UI:** item actions.
- **Repo placement:** `packages/core/src/capture/feed-items.ts` (new), tests `packages/core/tests/feed-items.test.ts` (new)
- **Dependencies:** FDV-001, RDG-001
- **Acceptance:**
  - [ ] Save, read and dismiss work.
  - [ ] Dedupe holds.
  - [ ] Counts are right.
  - [ ] Bulk asks once.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FDV-003 Video link capture with notes at a time

- **Parent / sub-features:** FDV-001.
- **What it does:** A video link is saved with timestamped notes, with no download of the video.
- **Rules and edge cases:**
  1. Only the link, title and times are stored.
  2. A note holds a time in seconds and text.
  3. Opening a note opens the link at that time where the host supports it.
  4. Transcript is stored only if the user pastes it.
  5. Embedded players load only after a tap.
  6. No video file is downloaded or stored.
- **Data:** `capture_media_notes`, migration `064` (placeholder).
- **API and events:** event `capture.media_note`.
- **UI:** a time stamped note list.
- **Repo placement:** `packages/core/src/capture/video-notes.ts` (new), tests `packages/core/tests/video-notes.test.ts` (new)
- **Dependencies:** VOX-001
- **Acceptance:**
  - [ ] Notes keep times.
  - [ ] Links open at the time.
  - [ ] Nothing is downloaded.
  - [ ] Embeds load on tap.
- **Test plan:** unit and manual.
- **Sources:** our design; transcript routes are 17.7.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FDV-004 Social post capture as text and link

- **Parent / sub-features:** FDV-001.
- **What it does:** A shared social post is stored as the shared text, author name text and link, without scraping.
- **Rules and edge cases:**
  1. Only what the share sheet provides is stored.
  2. No page scraping is done for social hosts.
  3. The author field is text the user can edit.
  4. A post later deleted still shows the saved text with a note.
  5. Images are stored only if shared as files.
  6. Terms of the host are respected by not fetching.
- **Data:** capture row.
- **API and events:** event `capture.created`.
- **UI:** a social card style.
- **Repo placement:** `packages/core/src/capture/social.ts` (new), tests `packages/core/tests/social.test.ts` (new)
- **Dependencies:** SHR-001
- **Acceptance:**
  - [ ] Only shared data is stored.
  - [ ] No scraping.
  - [ ] Deleted source is noted.
  - [ ] Images only when shared.
- **Test plan:** unit.
- **Sources:** our design; host terms not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FDV-005 Read later queue

- **Parent / sub-features:** FDV-001.
- **What it does:** Saved links form a queue with estimated read time and a daily limit prompt.
- **Rules and edge cases:**
  1. Read time uses words divided by 220 per minute (proposal).
  2. Queue sorts by saved time or by read time.
  3. A queue over 100 shows a cleanup prompt (ARV-007 style).
  4. Opening an item marks it started.
  5. Finished items leave the queue.
  6. No streak or guilt wording.
- **Data:** item state.
- **API and events:** none.
- **UI:** a queue page.
- **Repo placement:** `packages/core/src/capture/queue.ts` (new), tests `packages/core/tests/queue.test.ts` (new)
- **Dependencies:** RDG-001
- **Acceptance:**
  - [ ] Read time shows.
  - [ ] Sort works.
  - [ ] Cleanup prompt appears over 100.
  - [ ] No guilt wording.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** read time for Arabic uses its own words per minute proposal and is labeled proposal.

### FDV-006 Offline capture queue

- **Parent / sub-features:** FDV-001.
- **What it does:** Captures made offline wait on the device and send when online, in order.
- **Rules and edge cases:**
  1. The queue holds 500 items at most (proposal).
  2. Each item shows pending state.
  3. Order is kept; a failed item does not block the rest.
  4. Items older than 30 days ask before sending.
  5. The queue survives restart.
  6. Space limits are shown.
- **Data:** local queue table.
- **API and events:** event `capture.queued`.
- **UI:** a pending badge.
- **Repo placement:** `packages/core/src/capture/offline-queue.ts` (new), tests `packages/core/tests/offline-queue.test.ts` (new)
- **Dependencies:** BKL-001, IRQ-001
- **Acceptance:**
  - [ ] Offline captures send later.
  - [ ] Order is kept.
  - [ ] Survives restart.
  - [ ] Limit is shown.
- **Test plan:** offline test.
- **Sources:** `apps/web/public/sw.js` (verified) for the service worker base.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FDV-007 Import from other tools by file

- **Parent / sub-features:** FDV-001.
- **What it does:** Import of a bookmarks file or a plain list creates captures, with a preview.
- **Rules and edge cases:**
  1. Accepted: HTML bookmarks export, OPML for feeds, a text list of links.
  2. A preview shows counts and duplicates before saving.
  3. Import runs in the background above 500 items.
  4. Failed rows are listed.
  5. No credentials are asked.
  6. Vendor import formats from quarantined sources are not used.
- **Data:** import job table.
- **API and events:** event `capture.import_done`.
- **UI:** an import wizard.
- **Repo placement:** `packages/core/src/capture/import.ts` (new), tests `packages/core/tests/import.test.ts` (new)
- **Dependencies:** BKL-005
- **Acceptance:**
  - [ ] Three formats work.
  - [ ] Preview shows counts.
  - [ ] Failed rows are listed.
  - [ ] No credentials asked.
- **Test plan:** fixture files test.
- **Sources:** QUARANTINE.md (read).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FDV-008 Export of captures

- **Parent / sub-features:** FDV-001.
- **What it does:** All captures export as JSON and Markdown, with their sources and dates.
- **Rules and edge cases:**
  1. Export is complete or fails; no partial file is offered as complete.
  2. Files are under 50 MB per part (proposal).
  3. Attachments export as a zip.
  4. Export runs in the background and notifies.
  5. The format is documented.
  6. Deleted items are excluded.
- **Data:** none.
- **API and events:** `POST /api/capture/export`.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/capture/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** BKL-007
- **Acceptance:**
  - [ ] Export is whole or fails.
  - [ ] Large exports split.
  - [ ] Format is documented.
  - [ ] Deleted items excluded.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
