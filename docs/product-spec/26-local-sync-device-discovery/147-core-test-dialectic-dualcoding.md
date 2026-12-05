# Core test contracts: dialectic, Toulmin argumentation, difficulty audit, dual coding

Grounded in `packages/core/tests/{dialectic,dialectic-toulmin-engine,difficulty-audit,dual-coding-engine,dualcoding,dualcoding-retention-comprehensive}.test.ts` (read this session).

### DISC-614 Dialectic domain contract

- **What it does:** tests/dialectic.test.ts (41 lines) pins the small dialectic surface: fallacy flag evaluation with XP awards and the protege inquiry generator.
- **Repo placement:** `packages/core/tests/dialectic.test.ts` over `src/dialectic`.
- **Rules:**
  - `evaluateFallacyFlag` awards 35 XP for a correctly identified fallacy with an explanation naming it (ad hominem fixture).
  - A misidentification returns correct false with minimal XP (5) and an educational explanation starting from what the chosen fallacy actually involves.
  - `FALLACY_DEFINITIONS` covers at least false_dichotomy (label contains Dilemma) and circular_reasoning (label contains Circular).
  - `generateProtegeInquiry` embeds the topic name and asks for a plain-English teach-back.
- **Acceptance:**
  - [ ] Correct and incorrect flags pin their exact XP values (35 and 5).
- **Baseline:** [x] Implemented: `packages/core/tests/dialectic.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** The small dialectic surface and the comprehensive Toulmin engine (DISC-615) share `src/dialectic`; the suite pins both.

### DISC-615 Dialectic Toulmin engine contract

- **What it does:** tests/dialectic-toulmin-engine.test.ts (232 lines) pins the Socratic Dialectic and Toulmin Argumentation Engine: the 12-fallacy catalog with cognitive metadata, keyword detection, Toulmin graph evaluation, Lakatos moves, and flashcard conversion.
- **Repo placement:** `packages/core/tests/dialectic-toulmin-engine.test.ts` over `src/dialectic`.
- **Rules:**
  - COMPREHENSIVE_FALLACY_CATALOG holds exactly 12 fallacies, each with key, label, description over 15 characters, cognitiveTrap over 10, at least one detection keyword, pedagogicalRemedy, exampleArgument, and counterFraming.
  - `detectArgumentFallacies` finds planted fallacies via syntactic keyword triggers (an either-or rewrite-it-in-Rust sentence flags false_dichotomy).
  - `evaluateToulminGraph` scores argument graphs against their structure; DEEP_DIALECTIC_CASES supply canonical graphs.
  - `evaluateLakatosMove` judges progressive versus degenerating research-program moves.
  - `convertToulminToFlashcards` turns an evaluated graph into review cards (the studio-to-scheduler loop).
- **Acceptance:**
  - [ ] All 12 catalog entries satisfy the metadata minimums.
  - [ ] The planted-fallacy fixtures flag their pinned fallacies.
- **Baseline:** [x] Implemented: `packages/core/tests/dialectic-toulmin-engine.test.ts` shipped.
- **Dependencies:** DISC-614, DISC-330.
- **Notes:** Keyword detection is a heuristic first pass, not a proof; the catalog's remedies and counter-framings are what the UI teaches with.

### DISC-616 Difficulty audit contract

- **What it does:** tests/difficulty-audit.test.ts (305 lines) pins the Dunlosky evidence table and the technique-mix, spacing, interleaving, and fluency-illusion audits over self-reported and measured behavior.
- **Repo placement:** `packages/core/tests/difficulty-audit.test.ts` over `src/difficulty-audit`.
- **Rules:**
  - TECHNIQUE_PROFILES holds exactly 10 techniques with the monograph utility tiers: practice_testing and distributed_practice high; interleaved_practice, self_explanation, elaborative_interrogation moderate; rereading, highlighting, summarization, keyword_mnemonic, imagery_for_text low.
  - Utility scores are strictly ordered across tiers (every high above every moderate above every low, no ties) and every evidenceNote cites Dunlosky.
  - SELF_REPORT_PROMPTS ships exactly 10 prompts, one per technique, each with helper text over 10 characters and a resolvable technique profile.
  - `auditTechniqueMix` computes the weighted difficulty dividend exactly (60 minutes testing plus 60 rereading yields 60), totals minutes, splits low and high utility minutes, and names the dominant technique with insertion-order tie-breaking.
  - The fluency-trap profile returns status fluency_trap with dividend below 45 and guidance pointing at a substitution plan; the healthy profile returns difficulty_healthy above 75.
  - Empty input returns status no_data with zero totals and empty shares; zero-minute and unknown techniques drop out defensively.
  - `auditSpacing` and `auditInterleaving` classify measured behavior (the crammed fixture: 120 retrieval minutes in one day, 40 consecutive same-deck reviews); `fluencyIllusionRisk` and `substitutionPlan` complete the audit surface.
- **Acceptance:**
  - [ ] The tier table, score ordering, and prompt coverage match the monograph pins.
  - [ ] Fluency-trap, healthy, and no-data fixtures return their pinned statuses.
- **Baseline:** [x] Implemented: `packages/core/tests/difficulty-audit.test.ts` shipped.
- **Dependencies:** DISC-338, DISC-613.
- **Notes:** Self-reported minutes are untrusted input: unknown techniques are dropped rather than guessed, and no_data is an honest status, not an error.

### DISC-617 Dual coding engine contract

- **What it does:** tests/dual-coding-engine.test.ts (165 lines) pins the Paivio and Mayer engine: dual-coding metrics over calibrated schemata, verbal-only and visual-only vulnerability detection, Mayer CTML compliance audits, sessions, and card export.
- **Repo placement:** `packages/core/tests/dual-coding-engine.test.ts` over `src/multimodal/dual-coding-engine`.
- **Rules:**
  - `calculateDualCodingMetrics` on the calibrated BFT consensus schema yields 4 logogens, 4 imagens, 4 referential links, balance ratio 1.0, referential density at least 0.8, a retention multiplier above 1.5, and status optimally_dual_coded.
  - A purely verbal or purely visual item is flagged as vulnerable rather than balanced.
  - `auditMayerCompliance` checks the CTML principles against a schema; CALIBRATED_DUAL_CODING_SCHEMATA supply the canonical items.
  - DualCodingSession and `exportDualCodedCards` extend the analysis into sessions and review cards.
- **Acceptance:**
  - [ ] The calibrated schema hits its pinned metric values and optimal status.
  - [ ] Single-channel items report vulnerability.
- **Baseline:** [x] Implemented: `packages/core/tests/dual-coding-engine.test.ts` shipped.
- **Dependencies:** DISC-338, DISC-330.
- **Cross-references:** Test-side pair of PLAT-1619 (canonical implementation entry).
- **Notes:** The retention multiplier is a model claim (Paivio additive coding), kept as a pinned expectation rather than a validated learning gain.

### DISC-618 Dualcoding retention contract

- **What it does:** tests/dualcoding.test.ts (82 lines) pins the base dual-coding module: the item schema, the composite retention formula, analysis, and prompt recommendations.
- **Repo placement:** `packages/core/tests/dualcoding.test.ts` over `src/dualcoding`.
- **Rules:**
  - `dualCodeItemSchema` accepts a well-formed unit: id, cardId, verbal text, visual anchor, modality (sketch_diagram fixture), spatial coordinates, and per-channel retentions.
  - `calculateDualCodingRetention` implements the independence formula: with Rv 0.7 and Rimg 0.8, composite retention is 0.94, single-channel forgetting 0.3, reduction factor 5.0x.
  - `analyzeDualCoding` and `recommendDualCodingPrompt` pin their fixtures over the same module.
- **Acceptance:**
  - [ ] The formula fixture matches to its exact composite and reduction values.
- **Baseline:** [x] Implemented: `packages/core/tests/dualcoding.test.ts` shipped.
- **Dependencies:** DISC-617.
- **Notes:** Composite retention assumes channel independence; the suite pins the arithmetic, not the assumption.

### DISC-619 Dualcoding retention comprehensive contract

- **What it does:** tests/dualcoding-retention-comprehensive.test.ts (99 lines) pins the mathematical retrieval probability model exhaustively: equal-channel composites, single-channel degradation, boundary clamping, and analysis schema.
- **Repo placement:** `packages/core/tests/dualcoding-retention-comprehensive.test.ts` over `src/dualcoding/index.js`.
- **Rules:**
  - Equal channels (Rv 0.7, Rimg 0.7) yield composite 0.91, single-channel forgetting 0.3, dual-channel forgetting 0.09, reduction factor 3.33 (to 1 decimal).
  - A zero visual channel returns the verbal channel unchanged with reduction factor 1.0.
  - Inputs above 1 or below 0 clamp: over-range composite stays at or above 0.999, negative inputs composite to 0.0.
  - `dualCodingAnalysisSchema`, `analyzeDualCoding`, and `recommendDualCodingPrompt` pin their comprehensive fixtures.
- **Acceptance:**
  - [ ] Clamping holds at both boundaries.
  - [ ] Single-channel degradation loses no retention.
- **Baseline:** [x] Implemented: `packages/core/tests/dualcoding-retention-comprehensive.test.ts` shipped.
- **Dependencies:** DISC-618.
- **Notes:** Two suites cover the same module at different depths (unit and comprehensive); both import paths (`src/dualcoding` and `src/dualcoding/index.js`) are pinned.
