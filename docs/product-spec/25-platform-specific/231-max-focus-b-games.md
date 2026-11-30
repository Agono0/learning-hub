# Platform: max focus B, games, goals, habits

Grounded in `apps/web/src/server/handlers/{focus/max/extend,focus/max/history,games,goals,habits}/route.ts` (read this session).

### PLAT-1565 Max focus extend route contract

- **What it does:** focus/max/extend/route.ts (28 lines) extends a running Max Focus session.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/extend/route.ts`.
- **Rules:**
  - extraMinutes pushes the planned end out, clamped to the absolute 4-hour hard cap; refused while an early-exit is pending, since extending mid-reflection would let a session outrun its own gate; the math lives in the repo (`extendMaxFocusSession`) so web, MCP, and CLI share one extension rule.
  - The header's M2-04 ticket label is recorded descriptively.
- **Acceptance:**
  - [ ] Extensions clamp to the 4-hour cap.
  - [ ] Pending exit blocks extension.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/max/extend/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/focus-lock`; `@learning-hub/db`.
- **Notes:** One shared rule across three surfaces.

### PLAT-1566 Max focus history route contract

- **What it does:** focus/max/history/route.ts (22 lines) returns recent Max Focus sessions plus exit reflections from the append-only friction log.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/history/route.ts`.
- **Rules:**
  - Data lives in the repo so MCP and CLI reuse it unchanged; the friction log is append-only (the header's numbered rule citation and M2-04/M2-25 labels are recorded descriptively).
- **Acceptance:**
  - [ ] History reads identically across surfaces.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/max/history/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` focus repos.
- **Notes:** Powers the focus page's history section.

### PLAT-1567 Games route contract

- **What it does:** games/route.ts (106 lines) is the matching-pairs game.
- **Repo placement:** `apps/web/src/server/handlers/games/route.ts`.
- **Rules:**
  - GET returns playable pairs via `generateMatchingPairs`; POST derives one FSRS grade from round accuracy through core `gradeForAccuracy`, then runs the canonical engine once via `executeBatchReview` over the played cards; one atomic BEGIN IMMEDIATE transaction covers cards, revlog, xp_events, streak, and Elo/BKT mastery.
- **Acceptance:**
  - [ ] One grade derives from accuracy, never per-pair grading.
  - [ ] The batch writes in one transaction.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/games/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` game grading; `@learning-hub/db` batch review.
- **Notes:** Boss-fight sibling is PLAT-1465's cohort.

### PLAT-1568 Goals route contract

- **What it does:** goals/route.ts (62 lines) lists and creates WOOP goals.
- **Repo placement:** `apps/web/src/server/handlers/goals/route.ts`.
- **Rules:**
  - Creation validates through core `validateWoopGoal` with the MAX_IF_THEN_CHARS cap; listing returns newest first.
- **Acceptance:**
  - [ ] If-then plans respect the character cap.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/goals/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` WOOP validation; `@learning-hub/db`.
- **Notes:** Goal [id] detail is PLAT-1465's cohort; implementation intentions kin.

### PLAT-1569 Habits route contract

- **What it does:** habits/route.ts (62 lines) lists habits with chain order, today's state, solidifying stage, and the 90-day log dates; creates habits.
- **Repo placement:** `apps/web/src/server/handlers/habits/route.ts`.
- **Rules:**
  - `all=1` includes archived; tzOffset localizes "today"; creation validates through core `validateHabit`.
- **Acceptance:**
  - [ ] Today resolves against the client timezone offset.
  - [ ] The log window is 90 days.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/habits/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` habit validation; `@learning-hub/db`.
- **Notes:** Check-in sub-route follows in the next pass.
