# Device sync: API handlers H (focus session end, free recall, friction, fsrs optimize, boss battles)

Grounded in `apps/web/src/server/handlers/{focus/[id]/route.ts,free-recall/route.ts,friction/route.ts,fsrs/optimize/route.ts,games/boss/route.ts}` (read this session).

### DISC-966 Focus session end route contract

- **What it does:** focus/[id]/route.ts (82 lines) ends a focus session by id.
- **Repo placement:** `apps/web/src/server/handlers/focus/[id]/route.ts`.
- **Rules:**
  - The end payload validates with zod: optional actualMinutes (minimum 0), leaks (non-negative int), completed flag, mood (1-5), and notes.
  - Ending runs in `withTransaction`, awards XP through `awardXp` with `XP_REWARDS` from core, updates the streak in the same transaction, ensures plugins are loaded, and emits on the core eventBus.
- **Acceptance:**
  - [ ] XP award, session update, and streak update commit atomically.
  - [ ] A completion event emits after the write.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; core XP and eventBus; `@/lib/plugins`.
- **Notes:** Client timer side is PLAT-1408 and DISC-902.

### DISC-967 Free recall route contract

- **What it does:** free-recall/route.ts (54 lines) is `/api/free-recall`: stateless free-recall (brain dump) scoring.
- **Repo placement:** `apps/web/src/server/handlers/free-recall/route.ts`.
- **Rules:**
  - Runs on Node and in the native webview worker; logic lives in `@learning-hub/core/free-recall`: `scoreRecall`, `splitIdeaUnits`, `gapList`, `gapsToEiFacts`, `nextStep`, `suggestedDelayMinutes`, with the `passageSchema` zod boundary.
- **Acceptance:**
  - [ ] A passage plus recall text scores through core.
  - [ ] Gaps can convert into elaborative-interrogation facts.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/free-recall/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/free-recall`.
- **Notes:** Stateless; clients keep their own state.

### DISC-968 Friction route contract

- **What it does:** friction/route.ts (54 lines) is `/api/friction`: recent gate outcomes for the honesty log.
- **Repo placement:** `apps/web/src/server/handlers/friction/route.ts`.
- **Rules:**
  - GET returns the 20 most recent friction events from the `frictionEvents` table, newest first.
  - Writes validate with zod and insert through drizzle.
- **Acceptance:**
  - [ ] GET returns at most 20 events, newest first.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/friction/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` frictionEvents.
- **Notes:** The honesty-log framing comes from the route comment.

### DISC-969 FSRS optimize route contract

- **What it does:** fsrs/optimize/route.ts (50 lines) is `/api/fsrs/optimize`: FSRS-6 evaluation, the in-app 21-weight optimizer, custom parameter import/reset, and optional card history rescheduling.
- **Repo placement:** `apps/web/src/server/handlers/fsrs/optimize/route.ts`.
- **Rules:**
  - GET with an optional deckId returns baseline vs active Log-Loss, 10-bin RMSE, retention, and custom weights via `getFsrsStatus`.
  - POST validates a zod body: optional deckId, mode optimize, set, or reset (default optimize), optional weights against `fsrsWeightsSchema`, desiredRetention, and reschedule; work runs through `optimizeAndPersistFsrs` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Custom weights validate against the FSRS weights schema before persisting.
  - [ ] Rescheduling happens only when explicitly requested.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/fsrs/optimize/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` FSRS optimizer; core weights schema.
- **Notes:** Metrics display kit-ized in PLAT-1428.

### DISC-970 Boss battles route contract

- **What it does:** games/boss/route.ts (34 lines) is `/api/games/boss`: solo boss battles derived from revlog.
- **Repo placement:** `apps/web/src/server/handlers/games/boss/route.ts`.
- **Rules:**
  - GET returns the active boss battle; POST validates an action enum of start or sync with an optional bossKey.
  - The roster comes from `BOSS_ROSTER` in `@learning-hub/core/boss`; state lives in `@learning-hub/db` (`getActiveBossBattle`, `startBossBattle`, `syncBossBattleProgress`).
- **Acceptance:**
  - [ ] Starting requires a roster bossKey.
  - [ ] Sync derives progress from revlog, not client claims.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/games/boss/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/boss`; `@learning-hub/db`.
- **Notes:** Progress derivation from revlog matches the arena honesty rules (DISC-952).
