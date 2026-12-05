# Platform: API handlers D (collaborative, commitments, complex problem solving, context variability, contrasting)

**Status:** reachable - `apps/web/src/server/handlers/collaborative/route.ts` exists and the import graph reaches it; `apps/web/tests/contrasting-route.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{collaborative/route.ts,commitments/route.ts,complex-problem-solving/route.ts,context-variability/route.ts,contrasting/route.ts}` (read this session).

### PLAT-1465 Collaborative route contract

- **What it does:** collaborative/route.ts (99 lines) is the runtime-neutral handler for the collaborative scripts and transactive discourse studio.
- **Repo placement:** `apps/web/src/server/handlers/collaborative/route.ts`.
- **Rules:**
  - Compute delegates to core: `CANONICAL_COLLABORATIVE_SCENARIOS`, `evaluateCollaborativeDiscourse`, `generateCollaborativePeerTurn`, `generateCollaborativeFSRSDeck`, with the `DiscourseSubmissionSchema` zod boundary.
  - The header cites King 1997 and 1999 (guided reciprocal questioning), Weinberger and Fischer 2006 (CSCL macro-scripts), and Berkowitz and Gibbs 1983 (transactive discourse analysis) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Submissions validate against the discourse schema before evaluation.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/collaborative/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` collaborative engine.
- **Notes:** Pairs with the reciprocal teaching studio (PLAT-1446).

### PLAT-1466 Commitments route contract

- **What it does:** commitments/route.ts (81 lines) is `/api/commitments`: commitment contracts plus this week's honest report.
- **Repo placement:** `apps/web/src/server/handlers/commitments/route.ts`.
- **Rules:**
  - GET takes `tzOffset` and returns contracts with the week's report via `listCommitments`; mutations go through `createCommitment`, `updateCommitment`, and `deleteCommitment` in `@learning-hub/db` with zod-validated bodies.
- **Acceptance:**
  - [ ] GET returns contracts and the weekly report for the given timezone offset.
  - [ ] Create validates a title.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/commitments/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` commitments repo; `@/lib/api`.
- **Notes:** The honest-report wording comes from the route comment.

### PLAT-1467 Complex problem solving route contract

- **What it does:** complex-problem-solving/route.ts (92 lines) is the runtime-neutral handler for the CPS micro-world studio.
- **Repo placement:** `apps/web/src/server/handlers/complex-problem-solving/route.ts`.
- **Rules:**
  - Compute delegates to core: `getMicroWorldScenario`, `listMicroWorldScenarios`, `simulateMicroWorldStep`, `evaluateCPSSession`, `generateCPSFSRSDeck`, with `MicroWorldStateSchema` and `CPSSessionEvaluationSchema` zod boundaries.
  - The header cites Dorner 1996 (the logic of failure), Frensch and Funke 1995, and Rasmussen 1983 (skills, rules, knowledge framework) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] State payloads validate before simulation steps run.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/complex-problem-solving/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/complex-problem-solving`.
- **Notes:** Server side of the studio in PLAT-1413.

### PLAT-1468 Context variability route contract

- **What it does:** context-variability/route.ts (109 lines) is `/api/context-variability`: where and when the learner studies, performance goals, and an audit of whether recall travels across contexts.
- **Repo placement:** `apps/web/src/server/handlers/context-variability/route.ts`.
- **Rules:**
  - GET returns the audit, report, open session, recent sessions, and goals; POST starts, ends, or logs a session and adds or archives a goal.
  - Cards, schedules, and reviews are never changed here, per the header.
  - Domain errors surface as `ContextLimitError` and `ContextValidationError` from the db layer.
- **Acceptance:**
  - [ ] No mutation path touches cards, schedules, or reviews.
  - [ ] Only one session is open at a time.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/context-variability/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` context repos; `@/lib/api`.
- **Notes:** Read-mostly telemetry surface.

### PLAT-1469 Contrasting route contract

- **What it does:** contrasting/route.ts (77 lines) is the runtime-neutral handler for contrasting cases: GET retrieves all canonical case sets; POST evaluates the learner's invented metric (FDRS, IMI, PFRI, CDTS indices) and generates calibrated FSRS-6 decks.
- **Repo placement:** `apps/web/src/server/handlers/contrasting/route.ts`.
- **Rules:**
  - Compute delegates to core: `CANONICAL_CONTRASTING_SETS`, `evaluateContrastingAttempt`, with the `InventedMetricSubmissionSchema` zod boundary.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] GET returns the canonical sets; POST evaluates and can export.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/contrasting/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` contrasting engine.
- **Notes:** Server side of the studio in PLAT-1447.
