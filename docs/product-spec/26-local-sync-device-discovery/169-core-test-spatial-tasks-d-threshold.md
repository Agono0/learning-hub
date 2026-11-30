# Core test contracts: spatial rotation, tasks D, threshold engine

Grounded in `packages/core/tests/{spatial-rotation-engine,tasks-wontdo,tasks-work-context,threshold-engine}.test.ts` (read this session).

### DISC-728 Spatial rotation engine contract

- **What it does:** tests/spatial-rotation-engine.test.ts (397 lines) pins the mental-rotation engine: angular disparity, bounding dimensions, center of mass, rotation velocity, visualization metrics, canonical shapes, SO(3) congruence, and axis-angle matrices.
- **Repo placement:** `packages/core/tests/spatial-rotation-engine.test.ts` over the spatial rotation engine (calculateAngularDisparityDeg, calculateBoundingDimensions, calculateCenterOfMass, calculateMentalRotationVelocity, calculateSpatialVisualizationMetrics, CANONICAL_SHEPARD_METZLER_SHAPES, checkCongruenceUnderSO3, createAxisAngleMatrix).
- **Rules:**
  - CANONICAL_SHEPARD_METZLER_SHAPES pins the stimulus set.
  - Rotation math (axis-angle matrices, SO(3) congruence) determines whether two shapes match.
  - Velocity and visualization metrics score attempts against angular disparity.
- **Acceptance:**
  - [ ] Congruent and non-congruent shape pairs classify correctly.
  - [ ] Metrics match pinned attempt data.
- **Baseline:** [x] Implemented: `packages/core/tests/spatial-rotation-engine.test.ts` shipped.
- **Dependencies:** PLAT-1216, DISC-338.
- **Notes:** This is the engine behind the spatial cognition studio (PLAT-1216); the web layer consumes these metrics.

### DISC-729 Tasks won't-do contract

- **What it does:** tests/tasks-wontdo.test.ts (76 lines) pins the won't-do state: count exclusion, state transitions, and the done-task guard (S3-66).
- **Repo placement:** `packages/core/tests/tasks-wontdo.test.ts` over `src/tasks` and `src/tasks/wontdo` (countLiveTasks, isWontDo, setWontDo, withoutWontDo) with NOW pinned.
- **Rules:**
  - Won't-do tasks are excluded from live counts and filtered views via withoutWontDo.
  - setWontDo transitions state; a done task cannot become won't-do (the done-task guard).
  - isWontDo is the single predicate everywhere else uses.
- **Acceptance:**
  - [ ] The done-task guard rejects the transition.
  - [ ] Live counts exclude won't-do tasks.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-wontdo.test.ts` shipped.
- **Dependencies:** DISC-716, PLAT-1156.
- **Notes:** Won't-do is how a task leaves your head without pretending it was finished; exclusion from counts is the point, not a side effect.

### DISC-730 Tasks work context contract

- **What it does:** tests/tasks-work-context.test.ts (106 lines) pins the work context: per-project and per-tag today-time attribution and the tracked tab-title formatting matrix (S3-43).
- **Repo placement:** `packages/core/tests/tasks-work-context.test.ts` over the work-context module (DEFAULT_TAB_TITLE, trackedTitle, workContextTotals).
- **Rules:**
  - Today-time attributes per project and per tag; a multi-tag task counts toward each tag.
  - The inbox is the null bucket; other days are excluded.
  - trackedTitle pins the tab-title formatting matrix, defaulting to DEFAULT_TAB_TITLE.
- **Acceptance:**
  - [ ] Attribution totals match the pinned multi-tag fixture.
  - [ ] Title formatting matches the matrix.
- **Baseline:** [x] Implemented: `packages/core/tests/tasks-work-context.test.ts` shipped.
- **Dependencies:** DISC-715, DISC-706.
- **Notes:** Multi-tag double counting is deliberate: the question "where did my day go" is per-context, not per-task.

### DISC-731 Threshold engine contract

- **What it does:** tests/threshold-engine.test.ts (126 lines) pins the threshold-concepts engine: standard concept and mimicry-probe catalogs, significance and oscillation indices, liminal trajectories, and curriculum bridging.
- **Repo placement:** `packages/core/tests/threshold-engine.test.ts` over `src/threshold/threshold-engine` (getStandardThresholdConcepts, getStandardMimicryProbes, computeThresholdSignificanceIndex, computeOscillationIndex, evaluateLiminalTrajectory, bridgeThresholdToCurriculum).
- **Rules:**
  - Standard concepts and mimicry probes come from pinned catalogs.
  - The significance index scores a concept's threshold weight; the oscillation index detects liminal back-and-forth.
  - evaluateLiminalTrajectory tracks progress; bridgeThresholdToCurriculum connects thresholds to curriculum nodes.
- **Acceptance:**
  - [ ] Indices match pinned values on catalog fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/threshold-engine.test.ts` shipped.
- **Dependencies:** PLAT-1228, DISC-687.
- **Notes:** The oscillation index is the liminal-space detector: repeatedly grasping and losing a concept is the signature the studio (PLAT-1228) acts on.
