# 16.4 Performance budgets and measurement

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/perf-budgets.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap7-platform-accessibility-performance.md` section 3 (small platform deltas, official pages, nothing measured). Every number in this file is our own proposal unless it names a measured value from our own CI. No competitor number is adopted.

### PRF-001 Budget table in one file

- **Parent / sub-features:** PRF-000 performance. Children PRF-002 to PRF-012.
- **What it does:** One file lists every budget with a target, a measurement method and the test that enforces it. A budget without a test is marked as unenforced, so the table cannot drift from reality.
- **Rules and edge cases:**
  1. Each row has: metric, surface, target, percentile, device class, method, enforcing test.
  2. A budget is either enforced in CI, enforced on a nightly device run, or unenforced with an owner.
  3. Changing a target requires editing this file and the test in the same change.
  4. The table names the hardware class, because a budget without a device class is meaningless.
  5. A regression over 10 percent of the target fails the build; between 5 and 10 percent it warns with the diff.
- **Data:** none; the table is a markdown file and a typed constant with the same rows.
- **API and events:** none.
- **UI:** a developer page `/dev/budgets` (new) renders the table with the last CI result per row.
- **Repo placement:** `docs/performance-budgets.md` (new), constant `packages/core/src/perf/budgets.ts` (new), page `apps/web/app/dev/budgets/page.tsx` (new), test `packages/core/tests/perf-budgets.test.ts` (new).
- **Dependencies:** PRF-011.
- **Acceptance:**
  - [ ] Every row has a method and an enforcement state.
  - [ ] The constant and the markdown table agree in a test.
  - [ ] A target change without a test change fails review.
  - [ ] The dev page shows the last result per row.
- **Test plan:** unit comparing table and constant, manual review checklist.
- **Sources:** our design; measurement vocabulary only.
- **Baseline:** `[ ]` no budget table exists.
- **Arabic and RTL:** no direction-specific behavior; Arabic text rendering budgets are covered in PRF-008.

### PRF-002 Cold start and time to interactive

- **Parent / sub-features:** PRF-001.
- **What it does:** A cold start on a mid-range phone shows the shell and a usable home within a stated time, and the desktop app shows a window within a stated time, measured from process start.
- **Rules and edge cases:**
  1. Targets (proposal): web cold start interactive under 2.5 s on a mid-range Android phone on 4G, desktop window visible under 1.2 s, mobile native first frame under 1.5 s.
  2. The measurement starts at navigation or process start and ends at the first frame where the home header responds to input.
  3. A cold start that blocks on network data is a failure; cached data must render first.
  4. The start path does no more than one database open and no migration check on every launch (migrations run when the version changes).
  5. A slow start over budget logs a trace id and the top three phases.
- **Data:** start timings in the local diagnostics log, not uploaded by default.
- **API and events:** performance marks `app.start.begin`, `app.shell.ready`, `app.home.interactive`.
- **UI:** no user-facing screen; the diagnostics page shows the last five starts.
- **Repo placement:** `apps/web/src/lib/perf-marks.ts` (new), native `apps/native/src-tauri/src/lib.rs` (existing file, timing marks), tests `apps/web/tests/start-budget.test.ts` (new).
- **Dependencies:** PRF-011, area 12 cache.
- **Acceptance:**
  - [ ] Home renders from cache before any network call completes.
  - [ ] The three marks exist and are recorded.
  - [ ] A start over budget records the top three phases.
  - [ ] Migrations run only on version change.
- **Test plan:** nightly device run with 5 cold starts, desktop timing script, manual on a low-end device.
- **Sources:** our design; targets are our proposal, no vendor number adopted.
- **Baseline:** `[ ]` no start marks exist.
- **Arabic and RTL:** an Arabic locale start is measured separately, because font loading differs.

### PRF-003 Editor keystroke latency

- **Parent / sub-features:** PRF-001, area 02.
- **What it does:** Typing in a page stays responsive on a long document: the caret and character appear within one frame, and heavy work (block measurement, autosave, sync) is deferred.
- **Rules and edge cases:**
  1. Target (proposal): 95th percentile input latency under 50 ms on a 5,000 block page.
  2. Block re-render is limited to the edited block; a test fails if a keystroke re-renders more than 3 blocks.
  3. Autosave is debounced at 800 ms idle and never runs inside the input handler.
  4. Measurement of block heights is batched in one animation frame.
  5. An operation that cannot be deferred shows a spinner in the block, not a frozen page.
  6. Input latency is sampled in development builds only.
- **Data:** none persisted.
- **API and events:** mark `editor.input.latency` with a duration.
- **UI:** no user-facing screen; the diagnostics page shows the p95 for the current session.
- **Repo placement:** `apps/web/src/lib/perf-marks.ts` (new), editor host `apps/web/src/components/Editor.tsx` (existing, verify), tests `apps/web/tests/editor-latency.test.ts` (new).
- **Dependencies:** area 02 block model, PRF-004.
- **Acceptance:**
  - [ ] p95 latency under 50 ms on the fixture page.
  - [ ] A keystroke re-renders at most 3 blocks.
  - [ ] Autosave never runs in the input handler.
  - [ ] Long operations show a block spinner.
- **Test plan:** synthetic typing test on a 5,000 block fixture, profiler capture, manual on a phone.
- **Sources:** our design; target is our proposal.
- **Baseline:** `[ ]` no latency measurement exists.
- **Arabic and RTL:** typing Arabic with diacritics is measured separately, since shaping cost differs.

### PRF-004 Large document open and virtualized lists

- **Parent / sub-features:** PRF-001.
- **What it does:** Opening a 5,000 block page or a 50,000 row database view takes a bounded time, and lists render only the rows in view plus a small overscan.
- **Rules and edge cases:**
  1. Target (proposal): a 5,000 block page opens in under 1.5 s and scrolls at 55 fps or better on a mid-range phone.
  2. Lists above 100 rows virtualize; the DOM node count stays under 1,500 for any view.
  3. Row height is estimated then corrected after measure, with no scroll jump.
  4. Search inside the open document is indexed in a worker and returns the first result within 300 ms (proposal).
  5. Opening the same document twice reuses the parsed model.
- **Data:** none persisted beyond the cache in area 12.
- **API and events:** marks `doc.open.begin`, `doc.open.ready`, `list.virtual.window`.
- **UI:** a skeleton with the document title while blocks parse, and a progress line for very large documents.
- **Repo placement:** `apps/web/src/components/VirtualList.tsx` (new), `packages/core/src/parse/` (new), tests `apps/web/tests/large-document.test.ts` (new).
- **Dependencies:** area 02, area 03, PRF-002.
- **Acceptance:**
  - [ ] DOM node count stays under 1,500 in the large fixtures.
  - [ ] Scrolling stays smooth with no jump after measurement.
  - [ ] Search returns within 300 ms on the fixture.
  - [ ] Reopening reuses the model.
- **Test plan:** fixture based e2e with a synthetic 5,000 block page and a 50,000 row table, profiler capture.
- **Sources:** our design.
- **Baseline:** `[ ]` no virtualization component exists.
- **Arabic and RTL:** Arabic text measurement is slower because of shaping; the budget for an Arabic fixture is separate and stated in the table.

### PRF-005 Memory ceiling and leak checks

- **Parent / sub-features:** PRF-001.
- **What it does:** The app stays under a memory ceiling on a phone and does not grow without bound across a long session.
- **Rules and edge cases:**
  1. Target (proposal): under 300 MB heap on a mid-range Android phone after 30 minutes of use.
  2. A session that opens and closes 50 documents returns to within 10 percent of the starting heap.
  3. Image bitmaps are released when a view unmounts; a test counts live bitmaps.
  4. The ink canvas releases its offscreen buffer when the page closes.
  5. A memory warning from the platform drops caches before dropping unsaved edits.
  6. Heap snapshots are captured on demand from the diagnostics page, never uploaded automatically.
- **Data:** none.
- **API and events:** mark `memory.heap` with the current value at checkpoints.
- **UI:** diagnostics page with the current heap, the peak and a capture button.
- **Repo placement:** `apps/web/src/lib/memory.ts` (new), tests `apps/web/tests/memory-leak.test.ts` (new).
- **Dependencies:** PRF-004, INK-001.
- **Acceptance:**
  - [ ] The 50 document loop returns near the starting heap.
  - [ ] Live bitmap count drops to zero after closing a gallery.
  - [ ] A memory warning keeps unsaved edits.
  - [ ] No snapshot leaves the device without a user action.
- **Test plan:** scripted open and close loop in a device browser, heap snapshot comparison, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no memory instrumentation exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRF-006 Image and media decoding budget

- **Parent / sub-features:** PRF-001, area 17 OCR.
- **What it does:** Large images are decoded at display size, not full size, and a gallery of photos scrolls without decoding every original.
- **Rules and edge cases:**
  1. A thumbnail is generated at the largest size the view needs, with a cap of 2x device pixel ratio.
  2. An original larger than 12 megapixels is downscaled for display and the original is kept for export.
  3. Decoding runs off the main thread where the platform supports it.
  4. A broken image shows a placeholder with the file name and a retry, never a blank area.
  5. Scrolling a 200 photo gallery allocates no more than 30 decoded bitmaps at once.
- **Data:** thumbnail cache keyed by content hash, stored in the local cache directory.
- **API and events:** none.
- **UI:** gallery with progressive loading and a placeholder state.
- **Repo placement:** `apps/web/src/lib/image-decode.ts` (new), cache `apps/web/src/lib/thumb-cache.ts` (new), tests `apps/web/tests/image-budget.test.ts` (new).
- **Dependencies:** PRF-005.
- **Acceptance:**
  - [ ] Thumbnails never exceed the needed size.
  - [ ] A 12 MP image displays without decoding at full size.
  - [ ] At most 30 bitmaps are live in the gallery test.
  - [ ] A broken image shows a placeholder with a retry.
- **Test plan:** e2e with a 200 image fixture, memory count assertion, manual on a low-end phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no image pipeline exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRF-007 Local database query budget

- **Parent / sub-features:** PRF-001, area 12.
- **What it does:** Queries against the local database stay under a stated time so screens do not stall on storage, and a slow query is reported with its shape.
- **Rules and edge cases:**
  1. Target (proposal): 95th percentile local query under 30 ms on a mid-range phone, under 10 ms on desktop.
  2. A query over 200 ms logs its normalized statement and the row count.
  3. List screens never run a query per row; a test fails on an N plus one pattern in the page loader.
  4. Indexes cover the three most common filters: due date, deck id, updated at.
  5. A migration that adds a table also adds its indexes in the same migration.
- **Data:** existing tables; index additions in migration `040` (placeholder).
- **API and events:** none.
- **UI:** diagnostics page lists the slowest five queries of the session.
- **Repo placement:** `packages/db/src/repos/` (existing), `packages/db/src/perf.ts` (new), tests `packages/db/tests/query-budget.test.ts` (new).
- **Dependencies:** area 12.
- **Acceptance:**
  - [ ] The three common filters use an index in the query plan.
  - [ ] A slow query is logged with its shape.
  - [ ] No page loader runs a per-row query in the test.
  - [ ] Every new table ships with its indexes.
- **Test plan:** query plan assertions, synthetic 100,000 row fixture timing, manual.
- **Sources:** our design; existing repository code in `packages/db/src/repos` is verified.
- **Baseline:** `[~]` repositories exist; no query budget or logging exists.
- **Arabic and RTL:** search over Arabic text uses the same budget; a collation change is a separate migration.

### PRF-008 Font loading and Arabic text rendering cost

- **Parent / sub-features:** PRF-001, area 13.
- **What it does:** Fonts load without a flash of invisible text, Arabic fonts load only when Arabic content is present, and a long Arabic page renders within the same budget as a Latin one.
- **Rules and edge cases:**
  1. The Latin font subset loads first; the Arabic font loads when the locale is Arabic or when Arabic content is detected in the document.
  2. Text is visible with a fallback font within 100 ms; the swap does not move the caret in an editor.
  3. A font file above 300 KB is split by unicode range.
  4. Fonts are served from the app origin, never a third-party host.
  5. A test measures layout time for a 2,000 word Arabic page and compares it to the Latin page of the same length.
- **Data:** font files in `apps/web/public/fonts` (new).
- **API and events:** none.
- **UI:** no user-facing screen; the editor shows text immediately with a fallback.
- **Repo placement:** `apps/web/app/globals.css` (existing), font loader `apps/web/src/lib/fonts.ts` (new), tests `apps/web/tests/font-budget.test.ts` (new).
- **Dependencies:** I18N-001, area 13.
- **Acceptance:**
  - [ ] No invisible text period over 100 ms in the test.
  - [ ] The Arabic font is not requested in a Latin-only session.
  - [ ] No font is fetched from a third-party host.
  - [ ] The Arabic layout comparison stays within 20 percent of the Latin time.
- **Test plan:** network waterfall test, layout timing test, manual on a slow connection.
- **Sources:** our design; Arabic shaping cost is a property of the text engine, measured not assumed.
- **Baseline:** `[ ]` no font loading policy exists.
- **Arabic and RTL:** this entry is the Arabic cost entry; it also covers diacritic density and line height.

### PRF-009 Sync bandwidth and payload size

- **Parent / sub-features:** PRF-001, area 12.
- **What it does:** A sync sends only changed rows, compresses the payload, and never re-uploads an unchanged attachment.
- **Rules and edge cases:**
  1. A sync payload above 1 MB is split into batches of at most 500 rows (proposal).
  2. Attachments are addressed by content hash and uploaded once.
  3. A change that only touches a timestamp is not sent as a full row.
  4. The client reports bytes sent and received per sync to the local diagnostics log.
  5. A sync on a metered connection is capped at 2 MB unless the user allows more.
  6. A failed batch retries alone, not the whole payload.
- **Data:** `sync_batches(id, started_at, bytes, rows, result)` in migration `040` (placeholder).
- **API and events:** existing sync routes; event `sync.batch.sent`.
- **UI:** settings row with data used in the last 30 days.
- **Repo placement:** `packages/db/src/sync.ts` (existing), `packages/db/src/cloud-sync.ts` (existing), tests `packages/db/tests/sync-bytes.test.ts` (new).
- **Dependencies:** area 12.
- **Acceptance:**
  - [ ] An unchanged attachment is not uploaded twice.
  - [ ] A batch over 500 rows splits.
  - [ ] A failed batch retries alone.
  - [ ] Data used is visible in settings.
- **Test plan:** unit on batching, integration test with a duplicated attachment, manual on a metered connection.
- **Sources:** our design; the existing sync modules are verified code.
- **Baseline:** `[~]` sync exists; batching and byte accounting are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### PRF-010 Battery and wake budget

- **Parent / sub-features:** PRF-001.
- **What it does:** The app uses no more than a stated share of battery in the background over 24 hours, and it holds no wake lock while idle.
- **Rules and edge cases:**
  1. Target (proposal): under 2 percent battery per 24 hours with no foreground use and sync enabled.
  2. No wake lock is held while idle; the lock is released within 1 second of the end of a focus session.
  3. Timer updates while the screen is off use a single scheduled alarm, not a repeating interval.
  4. The app does not poll the network in the background more than once per 15 minutes.
  5. A foreground session reports its own battery delta in diagnostics.
- **Data:** none persisted beyond the diagnostics log.
- **API and events:** native idle and focus commands in `apps/native/src-tauri/src/lib.rs` (existing file), event `power.state.changed`.
- **UI:** diagnostics page with the last 24 hour battery delta where the platform exposes it.
- **Repo placement:** native `apps/native/src-tauri/src/power.rs` (new), core `packages/core/src/focus/` (existing, verify), tests `apps/native/src-tauri/tests/wake_lock.rs` (new).
- **Dependencies:** MOB-012, area 08 focus.
- **Acceptance:**
  - [ ] No wake lock is held when idle.
  - [ ] The focus lock releases within 1 second of the session end.
  - [ ] Background network calls stay under the poll limit.
  - [ ] The 24 hour delta is shown where available.
- **Test plan:** 24 hour device run on Android and iOS, unit on the lock lifecycle, manual.
- **Sources:** our design; the platform battery reporting differs and is `[unverified]` per OS.
- **Baseline:** `[ ]` no power module exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRF-011 Measurement harness and regression gate

- **Parent / sub-features:** PRF-001.
- **What it does:** One harness runs the budget checks and publishes a result per row, and the pull request check compares against the last main run instead of a fixed absolute.
- **Rules and edge cases:**
  1. The harness runs on a fixed device profile and records the device name and OS version with each result.
  2. Results are stored as JSON artifacts per commit for 90 days.
  3. A comparison uses the median of 5 runs and reports the delta with a confidence note.
  4. A flaky row (variance above 15 percent) is marked flaky and does not fail the build until it is stabilized.
  5. A failing row links to the trace and to the budget row it broke.
- **Data:** artifact files; no table.
- **API and events:** none.
- **UI:** the dev budgets page and the pull request check summary.
- **Repo placement:** `.github/workflows` (existing) with a new job, harness `scripts/perf/run.mjs` (new), comparison `scripts/perf/compare.mjs` (new).
- **Dependencies:** PRF-001, area 22.
- **Acceptance:**
  - [ ] Each budget row has a harness step or is marked unenforced.
  - [ ] Results are kept per commit for 90 days.
  - [ ] A flaky row is marked and does not fail the build.
  - [ ] A failure links to the trace and the row.
- **Test plan:** run the harness twice on the same commit and compare variance, inject a regression and check the failure message.
- **Sources:** our design; workflow pinning rules live in area 22.
- **Baseline:** `[ ]` no performance workflow exists.
- **Arabic and RTL:** the harness runs one Arabic fixture per surface where text cost matters.

### PRF-012 Offline cold start and cache budget

- **Parent / sub-features:** PRF-001, area 12.
- **What it does:** With no network, a cold start opens the shell, the last documents and the review queue from cache within the same budget as online, and the cache stays under a size ceiling.
- **Rules and edge cases:**
  1. Target (proposal): offline cold start interactive under 3 s on a mid-range phone.
  2. The cache ceiling is 200 MB by default with a settings control, and eviction is by last access, never by unsaved content.
  3. An offline start shows the offline state in the status line within 1 second of the first network failure.
  4. Cached data older than 7 days is marked stale in the header but still opens.
  5. Eviction never removes a document with a queued mutation.
- **Data:** cache index in the local database; bytes on disk measured at start.
- **API and events:** service worker events and the existing offline page.
- **UI:** offline banner with the last sync time, stale badge on old documents.
- **Repo placement:** `apps/web/public/sw.js` (existing), `apps/web/public/offline.html` (existing), cache index `apps/web/src/lib/cache-index.ts` (new), tests `apps/web/tests/offline-start.test.ts` (new).
- **Dependencies:** area 12, PRF-002.
- **Acceptance:**
  - [ ] Offline start meets the budget on the fixture device.
  - [ ] Eviction never removes queued content.
  - [ ] The offline state shows within 1 second of a failure.
  - [ ] Old data opens with a stale badge.
- **Test plan:** e2e with the network disabled after a warm cache, manual eviction test with a queued mutation.
- **Sources:** our design; `sw.js` and `offline.html` exist (verified).
- **Baseline:** `[~]` service worker and offline page exist; cache index and budgets are `[ ]`.
- **Arabic and RTL:** the offline page is bilingual and follows the stored locale.
