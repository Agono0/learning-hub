# Db test contracts: context variability, curriculum, learning journey, delayed feedback

Grounded in `packages/db/tests/{context-variability-repo,context-variability-sync,curriculum-repo,learning-repo,delayed-feedback}.test.ts` (read this session).

### DISC-500 Context variability repository contract

- **What it does:** tests/context-variability-repo.test.ts (210 lines) pins the context-goals and context-sessions repository: goal lifecycle, session lifecycle, and the enforced caps.
- **Repo placement:** `packages/db/tests/context-variability-repo.test.ts` over `src/repos/context-variability.ts`.
- **Rules:**
  - Goals: `addContextGoal`, `listContextGoals`, `archiveContextGoal`; archiving removes a goal from the active rotation without deleting its history.
  - Sessions: `getOpenContextSession`, `endContextSession`, `listContextSessions`; at most one session is open at a time for a goal.
  - Caps are enforced with typed errors: `ContextLimitError` on cap breaches and `ContextValidationError` on bad input; neither falls through as a raw SQL failure.
  - Goal and session ids are device-unique ids that survive sync (DISC-460 doctrine).
- **Acceptance:**
  - [ ] Exceeding the active-goal cap raises ContextLimitError.
  - [ ] Ending an already-ended session is a validation error, not a silent no-op.
  - [ ] An archived goal no longer appears in the active list.
- **Baseline:** [x] Implemented: `packages/db/tests/context-variability-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-454.
- **Cross-references:** Test-side pair of DISC-802 (canonical repository entry); DISC-1157 is a duplicate repository entry.
- **Notes:** Context variability spaces practice across situations; the repo contract is what the rotation logic on top relies on.

### DISC-501 Context variability sync round trip

- **What it does:** tests/context-variability-sync.test.ts (100 lines) pins the two-device backup/merge round trip for the context-variability tables.
- **Repo placement:** `packages/db/tests/context-variability-sync.test.ts` over `src/backup.ts` and `src/sync.ts`.
- **Rules:**
  - The harness builds two in-memory device databases (`createDeviceDb`: better-sqlite3, foreign keys on, schema plus migrations) and moves state between them through `backupAll` and `mergeBackup`.
  - Context goals and sessions created on one device appear on the other after merge; no rows are dropped or duplicated by a repeated merge.
  - Tombstoned deletions propagate: an archived-then-deleted row does not resurrect on the other device (DISC-461 doctrine).
  - The suite runs fully in memory; no files, no network.
- **Acceptance:**
  - [ ] A goal created on device A is visible on device B after one merge.
  - [ ] Merging the same backup twice changes nothing.
  - [ ] A deletion tombstone survives the round trip.
- **Baseline:** [x] Implemented: `packages/db/tests/context-variability-sync.test.ts` shipped.
- **Dependencies:** DISC-500, DISC-461, DISC-449.
- **Notes:** The two-device harness pattern is shared across the cognitive sync suites; each domain pins its own tables through it.

### DISC-502 Curriculum import contract

- **What it does:** tests/curriculum-repo.test.ts (197 lines) pins the curriculum import: idempotent upserts keyed by slugs, exercises imported as real cards whose FSRS state survives re-imports, and exact round trips.
- **Repo placement:** `packages/db/tests/curriculum-repo.test.ts` over the curriculum import path (`@learning-hub/core/curriculum` `parseCurriculum` plus the db import repos).
- **Rules:**
  - Import is idempotent: re-importing the same course upserts by slug and creates no duplicate courses, lessons, or cards.
  - Exercises become real cards; their FSRS scheduling state survives re-import (progress is never reset by re-importing the source).
  - Round trips are exact: parse then import then re-read yields the course structure as authored.
  - Course structure spans `courses`, `lessons`, `cards`, and `courseProjectStages`; the import wires them consistently.
- **Acceptance:**
  - [ ] Importing the same LHCF course twice yields identical row counts.
  - [ ] A card with review history keeps its FSRS state after re-import.
  - [ ] Project stages appear in authored order.
- **Baseline:** [x] Implemented: `packages/db/tests/curriculum-repo.test.ts` shipped.
- **Dependencies:** DISC-500 sibling repos; LSYN and PLAT surfaces consume the imported structure.
- **Notes:** Slug-keyed upserts are what make curriculum files safely re-importable; natural-key instability here would duplicate decks on every sync of course content.

### DISC-503 Learning journey repository contract

- **What it does:** tests/learning-repo.test.ts (138 lines) pins the end-to-end learner journey at repository level: catalog, overview, lesson, practice, completion, project stages, final exam, certificate.
- **Repo placement:** `packages/db/tests/learning-repo.test.ts` over the learning repos.
- **Rules:**
  - The journey is pinned as one continuous flow through an imported course; each stage's repo function is exercised in order.
  - `getCourseOverview` reflects real progress from `completeLesson` and practice, not cached counters that drift.
  - Project stages and the final exam gate the certificate; a certificate cannot be issued with stages incomplete.
  - Completion state is queryable per lesson and per course; the UI reads the same repos the test drives.
- **Acceptance:**
  - [ ] Completing all lessons plus stages plus exam yields a certificate record.
  - [ ] An incomplete stage blocks the certificate.
  - [ ] Overview progress matches the completed lesson count.
- **Baseline:** [x] Implemented: `packages/db/tests/learning-repo.test.ts` shipped.
- **Dependencies:** DISC-502.
- **Notes:** Journey-level tests catch the wiring bugs per-repo tests miss, like progress computed from the wrong table.

### DISC-504 Delayed feedback migration and corrections contract

- **What it does:** tests/delayed-feedback.test.ts (232 lines) pins migration 023 (deck delayed feedback) and the `listDelayedFeedbackCorrections` read path.
- **Repo placement:** `packages/db/tests/delayed-feedback.test.ts` over `src/migrations/023-deck-delayed-feedback.ts` and `src/repos/delayed-feedback.ts`.
- **Rules:**
  - Migration 023 adds the deck-level delayed-feedback columns; the test runs it through `createMigrationContext`/`runMigrations` on a real in-memory database and asserts the resulting schema.
  - The migration is idempotent within the runner (DISC-467 doctrine): it applies once and is recorded.
  - `listDelayedFeedbackCorrections` returns the corrections a deck owes the learner, scoped and ordered as the review surface expects.
  - Corrections are derived from review outcomes; the read path never mutates.
- **Acceptance:**
  - [ ] Migration 023 applies cleanly on a pre-023 database.
  - [ ] Corrections list reflects recorded review outcomes.
  - [ ] Listing corrections writes nothing.
- **Baseline:** [x] Implemented: `packages/db/tests/delayed-feedback.test.ts` shipped.
- **Dependencies:** DISC-467, DISC-478.
- **Notes:** Migration tests in this suite run against real migrated schemas, so drift between the DDL path and the migration path fails here first.
