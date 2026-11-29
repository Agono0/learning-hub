# Core test contracts: study sessions, successive relearning, TD-02, weakness, scaffolding, ZPD

Grounded in `packages/core/tests/{study-session-filter,study-session-select,successive-relearning-engine,td02-contract-schemas,weakness-v2,worked-example-engine,zpd-engine}.test.ts` (read this session). This file finishes core test coverage.

### DISC-742 Study session filter contract

- **What it does:** tests/study-session-filter.test.ts (79 lines) pins the study-session filter parser: valid shapes parse, invalid shapes error, and limits enforce.
- **Repo placement:** `packages/core/tests/study-session-filter.test.ts` over `src/study-session` (parseStudySessionFilter, STUDY_SESSION_LIMITS).
- **Rules:**
  - parseStudySessionFilter returns ok/filter or an error string; the ok/err helpers pin both paths.
  - STUDY_SESSION_LIMITS bounds what a filter can request.
- **Acceptance:**
  - [ ] Each pinned malformed filter rejects with an error.
- **Baseline:** [x] Implemented: `packages/core/tests/study-session-filter.test.ts` shipped.
- **Dependencies:** DISC-743.
- **Notes:** The filter is user input at the API boundary; limits keep a session request from becoming a full-deck scan.

### DISC-743 Study session selection contract

- **What it does:** tests/study-session-select.test.ts (248 lines) pins study-session selection: weight decay, recall estimation, card selection, and session fingerprints.
- **Repo placement:** `packages/core/tests/study-session-select.test.ts` over `src/study-session` (decayFromWeights, estimateRecall, parseStudySessionFilter, selectStudySession, sessionFingerprint, SessionCardRow, StudySessionFilter).
- **Rules:**
  - selectStudySession picks cards under a filter; estimateRecall and decayFromWeights drive the ordering.
  - sessionFingerprint identifies a selection so repeats and resumes compare correctly.
- **Acceptance:**
  - [ ] Selections on pinned card rows match expected membership and order.
- **Baseline:** [x] Implemented: `packages/core/tests/study-session-select.test.ts` shipped.
- **Dependencies:** DISC-742, DISC-330.
- **Notes:** The fingerprint is what lets the UI say "same session as yesterday" without storing the whole selection.

### DISC-744 Successive relearning engine contract

- **What it does:** tests/successive-relearning-engine.test.ts (255 lines) pins the successive-relearning engine: calibrated suites, plan advancement, decelerated lambda, Ebbinghaus savings, FSRS calibration, and queue state.
- **Repo placement:** `packages/core/tests/successive-relearning-engine.test.ts` over `src/successive-relearning` (CALIBRATED_SUCCESSIVE_SUITES, advancePlanToNextSession, calculateDeceleratedLambda, calculateEbbinghausSavings, calibrateFSRSDifficulty, calibrateFSRSStability, computeQueueState, createRelearningItem).
- **Rules:**
  - createRelearningItem builds items; advancePlanToNextSession moves the plan.
  - calibrateFSRSDifficulty and calibrateFSRSStability fit items into the FSRS model (DISC-330).
  - calculateEbbinghausSavings and calculateDeceleratedLambda pin the relearning math; computeQueueState derives the session queue.
- **Acceptance:**
  - [ ] Savings and lambda match pinned session histories.
- **Baseline:** [x] Implemented: `packages/core/tests/successive-relearning-engine.test.ts` shipped.
- **Dependencies:** PLAT-1218, DISC-330.
- **Notes:** This is the engine behind the successive-relearning studio API (PLAT-1218).

### DISC-745 TD-02 contract schemas contract

- **What it does:** tests/td02-contract-schemas.test.ts (83 lines) pins the TD-02 structural contract: every /cognitive/* route's input schema is exported from @learning-hub/core so server, MCP, and CLI share one source of truth.
- **Repo placement:** `packages/core/tests/td02-contract-schemas.test.ts` over `src/index` exports (the header cites docs/tech-debt.md TD-02 as the repo's own tracking note).
- **Rules:**
  - The pinned schema names per cognitive domain must exist as core exports.
  - Removing a schema from core fails this test, because the hosts lose their shared contract.
- **Acceptance:**
  - [ ] Every pinned schema name resolves in the core export surface.
- **Baseline:** [x] Implemented: `packages/core/tests/td02-contract-schemas.test.ts` shipped.
- **Dependencies:** PLAT-982, PLAT-983.
- **Notes:** This is a structural test: it pins the export list, not behavior, which is exactly what a shared-contract rule needs.

### DISC-746 Weakness v2 contract

- **What it does:** tests/weakness-v2.test.ts (161 lines) pins weakness detection: confusion pairs, topic retention forecasts, leech decomposition, and the revlog entry shape.
- **Repo placement:** `packages/core/tests/weakness-v2.test.ts` over `src/weakness` (detectConfusionPairs, calculateTopicRetentionForecast, decomposeLeechCard, RevlogReviewEntry).
- **Rules:**
  - detectConfusionPairs finds cards the learner mixes up; decomposeLeechCard breaks a leech into its failing parts.
  - calculateTopicRetentionForecast projects per-topic retention from the revlog (RevlogReviewEntry).
- **Acceptance:**
  - [ ] Confusion pairs and leech decompositions match pinned revlogs.
- **Baseline:** [x] Implemented: `packages/core/tests/weakness-v2.test.ts` shipped.
- **Dependencies:** DISC-691, DISC-330.
- **Notes:** Weakness detection feeds the same forecast machinery as exam readiness (DISC-691), aimed at repair rather than prediction.

### DISC-747 Worked-example engine contract

- **What it does:** tests/worked-example-engine.test.ts (266 lines) pins the Cognitive Load Theory & Worked-Example Fading engine: calibrated problems, sessions, load calculation, erroneous-attempt and self-explanation evaluation, step fading, and FSRS export.
- **Repo placement:** `packages/core/tests/worked-example-engine.test.ts` over `src/scaffolding/worked-example-engine` (CALIBRATED_SCAFFOLDING_PROBLEMS, WorkedExampleSession, calculateCognitiveLoad, evaluateErroneousAttempt, evaluateSelfExplanation, exportStepToFSRS, getStepFadingStatus).
- **Rules:**
  - calculateCognitiveLoad scores the instructional situation; getStepFadingStatus decides per-step fading.
  - Erroneous attempts and self-explanations evaluate against the calibrated problems.
  - Steps export to FSRS.
- **Acceptance:**
  - [ ] Fading status follows the pinned load levels.
- **Baseline:** [x] Implemented: `packages/core/tests/worked-example-engine.test.ts` shipped.
- **Dependencies:** PLAT-1232, DISC-330.
- **Cross-references:** Test-side pair of DISC-1331 (canonical implementation entry, spelling variant).
- **Notes:** The engine behind the worked-example studio (PLAT-1232); fading is per-step, not per-problem.

### DISC-748 ZPD engine contract

- **What it does:** tests/zpd-engine.test.ts (232 lines) pins the Dynamic Assessment & Zone of Proximal Development engine: metrics, canonical scenarios, problem-choice evaluation, and FSRS decks.
- **Repo placement:** `packages/core/tests/zpd-engine.test.ts` over the dynamic-assessment engine (calculateZpdMetrics, CANONICAL_ZPD_SCENARIOS, DynamicAssessmentScenarioSchema, evaluateProblemChoice, generateFSRSZpdDeck).
- **Rules:**
  - Canonical scenarios validate against DynamicAssessmentScenarioSchema.
  - calculateZpdMetrics scores the learner's zone; evaluateProblemChoice checks whether a chosen problem sits inside it.
  - Decks export to FSRS.
- **Acceptance:**
  - [ ] Problem choices classify as too easy, in-zone, or too hard as pinned.
- **Baseline:** [x] Implemented: `packages/core/tests/zpd-engine.test.ts` shipped.
- **Dependencies:** PLAT-1233, DISC-330.
- **Notes:** The engine behind the ZPD studio (PLAT-1233): the studio renders, the engine decides what "in the zone" means.
