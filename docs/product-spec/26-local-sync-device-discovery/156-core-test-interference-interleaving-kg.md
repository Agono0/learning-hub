# Core test contracts: interference, interleaving, knowledge graph

Grounded in `packages/core/tests/{interference,interleaving,interleaving-scheduling-comprehensive,knowledge-graph}.test.ts` (read this session).

### DISC-662 Interference contract

- **What it does:** tests/interference.test.ts (284 lines) pins the interference audit: candidate pair discovery, pair classification, evidence, drill building, spreading, and summaries over card and review fixtures.
- **Repo placement:** `packages/core/tests/interference.test.ts` over `src/interference` (`findCandidates`, `classifyPair`, `pairEvidence`, `buildDrill`, `spreadPairs`, `runInterferenceAudit`, `summarizeInterference`, `adviceFor`, plus token and similarity helpers).
- **Rules:**
  - Fixtures run at a fixed NOW (2026-11-20) so recency math is deterministic; cards build through the InfCard helper with cue and target.
  - `tokens`, `textSimilarity`, and `diffWords` pin the text-analysis primitives.
  - `findCandidates` discovers confusing pairs; `classifyPair` and `pairEvidence` label and justify them; `pairKey` and `cardCueTarget` pin identity.
  - `runInterferenceAudit` composes the full audit; `spreadPairs` schedules the pair apart; `buildDrill` and `adviceFor` produce remediation; INF_DEFAULTS pins the defaults.
- **Acceptance:**
  - [ ] Candidate discovery and classification agree on the pinned fixtures.
  - [ ] Spread scheduling separates the pair in time.
- **Baseline:** [x] Implemented: `packages/core/tests/interference.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-646.
- **Notes:** Interference is per-pair, not per-card: the audit looks for cues that steal each other's answers.

### DISC-663 Interleaving contract

- **What it does:** tests/interleaving.test.ts (93 lines) pins the interleaving scheduler and discrimination engine: blocking factor, category entropy, schedule computation, and discrimination prompts.
- **Repo placement:** `packages/core/tests/interleaving.test.ts` over `src/interleaving/index`.
- **Rules:**
  - `calculateBlockingFactor` counts repeat transitions: a blocked sequence (math three times then history twice) yields 3/4; a fully interleaved sequence yields 0.
  - `calculateCategoryEntropy` is Shannon entropy over the category distribution.
  - `computeInterleavingSchedule` orders items; `generateDiscriminationPrompt` produces the comparison prompt; InterleavingItem pins the item shape.
- **Acceptance:**
  - [ ] Blocking factor pins at 3/4 and 0 on the two fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/interleaving.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Blocking factor is transition-based, so it measures the sequence, not the multiset: the same cards in a different order score differently.

### DISC-664 Interleaving scheduling comprehensive contract

- **What it does:** tests/interleaving-scheduling-comprehensive.test.ts (162 lines) pins the interleaving engine exhaustively at its index import path: entropy boundaries, schedule computation, discrimination prompts, and the result schema.
- **Repo placement:** `packages/core/tests/interleaving-scheduling-comprehensive.test.ts` over `src/interleaving/index.js`.
- **Rules:**
  - `calculateCategoryEntropy` returns 1.0 for a perfectly balanced 4-category distribution (2 each, to 2 decimals) and 0.0 for a homogeneous one.
  - `computeInterleavingSchedule` pins its comprehensive fixtures; results validate against interleavingResultSchema.
  - `generateDiscriminationPrompt` and `calculateBlockingFactor` match the base suite's semantics at the deeper path.
- **Acceptance:**
  - [ ] Entropy boundaries pin at 1.0 and 0.0.
- **Baseline:** [x] Implemented: `packages/core/tests/interleaving-scheduling-comprehensive.test.ts` shipped.
- **Dependencies:** DISC-663.
- **Notes:** Fourth unit-plus-comprehensive pair; both import paths stay pinned.

### DISC-665 Knowledge graph contract

- **What it does:** tests/knowledge-graph.test.ts (71 lines) pins the knowledge graph and prerequisite DAG: cycle detection before edge insertion, topological sorting, and remedial pause evaluation.
- **Repo placement:** `packages/core/tests/knowledge-graph.test.ts` over `src/knowledge-graph` (`willCreateCycle`, `topologicalSort`, `evaluateRemedialPause`, `ConceptNode`, `PrerequisiteEdge`).
- **Rules:**
  - `willCreateCycle` rejects an edge that would close a cycle (differential-equations to algebra over the algebra to calculus to differential-equations chain) and rejects self-loops; valid edges pass.
  - `topologicalSort` orders concepts respecting prerequisites.
  - `evaluateRemedialPause` pins when a struggling learner pauses for remediation.
- **Acceptance:**
  - [ ] Cycle and self-loop rejection hold on the pinned chain.
- **Baseline:** [x] Implemented: `packages/core/tests/knowledge-graph.test.ts` shipped.
- **Dependencies:** DISC-650, DISC-608.
- **Notes:** The GKT suite (DISC-650) pins belief propagation over a similar graph; this suite pins the structural DAG invariants.
