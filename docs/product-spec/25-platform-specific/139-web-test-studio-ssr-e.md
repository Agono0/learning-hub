# Web test-encoded contracts: equilibrium, conceptual change, constellation, contrasting, cognitive load studios

Grounded in `apps/web/tests/{equilibrium-studio-integration,conceptual-change-integration,constellation-mindmap-workbench-integration,contrasting-studio-integration,cognitive-load-studio-integration}.test.ts` (read this session).

### PLAT-1110 Reflective equilibrium studio contract

- **What it does:** tests/equilibrium-studio-integration.test.ts (60 lines) pins the Reflective Equilibrium and Epistemic Calibration studio: the HUD renders metrics and epistemic tiers.
- **Repo placement:** `apps/web/tests/equilibrium-studio-integration.test.ts` over the equilibrium surfaces.
- **Rules:**
  - The HUD renders equilibrium metrics and epistemic tiers from the engine's evaluation output.
  - SSR rendering covers HUD and studio; tier displays come from engine thresholds.
  - Calibration judgments round-trip through the handler; stored judgments feed the next evaluation.
  - The tier vocabulary is pinned by the engine; the UI does not rename tiers.
- **Acceptance:**
  - [ ] HUD renders metrics and tiers from a seeded evaluation.
  - [ ] A submitted judgment affects the next evaluation.
- **Baseline:** [x] Implemented: `apps/web/tests/equilibrium-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1392 (canonical implementation entry).
- **Notes:** Reflective equilibrium is iterative by design; persistence of judgments is what makes the iteration real.

### PLAT-1111 Conceptual change studio contract

- **What it does:** tests/conceptual-change-integration.test.ts (125 lines) pins the Conceptual Change and Ontological Category Shift studio over misconception scenarios and the attribute and p-prim catalogs.
- **Repo placement:** `apps/web/tests/conceptual-change-integration.test.ts`.
- **Rules:**
  - `CALIBRATED_MISCONCEPTION_SCENARIOS`, `CANONICAL_ATTRIBUTE_CATALOG`, and `CANONICAL_PPRIM_CATALOG` are the fixed core fixtures the studio works over.
  - `calculateConceptualChangeReadiness` scores readiness for category shift; the engine owns the thresholds.
  - The studio's refutation and bridging flows render engine state; SSR covers HUD and studio.
  - Misconception diagnosis comes from the scenario's calibrated structure, not free-text guessing.
- **Acceptance:**
  - [ ] A misconception scenario renders and scores.
  - [ ] Readiness matches the engine computation.
- **Baseline:** [x] Implemented: `apps/web/tests/conceptual-change-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Notes:** P-prims are the theory's building blocks; a pinned catalog keeps the diagnosis vocabulary stable.

### PLAT-1112 Constellation mindmap workbench contract

- **What it does:** tests/constellation-mindmap-workbench-integration.test.ts (167 lines) pins the Spatial Constellation and Mindmap workbench, including the ConceptInspectorHUD.
- **Repo placement:** `apps/web/tests/constellation-mindmap-workbench-integration.test.ts` over the workbench surfaces.
- **Rules:**
  - ConceptInspectorHUD renders a concept node's title, description, and links from the graph data (the suite's sample node is a backpropagation concept).
  - The workbench reads the persisted graph (DISC-513, DISC-528); rendering reflects stored structure.
  - SSR covers the inspector and workbench surfaces; spatial layout happens client-side but state comes from the db.
  - Node edits write through to the graph repos; the workbench holds no shadow copy.
- **Acceptance:**
  - [ ] The inspector renders a sample node's fields.
  - [ ] Graph edits persist and re-render.
- **Baseline:** [x] Implemented: `apps/web/tests/constellation-mindmap-workbench-integration.test.ts` shipped.
- **Dependencies:** DISC-513, DISC-528, PLAT-987.
- **Notes:** The constellation is the concept graph made spatial; persistence discipline is what makes it a tool rather than a toy.

### PLAT-1113 Contrasting cases studio contract

- **What it does:** tests/contrasting-studio-integration.test.ts (158 lines) pins the Contrasting Cases and Inventing with Examples studio over canonical case sets.
- **Repo placement:** `apps/web/tests/contrasting-studio-integration.test.ts` over the contrasting surfaces.
- **Rules:**
  - `CANONICAL_CONTRASTING_SETS` from `@learning-hub/core/contrasting` provide the fixed case material.
  - `evaluateContrastingAttempt` scores an `InventedMetricSubmission` through the core engine; the route adds no scoring of its own.
  - Invention-before-instruction flow order is engine-enforced: the attempt precedes the told answer.
  - Handler validation rejects malformed submissions with 400 envelopes.
- **Acceptance:**
  - [ ] A canonical set renders and accepts an attempt.
  - [ ] Evaluation matches the engine.
  - [ ] A malformed submission is a 400.
- **Baseline:** [x] Implemented: `apps/web/tests/contrasting-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1447 (canonical implementation entry).
- **Notes:** Invention-first ordering is the active ingredient of the pedagogy; the engine enforces it so no UI path can skip it.

### PLAT-1114 Cognitive load and flow studio contract

- **What it does:** tests/cognitive-load-studio-integration.test.ts (172 lines) pins the Cognitive Load Theory and Flow State Balancer studio.
- **Repo placement:** `apps/web/tests/cognitive-load-studio-integration.test.ts` over the cognitive-load surfaces.
- **Rules:**
  - Load estimates (intrinsic, extraneous, germane) render from the core engine; the studio does not compute its own.
  - The flow balancer's challenge-skill band renders from engine state; band position derives from current performance.
  - SSR covers HUD and studio; the page wires them with nav registration.
  - Recommendations (what to simplify, what to stretch) come from the engine's load breakdown.
- **Acceptance:**
  - [ ] The three load kinds render from engine output.
  - [ ] The flow band reflects seeded performance.
- **Baseline:** [x] Implemented: `apps/web/tests/cognitive-load-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, PLAT-1092 (element interactivity sibling).
- **Notes:** CLT's three load kinds are easy to conflate; the engine keeps them separate so the studio's advice stays specific.
