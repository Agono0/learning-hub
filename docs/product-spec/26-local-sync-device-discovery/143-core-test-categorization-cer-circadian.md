# Core test contracts: categorization, fuzziness, CER, circadian, cloze scanning

Grounded in `packages/core/tests/{categorization-fsrs,category-fuzziness,cer-engine,circadian-alertness,circadian,cloze-scan,cloze-scan-sites}.test.ts` (read this session).

### DISC-593 Categorization FSRS calibration contract

- **What it does:** tests/categorization-fsrs.test.ts (69 lines) pins FSRS-6 parameter calibration for categorization cards and the enhanced deck generator.
- **Repo placement:** `packages/core/tests/categorization-fsrs.test.ts` over `src/categorization/categorization-fsrs.ts`.
- **Rules:**
  - `calibrateCategorizationFsrsParameters` assigns parameters by card kind: prototype abstraction cards get high stability and low difficulty, and other kinds get their documented bands.
  - `generateEnhancedCategorizationDeck` builds the calibrated FSRS-6 deck from categorization sessions (the studio-to-scheduler loop, PLAT-1081 pattern).
  - Calibration bands are pinned per card kind; a tuning change updates the suite deliberately.
  - Generated decks are ordinary FSRS-6 decks: the scheduler needs no special cases.
- **Acceptance:**
  - [ ] Prototype cards get their documented band.
  - [ ] A generated deck schedules through the standard path.
- **Baseline:** [x] Implemented: `packages/core/tests/categorization-fsrs.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-520.
- **Notes:** Card-kind-specific calibration encodes the finding that abstraction cards behave differently from discrimination cards.

### DISC-594 Category fuzziness engine contract

- **What it does:** tests/category-fuzziness.test.ts (111 lines) pins the fuzziness engine: overlap, normalized fuzziness, boundary entropy, band classification, and sharpness estimation.
- **Repo placement:** `packages/core/tests/category-fuzziness.test.ts` over the fuzziness engine.
- **Rules:**
  - `calculateCategoryOverlap` and `calculateNormalizedFuzziness` quantify how fuzzy a category set is; `calculateShannonBoundaryEntropy` measures boundary uncertainty in bits.
  - `classifyFuzzinessBand` buckets scores into the documented bands; `estimateBoundarySharpness` rates how crisp a learned boundary is.
  - `analyzeCategorySetFuzziness` composes the measures into the full report; composition is pinned.
  - Metrics are deterministic over the same responses; no random sampling.
- **Acceptance:**
  - [ ] A crisp category set classifies into the sharp band.
  - [ ] Entropy and overlap agree on pinned fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/category-fuzziness.test.ts` shipped.
- **Dependencies:** DISC-593, DISC-520.
- **Notes:** Fuzziness metrics are how the app knows a learner's category boundary is still mush; entropy gives it units.

### DISC-595 CER engine contract

- **What it does:** tests/cer-engine.test.ts (139 lines) pins the Claim-Evidence-Reasoning engine: canonical debates, argument evaluation, adversarial counters, and deck generation.
- **Repo placement:** `packages/core/tests/cer-engine.test.ts` over the CER engine.
- **Rules:**
  - `CANONICAL_SCIENTIFIC_DEBATES` validate against `ScientificDebateCaseSchema`; the fixtures stay well-formed.
  - `evaluateCERArgument` scores a `CERArgumentSubmission` against the debate's structure; claim, evidence, and reasoning are scored separately.
  - `generateAdversarialCounterArgument` produces the counter-argument the debate defines; the adversarial move is pinned per case.
  - `generateCERFSRSDeck` turns debate performance into a calibrated review deck.
- **Acceptance:**
  - [ ] Every canonical debate validates.
  - [ ] A known submission scores its documented result.
  - [ ] The deck generates from a session.
- **Baseline:** [x] Implemented: `packages/core/tests/cer-engine.test.ts` shipped.
- **Dependencies:** PLAT-1101 (studio), DISC-593.
- **Notes:** The adversarial counter is what makes the studio a sparring partner instead of a grader.

### DISC-596 Circadian engine contract

- **What it does:** tests/circadian-alertness.test.ts (48 lines) and circadian.test.ts (84 lines) pin the circadian engine: alertness curves by chronotype and the TMR/audio helpers.
- **Repo placement:** `packages/core/tests/circadian-alertness.test.ts` and `circadian.test.ts` over `src/circadian.ts`.
- **Rules:**
  - `simulateCircadianAlertness` computes the 24-hour curve and shifts the peak based on chronotype: morning lark and night owl curves both span 24 hours with different peaks.
  - `getBinauralFrequencies` returns the pinned frequency table; `generateTmrEarcon` and `tmrEarconSchema` define and validate the sleep-replay earcons.
  - `calculateAudioRecallPauseMs` computes pause timing for audio recall; `extractIncidentalGlossTokens` pulls gloss tokens from content.
  - All simulations are deterministic for the same inputs (PLAT-1102 consumer).
- **Acceptance:**
  - [ ] Lark and owl peaks differ as documented.
  - [ ] Earcons validate against their schema.
- **Baseline:** [x] Implemented: both suites shipped under `packages/core/tests/`.
- **Dependencies:** PLAT-1102, DISC-540.
- **Notes:** Chronotype shifting is the personalization claim; the suite pins that the shift actually happens.

### DISC-597 Cloze scanner contract

- **What it does:** tests/cloze-scan.test.ts (118 lines) pins the cloze scanner differentially against the regex it replaced, and cloze-scan-sites.test.ts (103 lines) pins the card-content helpers over the barrel.
- **Repo placement:** `packages/core/tests/cloze-scan.test.ts` and `cloze-scan-sites.test.ts`.
- **Rules:**
  - The scanner is pinned to the old regex (`\{\{c(\d+)::(.*?)\}\}` behavior) by a differential test: for every fixture, scanner and reference find the same markers at the same spans, while the scanner additionally handles the cases the regex got wrong.
  - `cardFrontText`, `replaceClozeMarkers`, `validateCardContent`, `suggestGenerationLadderForCard`, and `syncBulletCard` are pinned from the core barrel, so hosts use the same helpers.
  - Marker replacement is position-exact; replacing one marker never shifts another's span incorrectly.
  - Validation errors name the offending marker.
- **Acceptance:**
  - [ ] Scanner and reference agree on the shared fixtures.
  - [ ] A replaced marker leaves other markers intact.
- **Baseline:** [x] Implemented: `packages/core/tests/cloze-scan{,-sites}.test.ts` shipped.
- **Dependencies:** DISC-590, DISC-557.
- **Notes:** Differential tests against the old implementation are how a rewrite proves it changed only what it meant to.
