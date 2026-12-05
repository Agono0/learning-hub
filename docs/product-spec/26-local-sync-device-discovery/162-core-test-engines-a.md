# Core test contracts: pedagogy engines A (model inquiry, ontological shift, reciprocal, equilibrium, representational fluency)

Grounded in `packages/core/tests/{model-inquiry-engine,ontological-shift-engine,reciprocal-engine,reflective-equilibrium-engine,representational-fluency-engine}.test.ts` (read this session).

### DISC-693 Model inquiry engine contract

- **What it does:** tests/model-inquiry-engine.test.ts (175 lines) pins the Model-Based Inquiry & Gedankenexperiment engine: scenario schemas, mental animation, extreme-case perturbation, scoring, and FSRS deck generation.
- **Repo placement:** `packages/core/tests/model-inquiry-engine.test.ts` over the model-inquiry engine (GedankenScenarioSchema, listGedankenScenarios, getGedankenScenario, perturbExtremeCase, simulateMentalAnimation, evaluateInquirySession, generateModelInquiryFsrsDeck, and the extreme-case, animation-fidelity, bridging-analogy, model-modification, and composite scorers).
- **Rules:**
  - Scenarios validate against GedankenScenarioSchema and list/get by id.
  - Four component scores (extreme case, animation fidelity, bridging analogy, model modification) compose into the composite model-inquiry index.
  - Sessions evaluate and export FSRS cards (DISC-330).
- **Acceptance:**
  - [ ] The composite index combines the four pinned component scorers.
- **Baseline:** [x] Implemented: `packages/core/tests/model-inquiry-engine.test.ts` shipped.
- **Dependencies:** DISC-338, DISC-330.
- **Cross-references:** Test-side pair of DISC-1132 (canonical implementation entry).
- **Notes:** The web studio (PLAT-1211) serves this engine's scenarios; core owns the scoring.

### DISC-694 Ontological shift engine contract

- **What it does:** tests/ontological-shift-engine.test.ts (219 lines) pins the Conceptual Change & Ontological Category Shift engine: attribute classification, accommodation scoring, synthetic-model risk, p-prim mappings, and FSRS generation.
- **Repo placement:** `packages/core/tests/ontological-shift-engine.test.ts` over the ontological-shift engine (CALIBRATED_MISCONCEPTION_SCENARIOS, CANONICAL_ATTRIBUTE_CATALOG, CANONICAL_PPRIM_CATALOG, ProcessAttribute, calculateConceptualChangeReadiness).
- **Rules:**
  - Misconception scenarios, the attribute catalog, and the p-prim catalog are calibrated and pinned.
  - Conceptual-change readiness scores against the pinned framework.
  - Synthetic-model risk detection flags intermediate wrong models.
- **Acceptance:**
  - [ ] Readiness scores match pinned values on calibrated scenarios.
- **Baseline:** [x] Implemented: `packages/core/tests/ontological-shift-engine.test.ts` shipped.
- **Dependencies:** DISC-693, DISC-338.
- **Notes:** The test file's header cites the learning-science frameworks it pins (Chi, Posner, Vosniadou, diSessa); those names describe the repo's own comments, not external authority.

### DISC-695 Reciprocal teaching engine contract

- **What it does:** tests/reciprocal-engine.test.ts (213 lines) pins the Reciprocal Teaching & Dialogic Questioning engine: text passages, ICAP engagement classification, session evaluation, dialogic turns, and FSRS decks.
- **Repo placement:** `packages/core/tests/reciprocal-engine.test.ts` over `src/reciprocal-teaching/reciprocal-engine` (CANONICAL_TEXT_PASSAGES, TextPassageSchema, classifyICAPEngagement, evaluateReciprocalSession, generatePeerDialogicTurn, generateReciprocalFSRSDeck, DialogueTurn).
- **Rules:**
  - All 5 canonical text passages validate against TextPassageSchema.
  - classifyICAPEngagement buckets learner behavior into the ICAP levels.
  - Sessions evaluate; dialogic turns generate; decks export to FSRS.
- **Acceptance:**
  - [ ] The 5 passages pass schema validation.
  - [ ] ICAP classification matches pinned examples.
- **Baseline:** [x] Implemented: `packages/core/tests/reciprocal-engine.test.ts` shipped.
- **Dependencies:** DISC-693, DISC-330.
- **Cross-references:** Test-side pair of DISC-1327 (canonical implementation entry).
- **Notes:** ICAP ordering (passive, active, constructive, interactive) is what the dialogic turn generator pushes the learner up.

### DISC-696 Reflective equilibrium engine contract

- **What it does:** tests/reflective-equilibrium-engine.test.ts (153 lines) pins the Reflective Equilibrium & Epistemic Calibration engine: Brier calibration, graph connectivity, calibrated suites, and session evaluation.
- **Repo placement:** `packages/core/tests/reflective-equilibrium-engine.test.ts` over `src/equilibrium/reflective-equilibrium-engine` (calculateBrierCalibration, calculateEpistemicGraphConnectivity, CALIBRATED_EQUILIBRIUM_SUITES, evaluateReflectiveEquilibrium, ReflectiveEquilibriumSession).
- **Rules:**
  - Brier calibration scores confidence accuracy; graph connectivity measures the epistemic network.
  - Calibrated suites pin the scenarios; the session model drives evaluation.
- **Acceptance:**
  - [ ] Calibration and connectivity metrics match pinned values on the suites.
- **Baseline:** [x] Implemented: `packages/core/tests/reflective-equilibrium-engine.test.ts` shipped.
- **Dependencies:** DISC-694, DISC-338.
- **Notes:** Brier scoring is the same proper scoring rule the calibration suites use elsewhere (DISC-593 family).

### DISC-697 Representational fluency engine contract

- **What it does:** tests/representational-fluency-engine.test.ts (150 lines) pins the Multi-Representational Fluency engine: modality catalog, cross-modal coherence, coordination gaps, and translation cards.
- **Repo placement:** `packages/core/tests/representational-fluency-engine.test.ts` over the representational-fluency engine (CALIBRATED_REPRESENTATIONAL_PROBLEMS, CANONICAL_MODALITY_CATALOG, RepresentationModality, calculateCrossModalCoherenceScore, calculateRepresentationalCoordinationGap).
- **Rules:**
  - The modality catalog and calibrated problems are pinned.
  - Cross-modal coherence and coordination-gap metrics score translations between representations.
  - Translation cards export to FSRS (DISC-330).
- **Acceptance:**
  - [ ] Coherence and gap scores match pinned values on calibrated problems.
- **Baseline:** [x] Implemented: `packages/core/tests/representational-fluency-engine.test.ts` shipped.
- **Dependencies:** DISC-694, DISC-330.
- **Notes:** The header cites Ainsworth's DeFT functions and the Lesh translation model as the repo's own framework notes.
