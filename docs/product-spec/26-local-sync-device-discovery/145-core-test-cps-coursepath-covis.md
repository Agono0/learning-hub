# Core test contracts: CPS, ConcepTest, context variability, counterfactual, course path, covis, curriculum docs

Grounded in `packages/core/tests/{complex-problem-solving-engine,conceptest-engine,context-variability,counterfactual-engine,course-path-frontier,course-path-graph,course-path-lint,course-path-schedule,covis-dual-system,curriculum-docs}.test.ts` (read this session).

### DISC-603 Complex problem solving engine contract

- **What it does:** tests/complex-problem-solving-engine.test.ts (197 lines) pins the Micro-World engine: scenario schema, listing, stepping, session evaluation, and deck generation.
- **Repo placement:** `packages/core/tests/complex-problem-solving-engine.test.ts` over the CPS engine.
- **Rules:**
  - `MicroWorldScenarioSchema` validates scenarios; `listMicroWorldScenarios` and `getMicroWorldScenario` serve the canonical five the API exposes (PLAT-1082).
  - `simulateMicroWorldStep` advances the simulation state deterministically; the same action in the same state gives the same next state.
  - `evaluateCPSSession` scores a finished session; `generateCPSFSRSDeck` turns it into review cards.
  - Scenario state is fully data-driven; the engine holds no hidden per-scenario code.
- **Acceptance:**
  - [ ] A pinned action sequence yields the documented end state.
  - [ ] A session evaluates and generates a deck.
- **Baseline:** [x] Implemented: `packages/core/tests/complex-problem-solving-engine.test.ts` shipped.
- **Dependencies:** PLAT-1082, DISC-593.
- **Cross-references:** Test-side pair of DISC-1104 (canonical implementation entry).
- **Notes:** Deterministic stepping is what lets a session be reviewed and replayed; micro-worlds without it are just animations.

### DISC-604 ConcepTest engine contract

- **What it does:** tests/conceptest-engine.test.ts (241 lines) pins the Peer Instruction and ConcepTest engine: canonical suites, lookup, and the vote-discuss-revote flow.
- **Repo placement:** `packages/core/tests/conceptest-engine.test.ts` over the conceptest engine.
- **Rules:**
  - `getCanonicalConcepTestSuites` and `getConcepTestSuiteById` serve the fixed suite set; an unknown id fails cleanly.
  - The peer-instruction flow (individual vote, discussion, revote) is engine-modeled; the misconception-targeted distractors are part of the fixture data.
  - Scoring distinguishes conviction change from correctness change; both are measured.
  - Suite content validates against its schema; malformed suites never load.
- **Acceptance:**
  - [ ] Every canonical suite loads by id.
  - [ ] Vote and revote are scored separately.
- **Baseline:** [x] Implemented: `packages/core/tests/conceptest-engine.test.ts` shipped.
- **Dependencies:** DISC-338; PLAT-1111 sibling.
- **Notes:** ConcepTests work because distractors encode known misconceptions; the fixtures carry that design.

### DISC-605 Context variability engine contract

- **What it does:** tests/context-variability.test.ts (302 lines) pins the context engine: review attribution, hour bucketing, card profiles, goal readiness, and window logic.
- **Repo placement:** `packages/core/tests/context-variability.test.ts` over the context engine.
- **Rules:**
  - `attributeReviews` assigns reviews to their context; `bucketOfHour` and `localHour` implement the timezone-correct hour bucketing.
  - `cardProfiles` builds per-card context profiles from attributed reviews; profiles derive, never store.
  - `goalReadiness` computes a context goal's readiness from coverage; `inWindow` decides the active practice window.
  - Hour logic respects the user's local time through the offset threading (PLAT-984 doctrine).
- **Acceptance:**
  - [ ] Reviews attribute to the right context buckets.
  - [ ] Readiness reflects actual coverage.
- **Baseline:** [x] Implemented: `packages/core/tests/context-variability.test.ts` shipped.
- **Dependencies:** DISC-500, PLAT-1086.
- **Notes:** The engine is the analytic half of the context repo; repo stores, engine interprets.

### DISC-606 Counterfactual engine contract

- **What it does:** tests/counterfactual-engine.test.ts (191 lines) pins the structural causal model engine: graph operations, topological sort, and segment classification.
- **Repo placement:** `packages/core/tests/counterfactual-engine.test.ts` over the causal engine.
- **Rules:**
  - `createStandardEducationSCM` builds the canonical education SCM the studio (PLAT-1080) initializes with.
  - `getTopologicalSort`, `getParents`, `getChildren`, and `getDescendants` implement the graph algebra correctly; cycles are impossible by construction (DISC-513 doctrine).
  - `classifySegment` buckets causal paths per the framework; classification is pinned on fixtures.
  - Counterfactual evaluation respects the graph's topological order; abduction precedes intervention precedes prediction.
- **Acceptance:**
  - [ ] The standard SCM builds and sorts.
  - [ ] Graph relations match the fixture structure.
- **Baseline:** [x] Implemented: `packages/core/tests/counterfactual-engine.test.ts` shipped.
- **Dependencies:** PLAT-1080, DISC-513.
- **Notes:** Topological order is what makes counterfactual evaluation well-defined; the engine enforces it structurally.

### DISC-607 Course path engine contract

- **What it does:** the four course-path suites (graph 129, frontier 124, lint 114, schedule 291 lines) pin the course-path engine: model building, mastery, frontier computation, linting, and day-by-day scheduling.
- **Repo placement:** `packages/core/tests/course-path-{graph,frontier,lint,schedule}.test.ts` over `src/course-path.ts`.
- **Rules:**
  - `buildCourseModel` and `analyzeGraph` build and analyze the course DAG; `isMastered` and `rootBlockers` read mastery state, with `DEFAULT_LESSON_MINUTES` the pinned time estimate.
  - `computeFrontier` decides readiness: with no data, only lessons without unmastered prerequisites are ready.
  - `lintCourse` findings carry `code:subject` pairs; a clean course lints empty, and every finding kind is pinned.
  - `planCourse` schedules lessons across days between start and deadline within minutesPerDay; lesson minutes sum correctly per lesson.
- **Acceptance:**
  - [ ] A lesson with unmastered prerequisites is not ready.
  - [ ] A clean course produces zero findings.
  - [ ] Scheduled minutes equal the lesson's estimate across days.
- **Baseline:** [x] Implemented: the four suites shipped under `packages/core/tests/`.
- **Dependencies:** DISC-503, DISC-523, PLAT-1118.
- **Notes:** Frontier, lint, and schedule are the three reads of one course graph; separate suites keep each honest.

### DISC-608 Covis dual system and curriculum docs guard contract

- **What it does:** tests/covis-dual-system.test.ts (142 lines) pins the COVIS dual-system engine, and curriculum-docs.test.ts (24 lines) is the drift guard between published curriculum docs and code.
- **Repo placement:** `packages/core/tests/{covis-dual-system,curriculum-docs}.test.ts`.
- **Rules:**
  - COVIS: `evaluateVerbalRule` and `evaluateProceduralSystem` model the explicit and implicit systems; `calculateArbitrationGate` arbitrates between them, `generateCandidateRulePool` and `initProceduralState` support the session.
  - Arbitration follows the documented gating; early learning favors the verbal system and shifts procedurally with practice.
  - The docs guard: published curriculum artifacts under docs/curriculum must match the code; a mismatch fails with the instruction to run `npm run docs:curriculum` and commit the result.
  - The guard runs in the normal suite; doc drift is a build failure, not a release note.
- **Acceptance:**
  - [ ] Arbitration shifts with practice stage.
  - [ ] Stale docs fail the guard.
- **Baseline:** [x] Implemented: both suites shipped under `packages/core/tests/`.
- **Dependencies:** DISC-338, DISC-502.
- **Notes:** Docs-as-tests close the doc-code gap; the failure message names the exact regeneration command.
