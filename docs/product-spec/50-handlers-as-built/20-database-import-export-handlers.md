# 50.20 Database import and export handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/databases/import/route.ts` and `databases/[id]/{export,export-audit,import,import/mappings,import/markdown,import/rollback}/route.ts`. The route headers cite DBS-172, DBS-177, DBS-306, DBS-308, DBS-312 and DBS-314 from the planned databases spec (cross-owner); these entries document the handlers as built. No inventory entries exist in `26-local-sync-device-discovery/` for any of them (checked 215 to 232). Nothing here was run; every rule was read in code.

All routes here use the same `databaseScope` (workspaceId required) and `databaseAction` (404 / 409 / 400 mapping) described in `19-databases-handlers.md`.

### DIE-101 Exporting a database: CSV, Markdown or JSON

- **Parent / sub-features:** DIE (database import and export). Sibling of DBH in `19-databases-handlers.md`.
- **What it does:** `GET /api/databases/[id]/export` downloads the database (or a view or picked rows) as a file.
- **Rules and edge cases:**
  1. Options arrive as query params on a GET: `viewId` or up to 100 repeated `rowId` params, `format` (`csv`, `markdown` or `json`, required) and `locale` (`en`/`ar`, default `en`). Bad options answer 400 `Invalid export options`.
  2. `workspaceId` is deleted from the params before schema parsing and enforced separately by `databaseScope`; `rowId` params are collected with `getAll` before the rest is parsed.
  3. The response is the file body with a per-format content type, `content-disposition: attachment; filename="database-<id>.<ext>"`, `cache-control: no-store` and `x-content-type-options: nosniff`.
  4. Every export is recorded in the audit log (DIE-102); locked databases still export (per the export-audit header).
- **Data:** reads rows; writes the export audit record.
- **API and events:** `GET /api/databases/[id]/export?workspaceId=&format=&viewId=&rowId=&locale=`. No events.
- **UI:** `apps/web/src/lib/databases-api.ts` line 68 builds this URL.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/export/route.ts`; `exportStoredDatabase` in `packages/db`.
- **Dependencies:** DIE-102.
- **Acceptance:**
  - [ ] The download never caches (`no-store`).
  - [ ] Exporting a locked database succeeds and appears in the audit.
- **Test plan:** handler tests for each format's headers and the audit write.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** CSV and Markdown are UTF-8 (`charset=utf-8` on every type); `locale=ar` localizes formatted values.

### DIE-102 Export audit: who exported what and when

- **Parent / sub-features:** DIE. Sibling DIE-101.
- **What it does:** `GET /api/databases/[id]/export-audit` lists the database's export history: format, row count and time, newest first.
- **Rules and edge cases:**
  1. Read-only and unbounded at this layer: the route returns whatever `listExportAudit` returns; no pagination params are accepted.
  2. Implements DBS-177 rule 3 (per the file header): the audit exists so exports are accountable even though locked databases can still export.
  3. Entries appear for every DIE-101 export, including exports of a locked database.
- **Data:** reads the export audit records.
- **API and events:** `GET /api/databases/[id]/export-audit?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/export-audit/route.ts`; `listExportAudit` in `packages/db`.
- **Dependencies:** DIE-101.
- **Acceptance:**
  - [ ] One export produces exactly one audit row.
- **Test plan:** handler test after a scripted export.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### DIE-103 Importing a whole database from JSON or Trello

- **Parent / sub-features:** DIE. Sibling of DBH-101.
- **What it does:** `POST /api/databases/import` creates a NEW database from a Learning Hub JSON transfer file (DBS-172) or a Trello board export (DBS-308).
- **Rules and edge cases:**
  1. The body is `{ kind: 'json' | 'trello', source }` where `source` is the file text (2 to `MAX_TRANSFER_CHARS` characters). The body byte cap allows for JSON escaping on top: `MAX_TRANSFER_CHARS * 4 + 4096`.
  2. JSON goes through `parseDatabaseJson`; Trello through `parseTrelloBoard` with the block id generator injected. Both parse fully before anything is written.
  3. `importTransferDocument` writes the database, properties, views and every row in ONE transaction: the whole import exists or nothing does (the header is explicit).
  4. Answers 201. Appending to an existing database is a different route (DIE-104).
- **Data:** writes a new database with all its rows.
- **API and events:** `POST /api/databases/import?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/import/route.ts`; `importTransferDocument` in `packages/db`; `parseDatabaseJson`, `parseTrelloBoard`, `MAX_TRANSFER_CHARS` in `packages/core/databases`.
- **Dependencies:** DIE-107 (the run it creates can be undone).
- **Acceptance:**
  - [ ] A source that fails parsing leaves zero new rows.
  - [ ] A mid-import error rolls back the database shell too.
- **Test plan:** handler tests for both kinds plus a forced failure for atomicity.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** imported text passes through unchanged, Arabic included.

### DIE-104 Appending a CSV: preview first, commit with a fingerprint

- **Parent / sub-features:** DIE. Sibling DIE-103.
- **What it does:** `POST /api/databases/[id]/import` appends a delimited file to an existing database, with an explicit preview-then-commit protocol.
- **Rules and edge cases:**
  1. The body carries the `source` text (max 512 KB), an optional `delimiter` (comma, semicolon or tab), a `header` flag, the column `mapping` (1 to 100 property ids or nulls), a `locale` for numbers and date order (`decimal` and `dateOrder`), an optional `keyPropertyId` with `onDuplicate` (`skip` or `copy`), `createOptions` for new select options, and an optional 64-hex `fingerprint`.
  2. No fingerprint means preview only. Commit requires the fingerprint of the reviewed snapshot unchanged (the route comment is the contract), so the file the user approved is the file that lands.
  3. All validation errors come from the core planner inside `importStoredDatabase`; the handler only splits the fingerprint out of the body.
- **Data:** writes rows; writes an import run record for undo.
- **API and events:** `POST /api/databases/[id]/import?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/import/route.ts`; `importStoredDatabase` in `packages/db`.
- **Dependencies:** DIE-105 (mapping memory), DIE-107 (undo).
- **Acceptance:**
  - [ ] A commit with a stale fingerprint refuses.
  - [ ] `onDuplicate: 'skip'` never duplicates a keyed row.
- **Test plan:** handler tests for preview vs commit and the duplicate modes.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** `decimal: ','` supports Arabic-locale number files; cell text passes through unchanged.

### DIE-105 Import mapping memory

- **Parent / sub-features:** DIE. Sibling DIE-104.
- **What it does:** `GET /api/databases/[id]/import/mappings` lists remembered column mappings; `POST` asks what to do for a file's header, or forgets mappings.
- **Rules and edge cases:**
  1. Implements DBS-312 (per the file header). Two POST actions: `recall` with a `header` array (1 to 100 column names, each up to 512 chars), or `clear` with an optional `signature` (omit to forget all).
  2. `recall` answers one of none, applied (with the mapping) or stale (with the differences highlighted): a changed header never silently reuses an old mapping.
  3. `clear` answers `{ removed }`, the count or the mapping that was dropped.
- **Data:** reads and writes the mapping memory.
- **API and events:** `GET` and `POST /api/databases/[id]/import/mappings?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/import/mappings/route.ts`; `listDatabaseImportMappings`, `recallStoredMapping`, `clearDatabaseImportMappings` in `packages/db`.
- **Dependencies:** DIE-104.
- **Acceptance:**
  - [ ] A header with one renamed column recalls as stale, not applied.
- **Test plan:** handler tests for all three recall outcomes and both clear shapes.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** column names pass through unchanged, Arabic included.

### DIE-106 Markdown files become rows

- **Parent / sub-features:** DIE. Sibling DIE-104.
- **What it does:** `POST /api/databases/[id]/import/markdown` turns a multi-file Markdown pick (or a folder) into rows, with the same preview-then-commit protocol as CSV.
- **Rules and edge cases:**
  1. Implements DBS-306 (per the file header). The body is `{ files: [{ name, text }] }` (1 to `MARKDOWN_IMPORT_LIMITS.files + 100` files, names 1 to 512 chars) plus the optional 64-hex `fingerprint`.
  2. Per-file text allows 4x the core byte cap in the schema so an oversized file is REPORTED by the planner as an issue, not rejected with a 400 (the schema comment says so).
  3. Without a fingerprint it only previews: counts, issues, and the Frontmatter property that would be added. With the previewed fingerprint it commits in one transaction and returns `runId`, which DIE-107 can undo as one batch.
  4. The body byte cap is 6 MB for JSON escaping headroom.
- **Data:** writes rows; writes an import run record.
- **API and events:** `POST /api/databases/[id]/import/markdown?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/import/markdown/route.ts`; `importStoredMarkdown` in `packages/db`; `MARKDOWN_IMPORT_LIMITS` in `packages/core/databases`.
- **Dependencies:** DIE-107.
- **Acceptance:**
  - [ ] An oversized file appears in the preview issues, not as a 400.
  - [ ] The commit answers a `runId` that rollback accepts.
- **Test plan:** handler tests for preview vs commit and the oversized-file path.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** Markdown text passes through unchanged, Arabic included.

### DIE-107 Undo import: 7 days, edited rows block

- **Parent / sub-features:** DIE. Sibling DIE-104 and DIE-106.
- **What it does:** `GET /api/databases/[id]/import/rollback` lists import runs and whether undo is still offered; `POST` undoes one run.
- **Rules and edge cases:**
  1. Implements DBS-314 (per the file header). Undo is offered for 7 days and only when not already undone; the GET says which runs qualify.
  2. The POST checks the run belongs to THIS database (not only this workspace) before calling the repo, answering 404 `Import run not found` otherwise.
  3. When an imported row was edited after the import, the undo refuses with 409 and the edited row ids in three places (`detail.editedRowIds` for the HubApiError envelope, plus top-level `editedRowIds` and the message). Resending with `skipEdited: true` undoes the rest.
  4. A clean undo answers 200 with the rollback result.
- **Data:** reads import runs; deletes the run's rows.
- **API and events:** `GET` and `POST /api/databases/[id]/import/rollback?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/import/rollback/route.ts`; `listImportRuns`, `rollbackImportRun` in `packages/db`.
- **Dependencies:** DIE-103, DIE-104, DIE-106 (the runs they create).
- **Acceptance:**
  - [ ] A run id from another database in the same workspace is 404.
  - [ ] Day 8 runs are listed as no longer undoable.
- **Test plan:** handler tests for the ownership check, the 409 body and skipEdited.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
