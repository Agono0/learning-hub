# Core test contracts: anchored instruction, cognitive load, contrasting cases, deliberate practice, desirable difficulty

Grounded in `packages/core/tests/{anchored-engine,cognitive-load,contrasting-engine,deliberate-practice-engine,desirable-difficulty-engine}.test.ts` (read this session).

### DISC-609 Anchored instruction engine contract

- **What it does:** tests/anchored-engine.test.ts (162 lines) pins the Anchored Instruction and Situated Macrocontext Engine: canonical case validity, distractor and omission penalties in the EIER score, sub-goal dependency violations, mastery bands, and FSRS deck generation.
- **Repo placement:** `packages/core/tests/anchored-engine.test.ts` over `src/anchored/anchored-engine`.
- **Rules:**
  - All 5 canonical macrocontext cases validate against MacrocontextCaseSchema; each carries at least 8 embedded data points, at least 3 sub-goals, at least 1 constraint, and a narrative over 100 characters.
  - `evaluateAnchoredSolution` penalizes narrative distractors and extraction omission: a submission extracting one relevant parameter plus one distractor scores EIER below 50 with a distractor vulnerability named.
  - Sub-goal sequencing enforces dependencies: computing total-flight-time before the outbound and inbound legs marks that sub-goal `dependency_violated` and drops SGAI below 70.
  - An optimal situated trajectory (all 8 data values, correct sub-goal order) earns high IKRS and the Macrocontext Master band.
  - `simulateAnchoredSensitivity` and `generateAnchoredFSRSDeck` extend the evaluated case into sensitivity analysis and a scheduled review deck (the studio-to-scheduler loop).
- **Acceptance:**
  - [ ] Distractor extraction lowers EIER below its pinned threshold.
  - [ ] A dependency violation is flagged on the exact sub-goal, not the whole submission.
- **Baseline:** [x] Implemented: `packages/core/tests/anchored-engine.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-520.
- **Notes:** Cases are Jasper-style situated macrocontexts; the pinned minimums (8 data points, 3 sub-goals) keep future cases honest.

### DISC-610 Cognitive load domain contract

- **What it does:** tests/cognitive-load.test.ts (114 lines) pins keystroke jitter measurement, flow-zone evaluation with interventions, hypercorrection checks, and semantic-distance interleaving.
- **Repo placement:** `packages/core/tests/cognitive-load.test.ts` over `src/cognitive-load` and `src/embeddings` (cosineSimilarity).
- **Rules:**
  - `computeKeystrokeJitter` returns 0 for empty and two-event streams and for perfectly steady typing (100 ms intervals); hesitant typing with long pauses scores above 500.
  - `evaluateCognitiveLoad` detects optimal flow when retrieval latency is near baseline with no backspaces and no recent errors, returning intervention `none`.
  - Spiking backspaces and errors trigger overload detection and a format step-down intervention.
  - `checkHypercorrection` and `interleaveBySemanticDistance` pin their own fixtures over the embeddings cosine similarity.
- **Acceptance:**
  - [ ] Steady versus hesitant streams separate by the pinned jitter threshold.
  - [ ] Flow-zone classification maps clean inputs to optimal_flow with no intervention.
- **Baseline:** [x] Implemented: `packages/core/tests/cognitive-load.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Jitter is a variance measure over inter-keystroke intervals; the zero floor for steady streams keeps the metric interpretable.

### DISC-611 Contrasting cases engine contract

- **What it does:** tests/contrasting-engine.test.ts (125 lines) pins the Contrasting Cases and Inventing with Examples Engine: canonical set validity, invention evaluation bands, distractor and ranking penalties, and CDTS-scaled FSRS decks.
- **Repo placement:** `packages/core/tests/contrasting-engine.test.ts` over `src/contrasting/contrasting-engine`.
- **Rules:**
  - All 5 canonical contrasting sets load with complete schemas: at least 4 variants, at least 4 dimensions, a canonical telling with a formal equation, and a 4-option transfer challenge.
  - An expert invention (correct metric formula, canonical dimensions, correct variant ranking, impasse reflection) scores CDTS 100 with the `canonical_synthesizer` band, no superficial distractors, and at least 2 strengths.
  - A naive invention (heaviness rule, superficial dimensions, misranked variants, no impasse) scores FDRS 0, names 2 superficial distractors, lands below CDTS 50 in the `superficial_observer` band, and lists vulnerabilities.
  - `generateContrastingFSRSDeck` emits exactly 4 cards of the pinned types (perceptual_differentiation, invariant_ratio, canonical_telling, transfer_application) with the set id and CDTS baseline attached.
  - High CDTS yields high stability and low difficulty on generated cards (stability at least 5.0, difficulty at most 5.5 in the fixture).
- **Acceptance:**
  - [ ] Expert and naive submissions land in their pinned bands with pinned scores.
  - [ ] Generated decks carry the four card types and CDTS-scaled parameters.
- **Baseline:** [x] Implemented: `packages/core/tests/contrasting-engine.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-609.
- **Notes:** The impasse flag matters pedantically and pedagogically: encountering impasse before the canonical telling is the Schwartz and Bransford mechanism the engine rewards.

### DISC-612 Deliberate practice engine contract

- **What it does:** tests/deliberate-practice-engine.test.ts (160 lines) pins the Deliberate Practice and Progressive Error Recovery Engine: ZPD frontier bands, VanLehn bug taxonomy, Ericsson effort index tiers, session orchestration with impasse repair, and FSRS export.
- **Repo placement:** `packages/core/tests/deliberate-practice-engine.test.ts` over `src/deliberate/deliberate-practice-engine`.
- **Rules:**
  - `calculateZPDFrontier` enforces the 65-85 percent sweet spot: 80 percent rolling accuracy is optimal (maintain), 100 percent triggers `expand_difficulty`, 40 percent triggers `inject_micro_scaffold`.
  - `analyzeErrorTaxonomy` classifies recorded errors by VanLehn bug class (misconception, procedural_lapse, boundary_oversight).
  - `calculateDeliberateEffortIndex` maps focused reps, deficit targeting rate, and impasse repairs into tiered grades: Proficient, Frontier Specialist (index above 25), Master Craftsman (index at least 40).
  - DeliberatePracticeSession orchestrates a suite: drills by tier starting at foundational, per-answer bug classes, misconception answers trigger named impasse checkpoints, `recordImpasseRepair` completes them, and effort accounting tracks reps and repairs.
  - Exported FSRS cards carry an error-management reframing mnemonic (Errors are information) and a stability multiplier above 0.6.
  - A second suite (deep learning numerical stability) pins 3 drills and 1 impasse with domain feedback text.
- **Acceptance:**
  - [ ] Each ZPD band returns its pinned recommendation.
  - [ ] A session walkthrough records bug classes, triggers and repairs the impasse, and exports mnemonic-bearing cards.
- **Baseline:** [x] Implemented: `packages/core/tests/deliberate-practice-engine.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-611.
- **Cross-references:** Test-side pair of DISC-1110 (canonical implementation entry).
- **Notes:** Errors are treated as information (Error Management Training), not failures; the exported card mnemonic carries that framing into review.

### DISC-613 Desirable difficulty engine contract

- **What it does:** tests/desirable-difficulty-engine.test.ts (182 lines) pins the Bjork storage versus retrieval strength model, the multi-ladder generation session, cognitive effort indexing, and FSRS export of generative challenges.
- **Repo placement:** `packages/core/tests/desirable-difficulty-engine.test.ts` over `src/generation/desirable-difficulty-engine`.
- **Rules:**
  - `classifyBjorkQuadrant` buckets (storage strength, retrieval strength) into the four pinned quadrants at their thresholds (80/0.9 high-high, 70/0.3 high-low, 20/0.2 low-low, 25/0.85 low-high).
  - `calculateStorageHalfLifeHours` is monotonic and super-linear, above 24 hours even at strength 10; `calculateRetrievalStrengthDecay` returns the initial value at elapsed 0 and decays by half-life.
  - Storage strength deltas grow with generation tier: stem completion below anagram below reverse query below analogy synthesis.
  - `calculateCognitiveEffortIndex` scores tier 1 fast attempts at least 25, and tier 4 deep attempts higher, capped at 100.
  - DesirableDifficultySession initializes with at least 3 calibrated challenges, starts at stem_completion, and seeds per-challenge quadrants (raft consensus high SS low RS, Koriat fluency low SS high RS).
  - An accurate attempt on a low-retrieval-strength memory registers `isDesirablyDifficult`, a retention multiplier above 1.2, and both strengths rising.
  - `exportGenerativeChallengesToFSRSCards` emits one card per evaluated attempt with the tier label and concept in the front, the target on the back, suggested initial stability above 3.0, and generation-effect plus desirable-difficulty tags.
- **Acceptance:**
  - [ ] Quadrant boundaries and tier-ordered deltas hold on pinned values.
  - [ ] Session evaluation marks the first accurate generation desirably difficult and exports a tagged card.
- **Baseline:** [x] Implemented: `packages/core/tests/desirable-difficulty-engine.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-612.
- **Notes:** Desirable difficulty is defined relative to current retrieval strength (below 0.6 in the fixture), so the same attempt is not difficult for a stronger memory.
