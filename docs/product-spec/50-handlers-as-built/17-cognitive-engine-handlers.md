# 50.17 Cognitive engine handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/cognitive/{dual-coding,feynman-eval,flow-state,generation,gkt,interleaving,structural-invariance}/route.ts` and the core functions they name. None of these seven routes has an inventory entry in `26-local-sync-device-discovery/` (checked 215 to 232), so this file is their first spec coverage. Nothing here was run; every rule was read in code.

Shared shape: each GET is a no-input demonstration or a light projection of the engine, each POST evaluates the caller's input through a pure core function and answers `{ ok: true, ... }`. Only `gkt` persists. The sibling file `16-cognitive-telemetry-handlers.md` covers the six telemetry-backed routes.

### CNI-101 Dual coding viability

- **Parent / sub-features:** CNI (cognitive engine handlers). Children: CNI-102..107.
- **What it does:** `GET /api/cognitive/dual-coding` analyzes a text snippet for dual-coding viability; `POST` evaluates composite retention with the caller's modality flags.
- **Rules and edge cases:**
  1. GET coerces `cardId` (optional positive int) and `text` (default `''`) from the query; an empty text analyzes the literal string `Concept definition` with `hasImage` and `hasDiagram` false, so the demo always produces an analysis.
  2. POST requires `text` min 1; `hasImage`, `hasDiagram`, `verbalRetention` and `visualRetention` (0..1) are optional and pass straight to `analyzeDualCoding`.
  3. `cardId` is carried into the analysis but no card row is read on either verb; the analysis is text based.
- **Data:** none.
- **API and events:** `GET/POST /api/cognitive/dual-coding`. No events.
- **UI:** `apps/web/src/components/DualCodingAnalyzer.tsx` (sends the first 400 characters of the text).
- **Repo placement:** the route above; `analyzeDualCoding` in `packages/core`.
- **Dependencies:** the card content editors that embed the analyzer.
- **Acceptance:**
  - [ ] GET with no params answers 200 with an analysis.
  - [ ] POST without `text` answers 400.
- **Test plan:** `apps/web/tests/cognitive-dual-coding-flow-api.test.ts` covers this route and flow-state.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** the analysis is text based; Arabic text passes through unchanged.

### CNI-102 Feynman teach-back evaluation

- **Parent / sub-features:** CNI. Parent CNI-101.
- **What it does:** `GET /api/cognitive/feynman-eval` returns a sample diagnostic report; `POST` evaluates the learner's explanation against Flesch-Kincaid and Rozenblit-Keil metrics.
- **Rules and edge cases:**
  1. GET is a fixed demo: the concept "Electric Current" with a water-pipe analogy explanation and `initialConfidence: 4`, evaluated live on every call (no caching).
  2. POST validates `feynmanEvaluationInputSchema` from core and returns `evaluateFeynmanExplanation(input)` under `report`.
  3. Nothing is stored; re-teaching the same concept is a fresh evaluation each time.
- **Data:** none.
- **API and events:** `GET/POST /api/cognitive/feynman-eval`. No events.
- **UI:** the feynman page posts at `apps/web/app/feynman/page.tsx` line 107.
- **Repo placement:** the route above; `evaluateFeynmanExplanation`, `feynmanEvaluationInputSchema` in `packages/core`.
- **Dependencies:** `/api/ai/feynman/grade` (the AI grading sibling, not yet specced as-built).
- **Acceptance:**
  - [ ] GET always returns the same report shape for the fixed sample.
  - [ ] POST with a missing explanation answers 400.
- **Test plan:** `apps/web/tests/cognitive-feynman-api.test.ts`.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** readability metrics are computed by core; their meaning for Arabic explanations is a core question, not enforced here.

### CNI-103 Flow state assessment

- **Parent / sub-features:** CNI. Parent CNI-101.
- **What it does:** `GET /api/cognitive/flow-state` gives a quick assessment from elapsed minutes and accuracy; `POST` evaluates full session telemetry.
- **Rules and edge cases:**
  1. GET coerces `elapsedMinutes` (min 0, default 0) and `accuracy` (0..1, default 0.85) and synthesizes the remaining telemetry: both latencies fixed at 2500 ms and `cardsAnswered` estimated as `round(elapsedMinutes * 2)`. The quick assessment is therefore a projection, not measured data.
  2. POST validates `sessionTelemetrySchema` from core and returns `evaluateFlowState(body)` under `flow`.
  3. Both verbs answer with the same field name: `{ ok: true, flow: evaluation }`.
- **Data:** none.
- **API and events:** `GET/POST /api/cognitive/flow-state`. No events.
- **UI:** covered with dual-coding in `apps/web/tests/cognitive-dual-coding-flow-api.test.ts`.
- **Repo placement:** the route above; `evaluateFlowState`, `sessionTelemetrySchema` in `packages/core`.
- **Dependencies:** CGT-102 (the measured telemetry source).
- **Acceptance:**
  - [ ] GET with `accuracy=1.5` answers 400.
  - [ ] The response field is `flow` on both verbs.
- **Test plan:** the named test file.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described; the synthesized GET telemetry is flagged so no one reads it as measured.
- **Arabic and RTL:** no direction-specific behavior.

### CNI-104 Generation effect: ladders and trials in one POST

- **Parent / sub-features:** CNI. Parent CNI-101.
- **What it does:** `GET /api/cognitive/generation` returns a sample generation ladder; `POST` either builds a tiered ladder or scores a generation trial, picked by body shape.
- **Rules and edge cases:**
  1. The POST body is read once as an open record, then dispatched: a body containing BOTH `userAttempt` and `expectedAnswer` parses against `generationTrialInputSchema` and scores via `evaluateGenerationTrial`; anything else parses against the ladder schema (`concept`, `explanation`, `tier` defaulting to `stem_completion`) and builds via `createGenerationLadder`.
  2. A body that has one of the two trial keys but not the other falls into the ladder branch and fails there with 400 `Invalid request body` listing the zod issues (path and message).
  3. Both failure shapes throw `ApiError(400, 'Invalid request body', issues)`; malformed JSON is 400 from `readJson` before dispatch.
  4. GET's sample ladder is the fixed concept "Active Recall" at the `stem_completion` tier.
- **Data:** none.
- **API and events:** `GET/POST /api/cognitive/generation`. No events.
- **UI:** the games page posts ladders and trials at `apps/web/app/games/page.tsx` lines 459 and 469.
- **Repo placement:** the route above; `createGenerationLadder`, `evaluateGenerationTrial`, `generationTierEnum` in `packages/core`.
- **Dependencies:** the games arena.
- **Acceptance:**
  - [ ] A body with `userAttempt` but no `expectedAnswer` answers 400 with issues.
  - [ ] `tier` omitted builds a stem-completion ladder.
- **Test plan:** `apps/web/tests/cognitive-generation-api.test.ts`.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** the trial comparison logic is core-defined; Arabic answers pass through unchanged.

### CNI-105 Graph Knowledge Tracing: the one cognitive route that persists

- **Parent / sub-features:** CNI. Parent CNI-101.
- **What it does:** `GET /api/cognitive/gkt` returns the concept DAG topologically sorted; `POST` mutates the graph (`upsert_node`, `add_edge`) or propagates one review outcome through it (`evaluate_review`).
- **Rules and edge cases:**
  1. GET takes an optional `courseId` scope and returns nodes topologically sorted (`topologicalSortGkt`) with the edges.
  2. `upsert_node` writes `id`, `title`, `description`, `masteryProb` and optional `courseId` through `upsertConceptDagNode`.
  3. `add_edge` requires both concepts to exist (404 `both concepts must exist before they can be linked`) and refuses cycles with 409 `that link would create a prerequisite cycle`, checked against the WHOLE graph because prerequisites may span courses.
  4. `evaluate_review` looks up the node in the course scope (404 `concept not found`), runs `propagateGktBelief` (BKT update plus upstream blame and downstream credit), persists the updated masteries atomically, and returns `updatedMasteries` plus a `rootCauseAlert` naming the weakest prerequisite.
- **Data:** reads and writes the concept DAG tables.
- **API and events:** `GET/POST /api/cognitive/gkt`. No events.
- **UI:** the constellation page drives all three actions (`apps/web/app/constellation/page.tsx` lines 114, 155, 169, 186).
- **Repo placement:** the route above; `getConceptDag`, `upsertConceptDagNode`, `addConceptDagEdge`, `updateNodeMasteries` in `packages/db`; `propagateGktBelief`, `topologicalSortGkt`, `wouldIntroduceCycle` in `packages/core`.
- **Dependencies:** the curriculum graph handlers (dependencies and remedial, not yet specced as-built).
- **Acceptance:**
  - [ ] An edge that closes a cycle answers 409 and stores nothing.
  - [ ] Linking two missing concepts answers 404.
  - [ ] A failed review lowers the node's mastery and credits upstream prerequisites.
- **Test plan:** `apps/web/tests/cognitive-expansion-routes.test.ts` and the constellation page tests cover the actions.
- **Sources:** the route file (read); test files by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### CNI-106 Interleaving schedule computation

- **Parent / sub-features:** CNI. Parent CNI-101.
- **What it does:** `GET /api/cognitive/interleaving` returns a fixed five-item demonstration; `POST` computes the interleaved sequence for the caller's items.
- **Rules and edge cases:**
  1. The demo runs five named items across calculus, linear algebra and probability with `maxConsecutiveCategory: 1`, so adjacent items never share a category.
  2. POST validates `{ items: [interleavingItemSchema], options? }` with options partialized, and returns `computeInterleavingSchedule(items, options ?? {})` under `result`, including category entropy and reflection prompts.
  3. An empty `items` array is schema-valid and returns an empty schedule (core behavior, flagged for a UI guard).
- **Data:** none.
- **API and events:** `GET/POST /api/cognitive/interleaving`. No events.
- **UI:** covered by `apps/web/tests/cognitive-interleaving-api.test.ts`.
- **Repo placement:** the route above; `computeInterleavingSchedule`, `interleavingItemSchema`, `interleavingScheduleOptionsSchema` in `packages/core`.
- **Dependencies:** RVQ-103 (the review queue's own interleaving).
- **Acceptance:**
  - [ ] The demo never places two calculus items adjacently.
  - [ ] `items: []` answers 200 with an empty schedule (current behavior).
- **Test plan:** the named test file.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### CNI-107 Structural invariance planning

- **Parent / sub-features:** CNI. Parent CNI-101.
- **What it does:** `GET /api/cognitive/structural-invariance` returns the calibrated counter-balanced curriculum demo as a plan; `POST` computes a practice plan and optionally scores learner attempts into a confusion matrix.
- **Rules and edge cases:**
  1. GET reads a query schema (`mode` plus options) and returns `buildPlan(mode, options)`; the demo content comes from `CALIBRATED_INVARIANCE_CATEGORIES` and `CALIBRATED_INVARIANCE_PROBLEMS` in core.
  2. POST validates `planBodySchema`, builds the same plan, and computes `computeDiscriminationTelemetry` ONLY when `attempts` is present and non-empty; otherwise `telemetry` is null (not an empty matrix).
  3. The plan carries the schedule, metrics, contrast matrix and an FSRS deck projection per the header.
- **Data:** none.
- **API and events:** `GET/POST /api/cognitive/structural-invariance`. No events.
- **UI:** covered by `apps/web/tests/cognitive-structural-invariance-api.test.ts`.
- **Repo placement:** the route above; `buildPlan`, `computeDiscriminationTelemetry`, the calibrated fixtures in `packages/core`.
- **Dependencies:** CNI-106 (the shared interleaving theory).
- **Acceptance:**
  - [ ] POST without `attempts` returns `telemetry: null`.
  - [ ] An unknown `mode` answers 400.
- **Test plan:** the named test file.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
