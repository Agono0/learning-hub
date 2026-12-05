# Core test contracts: knowledge space theory family and language module

Grounded in `packages/core/tests/{knowledge-space-curriculum,knowledge-space-fsrs,knowledge-space-markov,knowledge-space-structure,knowledge-space-surmise,language}.test.ts` (read this session).

### DISC-666 Knowledge space curriculum bridge contract

- **What it does:** tests/knowledge-space-curriculum.test.ts (156 lines) pins curriculum ingestion into Knowledge Space Theory: conversion, structural audit, readiness, well-graded verification, and learning-path enumeration.
- **Repo placement:** `packages/core/tests/knowledge-space-curriculum.test.ts` over `src/knowledge-space/{curriculum-bridge,well-graded}`.
- **Rules:**
  - `convertCurriculumToKnowledgeSpace` maps a CurriculumInput into a knowledge structure; the architecture is recorded in the repo's ADR 0003 (descriptive fact).
  - `auditCurriculumStructure` flags prerequisite problems and bottlenecks; `getCurriculumReadiness` reports readiness.
  - `verifyWellGradedStructure` checks the learning-space property; `enumerateLearningPaths` and `countTotalLearningPaths` pin path counting.
- **Acceptance:**
  - [ ] A well-graded fixture verifies and enumerates its pinned path count.
  - [ ] A bottlenecked curriculum fails its audit.
- **Baseline:** [x] Implemented: `packages/core/tests/knowledge-space-curriculum.test.ts` shipped.
- **Dependencies:** DISC-665, DISC-608.
- **Notes:** Well-gradedness is what guarantees a learner can always move one item at a time; the audit enforces it before a curriculum ships.

### DISC-667 Knowledge space FSRS integration contract

- **What it does:** tests/knowledge-space-fsrs.test.ts (171 lines) pins calibrated FSRS-6 deck generation from knowledge structures: S0 and D0 calibration, fringe dynamics, and the consolidation-versus-acquisition card typologies.
- **Repo placement:** `packages/core/tests/knowledge-space-fsrs.test.ts` over `src/knowledge-space/{fsrs-integration,surmise,markov-engine,types}`.
- **Rules:**
  - `generateKSTCalibratedDeck` builds FSRS-6 decks from a KnowledgeStructure with per-card stability and difficulty calibration.
  - Inner and outer fringe states (the KST ZPD) drive which cards are retention consolidation versus proximal acquisition.
  - The fixtures build their space through `buildQuasiOrdinalKnowledgeSpace` and belief through `initializeMarkovianSession` and `updateBeliefPosterior`.
- **Acceptance:**
  - [ ] Generated cards carry calibrated S0 and D0 per typology.
- **Baseline:** [x] Implemented: `packages/core/tests/knowledge-space-fsrs.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-666, DISC-668.
- **Notes:** Fringe dynamics decide card kind: at the frontier you acquire, behind it you consolidate.

### DISC-668 Knowledge space Markov engine contract

- **What it does:** tests/knowledge-space-markov.test.ts (195 lines) pins the stochastic adaptive testing engine: Bayesian belief updating under slip and guess noise, half-split bisection, and information-gain item selection.
- **Repo placement:** `packages/core/tests/knowledge-space-markov.test.ts` over `src/knowledge-space/{markov-engine,surmise,types}`.
- **Rules:**
  - `initializeMarkovianSession` seeds the belief distribution over states; `updateBeliefPosterior` updates it under slip (beta) and guess (eta) noise parameters.
  - `selectOptimalNextItem` picks items by half-split bisection and Shannon information gain.
  - `diagnoseLearner` maps the final distribution to the most likely knowledge state.
- **Acceptance:**
  - [ ] Posterior updates respect the pinned slip and guess fixtures.
  - [ ] Item selection maximizes information gain on the fixture space.
- **Baseline:** [x] Implemented: `packages/core/tests/knowledge-space-markov.test.ts` shipped.
- **Dependencies:** DISC-666, DISC-338.
- **Notes:** Slip and guess are what keep one lucky or unlucky answer from moving the diagnosis; the model assumes noisy evidence.

### DISC-669 Knowledge space structure contract

- **What it does:** tests/knowledge-space-structure.test.ts (223 lines) pins knowledge structure axioms, fringes, closures, symmetric distance, nearest states, and the state transition graph.
- **Repo placement:** `packages/core/tests/knowledge-space-structure.test.ts` over `src/knowledge-space/structure`.
- **Rules:**
  - `verifyKnowledgeSpaceAxioms` and `verifyIntersectionClosure` check the space and closure properties.
  - `computeFringes` derives the inner and outer fringes (the KST ZPD); `computeStateClosure` and `computeStateInterior` pin their operators.
  - `computeSymmetricDistance` measures state distance; `findNearestStates` ranks neighbors; `buildStateTransitionGraph` builds the navigable graph.
- **Acceptance:**
  - [ ] Fringe and distance computations match the pinned structure fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/knowledge-space-structure.test.ts` shipped.
- **Dependencies:** DISC-666.
- **Notes:** The transition graph is the map everything else navigates: fringes come from it, and distance drives remediation targeting.

### DISC-670 Knowledge space surmise contract

- **What it does:** tests/knowledge-space-surmise.test.ts (244 lines) pins surmise relations and quasi-orders: transitive closure and reduction, cycle detection, down-set generation, space construction, and Hasse covers.
- **Repo placement:** `packages/core/tests/knowledge-space-surmise.test.ts` over `src/knowledge-space/surmise`.
- **Rules:**
  - `computeTransitiveClosure` and `computeTransitiveReduction` pin both directions of reachability; `detectSurmiseCycles` rejects cyclic prerequisites.
  - `generateDownSets` enumerates Birkhoff down-sets; `buildQuasiOrdinalKnowledgeSpace` constructs the space; `validateSurmiseSystem` and `generateStatesFromSurmiseClauses` pin validation and state generation; `canonicalKey` pins state identity.
- **Acceptance:**
  - [ ] Down-set enumeration matches the pinned quasi-order.
  - [ ] Cyclic surmise relations are rejected.
- **Baseline:** [x] Implemented: `packages/core/tests/knowledge-space-surmise.test.ts` shipped.
- **Dependencies:** DISC-669, DISC-665.
- **Notes:** Down-sets are the Birkhoff representation: every knowledge state is the set of items below a frontier, which is why enumeration is finite and exact.

### DISC-671 Language module contract

- **What it does:** tests/language.test.ts (88 lines) pins the language module: i+1 comprehensible-input checking, grammar card building, and digit chunking.
- **Repo placement:** `packages/core/tests/language.test.ts` over `src/language` (`checkOneT`, `buildGrammarCard`, `chunkDigits`).
- **Rules:**
  - `checkOneT` passes with zero unknown words (i) and with exactly one unknown (i+1, the velvet fixture), reporting unknownWords and totalWords; more unknowns fail.
  - `buildGrammarCard` pins grammar card construction.
  - `chunkDigits` pins digit chunking for number learning.
- **Acceptance:**
  - [ ] The i and i+1 boundaries pass and the i+2 case fails.
- **Baseline:** [x] Implemented: `packages/core/tests/language.test.ts` shipped.
- **Dependencies:** DISC-626, DISC-338.
- **Notes:** The exposure ledger (DISC-626) tracks encounters; checkOneT is the gate that decides whether a text is comprehensible enough to learn from.
