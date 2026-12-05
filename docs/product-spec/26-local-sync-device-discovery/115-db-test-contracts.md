# Database test-encoded contracts: identity isolation, dual driver, device-local, bounds, integrity

Grounded in `packages/db/tests/{identity-isolation,dual-driver,backup-device-local,league-remote-sync-bounds,integrity-hardening}.test.ts` (headers and bodies read this session). These entries document contracts the test suite enforces; the tests are the executable spec.

### DISC-454 Identity isolation test contract

- **What it does:** tests/identity-isolation.test.ts proves that backup, merge, and cloud sync never carry one device's identity or secrets onto another device.
- **Repo placement:** `packages/db/tests/identity-isolation.test.ts`.
- **Rules:**
  - Tests use synthetic markers only (`SYNTHETIC-PRIV-MARKER-A/B`); no real key material is generated or read in the suite.
  - Each simulated device builds its own in-memory database (schema tables, migrations, indexes), then exchanges state through `backupAll`, `mergeBackup`, and `executeCloudSync` with a stubbed `FetchLike`.
  - The invariant under test: after any exchange, a device's `online_identity` and sync secrets remain exactly its own; marker A never appears on device B.
  - The test composes the real production paths (backup, merge, cloud-sync), not mocks of them, so the guarantee covers the actual code that ships.
  - Device-locality is tested at the exchange boundary, not just by table omission: a payload crafted to include identity rows must still fail to overwrite.
- **Acceptance:**
  - [ ] A full backup/merge cycle between two device databases leaves both identities untouched.
  - [ ] A cloud-sync round trip preserves the pulling device's identity.
  - [ ] No test in the suite reads or writes real key material.
- **Baseline:** [x] Implemented: `packages/db/tests/identity-isolation.test.ts` shipped and passing in CI.
- **Dependencies:** DISC-449, DISC-450, DISC-451, DISC-452.
- **Notes:** This test is the executable form of guarantee 4 in DISC-449; changing it to use real keys would be a security regression.

### DISC-455 Dual-driver parity contract

- **What it does:** tests/dual-driver.test.ts proves the same packages/db source runs correctly on better-sqlite3 (Node) and the sqlite-wasm shim, through the driver-agnostic entry points.
- **Repo placement:** `packages/db/tests/dual-driver.test.ts`.
- **Rules:**
  - Five legs: (a) `initDb({driver:'better-sqlite3', path})` gives the full schema and an `executeReview` round trip; (b) `initDb({driver:'sqlite-wasm', bytes})` gives the full schema and views, an `executeReview` round trip, then `backupAll` to `restoreAll` through the wasm driver; (c) the `db` proxy is transparent (plain import, initDb, then select/insert/transaction); (d) `setDb`/`getDb` round-trip including driver switching; (e) zero-config Node auto-init still works for back-compat.
  - Import order matters by design: the module imports first with zero side effects, then initDb runs, then `db` is touched; the test encodes this order.
  - The wasm legs carry the database as bytes, not a file path: this sqlite-wasm build routes its unix VFS through emscripten's in-memory FS, so host paths never touch disk in Node (SQLITE_CANTOPEN on absolute paths); the image carrier is `sqlite3_deserialize` over real file bytes, exactly the flow the worker stage uses.
  - Parity means behavior, not just opening: review execution and backup/restore must produce identical outcomes on both drivers.
- **Acceptance:**
  - [ ] All five legs pass in CI on every change to packages/db.
  - [ ] A backup taken on one driver restores on the other.
  - [ ] No code path in packages/db assumes the better-sqlite3 driver specifically.
- **Baseline:** [x] Implemented: `packages/db/tests/dual-driver.test.ts` shipped.
- **Dependencies:** DISC-374, DISC-451; PLAT-1000 (the worker flow the bytes carrier mirrors).
- **Notes:** The bytes-not-path rationale is documented in the test header; do not "fix" it to use paths without an emscripten FS change.

### DISC-456 Backup device-local preservation

- **What it does:** tests/backup-device-local.test.ts proves `restoreAll` keeps every device-local table exactly as it is on this device and never imports rows for them from a backup.
- **Repo placement:** `packages/db/tests/backup-device-local.test.ts`.
- **Rules:**
  - The protected set is `DEVICE_LOCAL_TABLES` from src/backup.ts; restore never truncates or reinserts those tables.
  - Tests use synthetic `:memory:` databases only.
  - The test builds the schema by copying DDL from a real `initDb` database (selecting table SQL from sqlite_master, excluding sqlite_ and fts_ internals), so the test schema tracks the real one instead of drifting.
  - `mergeBackup` receives the same guarantee through the shared skip policy (DISC-450).
  - A backup crafted to include rows for device-local tables restores with the local rows intact and the incoming rows dropped.
- **Acceptance:**
  - [ ] Restoring a backup containing device-local rows leaves this device's rows byte-identical.
  - [ ] The device-local set and the merge skip set stay consistent for secrets-bearing tables.
- **Baseline:** [x] Implemented: `packages/db/tests/backup-device-local.test.ts` shipped.
- **Dependencies:** DISC-451, DISC-450.
- **Notes:** The DDL-copy technique is deliberate; duplicating the schema by hand in the test would silently go stale.

### DISC-457 Remote reply bounds and redirect handling

- **What it does:** tests/league-remote-sync-bounds.test.ts pins the safety bounds of remote league sync: bounded reply reads and explicit redirect handling.
- **Repo placement:** `packages/db/tests/league-remote-sync-bounds.test.ts`.
- **Rules:**
  - Every remote reply reads through `readBoundedReply` with `MAX_REMOTE_REPLY_BYTES`; an oversized body is an error, never a memory blow-up.
  - A redirect reply is detected by `isRedirectReply` and carries the fixed `AUTHORITY_REDIRECT_MESSAGE`; redirects surface as a deliberate state, not a silent follow.
  - The flow under test uses the real pipeline: `linkRemoteLeague`, `enqueueLeagueMutation`, `syncRemoteLeague`, `fetchRemoteState`, with a generated identity key pair from core.
  - Links and queues persist in `leagueRemoteLinks` / `leagueRemoteQueues` per DISC-430, and the bounds tests verify them end to end.
  - The suite creates real temporary databases (mkdtemp) rather than mocking the storage layer.
- **Acceptance:**
  - [ ] A reply larger than `MAX_REMOTE_REPLY_BYTES` fails bounded, with the queue intact.
  - [ ] A redirect reply surfaces the authority message and does not apply state.
  - [ ] `MAX_REMOTE_REPLY_BYTES` cannot be bypassed by chunking.
- **Baseline:** [x] Implemented: `packages/db/tests/league-remote-sync-bounds.test.ts` shipped.
- **Dependencies:** DISC-430, DISC-431.
- **Notes:** Bounded reads are the memory-safety boundary for talking to an untrusted remote authority.

### DISC-458 Integrity hardening contract

- **What it does:** tests/integrity-hardening.test.ts pins fingerprint canonicalization and the backup envelope's version bounds.
- **Repo placement:** `packages/db/tests/integrity-hardening.test.ts`.
- **Rules:**
  - Channel item fingerprints canonicalize before comparison: two payloads that differ only in key order or formatting fingerprint identically (through the DbChannelSyncStore path).
  - The backup envelope accepts only versions 1 through `BACKUP_VERSION`; newer or zero/negative versions throw `ValidationError`, never a best-effort restore.
  - All data is synthetic `:memory:`; the tests build the schema through the real DDL and migration path.
  - Merge interacts with the same envelope rules: an out-of-bounds version fails before any row moves.
  - Canonicalization is total: any payload shape the schema accepts must have exactly one fingerprint.
- **Acceptance:**
  - [ ] Reordered JSON keys produce identical fingerprints.
  - [ ] A backup with version `BACKUP_VERSION + 1` is rejected before any table is touched.
  - [ ] Version 0 and negative versions are rejected with the same clarity.
- **Baseline:** [x] Implemented: `packages/db/tests/integrity-hardening.test.ts` shipped.
- **Dependencies:** DISC-434, DISC-451.
- **Notes:** Canonical fingerprints are what keep sync idempotent across hosts that serialize JSON differently.
