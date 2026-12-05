# Device sync: db services and wasm driver (mastery, review, channel sync, starter catalog, sqlite-wasm shim)

**Status:** reachable - `packages/db/src/driver/sqlite-wasm.ts` exists and the import graph reaches it; `packages/db/tests/sqlite-wasm-driver.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{mastery-service.ts,review-service.ts,share-channel-sync.ts,starter-catalog.ts,driver/sqlite-wasm.ts}` (read this session).

### DISC-1091 Mastery service contract

- **What it does:** `packages/db/src/mastery-service.ts` (113 lines) is the single canonical path for BKT/Elo skill-mastery updates.
- **Repo placement:** `packages/db/src/mastery-service.ts`.
- **Rules:**
  - Every graded skill response routes through `applySkillResponse`; no other module may write mastery or elo_events (the header's AGENTS.md rule citation is recorded descriptively).
  - Invariants enforced here: runs inside the caller's transaction, never opens its own; elo_events is append-only, one row per response; FSRS card state is never touched (an exam answer is not a card review, so exam submits skip scheduling).
- **Acceptance:**
  - [ ] Only this service writes mastery rows.
  - [ ] Exam submits never touch FSRS state.
- **Baseline:** [x] Implemented: `packages/db/src/mastery-service.ts` shipped.
- **Dependencies:** schema; core BKT/Elo.
- **Cross-references:** Duplicate of PLAT-1282 (canonical) for the same module; PLAT-1334 covers the same module; DISC-497 covers the test file.
- **Notes:** The one-grading-path rule made concrete.

### DISC-1092 Review service contract

- **What it does:** `packages/db/src/review-service.ts` (432 lines) is the canonical spaced repetition review engine shared across Web UI, matching games, the MCP server, and the terminal CLI.
- **Repo placement:** `packages/db/src/review-service.ts`.
- **Rules:**
  - Features recorded in the header: FSRS-6 state transitions via ts-fsrs and core, predicted retrievability calculation, safe streak tracking preserving current and best records, unified XP rewards and Elo/BKT skill-tree progression, and 100% atomic synchronous transactions with rollback on failure.
- **Acceptance:**
  - [ ] All four surfaces share this engine.
  - [ ] Failures roll back fully.
- **Baseline:** [x] Implemented: `packages/db/src/review-service.ts` shipped.
- **Dependencies:** ts-fsrs; `@learning-hub/core`.
- **Cross-references:** Duplicate of PLAT-1283 (canonical) for the same subject.
- **Notes:** The executeReview path every grading surface routes through.

### DISC-1093 Share channel sync helper contract

- **What it does:** `packages/db/src/share-channel-sync.ts` (154 lines) is the host-side sync helper for shared material channels.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`.
- **Rules:**
  - One channel sync over HTTP shared by the headless server routes, the MCP tools, and the CLI so all three hosts behave identically: fetch the manifest from the channel's recorded host, refresh the dashboard view fields, then run the learner-state-preserving merge through the core SyncCoordinator; fetch is injected so runtimes without a global fetch supply their own.
- **Acceptance:**
  - [ ] All three hosts use this one helper.
  - [ ] Merges preserve learner state.
- **Baseline:** [x] Implemented: `packages/db/src/share-channel-sync.ts` shipped.
- **Dependencies:** Core SyncCoordinator and transports.
- **Cross-references:** Duplicate of PLAT-1285 (canonical) for the same subject under a spelling variant.
- **Notes:** Serves the share-channels surface in PLAT-1502's family.

### DISC-1094 Starter catalog contract

- **What it does:** `packages/db/src/starter-catalog.ts` (1397 lines) is the runtime-neutral curated seed and in-app starter course library.
- **Repo placement:** `packages/db/src/starter-catalog.ts`.
- **Rules:**
  - Works identically in Node (db:seed, web routes, CLI, MCP) and inside the Tauri Windows/Android web worker (sqlite-wasm on OPFS), so mobile and desktop learners get 100+ learning-science quotes, Major plus PAO mnemonic tables, distraction defaults, achievements, and 3 complete LHCF starter courses with zero CLI required; courses validate through `validateLhcf`.
- **Acceptance:**
  - [ ] Starter content lands with no CLI step.
  - [ ] LHCF courses validate before import.
- **Baseline:** [x] Implemented: `packages/db/src/starter-catalog.ts` shipped.
- **Dependencies:** `@learning-hub/core` curriculum validation.
- **Notes:** First-run experience lives here.

### DISC-1095 SQLite wasm shim contract

- **What it does:** `packages/db/src/driver/sqlite-wasm.ts` (585 lines) is the better-sqlite3-compatible shim over @sqlite.org/sqlite-wasm (oo1 API), letting the repo's sync drizzle code run unchanged on the wasm build of SQLite.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm.ts`.
- **Rules:**
  - Reproduces exactly the Database and Statement surface the repo and drizzle-orm/better-sqlite3 consume: prepare, exec, pragma, transaction (with default/deferred/immediate/exclusive), close, open, memory, name, inTransaction on Database; get, all, run, iterate, raw, bind, reset, finalize, sourceSql, database, readonly, busy on Statement.
- **Acceptance:**
  - [ ] The same drizzle code runs on both drivers unmodified.
- **Baseline:** [x] Implemented: `packages/db/src/driver/sqlite-wasm.ts` shipped.
- **Dependencies:** `@sqlite.org/sqlite-wasm`.
- **Cross-references:** Duplicate of PLAT-1809 (canonical) for the same subject under a spelling variant.
- **Notes:** The portability seam for the native shell in DISC-1074.
