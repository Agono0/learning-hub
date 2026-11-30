# Core test contracts: elaborative interrogation, element interactivity, embodied learning, ENA

Grounded in `packages/core/tests/{elaborative-interrogation,elaborative-interrogation-extended,element-interactivity-engine,embodied-learning,ena-engine}.test.ts` (read this session).

### DISC-620 Elaborative interrogation contract

- **What it does:** tests/elaborative-interrogation.test.ts (165 lines) pins the base EI module: tokenizing, fact classification, prompt building, explanation grading, overlap and novelty, and the adaptive state machine.
- **Repo placement:** `packages/core/tests/elaborative-interrogation.test.ts` over `src/elaborative-interrogation`.
- **Rules:**
  - `tokenize` keeps apostrophes and numbers ("Don't STOP, 2 cats!" tokenizes to four tokens); `contentWords` stems (running yields cat for cats fixture).
  - `classifyFact` buckets statements into causal, contrast, quantitative, categorical, and general by pinned example sentences.
  - `buildPrompt` embeds the statement and carries the level for its style (transfer is level 4, why-true is level 1); `startingLevel` maps prior knowledge 0, 0.3, 0.6, 0.9 to levels 1 through 4.
  - `gradeExplanation` flags a copied statement as copied with band restating and feedback about own words; a developed causal answer scores at least 62 in band solid or deep with a 6-part rubric and total capped at 100; a tiny hedged answer bands shallow and ranks below the good one; empty input scores 0 without a copied flag.
  - `overlapWithSource` and `novelShare` stay in 0..1: identical text gives overlap 1 and novelty 0, disjoint text gives novelty 1, empty source gives overlap 0.
  - `updateState` raises the level after two good answers, grows intervals, tracks attempts, dueDay beyond the review day, and bestScore; `initialState` starts at level 3 for the fixture fact.
- **Acceptance:**
  - [ ] Grading bands and copy detection hold on the pinned fixtures.
  - [ ] Two good answers raise level and interval together.
- **Baseline:** [x] Implemented: `packages/core/tests/elaborative-interrogation.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-338.
- **Notes:** Grading is rubric-based text analysis, not AI scoring; the 6-part rubric keeps feedback explainable.

### DISC-621 Elaborative interrogation extended contract

- **What it does:** tests/elaborative-interrogation-extended.test.ts (193 lines) pins the extended EI surface: all style prompts, style rotation, calibration reporting with bias classification, the FSRS scheduler bridge, and utility functions.
- **Repo placement:** `packages/core/tests/elaborative-interrogation-extended.test.ts` over `src/elaborative-interrogation`.
- **Rules:**
  - Every prompt style builds for every fact kind with the statement inside; `nextStyle` rotates through exactly 10 distinct styles.
  - `calibrationReport` on empty input returns n 0, bias well-calibrated, resolution null.
  - Overconfident points (predicted 80-95, actual 50) classify overconfident with mean bias and MAE above 30, and `calibratedLevel` lowers the level (3 to 2, 1 stays 1); underconfident points raise it (3 to 4, capped at 4).
  - Fewer than 5 points never change the level; resolution above 0.9 and Brier below 0.01 are pinned for the 3-point fixture.
  - `classifyBias` has a dead zone: 9 and 8 over classify overconfident, 0 and small errors well-calibrated, -8 and -9 underconfident.
  - `gradeToFsrsRating` maps bands shallow, developing, solid, deep to ratings 1-4, and any copied answer forces rating 1 regardless of band.
  - `blendIntervals` is conservative (solid band keeps the smaller interval); `dedupeFacts`, `lintFacts`, `dueForecast`, `newFactBudget`, `toMarkdown`, `bandHistogram`, `styleMeans`, `trend`, and `similarity` pin their fixtures.
- **Acceptance:**
  - [ ] Bias dead zone and level adjustments hold on the pinned point sets.
  - [ ] Copied answers always map to FSRS rating 1.
- **Baseline:** [x] Implemented: `packages/core/tests/elaborative-interrogation-extended.test.ts` shipped.
- **Dependencies:** DISC-620, DISC-330.
- **Notes:** The copied-to-rating-1 rule stops restating from earning schedule credit; interval blending never lets a good explanation stretch a weak card.

### DISC-622 Element interactivity engine contract

- **What it does:** tests/element-interactivity-engine.test.ts (191 lines) pins the Cognitive Load and Element Interactivity Engine: topological interactivity analysis, novice overload versus expert chunking, isolated-elements effects, and Paas instructional efficiency.
- **Repo placement:** `packages/core/tests/element-interactivity-engine.test.ts` over `src/interactivity/element-interactivity-engine`.
- **Rules:**
  - `analyzeElementInteractivity` on the calibrated Raft consensus suite yields 5 elements, 4 interactions, coupling density 0.4, transitive depth at least 3, and an interactivity index at least 60.
  - The estimated novice load without chunking is overloaded: tier extreme, total above the suite's working-memory threshold.
  - Expert schema chunking drops the estimate under threshold and out of overload.
  - `calculateInstructionalEfficiency` and CALIBRATED_INTERACTIVITY_SUITES pin the Paas metric and the canonical suites; ElementInteractivitySession orchestrates the flow.
- **Acceptance:**
  - [ ] The Raft suite hits its pinned topology numbers.
  - [ ] Novice and expert estimates straddle the working-memory threshold.
- **Baseline:** [x] Implemented: `packages/core/tests/element-interactivity-engine.test.ts` shipped.
- **Dependencies:** DISC-610, DISC-338.
- **Notes:** Coupling density is pinned as interactions over possible pairs (4/10); the same suite feeds isolated-elements sequencing for novices.

### DISC-623 Embodied learning contract

- **What it does:** tests/embodied-learning.test.ts (180 lines) pins the embodied learning library: scenario validity, concreteness-fading ladders, scenario lookup, gesture plan evaluation, mismatch analysis, studio phase order, and enactment scoring.
- **Repo placement:** `packages/core/tests/embodied-learning.test.ts` over `src/embodied-learning`.
- **Rules:**
  - The library ships at least 5 canonical scenarios, every one valid against EmbodiedScenarioSchema.
  - Every scenario ladder validates as a concreteness-fading ladder via `validateFadingLadder`.
  - `getEmbodiedScenario` looks up by id (bayes-base-rate has domain Probability) and returns undefined for unknown ids.
  - `evaluateGesturePlan` and `analyzeMismatch` pin their fixtures; `nextStudioPhase` walks STUDIO_PHASE_ORDER; `scoreEnactmentSession` scores a full enactment.
- **Acceptance:**
  - [ ] All shipped scenarios pass schema and ladder validation.
  - [ ] Unknown scenario ids return undefined, not an error.
- **Baseline:** [x] Implemented: `packages/core/tests/embodied-learning.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Cross-references:** Test-side pair of PLAT-1624 (canonical implementation entry).
- **Notes:** Concreteness fading (enactive to iconic to symbolic) is validated structurally on every scenario, so a broken ladder fails at import time.

### DISC-624 ENA engine contract

- **What it does:** tests/ena-engine.test.ts (174 lines) pins the Epistemic Network Analysis engine: stanza co-occurrence accumulation, sphere normalization, network metrics, epistemic space projection, gap detection, discourse modeling, and curriculum bridging over the standard codes.
- **Repo placement:** `packages/core/tests/ena-engine.test.ts` over `src/epistemic/ena-engine`.
- **Rules:**
  - Discourse utterances carry id, unit, conversation, line index, timestamp, speaker, text, and applied codes (the fixture uses a learner and tutor exchange with domain-principle, causal-reasoning, and empirical-evidence codes).
  - `accumulateStanzaCoOccurrences` counts code co-occurrences within stanzas; `normalizeNetworkSphere` normalizes the sphere; `computeEpistemicNetworkMetrics` derives network metrics from the accumulations.
  - `projectEpistemicSpace` projects units into the epistemic space; `detectEpistemicGaps` flags missing code connections.
  - `buildEpistemicDiscourseModel` composes the pipeline into a discourse model; `bridgeEpistemicToCurriculum` maps gaps into curriculum recommendations.
  - STANDARD_EPISTEMIC_CODES defines the canonical code set the fixtures reference.
- **Acceptance:**
  - [ ] The fixture conversation accumulates its pinned co-occurrences.
  - [ ] Gap detection and curriculum bridging agree on the same missing connections.
- **Baseline:** [x] Implemented: `packages/core/tests/ena-engine.test.ts` shipped.
- **Dependencies:** DISC-338, DISC-608.
- **Notes:** ENA treats discourse structure as evidence of understanding; gaps feed curriculum rather than grades.
