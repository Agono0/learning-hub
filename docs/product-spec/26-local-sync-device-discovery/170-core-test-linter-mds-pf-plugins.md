# Core test contracts: linter, calibration, MDS, productive failure, plugin loader

Grounded in `packages/core/tests/{linter,metacognition-calibration-comprehensive,multidimensional-scaling,pf-engine,plugin-loader}.test.ts` (read this session).

### DISC-732 Card linter contract

- **What it does:** tests/linter.test.ts (169 lines) pins the card linter: every implemented rule gets one triggering case and one passing case, plus deck-level interference detection.
- **Repo placement:** `packages/core/tests/linter.test.ts` over `src/linter` (diceSimilarity, lintCard, lintDeck, normalizeForCompare, LintCardInput).
- **Rules:**
  - lintCard applies each rule to one card; lintDeck adds deck-level interference detection between cards.
  - normalizeForCompare and diceSimilarity pin the text-similarity math behind interference.
  - The fixture builder constructs a LintCardInput with overridable defaults.
- **Acceptance:**
  - [ ] Every rule has both a failing and a passing pinned case.
- **Baseline:** [x] Implemented: `packages/core/tests/linter.test.ts` shipped.
- **Dependencies:** DISC-330.
- **Cross-references:** Test-side pair of PLAT-1594 (canonical implementation entry).
- **Notes:** The one-trigger-one-pass pattern means a rule that never fires (or always fires) fails the suite.

### DISC-733 Metacognition calibration comprehensive contract

- **What it does:** tests/metacognition-calibration-comprehensive.test.ts (128 lines) pins the metacognitive calibration suite: Brier scores, bias, full reports, schema validation, and judgments of learning.
- **Repo placement:** `packages/core/tests/metacognition-calibration-comprehensive.test.ts` over `src/metacognition` (calculateBrierScore, calculateMetacognitiveBias, calculateMetacognitiveReport, metacognitiveReportSchema, JudgmentOfLearning).
- **Rules:**
  - calculateBrierScore scores confidence accuracy; calculateMetacognitiveBias detects over/under-confidence direction.
  - calculateMetacognitiveReport assembles the full report; metacognitiveReportSchema validates it.
  - JudgmentOfLearning pins the per-item judgment shape.
- **Acceptance:**
  - [ ] Reports validate against the schema and match pinned scores.
- **Baseline:** [x] Implemented: `packages/core/tests/metacognition-calibration-comprehensive.test.ts` shipped.
- **Dependencies:** DISC-696, DISC-593.
- **Notes:** The report schema is the contract the web components consume (PLAT-1227).

### DISC-734 Multidimensional scaling contract

- **What it does:** tests/multidimensional-scaling.test.ts (150 lines) pins the MDS module: Kruskal stress, classical MDS, dissimilarity conversions, double centering, isotonic regression, and the full pipeline.
- **Repo placement:** `packages/core/tests/multidimensional-scaling.test.ts` over the MDS module (calculateKruskalStress, classicalMds, classifyKruskalStress, confusionMatrixToDissimilarity, doubleCenterDistanceMatrix, featureVectorsToDissimilarity, isotonicRegressionPAVA, performMultidimensionalScaling).
- **Rules:**
  - Confusion matrices and feature vectors both convert to dissimilarity.
  - Classical MDS double-centers the distance matrix; isotonic regression (PAVA) supports the ordinal fit.
  - Kruskal stress is computed and classified into its pinned quality bands.
- **Acceptance:**
  - [ ] Pinned dissimilarity matrices produce expected coordinates and stress classes.
- **Baseline:** [x] Implemented: `packages/core/tests/multidimensional-scaling.test.ts` shipped.
- **Dependencies:** DISC-726.
- **Notes:** MDS is what turns confusion data into the spatial maps the constellation layer renders.

### DISC-735 Productive failure engine contract

- **What it does:** tests/pf-engine.test.ts (344 lines) pins the Productive Failure & Canonical Consolidation engine: scenario catalog, lookup, and PF metrics.
- **Repo placement:** `packages/core/tests/pf-engine.test.ts` over the pf-engine (getCanonicalPFScenarios, getPFScenarioById, calculatePFMetrics).
- **Rules:**
  - Canonical PF scenarios list and fetch by id.
  - calculatePFMetrics scores generation-then-instruction sessions.
- **Acceptance:**
  - [ ] Catalog and metrics match pinned fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/pf-engine.test.ts` shipped.
- **Dependencies:** DISC-693, DISC-338.
- **Cross-references:** Test-side pair of DISC-1325 (canonical implementation entry).
- **Notes:** Productive failure scores the attempt before instruction, not just the final answer; the metrics separate the two phases.

### DISC-736 Plugin loader contract

- **What it does:** tests/plugin-loader.test.ts (323 lines) pins the plugin loader: registration, bundled plugins, listing, loading, contribution collection, and reset.
- **Repo placement:** `packages/core/tests/plugin-loader.test.ts` over the plugin loader (getPluginContributions, listPlugins, loadPlugins, registerBundledPlugin, registerPlugin, resetPlugins, LearningHubPlugin).
- **Rules:**
  - registerPlugin and registerBundledPlugin add plugins; listPlugins and getPluginContributions expose them.
  - loadPlugins resolves from the filesystem path under test control.
  - resetPlugins restores a clean registry between tests (beforeEach/afterEach).
- **Acceptance:**
  - [ ] Contributions aggregate exactly the registered plugins' outputs.
- **Baseline:** [x] Implemented: `packages/core/tests/plugin-loader.test.ts` shipped.
- **Dependencies:** PLAT-982.
- **Notes:** resetPlugins between tests is what keeps plugin order from leaking between cases.
