# Core test contracts: calibration, cardiac coherence, cards module, CAT/IRT, audio

Grounded in `packages/core/tests/{calibration,cardiac-coherence-comprehensive,cards,cat-irt-engine,audio}.test.ts` (read this session).

### DISC-588 Calibration metrics contract

- **What it does:** tests/calibration.test.ts (59 lines) pins metacognitive calibration metrics: `computeBrierScore` and `computeCalibrationMetrics` over `CalibrationReview` records, citing Murphy 1973 and Lichtenstein 1982.
- **Repo placement:** `packages/core/tests/calibration.test.ts` over `src/analytics.ts`.
- **Rules:**
  - The Brier score is computed by the book: 0 is perfect calibration, and the suite pins known cases.
  - Calibration metrics derive from confidence-versus-outcome pairs; no stored aggregates.
  - The metrics feed the metacognition surfaces (PLAT-1060); core and surface agree.
  - Edge cases (all-correct, all-wrong, single review) produce defined outputs, never NaN.
- **Acceptance:**
  - [ ] A perfect record scores 0.
  - [ ] Degenerate inputs produce defined outputs.
- **Baseline:** [x] Implemented: `packages/core/tests/calibration.test.ts` shipped.
- **Dependencies:** DISC-572, PLAT-1060.
- **Notes:** The Brier score is the standard for a reason; pinning the math keeps "calibration" from becoming a vibes metric.

### DISC-589 Cardiac coherence engine contract

- **What it does:** tests/cardiac-coherence-comprehensive.test.ts (135 lines) pins the coherence engine: `BREATHING_PROTOCOLS`, `calculateHrvMetrics`, and `evaluateBreathCycle`.
- **Repo placement:** `packages/core/tests/cardiac-coherence-comprehensive.test.ts` over `src/coherence.ts`.
- **Rules:**
  - `BREATHING_PROTOCOLS` is the pinned protocol table; each `BreathingProtocol` has its documented rates.
  - `calculateHrvMetrics` computes HRV metrics from inter-beat intervals; the math is pinned against known series.
  - `evaluateBreathCycle` scores a breath cycle against its protocol; scoring is deterministic.
  - Edge inputs (too few intervals, flat series) produce defined honest outputs, not crashes or fake coherence.
- **Acceptance:**
  - [ ] A known interval series yields its documented metrics.
  - [ ] A too-short series reports honestly.
- **Baseline:** [x] Implemented: `packages/core/tests/cardiac-coherence-comprehensive.test.ts` shipped.
- **Dependencies:** PLAT-1079 (HUD consumer), PLAT-1103.
- **Notes:** Physio metrics carry health-adjacent weight; honest degradation on thin data is a pinned behavior, not a nicety.

### DISC-590 Cards module contract

- **What it does:** tests/cards.test.ts (399 lines) pins the cards module: cloze parsing, building and segments, per-format validation, deck-fair interleaving, and bullet sync.
- **Repo placement:** `packages/core/tests/cards.test.ts` over `src/cards.ts`.
- **Rules:**
  - `buildCloze` and `clozeSegments` handle the cloze lifecycle; segments round-trip through build and parse.
  - Per-format validation: each card format validates against its own rules; invalid content refuses at the boundary.
  - Deck-fair interleaving spreads review across decks by the documented fairness rule; no deck starves or dominates.
  - Bullet sync keeps note-bullet-derived cards in step with their source bullets (DISC-516 linkage).
- **Acceptance:**
  - [ ] A cloze survives a build-parse round trip.
  - [ ] Interleaving is deck-fair on a pinned fixture.
  - [ ] An invalid card refuses validation.
- **Baseline:** [x] Implemented: `packages/core/tests/cards.test.ts` shipped.
- **Dependencies:** DISC-516, DISC-330.
- **Notes:** This is the most-touched data shape in the app; the module suite is the first fence every card feature runs into.

### DISC-591 CAT and IRT engine contract

- **What it does:** tests/cat-irt-engine.test.ts (188 lines) pins the adaptive testing engine: 3PL probability, item information, SEM, the session machine, and successive relearning.
- **Repo placement:** `packages/core/tests/cat-irt-engine.test.ts` over the practice engine.
- **Rules:**
  - `calculateProbability3PL`, `calculateItemInformation`, and `calculateSEM` implement the 3PL IRT model; the math is pinned against known values.
  - `AdaptiveExamSession` drives item selection by maximum information; selection is deterministic given the state.
  - `CALIBRATED_QUESTION_BANKS` provides the pinned item pools the studio (PLAT-1075) renders.
  - `SuccessiveRelearningBuffer` implements the relearning queue; items cycle per the documented rule.
- **Acceptance:**
  - [ ] Known item parameters yield the documented probabilities.
  - [ ] The session picks the maximum-information item.
  - [ ] SEM shrinks as information accumulates.
- **Baseline:** [x] Implemented: `packages/core/tests/cat-irt-engine.test.ts` shipped.
- **Dependencies:** PLAT-1075, DISC-588.
- **Notes:** IRT selection is where adaptive testing earns the name; pinning max-information selection keeps it from degrading into random quizzing.

### DISC-592 Audio engine contract

- **What it does:** tests/audio.test.ts (93 lines) pins the audio engine: spoken-answer evaluation, digest scripts, and the speech-text normalization stack.
- **Repo placement:** `packages/core/tests/audio.test.ts` over `src/audio.ts`.
- **Rules:**
  - `evaluateSpokenAnswer` scores a transcribed answer against the expected content; scoring is tolerant in the documented ways and strict in the documented ways.
  - `normalizeSpeechText`, `phoneticSimplify`, and `levenshteinDistance` form the comparison stack; each is pinned on tricky pairs.
  - `generateAudioDigestScript` builds the digest script from content; output shape is pinned.
  - `resampleTo16k` handles the audio preprocessing contract for the recognition path.
- **Acceptance:**
  - [ ] A correct spoken answer with filler words still scores correct.
  - [ ] Distance and normalization behave on the pinned pairs.
- **Baseline:** [x] Implemented: `packages/core/tests/audio.test.ts` shipped.
- **Dependencies:** PLAT-1103 (coherence/audio surfaces).
- **Notes:** Speech text is messy by nature; the normalization stack is where "said it right" becomes decidable.
