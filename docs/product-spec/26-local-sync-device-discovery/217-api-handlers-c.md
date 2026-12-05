# Device sync: API handlers C (canvas, cards, causal, cognitive difficulty audit, cognitive load)

**Status:** reachable - `apps/web/src/server/handlers/canvas/route.ts` exists and the import graph reaches it; `apps/web/tests/causal-route-actions.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{canvas/route.ts,cards/route.ts,causal/route.ts,cognitive/difficulty-audit/route.ts,cognitive-load/route.ts}` (read this session).

### DISC-956 Canvas route contract

- **What it does:** canvas/route.ts (27 lines) is `/api/canvas`: freeform JSON canvases (items plus edges) with full CRUD.
- **Repo placement:** `apps/web/src/server/handlers/canvas/route.ts`.
- **Rules:**
  - GET lists up to 50 canvases through `listCanvases`; POST validates a create schema (optional title, scope, positive-integer scopeId) and creates through `@learning-hub/db`.
- **Acceptance:**
  - [ ] Create validates scopeId as a positive integer.
  - [ ] List returns at most 50 rows.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/canvas/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` canvas repo; `@/lib/api` readJson and withRoute.
- **Notes:** Canvas content is freeform JSON by design.

### DISC-957 Cards route contract

- **What it does:** cards/route.ts (185 lines) is `/api/cards`: browse cards with filters (deck, tags, FSRS state) and create cards with a Wozniak linter pass whose results return for the editor panel.
- **Repo placement:** `apps/web/src/server/handlers/cards/route.ts`.
- **Rules:**
  - Card formats are the fixed union: basic, cloze, mcq, typein, occlusion, proof_step, grammar, matching, and the remaining listed formats.
  - Creation runs `lintCard` and `validateCardContent` from core, returns lint results alongside the card, wraps writes in `withTransaction`, and emits on the core eventBus.
- **Acceptance:**
  - [ ] An invalid format is rejected by validation.
  - [ ] A created card returns its lint results.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cards/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; core lint and validation; `@/lib/api`.
- **Notes:** Card storage internals are covered in the DISC-797 series.

### DISC-958 Causal route contract

- **What it does:** causal/route.ts (127 lines) is the runtime-neutral handler for the structural causal modeling and counterfactual simulator.
- **Repo placement:** `apps/web/src/server/handlers/causal/route.ts`.
- **Rules:**
  - GET retrieves the standard educational SCM, diagnostic questions, and default states; POST executes Level 2 intervention simulation, Level 3 counterfactual evaluation, d-separation analysis, or curriculum bridge.
  - Compute delegates to core: `createStandardEducationSCM`, `simulateIntervention`, `evaluateCounterfactual`, `checkDSeparation`, `evaluateBackdoorAdmissibility`, with zod at the boundary.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Each POST action validates and returns its core-computed result.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/causal/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` causal engine.
- **Notes:** Pairs with the counterfactual studio (PLAT-1395).

### DISC-959 Cognitive difficulty audit route contract

- **What it does:** cognitive/difficulty-audit/route.ts (71 lines) is `/api/cognitive/difficulty-audit`: a Dunlosky et al. 2013 technique audit over the learner's real review telemetry.
- **Repo placement:** `apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts`.
- **Rules:**
  - GET derives the measured behavior stream from the last 7 days of revlog (retrieval minutes, per-day distribution, deck-interleaving runs) and returns it with spacing and interleaving audits; the technique mix is not derivable from telemetry, so the response says so honestly and returns the self-report prompt catalog instead of fake minutes, per the header.
  - POST accepts self-reported technique minutes (zod-validated) plus the measured stream recomputed server-side (never trusted from the client), and returns the integrated audit: dividend, fluency-illusion risk, spacing and interleaving verdicts, substitution plan, composite.
  - Framework citations are the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] GET never fabricates technique minutes.
  - [ ] POST recomputes the measured stream server-side.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` audit engines; revlog via `@learning-hub/db`.
- **Notes:** The measured-vs-self-report split is the honesty core.

### DISC-960 Cognitive load route contract

- **What it does:** cognitive-load/route.ts (134 lines) is the runtime-neutral handler for the CLT and flow studio: GET retrieves calibrated benchmark scenarios and baseline profiles; POST evaluates telemetry into tripartite load, Paas 2D efficiency, flow channel, scaffolding, and FSRS-6 modulation.
- **Repo placement:** `apps/web/src/server/handlers/cognitive-load/route.ts`.
- **Rules:**
  - Compute delegates to `@learning-hub/core/cognitive-load`: `CALIBRATED_COGNITIVE_LOAD_SCENARIOS` and `evaluateComprehensiveCognitiveLoad`, with zod at the boundary.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] GET returns the calibrated scenarios.
  - [ ] POST returns the comprehensive evaluation (DISC-941 engine).
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive-load/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/cognitive-load` (DISC-941).
- **Notes:** Client side is the cognitive load studio (PLAT-1445) and HUD (DISC-897).
