# Database test-encoded contracts: devices, cognitive sync, wasm spike, migrations, XP

Grounded in `packages/db/tests/{sync-devices,sync-cognitive,sqlite-wasm-driver,sp-tasks-migration,xp-award}.test.ts` (headers and bodies read this session).

### DISC-464 Sync device registry contract

- **What it does:** tests/sync-devices.test.ts pins the sync device registry: devices register, touch, and list through src/sync.ts, and survive real cloud-sync round trips.
- **Repo placement:** `packages/db/tests/sync-devices.test.ts`.
- **Rules:**
  - The registry API is `upsertSyncDevice`, `touchSyncDevice`, and `listSyncDevices`; the test exercises all three against real in-memory databases.
  - Devices persist alongside sync configuration (`saveSyncConfig` / `getSyncConfig`), and config is device-local (DISC-449 guarantee 4).
  - The test drives `executeCloudSync` with a stubbed `FetchLike`, so registry behavior is verified through the production cloud-sync path, not a mock of it.
  - Touching updates the device's last-seen marker without disturbing its identity fields.
  - Each simulated device builds its own database through the real DDL and migration path.
- **Acceptance:**
  - [ ] Upserting the same device twice leaves one registry row.
  - [ ] A cloud-sync round trip updates last-seen and nothing else about the device.
  - [ ] Listing reflects all registered devices without duplicates.
- **Baseline:** [x] Implemented: `packages/db/tests/sync-devices.test.ts` shipped.
- **Dependencies:** DISC-449, DISC-452.
- **Notes:** The registry is how the UI answers "which devices sync this library" without any server.

### DISC-465 Cognitive tables sync contract

- **What it does:** tests/sync-cognitive.test.ts proves the cognitive-expansion tables (including circadian audio sessions and telemetry) merge across devices under the smart-merge rules.
- **Repo placement:** `packages/db/tests/sync-cognitive.test.ts`.
- **Rules:**
  - Devices exchange only through `backupAll` plus `mergeBackup`; the test simulates two real databases.
  - Append-only cognitive tables (cognitive_telemetry_events, circadian_audio_sessions, and family) union-merge with zero overwrites, per DISC-449's named list.
  - Generated artifacts (for example core's `generateTmrEarcon` output referenced by sessions) survive merge with their references intact.
  - Concurrent events recorded offline on both devices appear once each after merge, never duplicated and never dropped.
  - The test uses drizzle over the real schema, so column drift between the test and production is impossible.
- **Acceptance:**
  - [ ] Both devices' offline circadian sessions appear exactly once after merge.
  - [ ] Telemetry events union without overwrite.
  - [ ] Earcon references resolve after merge.
- **Baseline:** [x] Implemented: `packages/db/tests/sync-cognitive.test.ts` shipped.
- **Dependencies:** DISC-449, DISC-414, DISC-416.
- **Notes:** Cognitive tables joined the append-only family when they were added; this test is their merge-behavior admission ticket.

### DISC-466 sqlite-wasm driver spike contract

- **What it does:** tests/sqlite-wasm-driver.test.ts is the de-risk spike that proved the repo's drizzle code runs unchanged on the sqlite-wasm shim, the proof behind the whole Tauri webview architecture.
- **Repo placement:** `packages/db/tests/sqlite-wasm-driver.test.ts` (517 lines).
- **Rules:**
  - Six proofs: (a) raw CRUD parity between the shim and better-sqlite3 on temp files; (b) drizzle insert/select/update/delete over the shim against the repo schema; (c) transaction semantics (commit, rollback-on-throw, nested savepoint); (d) the key proof, `executeReview()` end-to-end on the wasm drizzle instance; (e) backup-style raw reads; (f) a 1,000-row insert perf sanity under 2 seconds.
  - The spike modified no existing packages/db source file: it only added the driver shims and this test, so the proof came with zero risk to the shipping path.
  - Parity is behavioral, not rhetorical: the same statements run against both drivers and compare results.
  - The perf leg exists because a 100x slowdown would be a correctness issue for the webview, even with passing semantics.
- **Acceptance:**
  - [ ] All six legs pass in CI.
  - [ ] `executeReview` on the wasm driver produces the same scheduling outcome as on better-sqlite3.
  - [ ] The perf leg fails if the 1,000-row insert exceeds its budget.
- **Baseline:** [x] Implemented: `packages/db/tests/sqlite-wasm-driver.test.ts` shipped.
- **Dependencies:** DISC-455, DISC-374; PLAT-1000.
- **Notes:** This spike is why "the webview runs the same backend" is a tested fact rather than an architecture hope.

### DISC-467 Migration idempotency contract

- **What it does:** tests/sp-tasks-migration.test.ts pins the migration contract through the 031 sp-tasks migration: creation with the full column set, idempotency, and no-op behavior against a schema.ts-built database.
- **Repo placement:** `packages/db/tests/sp-tasks-migration.test.ts`.
- **Rules:**
  - The migration creates its tables with the full SP batch-A column set; the test reads the live column list and compares.
  - Idempotency is required in two forms: a double `up` on the same database, and a re-run through the migration runner, both no-ops.
  - A fresh database built from schema.ts already has the tables; the migration must no-op there too (schema.ts and migrations must agree).
  - The test is a direct-migration test with no registry dependency: it imports the migration module and the runner directly, so it tests the migration itself, not registration order.
  - Column assertions read `pragma_table_info` through the raw handle, so renames fail loudly.
- **Acceptance:**
  - [ ] Running the migration twice changes nothing the second time.
  - [ ] Running it on a schema.ts-built database changes nothing.
  - [ ] Every batch-A column exists with the expected type after `up`.
- **Baseline:** [x] Implemented: `packages/db/tests/sp-tasks-migration.test.ts` shipped.
- **Dependencies:** DISC-372, DISC-374.
- **Notes:** Schema.ts-plus-migrations agreement is the invariant that lets fresh installs and upgraded installs converge.

### DISC-468 Canonical XP award contract

- **What it does:** tests/xp-award.test.ts pins the one canonical XP path (the repo's rule 7): `awardXp` in repos/xp.ts, its canonical amounts, and its insert-only surface.
- **Repo placement:** `packages/db/tests/xp-award.test.ts`.
- **Rules:**
  - Canonical amounts derive from core's `XP_REWARDS`, the golden behavior; the test pins the mapping so a drift between core constants and awarded amounts fails.
  - Dynamic sources require an explicit amount at the call site; there is no silent default for amounts outside the canonical table.
  - The XP surface is insert-only (the repo's rule 8): xp_events never updates or deletes; corrections are new events.
  - `XP_SOURCES` enumerates the legal sources; awarding under an unknown source fails.
  - Awards compose with `withTransaction` when they ride alongside other writes, so an event never lands without its cause.
- **Acceptance:**
  - [ ] Every canonical source awards exactly core's configured amount.
  - [ ] A dynamic-source award without an explicit amount is rejected.
  - [ ] No code path mutates an existing xp_events row (guard-covered, DISC-462).
- **Baseline:** [x] Implemented: `packages/db/tests/xp-award.test.ts` shipped.
- **Dependencies:** DISC-379, DISC-462, DISC-370.
- **Notes:** Pinning amounts against core's constants keeps the economy honest: the test, not memory, defines what a review is worth.
