# Device sync: core modules E (causal, coherence, collaborative, complex problem solving, conceptual change)

Grounded in `packages/core/src/{causal/index.ts,coherence/index.ts,collaborative/index.ts,complex-problem-solving/index.ts,conceptual-change/index.ts}` (read this session).

### DISC-1101 Causal engine contract

- **What it does:** `packages/core/src/causal/` is the causal reasoning domain, barreling the counterfactual engine.
- **Repo placement:** `packages/core/src/causal/`.
- **Rules:**
  - The one-line `causal.ts` shim re-exports the directory, whose index re-exports `counterfactual-engine`.
- **Acceptance:**
  - [ ] The counterfactual engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/causal/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the causal studio in PLAT-1465's cohort.

### DISC-1102 Coherence engine contract

- **What it does:** `packages/core/src/coherence/index.ts` (305 lines) is the cardiac coherence and autonomic resonance engine.
- **Repo placement:** `packages/core/src/coherence/`.
- **Rules:**
  - Computes time-domain HRV metrics (RMSSD, SDNN, pNN50) and frequency-domain metrics (LF, HF, coherence ratio), baroreflex resonance breathing pacers, and autonomic balance states for pre-learning cognitive priming; the header's citations (McCraty et al. 2009, Thayer et al. 2012) are recorded descriptively.
- **Acceptance:**
  - [ ] Both HRV domains compute.
  - [ ] Pacers target baroreflex resonance.
- **Baseline:** [x] Implemented: `packages/core/src/coherence/` shipped.
- **Dependencies:** zod.
- **Notes:** Feeds the physio surface in DISC-960's cohort.

### DISC-1103 Collaborative engine contract

- **What it does:** `packages/core/src/collaborative/` is the collaborative learning domain, barreling the collaborative engine.
- **Repo placement:** `packages/core/src/collaborative/`.
- **Rules:**
  - The one-line `collaborative.ts` shim re-exports the directory, whose index re-exports `collaborative-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/collaborative/` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-602 pins the test file.
- **Notes:** Serves the collaborative studio in PLAT-1465's cohort.

### DISC-1104 Complex problem solving engine contract

- **What it does:** `packages/core/src/complex-problem-solving/` is the complex problem solving domain, barreling its engine.
- **Repo placement:** `packages/core/src/complex-problem-solving/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `complex-problem-solving-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/complex-problem-solving/` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-603 pins the test file.
- **Notes:** Serves the studio in PLAT-1465's cohort.

### DISC-1105 Conceptual change engine contract

- **What it does:** `packages/core/src/conceptual-change/` is the conceptual change domain, barreling the ontological shift engine.
- **Repo placement:** `packages/core/src/conceptual-change/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `ontological-shift-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/conceptual-change/` shipped.
- **Dependencies:** None.
- **Notes:** Engine behind the studio handler in PLAT-1553.
