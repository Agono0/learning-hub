# Core test contracts: pedagogy engines B (schema distillation, SRL, structural invariance, structure mapping, system dynamics)

Grounded in `packages/core/tests/{schema-distillation-engine,self-regulated-learning-engine,structural-invariance-engine,structure-mapping-engine,system-dynamics-engine}.test.ts` (read this session).

### DISC-698 Schema distillation engine contract

- **What it does:** tests/schema-distillation-engine.test.ts (196 lines) pins the Meaningful Learning & Propositional Concept Schema engine: schema rigor, cross-link synthesis, propositional validity, anomaly detection, linking-phrase precision, and FSRS export.
- **Repo placement:** `packages/core/tests/schema-distillation-engine.test.ts` over `src/knowledge-graph/schema-distillation` (CALIBRATED_CONCEPT_SCHEMAS, SchemaDistillationSession, calculateCrossLinkSynthesisRatio, calculatePropositionalValidityScore, detectSchemaAnomalies, evaluateLinkingPhrasePrecision, evaluateSchemaRigor, exportSchemaToFSRSCards, ConceptSchemaMap).
- **Rules:**
  - Calibrated concept schemas pin the fixtures; evaluateSchemaRigor composes the displayed metrics.
  - Cross-link synthesis ratio and propositional validity score the map structure.
  - Anomalies and imprecise linking phrases are detected, not silently accepted.
  - Schemas export to FSRS cards.
- **Acceptance:**
  - [ ] Rigor metrics on calibrated schemas match pinned values.
- **Baseline:** [x] Implemented: `packages/core/tests/schema-distillation-engine.test.ts` shipped.
- **Dependencies:** DISC-665, DISC-330.
- **Notes:** This is the engine behind the web schema-distillation studio (PLAT-1212); same calibrated schemas, same rigor math.

### DISC-699 Self-regulated learning engine contract

- **What it does:** tests/self-regulated-learning-engine.test.ts (145 lines) pins the SRL & Metacognitive Matrix engine: calibrated challenges, goal attainment scaling, and the session model.
- **Repo placement:** `packages/core/tests/self-regulated-learning-engine.test.ts` over `src/srl` (CALIBRATED_SRL_CHALLENGES, calculateGoalAttainmentScale, and the session surface).
- **Rules:**
  - Calibrated challenges and canonical causal attributions pin the content.
  - Goal attainment scales score progress against self-set goals.
  - The engine is grounded in the cyclical self-regulation models named in the test header (Zimmerman, Pintrich, Winne and Hadwin, Weiner), recorded here as the repo's own citations.
- **Acceptance:**
  - [ ] Goal attainment scoring matches pinned values.
- **Baseline:** [x] Implemented: `packages/core/tests/self-regulated-learning-engine.test.ts` shipped.
- **Dependencies:** DISC-338, DISC-696.
- **Cross-references:** Test-side pair of DISC-1332 (canonical implementation entry, spelling variant).
- **Notes:** The SRL web studio (PLAT-1217) renders this engine's challenges and attributions.

### DISC-700 Structural invariance engine contract

- **What it does:** tests/structural-invariance-engine.test.ts (341 lines) pins the structural invariance engine: interleaving, inductive discrimination, and surface-vs-structural feature separation.
- **Repo placement:** `packages/core/tests/structural-invariance-engine.test.ts` over the structural-invariance engine (CALIBRATED_INVARIANCE_CATEGORIES, CALIBRATED_INVARIANCE_PROBLEMS, computeCategoryContrastMatrix, computeDiscriminationTelemetry, computeSequenceMetrics).
- **Rules:**
  - Calibrated categories and problems pin the content.
  - The category contrast matrix, discrimination telemetry, and sequence metrics compute from learner data.
  - The header cites the interleaving and inductive-learning studies the engine implements (Rohrer and Taylor, Kornell and Bjork, Gick and Holyoak), the repo's own citations.
- **Acceptance:**
  - [ ] Contrast, discrimination, and sequence metrics match pinned values.
- **Baseline:** [x] Implemented: `packages/core/tests/structural-invariance-engine.test.ts` shipped.
- **Dependencies:** DISC-338, DISC-330.
- **Notes:** At 341 lines this is one of the larger pedagogy suites; the telemetry pins are what keep the interleaving scheduler honest.

### DISC-701 Structure mapping engine contract

- **What it does:** tests/structure-mapping-engine.test.ts (160 lines) pins the Analogical Transfer & Structure Mapping engine: calibrated suites, attempt evaluation, and FSRS export.
- **Repo placement:** `packages/core/tests/structure-mapping-engine.test.ts` over `src/analogy/structure-mapping-engine` (AnalogicalTransferSession, CALIBRATED_ANALOGICAL_SUITES, evaluateStructureMappingAttempt, exportAnalogicalToFSRSCards).
- **Rules:**
  - Calibrated analogical suites pin the transfer problems.
  - Attempts evaluate against the structure-mapping criteria; sessions model the flow.
  - Analogies export to FSRS cards (DISC-330).
- **Acceptance:**
  - [ ] Attempt evaluation matches pinned scores on the calibrated suites.
- **Baseline:** [x] Implemented: `packages/core/tests/structure-mapping-engine.test.ts` shipped.
- **Dependencies:** DISC-700, DISC-330.
- **Notes:** The header cites Gentner's systematicity principle and the Gick and Holyoak transfer studies as the repo's framework notes.

### DISC-702 System dynamics engine contract

- **What it does:** tests/system-dynamics-engine.test.ts (194 lines) pins the System Dynamics & Feedback Loop Modeling engine: canonical scenarios, learner-model evaluation, Euler simulation, and FSRS decks.
- **Repo placement:** `packages/core/tests/system-dynamics-engine.test.ts` over `src/system-dynamics` (CANONICAL_SYSTEM_DYNAMICS_SCENARIOS, evaluateLearnerModel, generateSystemDynamicsFSRSDeck, runEulerSimulation, SystemDynamicsScenarioSchema, LearnerModelHypothesis).
- **Rules:**
  - All 5 canonical multidisciplinary scenarios validate against SystemDynamicsScenarioSchema.
  - runEulerSimulation integrates the model; evaluateLearnerModel scores a LearnerModelHypothesis against the reference.
  - Decks export to FSRS.
- **Acceptance:**
  - [ ] The 5 scenarios pass schema validation.
  - [ ] Euler simulation output matches pinned trajectories.
- **Baseline:** [x] Implemented: `packages/core/tests/system-dynamics-engine.test.ts` shipped.
- **Dependencies:** DISC-701, DISC-330.
- **Notes:** The web studio (PLAT-1219) serves these same 5 canonical scenarios.
