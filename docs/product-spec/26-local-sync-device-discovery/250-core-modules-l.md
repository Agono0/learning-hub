# Device sync: core modules L (games, generation, GKT, guilds, habits)

**Status:** reachable - `packages/core/src/games.ts` exists and the import graph reaches it; `packages/core/tests/games.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{games.ts,generation/index.ts,gkt/index.ts,guilds/index.ts,habits.ts}` (read this session).

### DISC-1121 Games generation contract

- **What it does:** `packages/core/src/games.ts` (259 lines) generates learning games (matching pairs and category mapping) from card content.
- **Repo placement:** `packages/core/src/games.ts`.
- **Rules:**
  - Pure module, safe for client bundles; consumes minimal card rows; uses `replaceClozeMarkers` from `./cards` and XP_REWARDS from `./xp`.
- **Acceptance:**
  - [ ] Games derive from card content only.
- **Baseline:** [x] Implemented: `packages/core/src/games.ts` shipped.
- **Dependencies:** `./cards`, `./xp`.
- **Notes:** Generator behind PLAT-1567.

### DISC-1122 Generation effect engine contract

- **What it does:** `packages/core/src/generation/index.ts` (238 lines) is the generation effect engine.
- **Repo placement:** `packages/core/src/generation/`.
- **Rules:**
  - The header grounds it in Slamecka and Graf 1978, Bjork and Bjork 2011 (desirable difficulties), and McDaniel et al. 2009 (the testing effect), recorded descriptively.
- **Acceptance:**
  - [ ] Ladders and trials follow the engine schemas.
- **Baseline:** [x] Implemented: `packages/core/src/generation/` shipped.
- **Dependencies:** zod.
- **Cross-references:** DISC-648 pins the test file.
- **Notes:** Engine behind PLAT-1544; composed by the doctor in PLAT-1618.

### DISC-1123 GKT engine contract

- **What it does:** `packages/core/src/gkt/index.ts` (224 lines) is the graph knowledge tracing and prerequisite DAG engine.
- **Repo placement:** `packages/core/src/gkt/`.
- **Rules:**
  - Recorded capabilities: BKT with bidirectional DAG propagation (Nakagawa et al. 2019, Corbett and Anderson 1995, recorded descriptively), root-cause misconception diagnosis (failure on an advanced concept blames upstream prerequisites), topological sorting, and cycle prevention.
- **Acceptance:**
  - [ ] Blame propagates upstream on failure.
  - [ ] Cycles are prevented.
- **Baseline:** [x] Implemented: `packages/core/src/gkt/` shipped.
- **Dependencies:** zod.
- **Notes:** Engine behind PLAT-1545.

### DISC-1124 Guilds engine contract

- **What it does:** `packages/core/src/guilds/index.ts` (158 lines) is the multiplayer guilds, 1v1 duels, and seasonal progression engine.
- **Repo placement:** `packages/core/src/guilds/`.
- **Rules:**
  - Recorded domain logic: guild clan leveling and pooled XP milestone formulas, duel speed-scoring and Elo recalculation, and the 30-tier seasonal pass progression; roles validate against leader, officer, member.
- **Acceptance:**
  - [ ] Duel scoring recalculates Elo.
- **Baseline:** [x] Implemented: `packages/core/src/guilds/` shipped.
- **Dependencies:** zod.
- **Notes:** Engine behind PLAT-1583 and DISC-1068.

### DISC-1125 Habits helpers contract

- **What it does:** `packages/core/src/habits.ts` (161 lines) is habit domain helpers: the cue/craving/response/reward loop, habit stacking, solidifying stages, and the dopamine menu.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Rules:**
  - Pure helpers; the DB layer owns persistence (habits, habit_logs); the header attributes the loop model to Clear and Duhigg, recorded descriptively; uses `hashString` from `./math` and `dateKeyOf` from `./streaks`.
- **Acceptance:**
  - [ ] No persistence in core.
- **Baseline:** [x] Implemented: `packages/core/src/habits.ts` shipped.
- **Dependencies:** `./math`, `./streaks`.
- **Notes:** Engine behind PLAT-1569 and DISC-1051.
