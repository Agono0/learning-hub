# Platform persistence: db core B (runtime DDL, seed, starter catalog, channel sync helper, schema)

**Status:** reachable - `packages/db/src/schema-ddl.ts` exists and the import graph reaches it; `packages/db/tests/schema-ddl-partial-index.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{schema-ddl,seed,starter-catalog,share-channel-sync,schema}.ts` (read this session).

### PLAT-1336 Runtime schema DDL contract

- **What it does:** schema-ddl.ts (175 lines) generates CREATE TABLE and CREATE INDEX statements from schema.ts at runtime so both drivers create any missing table on open without drizzle-kit push.
- **Repo placement:** `packages/db/src/schema-ddl.ts` using drizzle getTableConfig, the same source drizzle-kit uses, so the DDL cannot drift from schema.ts.
- **Rules:**
  - Everything is IF NOT EXISTS: a no-op on an up-to-date database.
  - Tables and indexes apply separately: tables, then migrations (which add missing columns), then indexes, because a new index may reference a column only a migration adds to an existing table.
  - Parity with drizzle-kit push is pinned: integer and boolean columns map to integer, real to real, blob to blob, everything else to text; boolean defaults render as true and false literals (SQLite 3.23 or newer); JSON-mode text defaults render as their JSON string (for example [] and {}); inline references surface foreign keys with their onDelete and onUpdate actions.
  - The generator needs only exec(), the surface both drivers share.
- **Acceptance:**
  - [ ] Running the DDL twice leaves the schema unchanged.
  - [ ] A new index on a migration-added column applies after the migration, not before.
- **Baseline:** [x] Implemented: `packages/db/src/schema-ddl.ts` shipped.
- **Dependencies:** DISC-836, DISC-467, PLAT-1333.
- **Notes:** This is why native webviews, where a Node CLI cannot run, still get new tables after an update.

### PLAT-1337 Curated seed contract

- **What it does:** seed.ts (824 lines) seeds curated quotes, achievements, mnemonic tables, distraction defaults, and settings, idempotently (run with npm run db:seed).
- **Repo placement:** `packages/db/src/seed.ts` over quotes, achievements, mnemonicTables, distractionApps, and userSettings with core ACHIEVEMENTS and DEFAULT_MNEMONICS.
- **Rules:**
  - Idempotent: missing curated rows are added and existing rows are never touched, so a user's favorites and added quotes survive re-seeding.
  - Quote policy: famous, widely documented quotes only; where attribution is popular but loose, the context field says commonly attributed, so the app never presents a loose attribution as documented.
  - Quote tuples carry text, author, context, and tags drawn from discipline, learning, persistence, focus, mastery, and curiosity.
  - Seeded quotes and learning-science citations are data, recorded as content; they carry no instructions to the app.
- **Acceptance:**
  - [ ] Seeding twice adds no rows the second time.
  - [ ] A favorited seeded quote stays favorited after re-seed.
- **Baseline:** [x] Implemented: `packages/db/src/seed.ts` shipped.
- **Dependencies:** PLAT-1338, DISC-821.
- **Notes:** Loose-attribution labeling is a content-honesty rule enforced in data, not in UI.

### PLAT-1338 Runtime-neutral starter catalog contract

- **What it does:** starter-catalog.ts (1397 lines) is the curated seed and in-app starter course library that works identically in Node and inside the Tauri Windows and Android worker (sqlite-wasm on OPFS).
- **Repo placement:** `packages/db/src/starter-catalog.ts` composing importCurriculum with core validateLhcf and ACHIEVEMENTS.
- **Rules:**
  - Mobile and desktop learners get the 100-plus learning-science quotes, Major and PAO mnemonic tables, distraction defaults, achievements, and 3 complete LHCF starter courses with zero CLI required.
  - Courses are validated through validateLhcf before import and imported through importCurriculum, so they re-import by slug (DISC-803) without losing progress.
  - Writes run in withTransaction; existing user rows are never overwritten.
  - The same catalog serves db:seed, web API routes, CLI, and MCP.
- **Acceptance:**
  - [ ] A starter course failing validateLhcf is rejected before any write.
  - [ ] Installing the catalog twice creates no duplicate courses.
- **Baseline:** [x] Implemented: `packages/db/src/starter-catalog.ts` shipped.
- **Dependencies:** DISC-803, PLAT-1279, DISC-449.
- **Notes:** Runtime neutrality is the point: the same module is the zero-CLI path on phones and the scripted path on servers.

### PLAT-1339 Channel sync host helper contract

- **What it does:** share-channel-sync.ts (154 lines) runs one channel sync over HTTP, shared by the headless server routes, the MCP tools, and the CLI so all three behave identically.
- **Repo placement:** `packages/db/src/share-channel-sync.ts` composing core HttpChannelTransport, InMemoryChannelTransport, and SyncCoordinator with the DbChannelSyncStore (PLAT-1327).
- **Rules:**
  - Flow: fetch the manifest from the channel's recorded host, refresh the dashboard view fields, then run the learner-state-preserving merge through the core SyncCoordinator.
  - Fetch is injected so runtimes without a global fetch supply their own.
  - Transport defaults to https only with no loopback; the single opt-in is allowHttpLoopback for local development and tests, and a caller must derive it from an explicit local setting, never from request input.
  - Every failure appends a failed SyncRecord with the subscription's current version as both fromVersion and toVersion plus an error code and message, so failures are history, not silence.
- **Acceptance:**
  - [ ] A loopback host is refused by default.
  - [ ] A failed sync appends exactly one failed record and changes no version.
- **Baseline:** [x] Implemented: `packages/db/src/share-channel-sync.ts` shipped.
- **Dependencies:** PLAT-1327, PLAT-1030, PLAT-1324.
- **Notes:** Loopback derived from request input would turn sync into a request-forgery path, which is why the opt-in is caller-side only.

### PLAT-1340 Complete SQLite schema contract

- **What it does:** schema.ts (2741 lines) is the complete Drizzle schema for the learning database.
- **Repo placement:** `packages/db/src/schema.ts` (sqliteTable declarations with typed JSON columns over core types such as CardContent, DebateTurn, QuestItem, SpatialLocus, and XPSource).
- **Rules:**
  - Dates are ISO-8601 strings; JSON payloads use text columns in json mode.
  - Append-only event tables are never mutated; statistics derive through SQL views (v_true_retention, v_daily_reviews, v_xp_daily).
  - The schema is the single source for runtime DDL (PLAT-1336), so adding a table here is how a table ships.
  - Typed JSON columns import their shapes from core, so the stored shape and the engine shape cannot diverge.
- **Acceptance:**
  - [ ] Every table the repos import exists in schema.ts.
  - [ ] Runtime DDL regenerated from it matches an existing database.
- **Baseline:** [x] Implemented: `packages/db/src/schema.ts` shipped.
- **Dependencies:** PLAT-1336, PLAT-1265, DISC-449.
- **Notes:** New columns on existing tables still need a migration (new migration, number assigned at implementation); DDL covers only missing tables and indexes.
