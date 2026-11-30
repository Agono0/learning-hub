# Core test contracts: categorization and spatial engines

Grounded in `packages/core/tests/{prototype-distance,prototype-exemplar-engine,prototype-exemplar-study-plan,spatial-constellation-comprehensive,spatial-palace-engine}.test.ts` (read this session).

### DISC-723 Prototype distance contract

- **What it does:** tests/prototype-distance.test.ts (149 lines) pins prototype-distance categorization: family resemblance, Euclidean distance, prototype classification, model comparison, and stimulus evaluation.
- **Repo placement:** `packages/core/tests/prototype-distance.test.ts` over `src/categorization/prototype-distance` (calculateFamilyResemblance, calculatePrototypeEuclideanDistance, classifyWithPrototypeModel, comparePrototypeAndExemplarModels, computeCategoryPrototype, evaluateStimulusPrototypeDistance).
- **Rules:**
  - computeCategoryPrototype derives the category center; distance and family resemblance score stimuli against it.
  - classifyWithPrototypeModel produces classification probabilities.
  - comparePrototypeAndExemplarModels contrasts the two categorization models on the same items.
- **Acceptance:**
  - [ ] Distance and resemblance metrics match pinned values.
- **Baseline:** [x] Implemented: `packages/core/tests/prototype-distance.test.ts` shipped.
- **Dependencies:** DISC-593, DISC-338.
- **Notes:** Prototype-vs-exemplar comparison is how the engine explains why an item feels typical or borderline.

### DISC-724 Prototype exemplar engine contract

- **What it does:** tests/prototype-exemplar-engine.test.ts (461 lines) pins the full categorization engine: canonical category sets, distance and similarity math, three classification models, typicality gradients, deterministic model fitting, and session evaluation.
- **Repo placement:** `packages/core/tests/prototype-exemplar-engine.test.ts` over the prototype-exemplar engine (the header enumerates its six verification areas, citing Rosch and Mervis for typicality gradients as the repo's own framework note).
- **Rules:**
  - Canonical category sets validate for integrity and schema compliance.
  - Distance math pins Minkowski r=1 vs r=2 with an exponential similarity gradient.
  - Prototype, GCM, and explicit-rule classification probabilities all pin.
  - Model fitting (GCM grid search, prototype fit, AIC/BIC) is deterministic.
  - Session evaluation pins TSC, CTS, MCD, CRI metrics, maturity bands, and divergent items.
- **Acceptance:**
  - [ ] All three classification models reproduce pinned probabilities.
  - [ ] Fitting is deterministic across runs.
- **Baseline:** [x] Implemented: `packages/core/tests/prototype-exemplar-engine.test.ts` shipped.
- **Dependencies:** DISC-723, DISC-593.
- **Notes:** At 461 lines this is the deepest categorization suite; determinism of fitting is what makes its metrics comparable across sessions.

### DISC-725 Prototype exemplar study plan contract

- **What it does:** tests/prototype-exemplar-study-plan.test.ts (282 lines) pins the categorization study planner: determinism, frontier selection, expanding retrieval ladders, and horizon exclusion.
- **Repo placement:** `packages/core/tests/prototype-exemplar-study-plan.test.ts` over the study planner (the header notes CI-only execution per the repo's own AGENTS.md rule 17, recorded here as a descriptive fact).
- **Rules:**
  - Identical (sessions, now) inputs produce identical schedules.
  - Empty history puts the first canonical set on the frontier; day 0 carries a frontier block of discriminating trials.
  - Mastered sets refresh at +1, +3, +7, and +14 days with correct ladder ordinals; elapsed steps skip and steps past the horizon exclude.
- **Acceptance:**
  - [ ] Schedule output is byte-identical for identical inputs.
  - [ ] The refresh ladder lands on its pinned day offsets.
- **Baseline:** [x] Implemented: `packages/core/tests/prototype-exemplar-study-plan.test.ts` shipped.
- **Dependencies:** DISC-724, DISC-330.
- **Notes:** The expanding +1/+3/+7/+14 ladder mirrors the spacing evidence the repo cites (Landauer and Bjork) in its own header.

### DISC-726 Spatial constellation contract

- **What it does:** tests/spatial-constellation-comprehensive.test.ts (273 lines) pins the knowledge-constellation layer: optimal learning paths, concept clusters, curriculum bottlenecks, 3D-to-2D projection, physics stepping, and cross-domain synthesis.
- **Repo placement:** `packages/core/tests/spatial-constellation-comprehensive.test.ts` over the constellation module (computeOptimalLearningPath, detectConceptClusters, identifyCurriculumBottlenecks, project3DTo2D, stepConstellationPhysics, suggestCrossDomainSyntheses, ConstellationEdge, ConstellationNode).
- **Rules:**
  - The constellation is nodes plus edges; physics stepping is deterministic.
  - Cluster detection, bottleneck identification, and path optimization all compute from the same graph.
  - project3DTo2D pins the render projection.
- **Acceptance:**
  - [ ] Physics stepping reproduces pinned positions.
  - [ ] Bottlenecks and paths match the fixture graph.
- **Baseline:** [x] Implemented: `packages/core/tests/spatial-constellation-comprehensive.test.ts` shipped.
- **Dependencies:** DISC-665.
- **Notes:** The constellation is the knowledge graph rendered as space; deterministic physics means every device shows the same map (DISC-449).

### DISC-727 Spatial palace engine contract

- **What it does:** tests/spatial-palace-engine.test.ts (217 lines) pins the memory-palace engine: architectural themes, loci generation, room boundaries and decorations, collision resolution, walkthrough tours, and mnemonic strength.
- **Repo placement:** `packages/core/tests/spatial-palace-engine.test.ts` over the palace engine (ARCHITECTURAL_THEMES, PalaceReviewSession, buildLociWalkthroughTour, evaluateMnemonicStrength, generateArchetypeLoci, generateRoomBoundaries, generateRoomDecorations, resolvePalaceCollisions).
- **Rules:**
  - ARCHITECTURAL_THEMES pins the available palace styles.
  - Loci, boundaries, and decorations generate deterministically; collisions resolve.
  - Walkthrough tours order the loci; evaluateMnemonicStrength scores the encoding.
- **Acceptance:**
  - [ ] Generated palaces are deterministic and collision-free.
- **Baseline:** [x] Implemented: `packages/core/tests/spatial-palace-engine.test.ts` shipped.
- **Dependencies:** DISC-726, DISC-330.
- **Notes:** Collision resolution is the unglamorous core: two cards competing for one locus is what breaks recall, so the engine forbids it by construction.
