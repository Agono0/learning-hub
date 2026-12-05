# Database path resolution and runtime DDL

**Status:** reachable - `packages/db/src/index.ts` exists and the import graph reaches it; `packages/db/tests/link-index-resolution.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/paths.ts`, `packages/db/src/schema-ddl.ts`, and `packages/db/src/transaction.ts` (all read in full this session).

### DISC-371 Database path resolution contract

- **What it does:** `resolveDbPath` decides which SQLite file every Node-side consumer (server, CLI, web API shims, tests) opens, using a fixed priority chain so workers, scripts, and the app never disagree about where the data lives.
- **Repo placement:** `packages/db/src/paths.ts` (`resolveDbPath`).
- **Rules:**
  - An explicit `path` argument short-circuits everything; workers inject a Tauri-provided path this way and `initDb({ path })` passes through unchanged.
  - Next priority is the `LEARNING_HUB_DB` environment variable, which wins over any repo discovery.
  - Without either, the resolver walks up from `process.cwd()` at most 10 directory levels looking for a `package.json` whose contents include the string `"workspaces"`; the first match marks the repo root and the database is `<root>/data/learning-hub.db`.
  - If the walk reaches the filesystem root with no match, the fallback is `data/learning-hub.db` under the current working directory; the resolver never throws and never returns a path outside this chain.
  - The repo-root test is the literal substring `"workspaces"` in package.json, not a parsed field, so a package.json that merely mentions the word in a comment would still match; consumers must not rely on stricter detection.
  - A `package.json` that exists but cannot be read or parsed is skipped (the read is wrapped in try/catch) and the walk continues upward.
- **Acceptance:**
  - [ ] With `LEARNING_HUB_DB=/tmp/x.db` set and cwd anywhere, `resolveDbPath()` returns `/tmp/x.db`.
  - [ ] From `apps/server` with no env var, the resolver returns the repo-root `data/learning-hub.db`.
  - [ ] From a directory tree with no workspace package.json within 10 levels, the resolver returns `<cwd>/data/learning-hub.db`.
  - [ ] An explicit argument is returned verbatim even when the env var is set.
- **Baseline:** [x] Implemented: `packages/db/src/paths.ts` shipped with exactly this chain.
- **Dependencies:** DISC-370 (the handle opened at this path).
- **Cross-references:** PLAT-1335 and DISC-1085 are duplicate entries for the same module (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The 10-level bound keeps resolution cheap in deep directory trees; monorepo apps sit at most 2 levels down.

### DISC-372 Runtime DDL generation and parity rules

- **What it does:** Both drivers create any missing table at open time from DDL generated at runtime out of `schema.ts`, so the native apps' webview (where `drizzle-kit push` cannot run) and users who forget to migrate after an update still get a complete schema.
- **Repo placement:** `packages/db/src/schema-ddl.ts`; applied by `ensureSchema` in `packages/db/src/index.ts`.
- **Rules:**
  - CREATE TABLE and CREATE INDEX statements are regenerated from the drizzle schema via `getTableConfig` (the same source drizzle-kit uses), so runtime DDL can never drift from `schema.ts`; hand-written DDL strings are forbidden here.
  - Every statement is `IF NOT EXISTS`: on an up-to-date database the whole pass is a no-op.
  - Apply order is fixed: tables first, then migrations (which add missing columns to existing tables), then indexes, because a new index may reference a column only a migration adds.
  - The column type map must match drizzle-kit push output exactly: Integer and Boolean column types map to `integer`, Real to `real`, Blob to `blob`, everything else to `text`.
  - Boolean defaults render as the literals `true`/`false` (valid in SQLite 3.23+), and JSON-mode text defaults render as their JSON string form such as `'[]'` or `'{}'`.
  - Inline `.references()` surface through `getTableConfig().foreignKeys` with their `onDelete`/`onUpdate` actions preserved; dropping an action silently changes referential behavior.
  - The generation surface needs only an object with `exec(sql)` (the `ExecOnly` interface), which both the native driver and the wasm driver already satisfy.
- **Acceptance:**
  - [ ] Opening a brand-new database through either driver yields the full table set with no `drizzle-kit` invocation.
  - [ ] Running the DDL pass twice produces no error and no schema change.
  - [ ] A table with a boolean default and a JSON text default round-trips through generation with the same defaults drizzle-kit push would emit.
  - [ ] Adding an index on a column introduced by a migration succeeds on an existing database.
- **Baseline:** [x] Implemented: `packages/db/src/schema-ddl.ts` shipped; parity notes in its header verified against `data/learning-hub.db`.
- **Dependencies:** DISC-368 (migration ordering this pass interleaves with), DISC-370.
- **Notes:** The header comment records that parity was verified against the real database file; re-verify after any drizzle upgrade.

### DISC-373 Images directory placement

- **What it does:** `resolveImagesDir` fixes where uploaded images live on Node-side deployments: a directory named `images` sitting next to the resolved database file, so a deployment's media travels with its data directory.
- **Repo placement:** `packages/db/src/paths.ts` (`resolveImagesDir`); consumed by the fs-backed image store on the Node targets.
- **Rules:**
  - The images directory is always `dirname(resolveDbPath())/images`; it inherits the entire path-resolution chain, including the explicit-path and `LEARNING_HUB_DB` overrides.
  - No configuration knob may relocate images independently of the database; keeping them adjacent is what makes backup-by-copying-the-data-directory complete.
  - The Tauri targets must not use this fs-backed store: in the webview the Node fs layer is shimmed to fail loudly, so the apps use the DB-backed image store instead (see the platform shims).
  - Callers create the directory lazily on first write; resolution itself must not touch the filesystem.
- **Acceptance:**
  - [ ] With the default resolution, images resolve to `<repo>/data/images`.
  - [ ] With `LEARNING_HUB_DB=/tmp/x.db`, images resolve to `/tmp/images`.
  - [ ] Resolving the images path performs no filesystem I/O (no mkdir on resolve).
  - [ ] A Tauri build never calls the fs-backed image store (any such call throws through the shim).
- **Baseline:** [x] Implemented: `resolveImagesDir` shipped in `packages/db/src/paths.ts`.
- **Dependencies:** DISC-371; PLAT-931 (the shim that blocks this path in the webview).
- **Notes:** The adjacency rule is what lets the backup flow treat the data directory as self-contained.

### DISC-374 Synchronous transaction helper contract

- **What it does:** `withTransaction` (also exported as `writeTransaction`) runs an atomic, strictly synchronous transaction on either driver, committing on return and rolling back on exception, with BEGIN IMMEDIATE semantics to avoid lock-upgrade deadlocks under concurrent multi-process access.
- **Repo placement:** `packages/db/src/transaction.ts`.
- **Rules:**
  - Transactions are strictly synchronous on both drivers; the wasm driver shares drizzle-orm/better-sqlite3's sync session, so one contract holds everywhere.
  - Passing an async callback throws `TypeError: Transaction function cannot return a promise` at runtime, and the `NonPromise<T>` conditional type makes an async callback a compile-time error; all asynchronous work must happen before entering the transaction.
  - Every transaction runs with `{ behavior: 'immediate' }` (BEGIN IMMEDIATE) so the write lock is acquired up front; deferred transactions are not used anywhere in the package.
  - The callback receives the drizzle transaction handle typed against the full schema with relations; raw handles must not be fetched inside a transaction.
  - An optional second argument overrides the target database, defaulting to the process-wide `getDb()` handle; tests use the override to point at temp databases.
  - `writeTransaction` is a pure alias, not a wrapper: the two names must remain the same function so either import sees identical behavior.
- **Acceptance:**
  - [ ] An async callback fails at compile time and, if forced through, throws the documented TypeError at runtime.
  - [ ] A callback that throws leaves the database unchanged (rollback verified by row counts).
  - [ ] Concurrent writers on separate connections serialize without deadlock under the immediate behavior.
  - [ ] `writeTransaction === withTransaction` holds at runtime.
- **Baseline:** [x] Implemented: `packages/db/src/transaction.ts` shipped.
- **Dependencies:** DISC-364 (driver-level parity this contract assumes), DISC-370.
- **Notes:** The `as T` cast inside the helper is documented as sound by construction; do not widen it to accept promise-like callbacks.
