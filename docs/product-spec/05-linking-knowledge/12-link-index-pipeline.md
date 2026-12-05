# 05.12 Link index pipeline

**Status:** reachable - `apps/web/src/server/handlers/notes/[id]/route.ts` exists and the import graph reaches it; `packages/core/tests/notes.test.ts` imports it; not driven in a browser.

How the link index is built, kept current, bounded, repaired and observed. KNW-001 owns what the index means, KNW-160 the reports over it, KNW-209 the graph computation cache. This file owns the pipeline itself: build, incremental update, storage, staleness, corruption, scope, offline behavior, scheduling and diagnostics.

Research: `../research/obsidian-inventory-08-search.md` (index and search behavior), `../research/obsidian-inventory-05-sync.md` (local-first storage and rebuild behavior), `../research/logseq-inventory-03-journals-graph-search.md` (graph over an index). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/repos/search.ts` searches 17 kinds with a LIKE fallback and no separate index.
- `packages/core/src/notes.ts` provides `wikilinkParse` and `extractBacklinks`, so backlinks are derived at read time from note bodies.
- `apps/worker/src/` exists as a worker application with no link or index job.
- There is no index table, no job, no staleness reporting and no rebuild path.

### KNW-240 [ ] Full index build and rebuild

- **Parent / sub-features:** parent KNW-001. Children KNW-240.1 build from scratch, KNW-240.2 rebuild trigger, KNW-240.3 build progress.
- **What it does:** A full build walks every page in a workspace, parses links, block references, heading anchors, aliases and mentions, and writes the index rows. A rebuild can be started from settings and runs in the background.
- **Rules and edge cases:**
  1. A build is idempotent: running it twice over unchanged content produces the same rows and the same counts, and the second run reports zero changes.
  2. A build reads pages in id order in batches of 200, so a workspace of any size can be built without holding it in memory.
  3. A rebuild is offered in settings with the page count and an estimate, and it never blocks the app while it runs.
  4. Progress is reported as pages processed and pages total, and a stalled build (no page in 60 seconds) is reported as stalled with the last page id.
  5. A build can be cancelled, and a cancelled build leaves the previous index intact and usable, because a half built index is worse than a stale one.
  6. A build records the content hash per page it indexed, so the next incremental pass can skip unchanged pages.
  7. A build that hits a page with a parse error records the page id and the reason and continues, and the diagnostics page lists the failed pages.
- **Data:** `link_index(page_id, target_kind, target_id, link_type, context, display_text, line, content_hash)`; `index_builds(id, workspace_id, started_at, finished_at, pages_total, pages_done, state, last_page_id)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/index/build`, `GET /api/index/builds/[id]`; emits `index.build.started`, `index.build.progress`, `index.build.finished`.
- **UI:** a rebuild action in settings with an estimate, a progress row, a cancel action, and a stalled state.
- **Repo placement:** `packages/core/src/index/build.ts` (new), worker `apps/worker/src/index-build.ts` (new), handler `apps/web/src/server/handlers/index/build/route.ts` (new), tests `packages/core/tests/index-build.test.ts` (new).
- **Dependencies:** KNW-001, KNW-241, PGS-120.
- **Acceptance:**
  - [ ] A second build over unchanged content reports zero changes.
  - [ ] A cancelled build leaves the previous index usable.
  - [ ] A page with a parse error is recorded and the build continues.
  - [ ] A build stalled for 60 seconds is reported as stalled.
- **Test plan:** idempotency test; cancel test with a mid build stop; parse error fixture; stall test with a clock.
- **Sources:** `../research/obsidian-inventory-05-sync.md` for rebuild behavior only; our batching and cancel rules.
- **Baseline:** [ ] there is no index and no build job.
- **Arabic and RTL:** Progress counts use the interface numerals, the build state follows the interface language, and failed page titles keep their own direction.

### KNW-241 [ ] Incremental index on write

- **Parent / sub-features:** parent KNW-240. Children KNW-241.1 write path, KNW-241.2 what triggers an update, KNW-241.3 ordering.
- **What it does:** Saving a page updates only that page's index rows, within the same save transaction, so a link exists in the index as soon as the body is saved and a report never sees a page that is not indexed.
- **Rules and edge cases:**
  1. The update runs inside the save transaction: either the body and the index rows both commit or neither does, so a saved link is never missing from the index.
  2. A save that changes only a property updates only the property rows, and a save that changes the body re-parses the whole body because a link may have moved.
  3. Renaming a page updates the target rows of every link that resolves to it, in one statement, and the count is recorded in the change log.
  4. Deleting a page removes its own rows and marks inbound links as unresolved in the same transaction, so a report run right after a delete is correct.
  5. A move to another page (a block moving) updates the block's page id in the index and leaves the block's links intact.
  6. Two saves of the same page in quick succession are serialized per page id, so the later body wins and the index matches the stored body.
  7. An incremental update that fails rolls back the save and reports the reason, rather than saving a body whose links are not indexed.
- **Data:** reuse `link_index` with `content_hash`; no new table.
- **API and events:** none new; the save route emits `index.updated` with the changed row count.
- **UI:** none; the effect is visible in the panels and reports.
- **Repo placement:** `packages/core/src/index/incremental.ts` (new), wiring in `apps/web/src/server/handlers/notes/[id]/route.ts` (new), tests `packages/core/tests/index-incremental.test.ts` (new).
- **Dependencies:** KNW-240, KNW-004, PGS-031.
- **Acceptance:**
  - [ ] A save and its index rows commit together or not at all.
  - [ ] A rename updates every inbound target row in one statement and records the count.
  - [ ] A delete marks inbound links unresolved in the same transaction.
  - [ ] A failed index update rolls back the save.
- **Test plan:** transaction test with a forced failure; rename count test; delete then report test; concurrent save test.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for local write behavior only.
- **Baseline:** [ ] no index exists; backlinks are derived at read time.
- **Arabic and RTL:** No direction specific behavior in the pipeline. Titles stored for matching are normalized copies, and the original text is never rewritten.

### KNW-242 [ ] Index storage, size and pruning

- **Parent / sub-features:** parent KNW-240. Children KNW-242.1 row shape, KNW-242.2 size limits, KNW-242.3 pruning.
- **What it does:** The index has a defined row shape, a stated size budget per workspace and a pruning rule for rows whose page no longer exists, so the index stays proportional to the content.
- **Rules and edge cases:**
  1. One row per link occurrence, keyed by source page, target kind and target id, plus the line and the display text, so a page that links to the same target five times has five rows and one backlink.
  2. The index stores no page body and no snippet text, only the fields needed to resolve and rank, so the index cannot double the workspace size.
  3. The size budget is stated as an estimate per page (a proposal, under 1 KB per page of index rows) and the diagnostics page shows the actual average.
  4. A row whose source page no longer exists is pruned by a job after the page is purged, never on trash, so a restore does not need a rebuild.
  5. A row whose target page was purged is kept as unresolved with the deleted title, because the repair report needs it.
  6. Pruning runs in batches of 1,000 rows and reports the count, and a prune never runs while a build is in progress.
  7. The diagnostics page shows rows, pages indexed, average rows per page and the last prune time, so growth is visible before it becomes a problem.
- **Data:** reuse `link_index`; add `index_stats(workspace_id, rows, pages, avg_rows, pruned_at, computed_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/index/prune`; emits `index.pruned` with the row count.
- **UI:** a diagnostics section with rows, pages, average and last prune, and a prune action with confirmation.
- **Repo placement:** `packages/core/src/index/storage.ts` (new), tests `packages/core/tests/index-storage.test.ts` (new).
- **Dependencies:** KNW-240, PGS-148, KNW-187.
- **Acceptance:**
  - [ ] Five links from one page to one target produce five rows and one backlink.
  - [ ] The index stores no body text.
  - [ ] Trashing a page never prunes its rows; purging does.
  - [ ] A prune never runs during a build.
- **Test plan:** row count test; body absence test; trash and purge test; prune during build test.
- **Sources:** our design; the size estimate is a proposal.
- **Baseline:** [ ] no index table exists.
- **Arabic and RTL:** Sizes use the interface numerals and units, and the diagnostics table follows the interface direction.

### KNW-243 [ ] Staleness, lag and index version

- **Parent / sub-features:** parent KNW-240. Children KNW-243.1 lag measurement, KNW-243.2 stale marker in reports, KNW-243.3 version mismatch.
- **What it does:** Every report and panel says how current it is. The index records the workspace content version it was built from, and a mismatch is visible rather than silent.
- **Rules and edge cases:**
  1. The index stores the last write version it has processed, and lag is the number of writes after that version, shown as a count and an age.
  2. A report computed from a lagging index shows "results may be out of date" with the lag and clears the line when the index catches up, without a reload.
  3. A lag over 30 seconds is visible in the page information panel, not only in settings, because a person reading a backlink list needs to know.
  4. An index built by an older application version is marked incompatible and triggers an automatic rebuild on first use, with a notice naming the rebuild.
  5. A rebuild in progress shows "rebuilding" and serves the previous index until it finishes, so a rebuild never blanks the panels.
  6. The index version is stored in a single row and compared at startup, so a downgrade is detected as a mismatch rather than causing wrong reads.
  7. A stale report never hides its rows; it shows them with the marker, because hiding a stale list is worse than labelling it.
- **Data:** `index_state(workspace_id, last_write_version, index_version, rebuilt_at, lag_writes, lag_seconds)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/index/state`; emits `index.rebuild.auto` when a version mismatch triggers one.
- **UI:** a lag line in the page information panel and in each report, a rebuilding state, and a version mismatch notice.
- **Repo placement:** `packages/core/src/index/state.ts` (new), tests `packages/core/tests/index-state.test.ts` (new).
- **Dependencies:** KNW-240, KNW-160, KNW-209.
- **Acceptance:**
  - [ ] Lag is reported as a write count and an age.
  - [ ] A stale report shows its rows with a marker and never hides them.
  - [ ] A version mismatch triggers a rebuild with a notice.
  - [ ] A rebuild serves the previous index until it finishes.
- **Test plan:** lag test with a clock; stale report test; version mismatch test; rebuild serving test.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for version and rebuild behavior only, no vendor rule adopted.
- **Baseline:** [ ] no index state exists.
- **Arabic and RTL:** Lag counts use the interface numerals, the marker text follows the interface language, and ages follow the interface calendar setting.

### KNW-244 [ ] Index corruption and recovery

- **Parent / sub-features:** parent KNW-240. Children KNW-244.1 detection, KNW-244.2 recovery, KNW-244.3 what the user sees.
- **What it does:** A damaged index is detected, quarantined and rebuilt without losing content, and the person sees a plain explanation rather than a broken panel.
- **Rules and edge cases:**
  1. Detection covers a row pointing at a page id that never existed, a duplicate row for the same occurrence, a count that disagrees with the row table, and a foreign key that fails.
  2. A detected problem quarantines the affected rows into `link_index_quarantine` and starts a rebuild of the affected pages only, so a small corruption does not rebuild a large workspace.
  3. The rebuild of affected pages runs before the next read of a report, and the report states that it recovered and how many pages were rebuilt.
  4. Content is never touched: recovery writes only index rows, and the diagnostics page states that content was not modified.
  5. A quarantine row is kept for 30 days for diagnosis and is never used to serve a result.
  6. A repeated corruption (three times in 24 hours) stops automatic rebuilds and asks for a manual rebuild with the diagnostics attached, because a loop of rebuilds hides a real bug.
  7. The person sees one line in the affected panel with a retry and a link to diagnostics, and no stack trace.
- **Data:** `link_index_quarantine(id, workspace_id, row JSON, reason, quarantined_at)`; reuse `index_builds`. New migration, number assigned at implementation.
- **API and events:** `POST /api/index/repair`; emits `index.corruption.detected`, `index.repair.finished`.
- **UI:** one line in the panel with a retry, a diagnostics link, and a recovery note with the page count.
- **Repo placement:** `packages/core/src/index/recovery.ts` (new), tests `packages/core/tests/index-recovery.test.ts` (new).
- **Dependencies:** KNW-240, KNW-243, PGS-032.
- **Acceptance:**
  - [ ] Each of the four detection cases is caught and quarantined.
  - [ ] Recovery rebuilds only the affected pages.
  - [ ] Content is never modified by recovery.
  - [ ] A third corruption in 24 hours stops automatic rebuilds.
- **Test plan:** four corruption fixtures; partial rebuild test; content hash comparison before and after; repeat corruption test.
- **Sources:** our design; no vendor recovery rule is adopted.
- **Baseline:** [ ] no index exists, so no recovery path exists.
- **Arabic and RTL:** The recovery line follows the interface language, counts use the interface numerals, and page titles in diagnostics keep their own direction.

### KNW-245 [ ] Index scope, workspaces and access filtering

- **Parent / sub-features:** parent KNW-240. Children KNW-245.1 per workspace index, KNW-245.2 access filtering at read, KNW-245.3 shared pages.
- **What it does:** The index is per workspace, and every read filters by what the viewer can see, so an index row never becomes a way to learn that a page exists.
- **Rules and edge cases:**
  1. Every index row carries its workspace id and every query filters on it, so a cross workspace search joins two separate result sets rather than one merged table.
  2. Access is applied at read time and not at write time, so a permission change takes effect on the next read without an index rebuild.
  3. A shared page's backlink count for a viewer excludes sources that viewer cannot read, and the panel says the count is limited.
  4. A count that would reveal a hidden page (for example "13 backlinks" when the viewer can see 4) is reported as "4 visible" with a note that more exist, and the number of hidden ones is never shown.
  5. An unresolved link to a page that exists but is not readable by the viewer is reported as unresolved for that viewer, and the repair report says the target may exist elsewhere.
  6. A workspace the viewer has no membership in is never indexed for them, and a request for it returns denied rather than empty.
  7. A permission change on a page invalidates cached report rows for the affected viewers within one read, and never serves a cached count that includes a now hidden page.
- **Data:** reuse `link_index` with `workspace_id`; no new table.
- **API and events:** none new; the read routes take the viewer identity and filter.
- **UI:** a visible count with a note when more exist, a denied state, and a scoped note in reports.
- **Repo placement:** `packages/core/src/index/access.ts` (new), tests `packages/core/tests/index-access.test.ts` (new).
- **Dependencies:** KNW-240, KNW-160, PGS-021.
- **Acceptance:**
  - [ ] A permission change takes effect on the next read without a rebuild.
  - [ ] A count never reveals how many hidden pages exist.
  - [ ] An unreadable target reads as unresolved for that viewer.
  - [ ] A workspace without membership returns denied, not empty.
- **Test plan:** access filter test with three viewers; count masking test; permission change test; denied workspace test.
- **Sources:** our design; `../research/notion-inventory-04-sharing.md` for access surfaces only.
- **Baseline:** [ ] there is no workspace entity and no index.
- **Arabic and RTL:** Counts use the interface numerals, the visible note follows the interface language, and page titles keep their own direction.

### KNW-246 [ ] Index offline and in local only mode

- **Parent / sub-features:** parent KNW-240. Children KNW-246.1 local index, KNW-246.2 reconciliation, KNW-246.3 local only workspaces.
- **What it does:** A device keeps a local index for the pages it has, so backlinks and mentions work offline, and the local index reconciles with the server index when the connection returns.
- **Rules and edge cases:**
  1. The local index covers only pages present on the device, and a report offline states how many pages are indexed locally and how many are not available.
  2. A link added offline is indexed locally immediately and appears in the local backlink list, with the row marked as pending sync.
  3. On reconnect, the local index rows for changed pages are replaced by the server rows, not merged, so a divergence cannot double a link.
  4. A local index that is older than 7 days triggers a refresh of the changed pages before the first report is served, and the report says it refreshed.
  5. A local only workspace never sends its index to a server and its diagnostics page says the index is local only.
  6. A conflict between a local and a server row for the same occurrence resolves to the server row and records the local row in diagnostics, so a wrong local parse is visible.
  7. Offline counts are labelled as local, so a person does not compare a local number to a server number and think a link disappeared.
- **Data:** device local index store mirroring `link_index`; no new server table.
- **API and events:** none new.
- **UI:** a local indexed count offline, pending sync rows, a refresh line, and local only labelling.
- **Repo placement:** `packages/core/src/index/local.ts` (new), tests `packages/core/tests/index-local.test.ts` (new).
- **Dependencies:** KNW-240, PGS-030, PGS-031.
- **Acceptance:**
  - [ ] An offline link appears in the local backlink list as pending sync.
  - [ ] Reconnect replaces local rows instead of merging them.
  - [ ] A local index older than 7 days refreshes before serving a report.
  - [ ] Local counts are labelled as local.
- **Test plan:** offline link test; reconnect replacement test; age refresh with a clock; local only workspace test.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for local index behavior only.
- **Baseline:** [ ] no local index exists.
- **Arabic and RTL:** Local counts use the interface numerals, the label follows the interface language, and pending rows keep titles in their own direction.

### KNW-247 [ ] Indexing block, heading and alias targets

- **Parent / sub-features:** parent KNW-240. Children KNW-247.1 target kinds, KNW-247.2 alias rows, KNW-247.3 target resolution order.
- **What it does:** The index resolves five target kinds in a fixed order: page id, block id, heading id, alias and title, and it records which kind resolved each link so a later change can be explained.
- **Rules and edge cases:**
  1. The resolution order is page id, block id, heading id, alias, then exact title, and the index records the kind that matched in `resolved_kind`.
  2. An alias match records the alias used, so removing that alias later makes the link unresolved and the repair report names the alias.
  3. A title match is exact after normalization, and a partial match never resolves a link, because a partial match would silently point a link at the wrong page.
  4. A block id that exists on another page still resolves, because block ids are global, and the index records the page it found.
  5. Two pages with the same normalized title make a title link ambiguous: the index records it as ambiguous and the link shows an ambiguity state with both pages offered.
  6. The index stores the resolved page id and the resolved kind separately from the typed target, so a rename does not require re-parsing the body.
  7. A link typed with an explicit id never falls back to a title match, so an explicit target that is missing stays unresolved instead of silently retargeting.
- **Data:** `link_index.resolved_kind`, `link_index.typed_target`; no new table.
- **API and events:** none new.
- **UI:** an ambiguity state on a link with both pages offered, and a resolution kind in the link detail.
- **Repo placement:** `packages/core/src/index/resolve.ts` (new), tests `packages/core/tests/index-resolve.test.ts` (new).
- **Dependencies:** KNW-240, KNW-183, KNW-184, KNW-031.
- **Acceptance:**
  - [ ] Resolution follows the fixed five step order.
  - [ ] A partial title never resolves a link.
  - [ ] A duplicate normalized title produces an ambiguity state, not a guess.
  - [ ] An explicit id target never falls back to a title.
- **Test plan:** resolution order table test; alias removal test; duplicate title test; explicit id missing test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (link resolution behavior only); our fixed order.
- **Baseline:** [ ] links resolve only by note id today.
- **Arabic and RTL:** Title matching normalizes Arabic diacritics and tatweel, the ambiguity state shows both titles in their own direction, and the typed target keeps its original text.

### KNW-248 [ ] Index scheduling and priority

- **Parent / sub-features:** parent KNW-240. Children KNW-248.1 trigger sources, KNW-248.2 priority, KNW-248.3 throttling.
- **What it does:** Index work is scheduled so a person's own edits index first, background backfill waits, and a burst of edits is throttled instead of starving the app.
- **Rules and edge cases:**
  1. Priority order is: the page just saved, pages open in a tab, pages changed in the last hour, then everything else.
  2. A backfill pass runs in the worker with a lower priority and pauses while a build or a repair is running.
  3. A burst of more than 20 saves in 10 seconds is coalesced into one pass over the affected pages, not 20 passes.
  4. An index pass over more than 500 pages requires the workspace to be idle for 5 minutes, so a large backfill does not run during active editing.
  5. A scheduled pass records why it ran (save, backfill, rebuild, repair) so diagnostics can explain an unexpected CPU spike.
  6. A pass never runs two jobs for the same workspace at once, and a second trigger queues rather than duplicates.
  7. Throttling is visible: the diagnostics page shows queued passes and the reason a pass is waiting.
- **Data:** `index_jobs(id, workspace_id, kind, priority, state, queued_at, started_at, finished_at, reason)`. New migration, number assigned at implementation.
- **API and events:** none new; emits `index.job.queued`, `index.job.started`, `index.job.finished`.
- **UI:** a diagnostics queue list with reasons and states, and a note when a pass is waiting for idle.
- **Repo placement:** `packages/core/src/index/schedule.ts` (new), worker `apps/worker/src/index-schedule.ts` (new), tests `packages/core/tests/index-schedule.test.ts` (new).
- **Dependencies:** KNW-240, KNW-241, KNW-209.
- **Acceptance:**
  - [ ] A save indexes before any backfill work.
  - [ ] A burst of 21 saves is coalesced into one pass.
  - [ ] Two jobs for one workspace never run at once.
  - [ ] The diagnostics page shows queued passes and their reasons.
- **Test plan:** priority test with four queued kinds; burst coalescing test; single job per workspace test; idle wait test.
- **Sources:** our design; no vendor scheduler is adopted.
- **Baseline:** [ ] no worker job exists.
- **Arabic and RTL:** Queue states follow the interface language, times follow the interface calendar setting, and counts use the interface numerals.

### KNW-249 [ ] Index diagnostics page

- **Parent / sub-features:** parent KNW-240. Children KNW-249.1 contents, KNW-249.2 access, KNW-249.3 actions.
- **What it does:** A diagnostics page shows the index state in one place: rows, pages, average rows per page, lag, last build, last prune, failed pages, quarantined rows and queued jobs, with the three actions that fix the common problems.
- **Rules and edge cases:**
  1. The page shows nine values with the time each was measured, and it never shows a value without its timestamp.
  2. Failed pages are listed with the page title and the parse error, and each row offers open the page and re-index that page.
  3. Quarantined rows are listed with the reason and the quarantine date, and a row can be deleted or kept for the 30 day window.
  4. The three actions are re-index this page, rebuild the workspace, and prune orphaned rows, each with what it will do and an estimate.
  5. Access is owner or admin only, and a member sees a short note that diagnostics exist and who can open them, because the page names pages they may not read.
  6. The page never shows page bodies or link context text, only titles and counts.
  7. A value that is unavailable (for example lag while a rebuild runs) says so instead of showing zero.
- **Data:** none new; reads from `index_state`, `index_builds`, `index_jobs` and `link_index_quarantine`.
- **API and events:** `GET /api/index/diagnostics`; emits `index.diagnostics.viewed`.
- **UI:** nine values with timestamps, failed page rows, quarantine rows, and three actions with estimates.
- **Repo placement:** `apps/web/app/settings/index-diagnostics/page.tsx` (new), handler `apps/web/src/server/handlers/index/diagnostics/route.ts` (new), tests `apps/web/tests/index-diagnostics.test.ts` (new).
- **Dependencies:** KNW-240 to KNW-248, PGS-120.
- **Acceptance:**
  - [ ] Every value carries its timestamp.
  - [ ] A failed page offers re-index for that page alone.
  - [ ] A member cannot open the page and sees who can.
  - [ ] An unavailable value says so instead of showing zero.
- **Test plan:** content test for nine values; permission test; re-index one page test; unavailable value test.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for index surfaces only.
- **Baseline:** [ ] no diagnostics page exists.
- **Arabic and RTL:** Values use the interface numerals and units, timestamps follow the interface calendar setting, and page titles keep their own direction.

### KNW-250 [ ] Index diagnostics accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children KNW-250.1 values table, KNW-250.2 actions, KNW-250.3 direction.
- **What it does:** The diagnostics page and the progress surfaces it drives are readable and operable with a keyboard and a screen reader, and their numbers, dates and titles follow the direction and numeral rules.
- **Rules and edge cases:**
  1. The nine values are a definition list or a table with a caption, and each value has its label, its number and its timestamp in the same reading unit.
  2. A build or repair in progress is announced as busy, and completion is announced once with the page count.
  3. Each action is a button with the estimate in its description, and a destructive action (prune) is last in the order and requires confirmation.
  4. Failed page rows are a list with an open action and a re-index action per row, both reachable by keyboard.
  5. The quarantine list states its 30 day window in text, and a delete action is per row with an undo.
  6. Numbers use the interface numerals, sizes use the interface units, and a percentage keeps a Latin decimal separator.
  7. Page titles and error messages keep their own direction inside a page that follows the interface direction.
  8. At 200 percent zoom the values table reflows to one value per row and the actions stay visible.
- **Data:** none.
- **API and events:** none.
- **UI:** a captioned values table, announced busy and done states, action buttons with descriptions, and a reflow rule.
- **Repo placement:** `apps/web/app/settings/index-diagnostics/page.tsx` (new), tests `apps/web/tests/index-diagnostics-a11y.test.ts` (new).
- **Dependencies:** KNW-249, PGS-012.
- **Acceptance:**
  - [ ] The values are a captioned list or table with label, number and timestamp together.
  - [ ] Build and repair states are announced once.
  - [ ] Prune is last and requires confirmation.
  - [ ] At 200 percent zoom the table reflows to one value per row.
- **Test plan:** axe run; keyboard script for the three actions; screen reader announcement check; zoom check.
- **Sources:** our design; no vendor rule is adopted for these semantics.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; the page does not exist.
- **Arabic and RTL:** This entry is the direction contract for the file: interface numerals for every count, and own-direction titles and error text inside the page.
