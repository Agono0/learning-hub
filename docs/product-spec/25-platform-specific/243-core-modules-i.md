# Platform: core modules I (epistemic, equilibrium, exam prep, explanation, exposure)

**Status:** reachable - `packages/core/src/exposure.ts` exists and the import graph reaches it; `packages/core/tests/exposure-observed.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{epistemic/index.ts,equilibrium/index.ts,exam-prep/index.ts,explanation/index.ts,exposure.ts}` (read this session).

### PLAT-1625 Epistemic engine contract

- **What it does:** `packages/core/src/epistemic/` is the epistemic domain, barreling the ENA (epistemic network analysis) engine.
- **Repo placement:** `packages/core/src/epistemic/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `ena-engine`.
- **Acceptance:**
  - [ ] The ENA engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/epistemic/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the epistemic studio in PLAT-1465's cohort.

### PLAT-1626 Equilibrium engine contract

- **What it does:** `packages/core/src/equilibrium/` is the reflective equilibrium and epistemic calibration domain.
- **Repo placement:** `packages/core/src/equilibrium/`.
- **Rules:**
  - The index re-exports `reflective-equilibrium-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/equilibrium/` shipped.
- **Dependencies:** None.
- **Notes:** Reflective equilibrium is the recorded framework name.

### PLAT-1627 Exam prep domain contract

- **What it does:** `packages/core/src/exam-prep/` is the exam preparation domain.
- **Repo placement:** `packages/core/src/exam-prep/`.
- **Rules:**
  - The barrel exports model and plan modules.
- **Acceptance:**
  - [ ] Both modules export through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/exam-prep/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the exam-prep surface in DISC-960's cohort.

### PLAT-1628 Explanation engine contract

- **What it does:** `packages/core/src/explanation/` is the generative self-explanation and schema inversion engine.
- **Repo placement:** `packages/core/src/explanation/`.
- **Rules:**
  - The index re-exports `self-explanation-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/explanation/` shipped.
- **Dependencies:** None.
- **Notes:** Schema inversion is the recorded capability.

### PLAT-1629 Exposure ledger contract

- **What it does:** `packages/core/src/exposure.ts` (224 lines) is the ambient exposure ledger and lexical coverage model.
- **Repo placement:** `packages/core/src/exposure.ts`.
- **Rules:**
  - The header records the grounding (recorded descriptively): Krashen 1982/1985 comprehensible input (i+1); Nation 2001 and Laufer 1989: incidental vocabulary needs 95-98% lexical coverage, below 95% comprehension breaks down, above 98% text is effortless; Waring and Nation 2004 and Webb 2007: 5 to 16 spaced encounters acquire a word naturally.
- **Acceptance:**
  - [ ] Coverage thresholds follow the recorded 95-98% band.
  - [ ] Promotion uses the spaced encounter count.
- **Baseline:** [x] Implemented: `packages/core/src/exposure.ts` shipped.
- **Dependencies:** None.
- **Notes:** Engine behind PLAT-1575.
