# Core test contracts: free recall, fresh start, FSRS optimizer, games, GCM attention

Grounded in `packages/core/tests/{free-recall,freshStart,fsrs-optimizer,games,gcm-attention}.test.ts` (read this session).

### DISC-642 Free recall contract

- **What it does:** tests/free-recall.test.ts (111 lines) pins the free-recall engine: idea-unit splitting, recall scoring, gap detection, EI fact conversion, next-step logic, and delay suggestions.
- **Repo placement:** `packages/core/tests/free-recall.test.ts` over `src/free-recall`.
- **Rules:**
  - `splitIdeaUnits` splits a passage into idea units (4 from the photosynthesis fixture), drops fragments like a two-word trailing sentence, weights every unit in 0..1, and normalizes the maximum weight to 1; semicolons split and empty text is handled.
  - `scoreRecall` scores a recalled text against the units; passages validate against `passageSchema`.
  - `gapList` finds the missed units and `gapsToEiFacts` converts them into elaborative-interrogation facts (bridge to DISC-620).
  - `nextStep` and `suggestedDelayMinutes` pin the post-recall flow.
- **Acceptance:**
  - [ ] Unit splitting honors weight bounds and normalization.
  - [ ] Gaps convert into EI facts without loss.
- **Baseline:** [x] Implemented: `packages/core/tests/free-recall.test.ts` shipped.
- **Dependencies:** DISC-620, DISC-330.
- **Notes:** Recall-then-gap is the loop: the learner writes freely, the engine grades coverage, and only the gaps become review material.

### DISC-643 Fresh start contract

- **What it does:** tests/freshStart.test.ts (108 lines) pins the fresh-start effect: next-reset date selection (Mondays and month boundaries) and streak-broken windows, bucketed in UTC.
- **Repo placement:** `packages/core/tests/freshStart.test.ts` over `src/freshStart` (`nextFreshStart`, `streakBrokeWithinDays`).
- **Rules:**
  - Days bucket in UTC (fixtures use noon to dodge DST edges).
  - `nextFreshStart` returns the coming Monday from mid-week days and Sundays, and today when today is Monday, with a label framing it as a good day to reset the streak.
  - The 1st of the month wins when it comes before the next Monday (Thu 2026-10-29 prefers Sun 2026-11-01 over Mon 2026-11-02).
  - `streakBrokeWithinDays` pins the broken-streak window fixtures.
- **Acceptance:**
  - [ ] Monday and month-boundary precedence hold on the pinned dates.
- **Baseline:** [x] Implemented: `packages/core/tests/freshStart.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Fresh starts are temporal landmarks; the rule is a pure date function so every surface suggests the same reset day.

### DISC-644 FSRS optimizer contract

- **What it does:** tests/fsrs-optimizer.test.ts (156 lines) pins the FSRS-6 weight parser, evaluator, optimizer, and history replayer, including migration of older weight vectors.
- **Repo placement:** `packages/core/tests/fsrs-optimizer.test.ts` over `src/fsrs-optimizer` and `src/fsrs` (`formatInterval`, `previewGrades`).
- **Rules:**
  - `parseFsrsWeights` accepts 21-weight arrays, Anki comma-separated strings (bracketed or not), and migrates FSRS-4.5 (17 weights) and FSRS-5 (19 weights) vectors to the 21-weight FSRS-6 layout.
  - Weights stay within FSRS6_WEIGHT_BOUNDS; defaults round-trip exactly.
  - `evaluateFsrsWeights` and `optimizeFsrsWeights` run over revlog histories; `rescheduleCardHistory` replays a card's review history under candidate weights.
  - Optimizer symbols import from their defining module, not the ./fsrs barrel, because the barrel edge made the import graph cyclic (recorded in the suite comment).
- **Acceptance:**
  - [ ] All parse shapes converge on the identical 21-weight vector.
  - [ ] A history replay under candidate weights is deterministic.
- **Baseline:** [x] Implemented: `packages/core/tests/fsrs-optimizer.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-467.
- **Cross-references:** Test-side pair of PLAT-1586 (canonical implementation entry).
- **Notes:** Weight migration is how old Anki exports land in the FSRS-6 world without the user relearning their collection.

### DISC-645 Games module contract

- **What it does:** tests/games.test.ts (182 lines) pins the games module: card side extraction per format, matching-pair generation, category mapping, accuracy and grading, and game evaluation.
- **Repo placement:** `packages/core/tests/games.test.ts` over `src/games`.
- **Rules:**
  - `cardSides` extracts left and right sides per card format (basic front/back; mcq question plus the correct option; the remaining formats pin their fixtures).
  - `generateMatchingPairs` builds pairs from game cards; `generateMapping` builds category mappings.
  - `calculateMatchingAccuracy` scores a matching run; `gradeForAccuracy` maps accuracy to grades; `evaluateMatchingGame` composes the full evaluation.
- **Acceptance:**
  - [ ] Side extraction matches the pinned per-format shapes.
  - [ ] Accuracy-to-grade mapping holds at its boundaries.
- **Baseline:** [x] Implemented: `packages/core/tests/games.test.ts` shipped.
- **Dependencies:** DISC-330.
- **Notes:** Games reuse the same card content as review; the side-extraction pins are what keep a cloze card from leaking its answer into a matching board.

### DISC-646 GCM attention contract

- **What it does:** tests/gcm-attention.test.ts (132 lines) pins the Generalized Context Model (Nosofsky 1986) with attention weighting: distance, similarity, classification, likelihood, and weight fitting.
- **Repo placement:** `packages/core/tests/gcm-attention.test.ts` over `src/categorization/gcm-attention`.
- **Rules:**
  - `calculateGcmDistance` computes city-block separable distance (r=1) with attention weighting: sensitivity 2.0 and weights [0.8, 0.2] yield distance 1.6 on a dimension-1 difference of 1.0 and 0.4 on a dimension-2 difference of 1.0.
  - `calculateGcmSimilarity` pins the exponential decay over distance.
  - `classifyWithGcm` classifies exemplars with category biases; `evaluateGcmLogLikelihood` scores parameter fits; `fitGcmAttentionWeights` recovers weights from categorized exemplars.
- **Acceptance:**
  - [ ] The distance fixtures match to 4 decimals.
  - [ ] Fitted weights recover the generating attention split.
- **Baseline:** [x] Implemented: `packages/core/tests/gcm-attention.test.ts` shipped.
- **Dependencies:** DISC-593, DISC-338.
- **Notes:** Attention weights are how the model says which dimension the learner was looking at; the city-block versus Euclidean choice is pinned per parameter set.
