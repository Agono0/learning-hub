# 50.19 Database handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/databases/**/route.ts` (the cells route is specced separately in `09-database-cells-handler.md`). None of these routes has an inventory entry in `26-local-sync-device-discovery/` (checked 215 to 232). The planned databases UX lives in its own cross-owner spec folder; these entries document the handlers as built and only reference the DBS ids their code headers cite. Nothing here was run; every rule was read in code.

Every databases route shares two helpers from `databases/route.ts`: `databaseScope` requires a valid ULID `workspaceId` query param (400 otherwise), and `databaseAction` maps core errors to 404 (not found or workspace unavailable), 409 (locked) and 400 (everything else, with the code in the body).

### DBH-101 Listing and creating databases in a workspace

- **Parent / sub-features:** DBH (database handlers). Children: DBH-102..111, DIE (import and export).
- **What it does:** `GET /api/databases` lists a workspace's stored databases; `POST /api/databases` creates one with a title.
- **Rules and edge cases:**
  1. The workspace comes only from the `workspaceId` query param, validated as a 26-character Crockford ULID (`entityId` in the route). Anything else is 400 `A valid workspaceId is required`.
  2. Create takes a strict body of only `{ title }`: trimmed, 1 to 4096 characters. No properties or rows at create time.
  3. Both actions answer through `databaseAction`, so a deleted or unavailable workspace reads as 404, a locked database as 409.
  4. The same file exports the shared zod pieces every sibling route reuses: `entityId`, `name`, `propertyConfig` (options up to 1000, percent/currency formats, ISO currency code), the `cell` union (string, finite number, boolean, string array, date range object or null) and the full `viewConfigInput` with per-layout blocks (table, list, timeline, chart, calendar).
- **Data:** reads and writes stored databases (see `docs/databases-persistence.md` for the storage layout).
- **API and events:** `GET` and `POST /api/databases?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/route.ts`; `listStoredDatabases`, `createStoredDatabase` in `packages/db`.
- **Dependencies:** all other DBH and DIE entries.
- **Acceptance:**
  - [ ] A missing workspaceId is 400, not a 500.
  - [ ] A title of spaces is 400.
- **Test plan:** handler tests for the scope guard and the title schema.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** titles pass through unchanged, Arabic included.

### DBH-102 Reading and renaming one database

- **Parent / sub-features:** DBH. Parent DBH-101.
- **What it does:** `GET /api/databases/[id]` returns one database's metadata and row count; `PATCH` renames it.
- **Rules and edge cases:**
  1. Rows are never served here: the response spreads the stored database with `rows: []` and adds `rowCount` (rows where `deletedAt` is null). The code comment is explicit: rows come only through the bounded query endpoints.
  2. PATCH takes a strict `{ title }` body and swaps only the title through `mutateStoredDatabase`; the response also zeroes `rows`.
  3. The id is a path param with no ULID check at this layer; an unknown id surfaces as the core not-found and maps to 404 through `databaseAction`.
- **Data:** reads and writes the stored database document.
- **API and events:** `GET` and `PATCH /api/databases/[id]?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/route.ts`; `getStoredDatabase`, `mutateStoredDatabase` in `packages/db`.
- **Dependencies:** DBH-108 (the bounded query for rows).
- **Acceptance:**
  - [ ] The response contains no row bodies, only `rowCount`.
  - [ ] Trashed rows are excluded from `rowCount`.
- **Test plan:** handler test asserting `rows: []` on a database with rows.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### DBH-103 Rows: a bounded window and row creation

- **Parent / sub-features:** DBH. Parent DBH-101.
- **What it does:** `GET /api/databases/[id]/rows` returns a paged window of rows; `POST` creates one row.
- **Rules and edge cases:**
  1. The window is `offset` (default 0) and `limit` (default 100, max 1000), with optional `viewId`, `search` (max 4096 chars) and `locale` (`en` or `ar`, default `en`). Numbers coerce from query strings; a bad window is 400 `Invalid query window`.
  2. Only the five known query keys are forwarded to the schema (`Object.fromEntries` over a fixed key list), so stray params are ignored rather than failing strict parsing.
  3. Create takes `{ title?, values?, markdown? }`: values is a record keyed by property ULID with the shared `cell` union, markdown up to 500000 characters seeds the row body. Answers 201 `{ row }`.
  4. Rows are soft deleted (`deletedAt`), so list responses come from `queryStoredDatabase`, which filters them.
- **Data:** reads and writes database rows.
- **API and events:** `GET` and `POST /api/databases/[id]/rows?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/rows/route.ts`; `queryStoredDatabase`, `createStoredDatabaseRow` in `packages/db`.
- **Dependencies:** DBH-104, DBH-105.
- **Acceptance:**
  - [ ] `limit=1001` is 400.
  - [ ] An unknown extra query param does not fail the request.
- **Test plan:** handler tests for the window bounds and the create payload.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** `locale=ar` is accepted end to end; cell text passes through unchanged.

### DBH-104 One row: cell edit, restore, trash

- **Parent / sub-features:** DBH. Parent DBH-103.
- **What it does:** `PATCH /api/databases/[id]/rows/[rowId]` sets one cell or restores a trashed row; `DELETE` trashes the row.
- **Rules and edge cases:**
  1. PATCH is a discriminated union: `action: 'cell'` with `propertyId` and a `cell` value, or `action: 'restore'` with nothing else.
  2. Restore is implemented as `deleteStoredDatabaseRow(..., false)` and DELETE as the same call with `true`: one repo function owns both directions of the soft-delete flag.
  3. There is no hard delete on this route; permanent removal is not exposed here.
  4. Both actions answer `{ row }` with the updated row.
- **Data:** writes rows.
- **API and events:** `PATCH` and `DELETE /api/databases/[id]/rows/[rowId]?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/rows/[rowId]/route.ts`; `updateStoredDatabaseCell`, `deleteStoredDatabaseRow` in `packages/db`.
- **Dependencies:** the cells route (specced in file 09) for richer cell writes.
- **Acceptance:**
  - [ ] A trashed row disappears from DBH-103 and returns on restore.
- **Test plan:** handler tests for both PATCH actions and the delete flag.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### DBH-105 Bulk changes, the trash view and undo

- **Parent / sub-features:** DBH. Parent DBH-103.
- **What it does:** `GET /api/databases/[id]/bulk` lists the trash; `POST` applies one bulk change to up to 100 rows, or undoes a previous bulk change by token.
- **Rules and edge cases:**
  1. A change is one of: `cell` (set, clear, add or remove a value on one property), `trash`, or `restore`. Row ids: 1 to 100 ULIDs.
  2. The optional `fingerprint` is a 64-hex snapshot hash; the repo compares it so a bulk change never lands on a database that changed since the user reviewed it.
  3. Undo is a separate body shape: `{ undoToken }` (a ULID), routed to `undoStoredBulk`. The two body shapes are a zod union, not optional fields.
  4. GET returns `{ rows }` from `listStoredDatabaseTrash`, the data behind the trash view.
- **Data:** writes rows; reads the trash.
- **API and events:** `GET` and `POST /api/databases/[id]/bulk?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/bulk/route.ts`; `bulkStoredRows`, `undoStoredBulk`, `listStoredDatabaseTrash` in `packages/db`.
- **Dependencies:** DBH-104.
- **Acceptance:**
  - [ ] A stale fingerprint rejects the change.
  - [ ] Undo restores the exact prior cell values, not only the row state.
- **Test plan:** handler tests for both body shapes; a repo test for fingerprint mismatch.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### DBH-106 Property changes: add, rename, configure, reorder, trash, restore

- **Parent / sub-features:** DBH. Parent DBH-101.
- **What it does:** `POST /api/databases/[id]/properties` applies one property-level change to the database schema.
- **Rules and edge cases:**
  1. Six actions in one discriminated union: `add` (name, one of the core `PROPERTY_TYPES`, optional config), `rename`, `configure` (full `propertyConfig`), `reorder` (up to 100 ids), `trash` and `restore`.
  2. Everything is strict: unknown keys fail with 400 rather than being dropped.
  3. The response is the whole updated database with `rows: []` (the same shape rule as DBH-102).
  4. Property ids are ULIDs; the core decides what a trashed property means for existing cells.
- **Data:** writes the database schema.
- **API and events:** `POST /api/databases/[id]/properties?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/properties/route.ts`; `changeStoredProperty` in `packages/db`; `PROPERTY_TYPES` in `packages/core/databases`.
- **Dependencies:** DBH-103 (rows reference property ids).
- **Acceptance:**
  - [ ] `configure` replaces the config, it does not merge.
- **Test plan:** handler tests over each action of the union.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** property names and option labels pass through unchanged, Arabic included.

### DBH-107 Views: add, update, duplicate, delete, default, convert

- **Parent / sub-features:** DBH. Parent DBH-101.
- **What it does:** `POST /api/databases/[id]/views` manages a database's saved views (table, board, calendar, timeline, chart, list).
- **Rules and edge cases:**
  1. Six actions: `add` (name, layout, optional groupBy), `update` (a full view object including `position` and a complete `viewConfigInput`), `duplicate`, `delete`, `default` and `convert` (change layout, optional new groupBy).
  2. `viewConfigInput` is version-pinned (`version: 1` literal): older or newer configs are 400, so a stale client cannot silently write a degraded view.
  3. The recursive filter grammar is bounded and checked by core before persistence (per the route comment); the route trusts core for filter validity.
  4. Table config caps: column widths 60 to 600 px, at most 2 pinned columns; list view shows at most 3 properties. These limits live in the shared schema in `databases/route.ts`.
- **Data:** writes the database's view list.
- **API and events:** `POST /api/databases/[id]/views?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/views/route.ts`; `changeStoredView` in `packages/db`; `ViewConfig`, `DatabaseView` types in `packages/core/databases`.
- **Dependencies:** DBH-108..111 (the query routes consume view configs).
- **Acceptance:**
  - [ ] A config without `version: 1` is 400.
  - [ ] `convert` keeps rows and properties untouched.
- **Test plan:** handler tests per action; a schema test for the version literal.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** view names pass through unchanged, Arabic included.

### DBH-108 The bounded query endpoint

- **Parent / sub-features:** DBH. Parent DBH-102.
- **What it does:** `POST /api/databases/[id]/query` runs one view's filter, sorts and search over the rows and returns a paged window. It is the only route that serves row lists against a view.
- **Rules and edge cases:**
  1. It is a read-only POST: the body carries the full draft `config`, so device-local filters never write shared persisted state (the route comment says this outright).
  2. `viewId` plus the complete `config` are both required; `offset` (min 0) and `limit` (1 to 1000, default 100) page the result; `search` and `locale` behave as in DBH-103.
  3. The repo call is `queryStoredDatabaseDraft`: the draft config is evaluated in memory, never saved.
- **Data:** reads rows.
- **API and events:** `POST /api/databases/[id]/query?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/query/route.ts`; `queryStoredDatabaseDraft` in `packages/db`.
- **Dependencies:** DBH-107 (saved configs the draft derives from).
- **Acceptance:**
  - [ ] Querying with a draft filter leaves the saved view byte-identical.
- **Test plan:** handler test with a draft filter; assert no persistence.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** `locale=ar` accepted.

### DBH-109 Calendar query

- **Parent / sub-features:** DBH. Parent DBH-108.
- **What it does:** `POST /api/databases/[id]/calendar` returns the rows of a calendar view inside a date window.
- **Rules and edge cases:**
  1. `from` and `until` are strict `YYYY-MM-DD` strings; `timeZone` is a required IANA name (1 to 100 chars) so day bucketing matches the user's wall clock, not the server's.
  2. `config` is optional: omitted means the saved view config, present means a device-local draft, same read-only POST rule as DBH-108.
  3. `search` and `locale` (`en`/`ar`) apply inside the window.
- **Data:** reads rows.
- **API and events:** `POST /api/databases/[id]/calendar?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/calendar/route.ts`; `queryStoredCalendar` in `packages/db`.
- **Dependencies:** DBH-107 (calendar view config: datePropertyId, mode).
- **Acceptance:**
  - [ ] A row on the `until` boundary day is included.
- **Test plan:** handler test for the window edges with a fixed timeZone.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** `locale=ar` accepted; month and agenda labels come from the locale-aware core.

### DBH-110 Timeline query

- **Parent / sub-features:** DBH. Parent DBH-108.
- **What it does:** `POST /api/databases/[id]/timeline` returns the rows of a timeline view inside a date window.
- **Rules and edge cases:**
  1. Same window contract as DBH-109: strict `YYYY-MM-DD` bounds, required `timeZone`, optional draft `config`, `search`, `locale`.
  2. Zoom and `showToday` live in the view config, not the request; the route only bounds the window.
- **Data:** reads rows.
- **API and events:** `POST /api/databases/[id]/timeline?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/timeline/route.ts`; `queryStoredTimeline` in `packages/db`.
- **Dependencies:** DBH-107 (timeline view config).
- **Acceptance:**
  - [ ] Rows outside the window never appear, whatever the zoom.
- **Test plan:** handler test mirroring DBH-109.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** `locale=ar` accepted.

### DBH-111 Chart query

- **Parent / sub-features:** DBH. Parent DBH-108.
- **What it does:** `POST /api/databases/[id]/chart` computes a chart view's aggregation (bar, line, donut or number) over the filtered rows.
- **Rules and edge cases:**
  1. No date window: the chart aggregates the whole filtered set; `timeZone` is still required because date granularity buckets by wall-clock day, week, month or year.
  2. Optional draft `config`, `search` and `locale` follow the same rules as the other query routes.
  3. Aggregation choices (`count`, `sum`, `average`, `min`, `max`) and the metric property live in the view config; the route validates shape only.
- **Data:** reads rows.
- **API and events:** `POST /api/databases/[id]/chart?workspaceId=`. No events.
- **UI:** through `apps/web/src/lib/databases-api.ts`.
- **Repo placement:** `apps/web/src/server/handlers/databases/[id]/chart/route.ts`; `queryStoredChart` in `packages/db`.
- **Dependencies:** DBH-107 (chart view config).
- **Acceptance:**
  - [ ] `sum` over a non-numeric property is handled by core, not a 500.
- **Test plan:** handler test per chart type.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** `locale=ar` accepted; number formatting follows the locale in core.
