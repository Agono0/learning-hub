# Database test-encoded contracts: merge stability, tombstones, rules guard and transactions

**Status:** reachable - `packages/db/src/mastery-service.ts` exists and the import graph reaches it; `packages/db/tests/mastery-service.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/tests/{sync-rename-stability,sync-no-natural-key-tables,sync-delete-tombstones,rules-guard,transaction}.test.ts` (headers and bodies read this session).

### DISC-459 Rename stability across merge

- **What it does:** tests/sync-rename-stability.test.ts proves that renames and structural edits made on different devices converge through merge instead of duplicating or resurrecting rows.
- **Repo placement:** `packages/db/tests/sync-rename-stability.test.ts`.
- **Rules:**
  - Two simulated devices (in-memory databases through the real DDL and migration path) exchange state only through `backupAll` plus `mergeBackup`, the production path.
  - A renamed entity must converge to one row with the newest name, keyed by its natural key (DISC-450), never to two rows split across names.
  - Knowledge-graph dependency add/remove on different devices merges to the union of surviving edges, with removals honored.
  - A task deleted on one device stays deleted after merging with a device that still holds it (tombstones win over presence).
  - Rename stability covers both directions: A renames then merges from B, and B renames then merges from A.
- **Acceptance:**
  - [ ] Cross-device renames converge to one row under the latest name.
  - [ ] A dependency removed on one device is gone after merge even if the other device added edges concurrently.
  - [ ] A deleted task never reappears after merging with a stale device.
- **Baseline:** [x] Implemented: `packages/db/tests/sync-rename-stability.test.ts` shipped.
- **Dependencies:** DISC-449, DISC-450, DISC-461.
- **Notes:** Rename convergence is what makes natural keys worth their complexity; id-keyed matching would fork renamed rows.

### DISC-460 Tables without natural keys

- **What it does:** tests/sync-no-natural-key-tables.test.ts proves tables lacking a natural key still merge safely, falling back to id remapping without duplication.
- **Repo placement:** `packages/db/tests/sync-no-natural-key-tables.test.ts`.
- **Rules:**
  - The test inserts one row per table, filling required columns with a recognizable value per type, then merges across two devices and asserts row counts.
  - A table with no natural key (DISC-450 covers tables that have one) must merge by id remap: a row created on one device appears once on the other, keyed by its remapped id.
  - Rows present on both devices by independent creation must not collapse unless the table is in the exact-dedupe set.
  - Row counts after merge are the assertion surface: the test reads `count(*)` per table so a silent duplicate or drop fails loudly.
  - New tables added to the schema must be added to this test's coverage, so the merge behavior of every table is a conscious decision.
- **Acceptance:**
  - [ ] Every covered table merges to the expected row count, no duplicates, no drops.
  - [ ] A schema change adding a table fails this test until the table's merge behavior is classified.
- **Baseline:** [x] Implemented: `packages/db/tests/sync-no-natural-key-tables.test.ts` shipped.
- **Dependencies:** DISC-449, DISC-450.
- **Notes:** This test is the schema-change tripwire: "what does the new table do on merge" must be answered in code.

### DISC-461 Delete tombstone propagation

- **What it does:** tests/sync-delete-tombstones.test.ts proves deletes propagate through merge as tombstones across a representative set of entities.
- **Repo placement:** `packages/db/tests/sync-delete-tombstones.test.ts`.
- **Rules:**
  - The covered set spans domains: counters, habits, quotes, task items, task projects, and task tags; each is created on one device, deleted there, then merged with a device that never saw the delete.
  - After merge, the deleted row is absent everywhere, and re-merging the same backup does not resurrect it (tombstones are idempotent).
  - Deletion writes the tombstone at repo level (`pendingTombstone` family, DISC-358); a delete path that skips the tombstone fails this test.
  - The surviving device's own rows are unaffected by the incoming tombstone set.
- **Acceptance:**
  - [ ] Every covered entity type stays deleted after a two-device merge.
  - [ ] Repeating the merge changes nothing (idempotent tombstones).
  - [ ] Unrelated rows on the receiving device survive intact.
- **Baseline:** [x] Implemented: `packages/db/tests/sync-delete-tombstones.test.ts` shipped.
- **Dependencies:** DISC-358, DISC-449.
- **Notes:** Resurrection resistance is the property users notice; a deleted habit coming back reads as data loss in reverse.

### DISC-462 Rules guard structural invariants

- **What it does:** tests/rules-guard.test.ts (F-24) mechanically enforces two of the repo's own stated hard rules by walking the source tree, so the invariants hold structurally, not by convention.
- **Repo placement:** `packages/db/tests/rules-guard.test.ts`.
- **Rules:**
  - Rule 7, one grading path: mastery and Elo rating updates must route exclusively through `applySkillResponse` (packages/db/src/mastery-service.ts); the guard scans sources for any other write path to those ratings and fails on a hit.
  - Rule 8, append-only tables stay append-only: the guard scans for update or delete statements against revlog, xp_events, friction_events, elo_events, and study_coin_ledger, and fails on any occurrence.
  - Enforcement is a source walk (`readFileSync` over the tree), not a runtime probe: violations fail at test time even on code paths no test exercises.
  - The rules are the repo's own AGENTS.md conventions; this spec records them as descriptive facts about the codebase, and the guard exists so they cannot erode silently.
  - New ledger tables added to the append-only family must join the guard's list.
- **Acceptance:**
  - [ ] Introducing a second mastery write path fails the suite.
  - [ ] An update statement against any listed append-only table fails the suite.
  - [ ] The guard's table list matches the merge layer's append-only set (DISC-449).
- **Baseline:** [x] Implemented: `packages/db/tests/rules-guard.test.ts` shipped and passing.
- **Dependencies:** DISC-365, DISC-449, DISC-428 (the prototype ledger it protects).
- **Notes:** Structural enforcement beats review discipline: the walk catches the violation even in dead code nobody ran.

### DISC-463 Transaction helper contract

- **What it does:** tests/transaction.test.ts pins the behavior of `withTransaction` and its `writeTransaction` alias against the production init pipeline.
- **Repo placement:** `packages/db/tests/transaction.test.ts`.
- **Rules:**
  - Tests build fresh in-memory databases through the production `initDb` pipeline, then zero the decks table, so results never depend on seed content.
  - Commit on return: rows written inside the callback persist after it returns.
  - Rollback on exception: a throw inside the callback leaves the database exactly as before, with no partial writes.
  - `writeTransaction` is exactly `withTransaction` (an alias), so both names carry identical semantics; the test asserts the alias behaves identically.
  - The synchronous contract (DISC-374) holds throughout: no async callback is accepted.
- **Acceptance:**
  - [ ] A multi-row write commits atomically.
  - [ ] A throw mid-write leaves zero rows from that transaction.
  - [ ] The alias passes the same assertions as the canonical name.
- **Baseline:** [x] Implemented: `packages/db/tests/transaction.test.ts` shipped.
- **Dependencies:** DISC-374.
- **Cross-references:** Test-side pair of DISC-834 (canonical implementation entry).
- **Notes:** Testing through `initDb` rather than a hand-rolled handle keeps the transaction semantics honest against the real driver wiring.
