# Web test contracts: studio integrations B (socratic, spatial, SRL, successive relearning, system dynamics)

Grounded in `apps/web/tests/{socratic-dialectic-studio-integration,spatial-cognition-integration,srl-studio-integration,successive-relearning-studio-integration,system-dynamics-studio-integration}.test.ts` (read this session).

### PLAT-1215 Socratic dialectic studio contract

- **What it does:** tests/socratic-dialectic-studio-integration.test.ts (101 lines) pins the Socratic Dialectic Studio and Toulmin argumentation surfaces: HUD and studio render over core dialectic cases.
- **Repo placement:** `apps/web/tests/socratic-dialectic-studio-integration.test.ts` over `src/ui/ToulminArgumentHUD`, `src/components/SocraticDialecticStudio`, and `@learning-hub/core/dialectic` (DEEP_DIALECTIC_CASES).
- **Rules:**
  - The first DEEP_DIALECTIC_CASES entry and its defaultGraph drive the fixtures.
  - ToulminArgumentHUD renders the topic, an epistemic rigor percentage gauge, and a Bloom Level 6 badge.
  - The studio renders under SSR discipline (PLAT-987).
- **Acceptance:**
  - [ ] HUD HTML shows topic, rigor gauge, and the Bloom badge from the pinned case.
- **Baseline:** [x] Implemented: `apps/web/tests/socratic-dialectic-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Notes:** The Toulmin structure (claim, grounds, warrant) is rendered from the case graph, not hard-coded in the component.

### PLAT-1216 Spatial cognition studio contract

- **What it does:** tests/spatial-cognition-integration.test.ts (121 lines) pins the Spatial Cognition & Mental Rotation studio: metrics calculation, FSRS deck generation, and scenario data from core.
- **Repo placement:** `apps/web/tests/spatial-cognition-integration.test.ts` over `@learning-hub/core/spatial` (calculateSpatialVisualizationMetrics, generateFSRSSpatialDeck, MULTIDISCIPLINARY_SPATIAL_SCENARIOS, RotationPerformanceAttempt) and the studio components.
- **Rules:**
  - Rotation attempts feed calculateSpatialVisualizationMetrics; the metrics drive the HUD.
  - generateFSRSSpatialDeck builds a review deck from spatial scenarios (DISC-330).
  - MULTIDISCIPLINARY_SPATIAL_SCENARIOS pins the scenario set.
- **Acceptance:**
  - [ ] Metrics from the pinned attempts match expected values.
  - [ ] Generated deck items reference the scenario set.
- **Baseline:** [x] Implemented: `apps/web/tests/spatial-cognition-integration.test.ts` shipped.
- **Dependencies:** DISC-330, PLAT-987.
- **Cross-references:** Test-side pair of PLAT-1403 (canonical implementation entry).
- **Notes:** Mental rotation practice is scheduled like any other memory: the FSRS deck path is the point of the studio.

### PLAT-1217 SRL studio contract

- **What it does:** tests/srl-studio-integration.test.ts (101 lines) pins the Self-Regulated Learning & Metacognitive Matrix Studio: challenges, attributions, session model, and HUD render.
- **Repo placement:** `apps/web/tests/srl-studio-integration.test.ts` over `@learning-hub/core/srl` (CALIBRATED_SRL_CHALLENGES, CANONICAL_CAUSAL_ATTRIBUTIONS, SelfRegulatedLearningSession) and `src/ui/SelfRegulatedLearningHUD`.
- **Rules:**
  - Calibrated challenges and canonical causal attributions come from core.
  - SelfRegulatedLearningSession models the session state the HUD renders.
  - SSR render has no client-only dependencies (PLAT-987).
- **Acceptance:**
  - [ ] HUD output reflects the pinned challenge and attribution data.
- **Baseline:** [x] Implemented: `apps/web/tests/srl-studio-integration.test.ts` shipped.
- **Dependencies:** DISC-338, PLAT-987.
- **Notes:** Attribution language is canonicalized so feedback stays consistent across sessions.

### PLAT-1218 Successive relearning studio contract

- **What it does:** tests/successive-relearning-studio-integration.test.ts (174 lines) pins the Successive Relearning Studio and API: suite plan initialization, item creation, plan schema, and HUD render.
- **Repo placement:** `apps/web/tests/successive-relearning-studio-integration.test.ts` over `src/server/handlers/practice/successive-relearning/route` (GET, POST), `src/ui/SuccessiveRelearningHUD`, and `@learning-hub/core/successive-relearning` (CALIBRATED_SUCCESSIVE_SUITES, createRelearningItem, relearningPlanSchema).
- **Rules:**
  - GET initializes and returns the calibrated suite plan.
  - relearningPlanSchema validates plans; createRelearningItem builds items.
  - POST drives session actions through the same handler surface (PLAT-1159).
- **Acceptance:**
  - [ ] GET returns a plan validated by relearningPlanSchema.
- **Baseline:** [x] Implemented: `apps/web/tests/successive-relearning-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1159, DISC-330.
- **Cross-references:** Test-side pair of PLAT-1438 (canonical implementation entry).
- **Notes:** Successive relearning repeats sessions across days; the plan schema is what keeps a resumed plan consistent with a fresh one.

### PLAT-1219 System dynamics studio contract

- **What it does:** tests/system-dynamics-studio-integration.test.ts (135 lines) pins the System Dynamics Studio API: canonical multidisciplinary scenarios and simulation POSTs.
- **Repo placement:** `apps/web/tests/system-dynamics-studio-integration.test.ts` over `src/server/handlers/system-dynamics/route` (GET, POST).
- **Rules:**
  - GET returns all 5 canonical scenarios with ok true; the first is climate-permafrost-methane.
  - POST runs a simulation against a scenario through the handler surface.
  - Responses follow the ok-envelope contract (PLAT-1159).
- **Acceptance:**
  - [ ] The 5-scenario catalog returns 200 with the pinned first id.
- **Baseline:** [x] Implemented: `apps/web/tests/system-dynamics-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1159.
- **Cross-references:** Test-side pair of PLAT-1443 (canonical implementation entry).
- **Notes:** Scenario content is canonical and pinned, matching the model-inquiry pattern (PLAT-1211).
