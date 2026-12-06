# 03.36 Database history and undo details (full template entries)

Header: repo checked at commit 48995ae. Template: `../00-entry-template.md`. Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (recovery and conflict concepts, ideas), `../research/notion-inventory-01-databases.md` (history concepts, ideas).

These entries expand DBS-072 (database history and undo, short entry, P2). The 12-history-sync lane owns sync, offline and backup infrastructure (coordinate for transport and storage); this file owns the database-facing change log, undo semantics and panel. DBS-072's scope is pinned here: a per-row change log and bulk-operation undo, explicitly not a full snapshot system.

### DBS-444 Row change log model

- **Parent / sub-features:** DBS-072, DBS-072.1. Children: DBS-445.
- **What it does:** every property value change on a row is recorded: who, when, which property, old and new values.
- **Rules and edge cases:**
  1. One log record per changed property per committed edit (proposal; a five-property paste writes five records sharing a batch id).
  2. Record shape: `{ rowId, propertyId, actor, at, oldValue, newValue, batchId, source }` where `source` is one of manual, paste, import, automation, api, sync (proposal; the source field powers honest attribution).
  3. Values store in the property's serialized form (the DBS-176 serializer, reused); display formatting happens at read time (proposal).
  4. Computed properties (formula, rollup) never log (proposal; they derive, logging them would multiply noise; their inputs log).
  5. Row creation and deletion log as synthetic records with a null old or new side (proposal; the log tells the whole row story).
- **Data:** the log table (new migration, number assigned at implementation); retention per DBS-448.
- **API and events:** change logged events feed watchers (DBS-386 family) and the panel.
- **UI:** none directly; the panel (DBS-450) reads it.
- **Repo placement:** `packages/db/src/repos/rowChangeLogRepo.ts` (new), writer hooks in the row repo (new), tests (new).
- **Dependencies:** DBS-001, DBS-072, DBS-176, DBS-386.
- **Acceptance:**
  - [ ] Per-property record test with shared batch id.
  - [ ] Source attribution test across manual, import and automation writes.
  - [ ] No computed-property logging test.
- **Test plan:** unit; fixtures.
- **Sources:** change log per DBS-072 acceptance (verified from the lane file); record shape proposal.
- **Baseline:** [ ] no row change log: no table records property changes with old and new values.
- **Arabic and RTL:** none (data layer).

### DBS-445 What does not get logged

- **Parent / sub-features:** DBS-444. Children: none.
- **What it does:** explicit exclusions keep the log useful and affordable.
- **Rules and edge cases:**
  1. View configuration never logs here (proposal; views are per-user furniture, not row history; view undo is DBS-421's family).
  2. Reorders that change no values log nothing (proposal; order churn would drown the log).
  3. Failed or rejected writes (validation errors, permission denials) never log (proposal; the log records what happened, not what was attempted; denials surface in audit if the workspace has one, 12 lane coordinate).
  4. System maintenance writes (migrations, backfills) log with `source: system` and are hidden from the panel by default (proposal; visible behind a filter for debugging).
  5. Undo itself logs: an undo writes new records (the reverse values), never deletes the originals (proposal; the log is append-only, which is what makes it trustworthy).
- **Data:** none.
- **API and events:** none.
- **UI:** the system-source filter in the panel.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-421, DBS-444, 12 lane.
- **Acceptance:**
  - [ ] Append-only test (undo adds, never deletes).
  - [ ] No-log cases test (views, reorders, rejections).
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] nothing is excluded from a change log because no change log exists.
- **Arabic and RTL:** filter labels localize.

### DBS-446 Database undo model

- **Parent / sub-features:** DBS-072. Children: DBS-412 (bulk undo, pinned), DBS-433 (property undo, pinned), DBS-382 (conversion undo, pinned).
- **What it does:** one coherent undo story across every database operation class.
- **Rules and edge cases:**
  1. Undo is per database, per user: each user undoes their own operations, most recent first (proposal; cross-user undo is a conflict generator, refused).
  2. The stack holds the last 50 undoable operations per user per database (proposal; DBS-072's "last 50 bulk operations" acceptance generalized).
  3. Undo availability expires after 7 days (DBS-072 acceptance, pinned); expired entries drop silently with the stack count reflecting reality (proposal).
  4. An operation undone then superseded by another user's change reports the conflict honestly: "undid what you did; [user]'s later change to [field] stays" (proposal; undo writes new values per DBS-445 rule 5, it never rewinds others).
  5. The undo stack survives reload but not logout across devices (proposal; server-held per user, per the 12 lane's sync capabilities, coordinate).
- **Data:** the undo stack (new migration, number assigned at implementation).
- **API and events:** undo performed, undo failed events.
- **UI:** the toast and shortcut per DBS-209's family.
- **Repo placement:** core undo manager (new), tests (new).
- **Dependencies:** DBS-072, DBS-209, DBS-382, DBS-412, DBS-433, DBS-445, 12 lane.
- **Acceptance:**
  - [ ] Stack depth and expiry test.
  - [ ] Cross-user conflict message test.
  - [ ] Per-user isolation test.
- **Test plan:** unit; integration.
- **Sources:** undo scope per DBS-072 acceptance (verified from the lane file); rules proposal.
- **Baseline:** [~] the only undo is the bulk session token (`undoToken` in `packages/db/src/repos/database-bulk.ts`, dropped on restart) and the 30-day property conversion undo (`undoConversion` in `packages/core/src/databases/convert.ts`).
- **Arabic and RTL:** messages localize.

### DBS-447 Undo coverage matrix

- **Parent / sub-features:** DBS-446. Children: none.
- **What it does:** which operations are undoable, which are not, and why.
- **Rules and edge cases:**
  1. Undoable: cell edits, row add, row delete (restores values and relations), bulk operations (DBS-412), property add and delete (DBS-433), property type change (restores pre-conversion values where captured, DBS-427 family), schema edits, conversion operations (DBS-382), paste operations (proposal; the matrix names each with its restore semantics).
  2. Not undoable: automation executions (their writes are individually undoable, the run is not, DBS-247's family), import runs (their rows delete as a batch instead, DBS-175's family), permanent trash emptying (proposal; each refusal states its reason at the UI).
  3. Partially undoable: relation changes spanning two databases undo on the initiating side and repair the mirror per DBS-261's rules (pinned there).
  4. The matrix ships as a documented table in code with a conformance test: every mutation endpoint declares its undo class (proposal; new endpoints fail CI without the declaration).
  5. The undo shortcut and menu item disable with a reason tooltip when the top operation is not undoable (proposal; never a silent no-op).
- **Data:** the matrix (code table).
- **API and events:** none.
- **UI:** the disabled-state tooltip.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-175, DBS-247, DBS-261, DBS-382, DBS-412, DBS-427, DBS-433, DBS-446.
- **Acceptance:**
  - [ ] Conformance test over all mutation endpoints.
  - [ ] Refusal-reason test.
- **Test plan:** unit; conformance.
- **Sources:** proposal.
- **Baseline:** [ ] no undo coverage matrix: there is no general undo.
- **Arabic and RTL:** tooltips localize.

### DBS-448 History retention and limits

- **Parent / sub-features:** DBS-444. Children: DBS-446.
- **What it does:** how much history is kept.
- **Rules and edge cases:**
  1. Row change log retains 90 days per row by default (proposal; pinned budget, workspace-configurable downward only, 13 lane coordinate).
  2. Per-row records cap at 1,000; the oldest drop (proposal; a hot cell edited by an automation every minute must not grow unbounded).
  3. Dropped history is stated honestly in the panel ("history older than 90 days is not kept") (proposal; no implied infinite memory).
  4. Deleting a database keeps its logs in trash for the trash window, then purges (proposal; purge is the only deletion the log ever sees, besides retention).
  5. Storage reporting: history size counts in the database's size indicator (DBS-391's family, proposal; users see what history costs).
- **Data:** the retention setting (13 lane).
- **API and events:** none.
- **UI:** the retention note.
- **Repo placement:** db retention job (new), tests (new).
- **Dependencies:** DBS-072, DBS-391, DBS-444, DBS-446, 13 lane.
- **Acceptance:**
  - [ ] Retention sweep test.
  - [ ] Per-row cap test.
  - [ ] Trash-window log survival test.
- **Test plan:** unit; job tests.
- **Sources:** proposal within DBS-072's scope (no snapshot system, pinned from the lane file).
- **Baseline:** [ ] no history retention or limits: no history is stored.
- **Arabic and RTL:** the note localizes.

### DBS-449 History panel UI

- **Parent / sub-features:** DBS-072.3. Children: DBS-444, DBS-450.
- **What it does:** the panel where users read row history.
- **Rules and edge cases:**
  1. Entry point: the row page's history action (DBS-340's family menu) and a database-level history view filtered by row (proposal).
  2. Entries render grouped by batch: "edited 3 properties" expanding to the per-property old-to-new diffs (proposal; batch grouping matches DBS-444 rule 1).
  3. Values render formatted per the property type (DBS-182 family) with old struck through, new normal (proposal).
  4. Filters: by actor, by property, by source (the DBS-445 rule 4 system filter) (proposal; pinned filter set, no free-text search in v1).
  5. The panel virtualizes long histories and paginates at the retention boundary with the DBS-448 rule 3 note (proposal).
- **Data:** none.
- **API and events:** history query endpoint (paginated).
- **UI:** the panel, group headers, diffs, filters.
- **Repo placement:** web `apps/web/src/components/database/HistoryPanel.tsx` (new), tests (new).
- **Dependencies:** DBS-072, DBS-182, DBS-340, DBS-444, DBS-445, DBS-448.
- **Acceptance:**
  - [ ] Batch grouping test.
  - [ ] Filter test.
  - [ ] Retention-note test.
- **Test plan:** UI tests.
- **Sources:** panel per DBS-072.3 (verified from the lane file); rules proposal.
- **Baseline:** [ ] no history panel: `apps/web/src/components/databases` has none.
- **Arabic and RTL:** the panel mirrors; diffs render RTL values correctly.

### DBS-450 Restore from history

- **Parent / sub-features:** DBS-449. Children: DBS-446.
- **What it does:** restoring a property's old value from the panel.
- **Rules and edge cases:**
  1. Each history entry offers "restore this value" (proposal; single-property restore, never whole-row rewind: DBS-072's no-snapshot scope, pinned).
  2. Restore is a new edit: it writes a new log record (`source: manual`) and is itself undoable (proposal; restore is not time travel, it is a convenient edit).
  3. Restoring into a since-changed property asks first: "current value is [x], replace with [old]?" (proposal; the DBS-446 rule 4 honesty).
  4. Restoring a value that now fails validation (the property type changed since) is refused with the validation error (proposal; history can hold values the present schema rejects).
  5. Restore requires edit permission on the row; read-only users read history without restore affordances (DBS-343 family, proposal).
- **Data:** none.
- **API and events:** standard row edit events.
- **UI:** the restore action and confirm.
- **Repo placement:** web (new), core restore path (new), tests (new).
- **Dependencies:** DBS-072, DBS-182, DBS-343, DBS-444, DBS-446, DBS-449.
- **Acceptance:**
  - [ ] Restore-as-new-edit test.
  - [ ] Conflict confirm test.
  - [ ] Validation refusal test.
- **Test plan:** unit; UI.
- **Sources:** proposal within DBS-072 scope.
- **Baseline:** [ ] no restore from history: no history is stored.
- **Arabic and RTL:** confirms localize.

### DBS-451 History and permissions

- **Parent / sub-features:** DBS-253 (permission families). Children: DBS-449.
- **What it does:** who can read whose history.
- **Rules and edge cases:**
  1. Reading a row's history requires read permission on the row (proposal; history leaks values, so it follows the data).
  2. Actor names show to anyone who can read the history (proposal; attribution is the point of a change log; workspaces needing anonymity are out of scope for v1, documented).
  3. A locked database keeps logging (DBS-256's family governs edits, proposal; the log records system and automation writes during the lock).
  4. Filtered views do not filter history: the panel shows the row's full history regardless of the current view's filters (proposal; history is about the row, not the view).
  5. Export of history is the workspace audit's job (12 lane coordinate), not the panel's; the panel has no export button in v1 (proposal; documented).
- **Data:** none.
- **API and events:** none.
- **UI:** permission-gated affordances.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-253, DBS-256, DBS-343, DBS-444, DBS-449, 12 lane.
- **Acceptance:**
  - [ ] Read-permission gating test.
  - [ ] Locked-database logging test.
  - [ ] View-independence test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no history permissions: no history is stored.
- **Arabic and RTL:** none.

### DBS-452 History under sync and offline

- **Parent / sub-features:** DBS-444. Children: 12 lane (transport owner).
- **What it does:** how the log behaves when edits arrive from offline clients and sync merges.
- **Rules and edge cases:**
  1. Offline edits log at merge time with the edit's original timestamp preserved in the record and the merge time recorded beside it (proposal; both times matter: when the user acted, when the system learned).
  2. Sync-merged writes carry `source: sync` (proposal; the DBS-444 source taxonomy).
  3. Conflict resolutions log the winning value as the new value with a conflict marker linking the losing value (proposal; the log tells the conflict story, per the gap2a research's conflict concepts, ideas only).
  4. Clock skew: records order by server sequence, not client timestamps (proposal; timestamps display, sequence orders).
  5. The undo stack applies to merged state only: you cannot undo an offline edit that has not synced yet from another device (proposal; the 12 lane owns pending-edit semantics, coordinate).
- **Data:** merge metadata on records.
- **API and events:** sync events (12 lane).
- **UI:** conflict markers in the panel.
- **Repo placement:** core merge hooks (new), tests (new); transport untouched (12 lane).
- **Dependencies:** DBS-444, DBS-446, DBS-449, 12 lane.
- **Acceptance:**
  - [ ] Dual-timestamp test.
  - [ ] Conflict-marker test.
  - [ ] Sequence-ordering test.
- **Test plan:** unit; integration with sync fixtures.
- **Sources:** conflict concepts per `gap2a-notion-airtable-recovery-conflict-offline.md` (verified file, ideas only); rules proposal.
- **Baseline:** [ ] no history under sync or offline: no history is stored.
- **Arabic and RTL:** none.

### DBS-453 History performance and storage budget

- **Parent / sub-features:** DBS-276 (budget family). Children: DBS-448.
- **What it does:** logging never makes editing slow.
- **Rules and edge cases:**
  1. Log writes batch with the edit transaction: an edit and its records commit together (proposal; no separate round trip, no orphan edits without logs).
  2. Logging adds under 5 ms p95 to a single-cell edit on the reference machine (proposal; CI-measured per BLK-115's philosophy).
  3. Bulk operations log asynchronously after the operation commits (proposal; a 10,000-row paste must not wait on 10,000 log inserts; the log catches up within seconds, and the panel shows "logging in progress" when reading mid-catch-up, proposal).
  4. The panel's first page loads under 500 ms p95 on a 1,000-record row history (proposal).
  5. Storage: 100,000 row-records per database stay under 50 MB serialized (proposal; monitored per DBS-448 rule 5's size reporting).
- **Data:** none.
- **API and events:** none.
- **UI:** the logging-in-progress note.
- **Repo placement:** db (new), performance tests (new).
- **Dependencies:** BLK-115, DBS-276, DBS-444, DBS-448, DBS-449.
- **Acceptance:**
  - [ ] Edit-latency budget test.
  - [ ] Async bulk logging test.
  - [ ] Panel latency test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] no history performance or storage budget: no history is stored.
- **Arabic and RTL:** none.
