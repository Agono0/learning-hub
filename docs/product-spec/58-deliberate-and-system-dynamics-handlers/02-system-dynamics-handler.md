# 58.2 System dynamics handler

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/system-dynamics/route.ts` (about 130 lines, read in full). The browser studio component is owned by `../25-platform-specific/206-web-studios-p.md`; this file covers only the API handler, which no existing entry describes.

### DLP-103 /api/system-dynamics: scenarios, evaluation with inline deck, and Euler simulation

- **Parent / sub-features:** area 58 deliberate and system dynamics handlers. Children DLP-104.
- **What it does:** The handler serves the System Dynamics and Feedback Loop Modeling Studio (Forrester, Sterman, Meadows): GET returns the canonical scenarios, and POST evaluates a learner's model hypothesis, runs an Euler simulation of a scenario, or exports a calibrated deck.
- **Rules and edge cases:**
  1. POST validates against a Zod discriminated union on `action` (`evaluate`, `simulate`, `deck`); no default action.
  2. `evaluate` takes a full `LearnerModelHypothesisSchema`, resolves its scenario by `hypothesis.scenarioId` with first-scenario fallback, runs `evaluateLearnerModel`, and ALWAYS also generates the FSRS deck: the response is `{ ok, scenarioTitle, evaluation, deck }`. Unlike the deck actions elsewhere, evaluation and deck are inseparable here.
  3. `simulate` runs `runEulerSimulation(scenario, stepsCount, dt, { flowRateMultipliers: policyMultipliers })` with steps 5 to 300 (default 50) and dt 0.01 to 10 (default 1.0); policy multipliers are an optional string-keyed record passed as flow-rate multipliers.
  4. `simulate` returns `{ ok, scenarioTitle, simulationRun }`; no evaluation is computed.
  5. An unknown action literal is caught by the schema, but the handler still ends in an explicit `{ ok: false, error: 'Unknown action' }` 400 as defense in depth.
  6. GET returns `{ ok: true, scenarios: CANONICAL_SYSTEM_DYNAMICS_SCENARIOS }`.
- **Data:** `CANONICAL_SYSTEM_DYNAMICS_SCENARIOS`, `LearnerModelHypothesisSchema`, the simulation run shape.
- **API and events:** `GET` and `POST /api/system-dynamics`.
- **UI:** none directly; consumed by `SystemDynamicsStudio` (folder 25, file 206).
- **Repo placement:** `apps/web/src/server/handlers/system-dynamics/route.ts` (union schema lines 20 to 37, GET lines 39 to 44, evaluate lines 49 to 61, simulate lines 63 to 75, fallback 400 line 101).
- **Dependencies:** DLP-104; `@learning-hub/core/system-dynamics`; folder 25 file 206 (component owner).
- **Acceptance:**
  - [ ] `evaluate` returns the deck together with the evaluation.
  - [ ] `simulate` with no policy multipliers runs the unmodified scenario.
  - [ ] Steps and dt outside their ranges are schema 400s.
- **Test plan:** handler tests over the three branches and the parameter bounds.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/system-dynamics/route.ts` (read in full).
- **Baseline:** [x] implemented: the handler ships.
- **Arabic and RTL:** scenario and hypothesis text keep their own script.

### DLP-104 The deck action's synthetic baseline evaluation

- **Parent / sub-features:** DLP-103. Children: none.
- **What it does:** Like RTS-104, the `deck` action has no real session to score, so it builds a mock evaluation whose every metric equals the caller's `sdiBaseline` and generates the deck from that.
- **Rules and edge cases:**
  1. The mock evaluation sets sfdr, flia, dam, ars and sdi all to `sdiBaseline` (0 to 100, default 85).
  2. The maturity tier is derived from the baseline alone: `leverage_strategist` at 85 or above, else `dynamic_simulator`.
  3. Strengths and leverage text are fixed strings naming the direct-prompt origin ("Baseline evaluated from direct prompt invocation."); systemicFeedback and archetypeDiscrepancies are empty arrays.
  4. The response is `{ ok: true, deck }`; the mock evaluation is not returned.
  5. The deck is therefore a calibrated template from the scenario specification, not a report of learner work, and callers must not present it as one.
  6. The scenario resolves by `scenarioId` with first-scenario fallback, as in DLP-103.
- **Data:** the mock evaluation; the FSRS deck.
- **API and events:** `POST /api/system-dynamics` action `deck`.
- **UI:** none directly.
- **Repo placement:** `apps/web/src/server/handlers/system-dynamics/route.ts` (deck branch lines 77 to 99, mock lines 81 to 93).
- **Dependencies:** DLP-103.
- **Acceptance:**
  - [ ] The maturity tier flips exactly at sdiBaseline 85.
  - [ ] The response carries no evaluation object.
- **Test plan:** handler test asserting the tier boundary at 84 and 85.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/system-dynamics/route.ts` (read in full).
- **Baseline:** [x] implemented: the deck action ships.
- **Arabic and RTL:** deck prompts keep the scenario's script.
