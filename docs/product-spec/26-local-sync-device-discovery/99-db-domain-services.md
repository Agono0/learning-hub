# Database domain services: mastery, review, seed, starter catalog

**Status:** reachable - `packages/db/src/mastery-service.ts` exists and the import graph reaches it; `packages/db/tests/mastery-service.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/mastery-service.ts`, `packages/db/src/review-service.ts`, `packages/db/src/seed.ts`, and `packages/db/src/starter-catalog.ts` (headers and interfaces read this session).

### DISC-375 Single canonical mastery update path

- **What it does:** `applySkillResponse` in mastery-service.ts is the only code path allowed to write the `mastery` table or `elo_events`, so every graded skill response (exam submit, card review, game) gets identical BKT/Elo math no matter which surface recorded it.
- **Repo placement:** `packages/db/src/mastery-service.ts`.
- **Rules:**
  - No other module may write `mastery` or `elo_events`; this is AGENTS.md rule 7 (one grading path) and reviewers reject direct writes.
  - The function runs inside the caller's transaction and never opens its own; async work happens before `withTransaction`, not inside it.
  - `elo_events` is append-only: exactly one row per response, never updated or deleted.
  - FSRS card state is never touched from this path; an exam answer is not a card review, so exam submits pass no card context and skip scheduling entirely.
  - The two historical caller conventions are preserved bit-for-bit and golden-tested in `apps/web/tests/mastery-golden.test.ts`: exam submit defaults `learnerAttempts` to the current mastery attempts, while the review path passes the card's FSRS `reps` explicitly because the repetition count drives K decay there.
  - Unifying those two conventions is a deliberate, separately tested behavior change, never a side effect of refactoring.
  - The `outcome` input is a quality score in [0, 1] with 1 meaning fully correct; `eloUpdate` clamps internally, and `correct` separately drives the BKT update and the attempts/correct tallies.
- **Acceptance:**
  - [ ] A repository-wide search shows no writes to `mastery` or `elo_events` outside mastery-service.ts.
  - [ ] The golden test passes unchanged for both the exam-submit and review-path conventions.
  - [ ] N responses produce exactly N new `elo_events` rows and zero updates to existing rows.
  - [ ] An exam submit leaves the FSRS fields of every card byte-identical.
- **Baseline:** [x] Implemented: `packages/db/src/mastery-service.ts` shipped with golden coverage in `apps/web/tests/mastery-golden.test.ts`.
- **Dependencies:** DISC-374 (the transaction contract this runs inside).
- **Notes:** `pKnownAfter` in the result mirrors what was written to `mastery.p_known`; callers must use the returned value rather than re-reading.

### DISC-376 Atomic review engine contract

- **What it does:** review-service.ts implements the single review engine shared by the Web UI, Matching Games, the MCP server, and the CLI: one card grade goes in, and card state, revlog row, streak, XP, and skill mastery all update in one synchronous transaction that rolls back as a unit on any failure.
- **Repo placement:** `packages/db/src/review-service.ts`.
- **Rules:**
  - Grades are the FSRS four-point scale: 1 Again, 2 Hard, 3 Good, 4 Easy; scheduling runs through ts-fsrs `DefaultScheduler` with FSRS-6 state transitions.
  - `ReviewPayload` defaults are fixed: confidence defaults to 1 (Confident), `timeMs` defaults to 5000, `today` defaults to now, and `desiredRetention` defaults to 0.9 from deck or user settings unless overridden.
  - Per-call `fsrsWeights` may override the deck/user weights; absent an override, weights parse via `parseFsrsWeights` from settings.
  - Skill mastery updates route through `applySkillResponse` (DISC-375); the review service never writes mastery rows itself.
  - XP awards go through the shared `awardXp` repo helper with the `XP_REWARDS` table, never ad-hoc point math in the service.
  - Streak updates preserve both current and best records (DEF-001); a review can never lower the recorded best streak.
  - Everything happens inside `withTransaction`: the result is either fully applied or fully absent, and the returned `ReviewResult` carries card before/after, the revlog row, streak state, XP, and Elo together.
- **Acceptance:**
  - [ ] A payload with only `cardId` and `grade` succeeds using the documented defaults.
  - [ ] Forcing a failure mid-review (for example an invalid weight list) leaves card, revlog, streak, XP, and mastery all unchanged.
  - [ ] All four client surfaces produce identical revlog rows for the same card, grade, and timestamp.
  - [ ] A streak-breaking day never decreases the best-streak column.
- **Baseline:** [x] Implemented: `packages/db/src/review-service.ts` shipped and shared by all four surfaces.
- **Dependencies:** DISC-374, DISC-375.
- **Notes:** Predicted retrievability (Feature 10) is computed here from the same state transition, not estimated in the UI.

### DISC-377 Idempotent seed contract

- **What it does:** `npm run db:seed` fills curated content (quotes, mnemonic tables, distraction-app defaults, achievements, settings defaults) and is safe to run any number of times: missing rows are added, existing rows are never touched, so user edits and favorites survive every re-seed.
- **Repo placement:** `packages/db/src/seed.ts`.
- **Rules:**
  - Idempotency is the contract: re-running seed after user modifications must not overwrite, reorder, or duplicate any row the user has touched.
  - Curated content is identified by stable keys, and inserts happen only for keys absent from the database.
  - Quote policy is famous, widely documented quotes only; where attribution is popular but loose, the context field says "commonly attributed" and the app never presents a loose attribution as documented.
  - Quote tags come from a closed set: discipline, learning, persistence, focus, mastery, curiosity.
  - Achievements come from the shared `ACHIEVEMENTS` constant in `@learning-hub/core`; seed never defines its own achievement list.
  - Mnemonic defaults come from `DEFAULT_MNEMONICS` in starter-catalog.ts, keeping the CLI seed and the in-app starter library on one source of truth.
- **Acceptance:**
  - [ ] Running seed twice produces identical row counts.
  - [ ] Editing a seeded quote, then re-seeding, preserves the edit.
  - [ ] Every quote with a loose attribution carries the "commonly attributed" wording in its context field.
  - [ ] Every seeded quote tag is a member of the closed tag set.
- **Baseline:** [x] Implemented: `packages/db/src/seed.ts` shipped and documented as idempotent in its header.
- **Dependencies:** DISC-378 (the catalog it shares defaults with).
- **Notes:** The seed path targets Node only; the runtime-neutral equivalent for native apps is the starter catalog.

### DISC-378 Runtime-neutral starter catalog

- **What it does:** starter-catalog.ts delivers the in-app starter content (100+ learning-science quotes, Major and PAO mnemonic tables, distraction defaults, achievements, and 3 complete LHCF starter courses) identically on Node (db:seed, web API routes, CLI, MCP) and inside the Tauri webview worker on sqlite-wasm/OPFS, so mobile and desktop learners get the full library with zero CLI.
- **Repo placement:** `packages/db/src/starter-catalog.ts`.
- **Rules:**
  - The catalog must stay runtime-neutral: no Node built-ins, no fs access, so it runs unchanged inside the web worker (this is what keeps it compatible with the Tauri alias shims).
  - Every LHCF course passes `validateLhcf` from `@learning-hub/core/curriculum` before import; invalid course data fails the catalog load, never imports partially.
  - Course import goes through `importCurriculum` in the curriculum repo, which returns a `CurriculumImportReport`; the catalog never inserts course rows directly.
  - Writes run inside `withTransaction`, matching the same atomicity contract as the review engine.
  - Content additions land in this one module; duplicating curated lists into app code forks the source of truth and is rejected in review.
  - The catalog shares its quote tuples and mnemonic defaults with seed.ts conventions so CLI-seeded and app-seeded databases converge.
- **Acceptance:**
  - [ ] Importing the catalog in a sqlite-wasm worker context succeeds with no Node API available.
  - [ ] Corrupting one LHCF course field fails validation and imports nothing from that course.
  - [ ] The three starter courses appear after catalog import on a fresh database.
  - [ ] A database seeded by CLI and one seeded in-app show the same curated quote set.
- **Baseline:** [x] Implemented: `packages/db/src/starter-catalog.ts` shipped with the curated content inline.
- **Dependencies:** DISC-363 (the wasm driver it runs on in the webview), DISC-374.
- **Notes:** The curated quote text lives in the repo; keep quote edits in pull requests reviewable like any content change.
