# Platform: core modules H (dual process, dynamic assessment, elaborative interrogation, embeddings, embodied)

Grounded in `packages/core/src/{dualprocess/index.ts,dynamic-assessment/index.ts,elaborative-interrogation/index.ts,embeddings/index.ts,embodied-learning/index.ts}` (read this session).

### PLAT-1620 Dual process engine contract

- **What it does:** `packages/core/src/dualprocess/` is the dual-process domain, barreling the cognitive-forcing engine.
- **Repo placement:** `packages/core/src/dualprocess/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `cognitive-forcing-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/dualprocess/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the dual-process studio in PLAT-1465's cohort.

### PLAT-1621 Dynamic assessment engine contract

- **What it does:** `packages/core/src/dynamic-assessment/` is the dynamic assessment and ZPD domain, barreling the zpd-engine.
- **Repo placement:** `packages/core/src/dynamic-assessment/`.
- **Rules:**
  - The index re-exports `zpd-engine`; the handler side is PLAT-1517.
- **Acceptance:**
  - [ ] The ZPD engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/dynamic-assessment/` shipped.
- **Dependencies:** None.
- **Notes:** Graduated prompts and the five ZPD metrics live here.

### PLAT-1622 Elaborative interrogation domain contract

- **What it does:** `packages/core/src/elaborative-interrogation/` is the elaborative interrogation domain.
- **Repo placement:** `packages/core/src/elaborative-interrogation/`.
- **Rules:**
  - The barrel exports engine, calibration, scheduler, authoring, and report; shared definitions live in `./engine` (a leaf) so sibling modules never import the barrel, per the index comment.
- **Acceptance:**
  - [ ] Siblings import the leaf, never the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/elaborative-interrogation/` shipped.
- **Dependencies:** None.
- **Notes:** The stateless handler is PLAT-1557.

### PLAT-1623 Embeddings math contract

- **What it does:** `packages/core/src/embeddings/index.ts` (120 lines) is local vector embeddings and similarity search.
- **Repo placement:** `packages/core/src/embeddings/`.
- **Rules:**
  - Pure vector operations (cosine similarity, normalized dot product, euclidean distance) and top-K ranked search across high-dimensional embeddings (384-dim all-MiniLM-L6-v2 or 512-dim multilingual models); models validate against the enum (all-MiniLM-L6-v2, bge-small-en-v1.5, custom).
- **Acceptance:**
  - [ ] All math is dependency-free.
  - [ ] Models validate against the enum.
- **Baseline:** [x] Implemented: `packages/core/src/embeddings/` shipped.
- **Dependencies:** zod.
- **Notes:** Backs PLAT-1558's search and cognitive-load's interleaving.

### PLAT-1624 Embodied learning contract

- **What it does:** `packages/core/src/embodied-learning/` is the embodied learning domain.
- **Repo placement:** `packages/core/src/embodied-learning/`.
- **Rules:**
  - The barrel exports engine and content modules.
- **Acceptance:**
  - [ ] Both modules export through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/embodied-learning/` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-623 pins the test file.
- **Notes:** Serves the embodied studio in PLAT-1465's cohort.
