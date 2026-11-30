# Database test-encoded contracts: timeline, world, social and goals repos

Grounded in `packages/db/tests/{timeline-repo,world-repo,social-repo,goals-quests-repo}.test.ts` (headers and imports read this session).

### DISC-474 Timeline repo test contract

- **What it does:** tests/timeline-repo.test.ts pins the activity timeline's merge behavior over real databases: `getActivityTimeline` plus the `humanize` display helper.
- **Repo placement:** `packages/db/tests/timeline-repo.test.ts`.
- **Rules:**
  - Tests run against real temporary databases through production `initDb`, not in-memory fakes of the ledgers.
  - The timeline merges its source tables (focus_sessions, forest_plots, friction_events, and the rest of the DISC-433 source set) into one ordered stream.
  - `humanize` converts machine codes to display text as part of the tested surface, not an untested afterthought.
  - Entries from different sources interleave by their underlying fact timestamps; no source clusters ahead of another by insertion order.
  - The suite asserts absence as well as presence: a database with no activity returns an empty timeline, not an error.
- **Acceptance:**
  - [ ] A database with one focus session and one friction event returns both, ordered by time.
  - [ ] Raw snake_case codes never appear in titles.
  - [ ] An empty database returns an empty list.
- **Baseline:** [x] Implemented: `packages/db/tests/timeline-repo.test.ts` shipped.
- **Dependencies:** DISC-433.
- **Notes:** Timeline correctness matters because it is the user's receipt for everything the app recorded.

### DISC-475 World economy test contract

- **What it does:** tests/world-repo.test.ts pins the world economy: forest plots, the coin ledger, the market catalog, and the user avatar.
- **Repo placement:** `packages/db/tests/world-repo.test.ts`.
- **Rules:**
  - Coin balance derives from the ledger (`getCoinBalance` over `getCoinTransactions`); the test asserts balance equals the summed ledger, never a cached column.
  - The market catalog (`getMarketCatalog`) is data-driven and complete: every purchasable appears with its price, and purchases post ledger entries.
  - Forest plots (`addForestPlot`, `getForestPlots`) persist placement that the 3D layer renders (PLAT-985).
  - The avatar (`getUserAvatar`) round-trips its configuration; an unset avatar returns the documented default, not null-crash.
  - Tests use real temporary databases so the economy runs against production DDL.
- **Acceptance:**
  - [ ] A purchase decreases the balance by exactly its catalog price.
  - [ ] Balance always equals the ledger sum, checked after mixed earns and spends.
  - [ ] The default avatar reads correctly on a fresh database.
- **Baseline:** [x] Implemented: `packages/db/tests/world-repo.test.ts` shipped.
- **Dependencies:** DISC-403, DISC-449 (the ledger is in the append-only family).
- **Notes:** Balance-from-ledger is the auditability rule; a balance column would be a second source of truth.

### DISC-476 Social repo test contract

- **What it does:** tests/social-repo.test.ts pins the social layer: friends, boss battle records, and the shareable stats envelope.
- **Repo placement:** `packages/db/tests/social-repo.test.ts`.
- **Rules:**
  - Friends add and delete symmetrically through the repo (`addFriend`, `deleteFriend`); the suite asserts both directions on the `friends` table.
  - The stats envelope (`generateUserStatsEnvelope`) is the only shape social surfaces share; levels inside it compute through core's `computeLevel` and days through core's `dayKey`.
  - Boss battle records (`bossBattles`) persist outcomes that the social surfaces read back unchanged.
  - The suite resets between cases (fresh temp databases), so social tests never leak state into each other.
  - Deleting a friend does not delete shared history; battle records survive friendship changes.
- **Acceptance:**
  - [ ] The envelope's level equals core's `computeLevel` of the same XP.
  - [ ] A deleted friend cannot be re-read through the repo.
  - [ ] Battle history survives unfriending.
- **Baseline:** [x] Implemented: `packages/db/tests/social-repo.test.ts` shipped.
- **Dependencies:** DISC-404, DISC-402, DISC-369.
- **Notes:** One envelope shape keeps every social surface (profile, compare, share) rendering the same numbers.

### DISC-477 Goals and quests test contract

- **What it does:** tests/goals-quests-repo.test.ts pins goals, if-then plans, quest completion, and the achievement catalog.
- **Repo placement:** `packages/db/tests/goals-quests-repo.test.ts`.
- **Rules:**
  - Goals and if-then plans are separate entities with separate lifecycles (`createGoal`/`deleteGoal`, `createIfThenPlan`/`deleteIfThenPlan`); a plan is not a goal field.
  - The achievement catalog is ensured, not assumed: `ensureAchievementCatalog` seeds missing catalog rows and is safe to run repeatedly.
  - Quest completion (`completeQuestItem`) is idempotent: completing the same item twice does not double-count.
  - Deletion removes the goal or plan without touching achievement history.
  - The suite covers the unhappy paths (deleting what does not exist, completing twice) as first-class cases.
- **Acceptance:**
  - [ ] Ensuring the catalog twice leaves one row per achievement.
  - [ ] Double-completing a quest item counts once.
  - [ ] Deleting a goal leaves earned achievements intact.
- **Baseline:** [x] Implemented: `packages/db/tests/goals-quests-repo.test.ts` shipped.
- **Dependencies:** DISC-390, DISC-400.
- **Notes:** Idempotent completion matters because quest state syncs across devices; retries are expected, not exceptional.
