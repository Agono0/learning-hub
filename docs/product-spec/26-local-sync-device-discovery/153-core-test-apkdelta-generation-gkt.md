# Core test contracts: APK delta script, generation effect, GKT, guilds

Grounded in `packages/core/tests/{generate-apk-delta,generation,generation-ladder-comprehensive,gkt,guilds}.test.ts` (read this session).

### DISC-647 APK delta generator contract

- **What it does:** tests/generate-apk-delta.test.ts (170 lines) pins the APK delta update script: argument parsing, bsdiff invocation, size formatting, and the main flow, using a fake bsdiff binary on POSIX CI.
- **Repo placement:** `packages/core/tests/generate-apk-delta.test.ts` over `scripts/generate-apk-delta.mjs`.
- **Rules:**
  - Tests run in mkdtemp directories and clean them up in afterAll.
  - A stub bsdiff (a node script with shebang and exec bit) stands in for the real binary; argv inside the stub is [node, script, base, target, patch].
  - `parseArgs` pins the CLI grammar including the --bsdiff-bin override.
  - `generateApkDelta` drives base plus target to a patch; `formatKb` pins size formatting; `main` pins the end-to-end flow.
- **Acceptance:**
  - [ ] The stub-binary invocation receives its pinned argv layout.
  - [ ] Temp roots are removed after the suite.
- **Baseline:** [x] Implemented: `packages/core/tests/generate-apk-delta.test.ts` shipped.
- **Dependencies:** DISC-467.
- **Cross-references:** Test-side pair of PLAT-1290 (canonical script entry); DISC-1294 is a duplicate script entry.
- **Notes:** Delta updates keep mobile updates small; the stub pattern tests orchestration without depending on a native bsdiff install.

### DISC-648 Generation effect engine contract

- **What it does:** tests/generation.test.ts (78 lines) pins the Slamecka and Graf generation effect engine: vowel masking, deterministic token scrambling, Levenshtein similarity, ladders, and trial evaluation.
- **Repo placement:** `packages/core/tests/generation.test.ts` over `src/generation`.
- **Rules:**
  - `maskVowelsInWord` preserves word-boundary anchors (cat yields c_t, Bayesian yields B_y_s__n); `generateStemMask` masks across multi-word phrases (Spaced Repetition fixture).
  - `scrambleTokens` is deterministic and never returns the input order unchanged.
  - `computeSimilarity` is normalized Levenshtein: identical strings 1.0, prefix-extension above 0.4.
  - `createGenerationLadder` and `evaluateGenerationTrial` pin the ladder and evaluation fixtures; both schemas validate their shapes.
- **Acceptance:**
  - [ ] Masking and scrambling fixtures match exactly.
  - [ ] Similarity boundaries hold.
- **Baseline:** [x] Implemented: `packages/core/tests/generation.test.ts` shipped.
- **Dependencies:** DISC-613, DISC-330.
- **Cross-references:** Test-side pair of DISC-1122 (canonical implementation entry).
- **Notes:** Deterministic scrambling matters because the same prompt must render identically on every device (id stability, DISC-460).

### DISC-649 Generation ladder comprehensive contract

- **What it does:** tests/generation-ladder-comprehensive.test.ts (196 lines) pins the generation engine exhaustively at its index import path: masking heuristics including short words, sentence stems, ladders, and trial evaluation.
- **Repo placement:** `packages/core/tests/generation-ladder-comprehensive.test.ts` over `src/generation/index.js`.
- **Rules:**
  - Vowel masking pins additional words (memory, cognition, retrieval) with first and last letter anchors preserved.
  - Words of length 2 or less pass through unchanged, including the empty string.
  - Stem masks generate across multi-word sentences.
  - `createGenerationLadder` and `evaluateGenerationTrial` pin their comprehensive fixtures against generationLadderSchema.
- **Acceptance:**
  - [ ] Short-word pass-through holds at length 2 and below.
- **Baseline:** [x] Implemented: `packages/core/tests/generation-ladder-comprehensive.test.ts` shipped.
- **Dependencies:** DISC-648.
- **Notes:** Third instance of the paired unit-plus-comprehensive suite pattern (dualcoding DISC-618/619, feynman DISC-629/630); both import paths stay pinned.

### DISC-650 GKT domain contract

- **What it does:** tests/gkt.test.ts (133 lines) pins Graph Knowledge Tracing: cycle detection, topological sorting, belief propagation, and root-cause diagnosis over the prerequisite graph.
- **Repo placement:** `packages/core/tests/gkt.test.ts` over `src/gkt`.
- **Rules:**
  - `wouldIntroduceCycle` detects self-loops and multi-hop cycles (A to B, B to C, then C to A) and accepts valid edges (A to D).
  - `topologicalSortGkt` orders the graph respecting prerequisites.
  - `propagateGktBelief` propagates failure upstream and alerts on prerequisite weakness (the root-cause diagnosis: a failed advanced skill blames its weak prerequisites, not just itself).
- **Acceptance:**
  - [ ] Cycle detection covers self-loops and indirect cycles.
  - [ ] Belief propagation flags the weak prerequisite on the pinned graph.
- **Baseline:** [x] Implemented: `packages/core/tests/gkt.test.ts` shipped.
- **Dependencies:** DISC-338, DISC-608.
- **Notes:** Root-cause diagnosis is the difference between reviewing the failed card and fixing the actual gap upstream.

### DISC-651 Guilds domain contract

- **What it does:** tests/guilds.test.ts (63 lines) pins guilds, duels, and seasonal progress: guild level tiers, duel round scoring with speed bonus, Elo, and season tiers.
- **Repo placement:** `packages/core/tests/guilds.test.ts` over `src/guilds`.
- **Rules:**
  - `calculateGuildLevel` pins the XP thresholds: 0-999 level 1, 1000 level 2 with a 2 percent XP bonus, 3500 level 3, 40000 level 6 titled Grand Order.
  - `calculateDuelRoundScore` gives 0 for incorrect, and correct answers score 100 plus a speed bonus: (3000 minus latency) over 40, so 1000 ms yields 150 and 2200 ms yields 120.
  - `calculateElo`, `calculateSeasonProgress`, and `generateSeasonTiers` pin their fixtures.
- **Acceptance:**
  - [ ] Level thresholds and duel scoring match the pinned arithmetic.
- **Baseline:** [x] Implemented: `packages/core/tests/guilds.test.ts` shipped.
- **Dependencies:** PLAT-1040.
- **Notes:** The speed bonus is bounded by the 3000 ms window; beyond it a correct answer is worth the flat 100.
