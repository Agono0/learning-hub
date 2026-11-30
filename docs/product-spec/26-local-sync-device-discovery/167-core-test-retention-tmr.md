# Core test contracts: retention planner and TMR sleep consolidation

Grounded in `packages/core/tests/{retention-planner-bounds,retention-planner-simulate,retention-planner-timing,tmr,neuro-acoustic-tmr-comprehensive}.test.ts` (read this session).

### DISC-718 Retention planner bounds contract

- **What it does:** tests/retention-planner-bounds.test.ts (51 lines) pins the retention planner's option bounds: grid validation and held-out calibration errors.
- **Repo placement:** `packages/core/tests/retention-planner-bounds.test.ts` over `src/retention-planner` (calibrateHeldOut, PlannerBoundsError, resolveOptions) with retention-planner-fixtures (makeReviews).
- **Rules:**
  - resolveOptions rejects malformed retention grids: single-element, out-of-range, above the 0.97 ceiling, and unsorted grids all fail.
  - Failures raise PlannerBoundsError, not generic errors.
  - calibrateHeldOut validates against held-out review data.
- **Acceptance:**
  - [ ] Each pinned bad grid rejects with PlannerBoundsError.
- **Baseline:** [x] Implemented: `packages/core/tests/retention-planner-bounds.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-690.
- **Notes:** The 0.97 ceiling matches the learner-profile clamp (DISC-690): the planner can never promise what the scheduler cannot deliver.

### DISC-719 Retention planner simulate contract

- **What it does:** tests/retention-planner-simulate.test.ts (233 lines) pins the retention planner simulation: card selection, retention simulation, timing estimation, preflight call budgeting, and the full planner run.
- **Repo placement:** `packages/core/tests/retention-planner-simulate.test.ts` over `src/retention-planner` (resolveOptions, estimateTiming, preflightCalls, runRetentionPlanner, selectCards, simulateRetention) with the shared fixtures (makeCards, makeInput, makeReviews, NOW).
- **Rules:**
  - selectCards chooses the simulation cohort; simulateRetention projects it over the grid.
  - preflightCalls bounds the work the planner will do before it starts.
  - runRetentionPlanner composes the full plan deterministically.
- **Acceptance:**
  - [ ] Identical inputs produce identical plans.
  - [ ] Preflight budgets match the actual simulation work.
- **Baseline:** [x] Implemented: `packages/core/tests/retention-planner-simulate.test.ts` shipped.
- **Dependencies:** DISC-718, DISC-330.
- **Notes:** Preflight budgeting is what keeps a heavy retention grid from silently turning into minutes of computation.

### DISC-720 Retention planner timing contract

- **What it does:** tests/retention-planner-timing.test.ts (45 lines) pins review timing estimation: the default-seconds fallback, pass-mix estimation, and data-driven timing.
- **Repo placement:** `packages/core/tests/retention-planner-timing.test.ts` over `src/retention-planner` (DEFAULT_REVIEW_SECONDS, estimatePassMix, estimateTiming) with makeReviews.
- **Rules:**
  - Too little usable data falls back to DEFAULT_REVIEW_SECONDS with source 'default' and a note naming the default.
  - With enough data, timing comes from observed review durations.
  - estimatePassMix splits the estimate across pass types.
- **Acceptance:**
  - [ ] The sparse-data fixture returns the default source and seconds.
- **Baseline:** [x] Implemented: `packages/core/tests/retention-planner-timing.test.ts` shipped.
- **Dependencies:** DISC-719.
- **Notes:** The fallback matters: a new user's workload forecast should be honest that it is guessing.

### DISC-721 TMR sleep consolidation contract

- **What it does:** tests/tmr.test.ts (80 lines) pins the Targeted Memory Reactivation sleep consolidation engine: slow-wave sleep windows, retention gain, and consolidation plans.
- **Repo placement:** `packages/core/tests/tmr.test.ts` over `src/tmr/index` (calculateRetentionGain, calculateSwsWindows, generateSleepConsolidationPlan, TmrCandidateCard).
- **Rules:**
  - calculateSwsWindows identifies slow-wave sleep windows from sleep architecture.
  - calculateRetentionGain scores candidate cards for reactivation.
  - generateSleepConsolidationPlan composes the per-night plan.
- **Acceptance:**
  - [ ] SWS windows match the pinned architecture fixture.
- **Baseline:** [x] Implemented: `packages/core/tests/tmr.test.ts` shipped.
- **Dependencies:** DISC-330.
- **Notes:** TMR selects which cards get cueing during sleep; the gain model is what keeps the list short enough to not disturb sleep.

### DISC-722 Neuro-acoustic TMR contract

- **What it does:** tests/neuro-acoustic-tmr-comprehensive.test.ts (101 lines) pins the neuro-acoustic layer: delta-oscillation gain, pink-noise state stepping, and consolidation evaluation.
- **Repo placement:** `packages/core/tests/neuro-acoustic-tmr-comprehensive.test.ts` over `src/tmr/neuro-acoustic` (calculateDeltaOscillationGain, createPinkNoiseState, evaluateConsolidationGain, stepPinkNoise, PinkNoiseState).
- **Rules:**
  - stepPinkNoise advances a deterministic PinkNoiseState.
  - calculateDeltaOscillationGain couples acoustic stimulation to SWS delta activity.
  - evaluateConsolidationGain scores the overall effect.
- **Acceptance:**
  - [ ] Pink-noise stepping is deterministic from the same state.
- **Baseline:** [x] Implemented: `packages/core/tests/neuro-acoustic-tmr-comprehensive.test.ts` shipped.
- **Dependencies:** DISC-721.
- **Notes:** The acoustic layer is a pure state machine, so audio behavior is testable without hardware.
