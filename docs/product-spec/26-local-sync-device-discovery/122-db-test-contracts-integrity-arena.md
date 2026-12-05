# Database test-encoded contracts: backup round-trip, arena fencing, cognitive regressions, FSRS

Grounded in `packages/db/tests/{backup,arena-settlement,cognitive-expansion-regressions,fsrs-repo}.test.ts` (headers and bodies read this session).

### DISC-486 Backup round-trip test contract

- **What it does:** tests/backup.test.ts pins the whole-database backup and restore: envelope shape, row-for-row round-trip equality, zod validation, and atomicity.
- **Repo placement:** `packages/db/tests/backup.test.ts` (235 lines).
- **Rules:**
  - The round-trip asserts row-for-row equality, including append-only ids: revlog, xp_events, and elo_events rows keep their original ids through backup and restore.
  - Atomicity is a first-class case: a restore that violates foreign keys must leave the database untouched, proving the single-transaction design (DISC-451).
  - The envelope validates with zod at the boundary; malformed envelopes are rejected before any write.
  - Tests use throwaway `:memory:` databases built from the real schema DDL; the app database itself is never opened for writing.
  - `BACKUP_VERSION` bounds are part of the tested surface (DISC-458).
- **Acceptance:**
  - [ ] A restored database equals the source row for row, ids included.
  - [ ] An FK-violating envelope changes nothing.
  - [ ] A malformed envelope fails validation with no partial restore.
- **Baseline:** [x] Implemented: `packages/db/tests/backup.test.ts` shipped.
- **Dependencies:** DISC-451, DISC-458, DISC-472.
- **Notes:** Row-for-row is the only honest bar for a backup: "mostly equal" is data loss with extra steps.

### DISC-487 Arena settlement fencing contract

- **What it does:** tests/arena-settlement.test.ts (482 lines) pins the db-level guarantees behind /api/arena: fenced, atomic settlement of arena runs.
- **Repo placement:** `packages/db/tests/arena-settlement.test.ts`.
- **Rules:**
  - `claimArenaSettlement` flips a run from open to settling atomically with a fencing token (`settleAttempt`), owner-scoped; a second fresh claim reports in_progress, and a stale claim can be reclaimed with a fresh token.
  - `completeArenaSettlementInTx` enforces the fencing token: a stale claimant's commit matches zero rows, throws, and its whole settlement transaction (reviews, coins, run record) rolls back.
  - `releaseArenaClaim` is fenced too: a stale claimant's release never reopens a run a newer claim owns.
  - `executeBatchReview`'s afterReviews hook runs inside the same atomic transaction, so grading and settlement commit or roll back together.
  - The fencing token, not wall-clock reasoning, is the concurrency mechanism.
- **Acceptance:**
  - [ ] Two concurrent claimants produce exactly one settler.
  - [ ] A stale claimant's completion rolls back its entire transaction.
  - [ ] A stale release cannot reopen a reclaimed run.
- **Baseline:** [x] Implemented: `packages/db/tests/arena-settlement.test.ts` shipped.
- **Dependencies:** DISC-402, DISC-473, DISC-374.
- **Notes:** Fencing tokens survive the failure modes timeouts and retries create; this test suite is the proof the arena cannot double-settle.

### DISC-488 Cognitive expansion regression suite

- **What it does:** tests/cognitive-expansion-regressions.test.ts is the regression and coverage net for the cognitive-expansion repos: audio card text, TMR minting, GKT persistence, debate verdict XP, 3D palace sources, and untested-material titles.
- **Repo placement:** `packages/db/tests/cognitive-expansion-regressions.test.ts` (253 lines).
- **Rules:**
  - Coverage spans the expansion features' db behavior end to end: audio card text generation, targeted-memory-reactivation minting, GKT persistence, arena debate verdict XP, palace sources, and material titles.
  - The suite runs hermetic on a temp database under the zero-mutation invariant (the repo's own TEST_INFRA doc, recorded here as the repo's stated convention): the developer DB is never opened.
  - Regression cases name the behavior they freeze; a case without a named behavior is not added.
  - Cross-feature invariants (debate verdict awarding XP exactly once, palace sources surviving edits) are asserted at the db layer, not the UI.
- **Acceptance:**
  - [ ] Each named regression case fails when its behavior is broken.
  - [ ] The suite leaves no residue in any shared database.
  - [ ] A debate verdict awards its XP exactly once.
- **Baseline:** [x] Implemented: `packages/db/tests/cognitive-expansion-regressions.test.ts` shipped.
- **Dependencies:** DISC-414, DISC-415, DISC-444, DISC-472.
- **Notes:** Expansion features touch many tables; this suite is their combined tripwire.

### DISC-489 FSRS repo test contract

- **What it does:** tests/fsrs-repo.test.ts (324 lines) pins the FSRS repository and its integration with the review service.
- **Repo placement:** `packages/db/tests/fsrs-repo.test.ts`.
- **Rules:**
  - Default weights come from core's `FSRS6_DEFAULT_WEIGHTS`; the db layer never hardcodes its own copy.
  - Reviews execute through `executeReview` (the one canonical path); the suite asserts scheduling outcomes against core's math.
  - `getFsrsStatus` and family read derived state; the suite pins what a card's status reads at each point in a review history.
  - Invalid input surfaces `ValidationError` (typed, envelope-mapped), not silent correction.
  - The fixture builds the schema through DDL plus migrations, so the tested surface is the production schema.
- **Acceptance:**
  - [ ] A review's scheduling outcome equals core's FSRS-6 computation for the same history.
  - [ ] Status reads reflect the exact review history at each step.
  - [ ] A malformed rating fails typed, with no rows written.
- **Baseline:** [x] Implemented: `packages/db/tests/fsrs-repo.test.ts` shipped.
- **Dependencies:** DISC-360, DISC-473.
- **Notes:** FSRS correctness is the product; this suite pins it against core's own math so the db layer cannot drift.
