# Database driver shims and remaining repo test contracts

**Status:** reachable - `packages/db/src/driver/sqlite-wasm-drizzle.ts` exists and the import graph reaches it; `packages/db/tests/sqlite-wasm-driver.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/driver/{sqlite-wasm,sqlite-wasm-drizzle}.ts` and `packages/db/tests/{habits-commitments-repo,search}.test.ts` (headers and bodies read this session).

### DISC-483 sqlite-wasm Database shim surface

- **What it does:** src/driver/sqlite-wasm.ts (585 lines) is the better-sqlite3-compatible shim over `@sqlite.org/sqlite-wasm` (oo1 API) that lets the repo's drizzle code run unchanged on the wasm build of SQLite.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm.ts`.
- **Rules:**
  - The shim reproduces exactly the `Database` surface the repo and drizzle consume: `prepare`, `exec`, `pragma(source, {simple?})`, `transaction(fn)` with `.default/.deferred/.immediate/.exclusive` variants and `.database`, plus `close`, `open`, `memory`, `name`, and `inTransaction`.
  - The `Statement` surface matches too: `get`, `all`, `run` (returning `{changes, lastInsertRowid}`), `iterate`, `raw(mode?)`, `bind`, `reset`, `finalize`, and the metadata getters.
  - The oo1 mapping uses one oo1 Stmt per `prepare()`, fetching rows with `step()` plus `Stmt.get()` in array-fill or object-fill forms; every operation resets before and after, so statements are always reusable.
  - `changes` and `lastInsertRowid` come from `sqlite3_changes64` and `sqlite3_last_insert_rowid` (BigInt in wasm), converted to plain numbers when safe, matching better-sqlite3's default behavior; oversized values stay BigInt.
  - `inTransaction` reads `sqlite3_get_autocommit(db) === 0`, the real engine state, not a shadow flag.
- **Acceptance:**
  - [ ] The spike suite (DISC-466) passes against this shim.
  - [ ] A statement run twice returns correct results both times (reset discipline).
  - [ ] `inTransaction` tracks a real transaction's begin and commit.
- **Baseline:** [x] Implemented: `packages/db/src/driver/sqlite-wasm.ts` shipped.
- **Dependencies:** DISC-455, DISC-466.
- **Notes:** Surface exactness is the contract: any deviation shows up as drizzle misbehavior far from the cause, so the shim over-implements rather than under-implements.

### DISC-484 sqlite-wasm drizzle integration

- **What it does:** src/driver/sqlite-wasm-drizzle.ts builds a drizzle instance on the shim, exploiting the proven fact that drizzle-orm/better-sqlite3 consumes only two members of the client.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm-drizzle.ts`.
- **Rules:**
  - The two consumed members are `client.prepare(sql)` (used as run/all/get plus `.raw()` forms, including savepoints in nested transactions, which go through `session.run(sql.raw(...))` to prepare-plus-run) and `client.transaction(fn)` (drizzle always calls `nativeTx[config.behavior ?? 'deferred'](tx)`).
  - The shim implements both surfaces exactly, so the stock `drizzle(client, { schema })` driver accepts it structurally; the only concession is a TypeScript cast, because drizzle's parameter is typed as the native class while at runtime nothing checks the prototype.
  - No custom session implementation is needed; the stock driver path is the proven approach, and replacing it with a custom session would fork drizzle internals.
  - Nested transactions map to savepoints through the same prepare/run surface; behavior flags (deferred/immediate/exclusive) reach the wrapped function exactly as drizzle passes them.
- **Acceptance:**
  - [ ] The stock drizzle driver operates on the shim with no custom session code.
  - [ ] A nested transaction issues savepoint statements.
  - [ ] The only cast in the file is the documented client cast.
- **Baseline:** [x] Implemented: `packages/db/src/driver/sqlite-wasm-drizzle.ts` shipped.
- **Dependencies:** DISC-483.
- **Notes:** The header documents the discovery that made this small: measuring what drizzle actually touches beat writing a full driver.

### DISC-485 Habits and commitments test contract

- **What it does:** tests/habits-commitments-repo.test.ts pins the habits and commitments repos: check-ins, CRUD, and the commitment lifecycle.
- **Repo placement:** `packages/db/tests/habits-commitments-repo.test.ts`.
- **Rules:**
  - Habit check-ins (`checkinHabit`) record against the habit and drive streak state; the suite reads the habit back and asserts the effect.
  - Commitments are full CRUD (`createCommitment`, `deleteCommitment`, and read paths); the suite covers the lifecycle end to end.
  - Deletes leave no readable row; the suite asserts absence, not just a success return.
  - Tests use real temporary databases, so constraint and cascade behavior is production behavior.
  - State resets between cases keep habit streak assertions independent.
- **Acceptance:**
  - [ ] A check-in is visible in the habit's state immediately after the call.
  - [ ] A deleted commitment cannot be read back.
  - [ ] Streak assertions are independent across test cases.
- **Baseline:** [x] Implemented: `packages/db/tests/habits-commitments-repo.test.ts` shipped.
- **Dependencies:** DISC-389, DISC-390.
- **Notes:** Habits feed the timeline and stats surfaces; their repo contract is pinned here so those surfaces can trust it.
