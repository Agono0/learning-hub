# 26. Sync storage: sqlite-wasm driver shim as implemented

**Status:** reachable - `packages/db/src/driver/sqlite-wasm-drizzle.ts` exists and the import graph reaches it; `packages/db/tests/sqlite-wasm-driver.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries document the shipped driver shim that lets the repo's drizzle sync code (`mergeBackup`, `backupAll`, cloud sync) run unchanged on the wasm build of SQLite, which is what makes the same merge engine usable in browsers and webviews. Every baseline below was read in code.

### DISC-363 better-sqlite3-compatible surface over sqlite-wasm

- **Parent / sub-features:** DISC-000; storage substrate for DISC-354, DISC-358 and the whole sync engine.
- **What it does:** `packages/db/src/driver/sqlite-wasm.ts` reproduces the exact `Database` and `Statement` surface that the repo and drizzle-orm's better-sqlite3 driver consume, backed by `@sqlite.org/sqlite-wasm` (oo1 API). To the rest of the codebase, a wasm database is indistinguishable from a native better-sqlite3 one.
- **Rules and edge cases:**
  1. The `Database` surface is exactly: `prepare(sql)`, `exec(sql)`, `pragma(source, {simple?})`, `transaction(fn)` with `.default/.deferred/.immediate/.exclusive` and `.database`, `close()`, `open`, `memory`, `name`, `inTransaction`; nothing more is promised.
  2. The `Statement` surface is exactly: `get`, `all`, `run` returning `{changes, lastInsertRowid}`, `iterate`, `raw(mode?)`, `bind`, `reset`, `finalize`, plus the properties `sourceSql`, `database`, `readonly`, `busy`.
  3. Every statement operation resets before and after execution, so a reused statement can never leak cursor state between calls.
  4. `run()` reads `sqlite3_changes64` and `sqlite3_last_insert_rowid` and converts BigInt to Number only when safe, matching better-sqlite3's default non-safeIntegers behavior; oversized values stay BigInt.
  5. `pragma()` runs through oo1 `selectObjects`, covering both write forms (`journal_mode = WAL`) and read forms (`foreign_key_check`, `table_info(x)`) with plain-object rows.
  6. Binding parity: null, number, string and bigint bind as-is; Buffer is a Uint8Array and binds as a BLOB; boolean binds as 0/1; BLOBs read back as Uint8Array and convert to Buffer; INTEGER reads return Number within the safe range, else BigInt.
- **Data:** no tables of its own; it carries every schema table; no schema change.
- **API and events:** consumed through `packages/db/src/index.ts` and `createWasmLearningHubDb` (DISC-365); no routes.
- **UI:** no direct surface.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm.ts` (verified at 37105ab); sibling `packages/db/src/driver/sqlite-wasm-drizzle.ts`.
- **Dependencies:** DISC-364, DISC-365; `@sqlite.org/sqlite-wasm` (open, no paid dependency).
- **Acceptance:**
  - [ ] The shim exposes no member beyond the two lists in rules 1 and 2.
  - [ ] A statement reused across calls returns correct results without manual reset.
  - [ ] A `run` after a large insert reports changes and rowid matching native better-sqlite3.
  - [ ] BLOB round-trips compare byte-equal through the shim.
  - [ ] Boolean and null bindings read back with the same values as native.
- **Test plan:** parity unit suite running the same operations against better-sqlite3 and the shim, diffing results; boundary tests for BigInt, Buffer and boolean.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/driver/sqlite-wasm.ts`.
- **Arabic and RTL:** text binds and reads as UTF-8 without transformation.

### DISC-364 Transaction semantics parity

- **Parent / sub-features:** DISC-363; relied on by DISC-358 (the merge's atomic step 1).
- **What it does:** The shim's transaction function mirrors better-sqlite3's `lib/methods/transaction.js` verbatim: BEGIN variants for each mode, COMMIT on success, ROLLBACK on throw, savepoint fallback when a transaction is already open, and a hard guard against async transaction bodies. This is what makes `mergeBackup`'s atomicity guarantee (DISC-358 rule 3) hold on wasm.
- **Rules and edge cases:**
  1. Each transaction mode maps to its SQLite BEGIN form (deferred, immediate, exclusive); the default follows the caller's configured behavior exactly as drizzle passes it.
  2. A transaction opened while `sqlite3_get_autocommit(db) === 0` (already inside one) degrades to a named savepoint instead of a nested BEGIN.
  3. A transaction function returning a promise throws the same guard message as native ("Transaction function cannot return a promise"), so async-in-transaction bugs surface identically on both drivers.
  4. `inTransaction` reports from `sqlite3_get_autocommit`, never from a shadow flag, so it cannot drift from SQLite's own state.
  5. A throw inside the body rolls back to the matching savepoint or transaction boundary; partial writes never commit.
- **Data:** none; behavioral contract only.
- **API and events:** same surface as DISC-363.
- **UI:** no direct surface.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm.ts` (transaction section, verified at 37105ab).
- **Dependencies:** DISC-363.
- **Acceptance:**
  - [ ] A nested transaction uses a savepoint and rolls back to it on failure.
  - [ ] An async transaction body throws the guard message on wasm exactly as on native.
  - [ ] `inTransaction` matches SQLite's autocommit state in every path, including after errors.
  - [ ] A throw mid-body leaves no partial writes visible to later reads.
- **Test plan:** parity tests for nesting, rollback and the promise guard against both drivers; crash-injection test inside a merge.
- **Sources:** code as read at 37105ab (verified); better-sqlite3 behavior per its source as referenced in code comments.
- **Baseline:** [x] `packages/db/src/driver/sqlite-wasm.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-365 Drizzle structural compatibility

- **Parent / sub-features:** DISC-363.
- **What it does:** `createWasmLearningHubDb` builds a working drizzle instance over the shim without any custom drizzle session: drizzle-orm/better-sqlite3 consumes only `client.prepare(sql)` and `client.transaction(fn)`, both of which the shim implements exactly, so the stock `drizzle(client, { schema })` accepts the shim structurally.
- **Rules and edge cases:**
  1. The only concession is a type-level cast (drizzle's parameter is typed as the native class); at runtime nothing checks the prototype, and drizzle's own construct sets `db.$client` to the shim handle.
  2. Savepoints in nested transactions go through `session.run(sql.raw(...))`, which resolves to prepare plus run on the shim, so nested transaction support needs no special casing.
  3. The exported type `WasmLearningHubDB` is the same schema-typed shape as the app's native `LearningHubDB`, so repository and sync code compiles against either driver unchanged.
  4. Any drizzle upgrade that widens the consumed client surface is a breaking event for this shim: the upgrade checklist includes re-verifying the two-member surface.
- **Data:** none; wiring only.
- **API and events:** exported factory `createWasmLearningHubDb(handle)`; no routes.
- **UI:** no direct surface.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm-drizzle.ts` (verified at 37105ab).
- **Dependencies:** DISC-363, DISC-364.
- **Acceptance:**
  - [ ] The same repository test suite passes against native and wasm drizzle instances.
  - [ ] `db.$client` on a wasm instance is the shim handle.
  - [ ] Nested transactions through drizzle work without a custom session class.
  - [ ] A drizzle minor upgrade triggers the surface re-verification checklist.
- **Test plan:** shared repository suite parameterised over both drivers; compile-time check that both db types satisfy the same interface.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/driver/sqlite-wasm-drizzle.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-366 Shim spike status and graduation rules

- **Parent / sub-features:** DISC-363.
- **What it does:** Both driver files carry a DE-RISK SPIKE banner: they exist to prove the approach before production adoption. This entry defines what graduating the spike means, so sync-on-wasm never silently becomes load-bearing without the proof work.
- **Rules and edge cases:**
  1. Graduation requires the full parity suite of DISC-363 and DISC-364 running green in CI on every change, not on demand.
  2. Graduation requires a measured performance budget for merge-heavy workloads (a documented fixture merge completing within a stated bound on a reference device; number proposal at graduation time).
  3. Graduation requires persistence semantics documentation: where the wasm database bytes live per platform (OPFS or equivalent), and how that interacts with the storage-pressure rules in 41-storage-pressure and 80-storage-pressure-edge.
  4. Until graduated, no user-facing flow may hard-depend on the wasm driver; features must degrade to the native or server path.
  5. The spike banner stays in both files until graduation; removing it without meeting rules 1 to 3 is a review blocker.
- **Data:** none; process contract.
- **API and events:** none.
- **UI:** no direct surface; any experimental surface must label itself experimental.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm.ts`, `sqlite-wasm-drizzle.ts` (banners verified at 37105ab).
- **Dependencies:** DISC-363, DISC-364, DISC-365; LSYN-075 (soak testing requirements).
- **Acceptance:**
  - [ ] The spike banner is present in both files.
  - [ ] No shipped user flow requires the wasm driver to function.
  - [ ] Graduation checklist exists and is linked from this entry before the banner is removed.
  - [ ] Persistence location per platform is documented before graduation.
- **Test plan:** CI gate on the banner and on parity-suite presence; manual audit at graduation.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [~] shim exists and works structurally (`packages/db/src/driver/`); graduation criteria not yet met.
- **Arabic and RTL:** no direction-specific behavior.
