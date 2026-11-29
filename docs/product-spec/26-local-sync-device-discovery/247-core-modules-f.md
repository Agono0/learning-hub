# Device sync: core modules F (context variability, contrasting, course path, curiosity, deliberate practice)

Grounded in `packages/core/src/{context-variability/index.ts,contrasting/index.ts,course-path/index.ts,curiosity/index.ts,deliberate/index.ts}` (read this session).

### DISC-1106 Context variability contract

- **What it does:** `packages/core/src/context-variability/` is the context variability studio domain.
- **Repo placement:** `packages/core/src/context-variability/`.
- **Rules:**
  - The barrel exports seven modules: cues (the research basis per the index header), attribute, stats, transfer, plan, audit, and report.
- **Acceptance:**
  - [ ] All seven modules export through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/context-variability/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the studio in PLAT-1465's cohort.

### DISC-1107 Contrasting engine contract

- **What it does:** `packages/core/src/contrasting/` is the contrasting cases domain, barreling the contrasting engine.
- **Repo placement:** `packages/core/src/contrasting/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `contrasting-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/contrasting/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the contrasting studio in PLAT-1465's cohort.

### DISC-1108 Course path domain contract

- **What it does:** `packages/core/src/course-path/` is the course path domain.
- **Repo placement:** `packages/core/src/course-path/`.
- **Rules:**
  - The barrel exports model, graph, frontier, schedule, and lint modules.
- **Acceptance:**
  - [ ] All five modules export through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/course-path/` shipped.
- **Dependencies:** None.
- **Notes:** Path scheduling over the curriculum graph.

### DISC-1109 Curiosity engine contract

- **What it does:** `packages/core/src/curiosity/` is the curiosity domain, barreling the information-gap engine.
- **Repo placement:** `packages/core/src/curiosity/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `information-gap-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/curiosity/` shipped.
- **Dependencies:** None.
- **Notes:** Information-gap is the recorded framework name.

### DISC-1110 Deliberate practice engine contract

- **What it does:** `packages/core/src/deliberate/` is the deliberate practice domain, barreling the deliberate-practice engine.
- **Repo placement:** `packages/core/src/deliberate/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `deliberate-practice-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/deliberate/` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-612 pins the test file.
- **Notes:** Serves the deliberate studio in PLAT-1465's cohort.
