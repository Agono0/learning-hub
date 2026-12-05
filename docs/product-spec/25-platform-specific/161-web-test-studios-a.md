# Web test contracts: studio integrations A (flexibility, model inquiry, schema distillation, self-explanation, skills)

Grounded in `apps/web/tests/{flexibility-studio-integration,model-inquiry-studio-integration,schema-distillation-studio-integration,self-explanation-studio-integration,skills-studio-integration}.test.ts` (read this session).

### PLAT-1210 Cognitive flexibility studio contract

- **What it does:** tests/flexibility-studio-integration.test.ts (56 lines) pins the Cognitive Flexibility & Perspective Shifting Studio: SSR render of the HUD and the flexibility page.
- **Repo placement:** `apps/web/tests/flexibility-studio-integration.test.ts` over `src/ui/CognitiveFlexibilityHUD` and `app/flexibility/page`.
- **Rules:**
  - CognitiveFlexibilityHUD renders 6 thinking hats, 4 perspectives lenses, and telemetry meters from an evaluation fixture (renderToString).
  - The flexibility page renders through the same SSR discipline (PLAT-987).
- **Acceptance:**
  - [ ] HUD HTML contains the hat, lens, and meter markers from the pinned fixture.
- **Baseline:** [x] Implemented: `apps/web/tests/flexibility-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1378 (canonical implementation entry).
- **Notes:** Perspective shifting is rendered as data, not prose: hats, lenses, and meters all come from the evaluation object.

### PLAT-1211 Model inquiry studio contract

- **What it does:** tests/model-inquiry-studio-integration.test.ts (155 lines) pins the Model-Based Inquiry & Gedankenexperiment Studio API: scenario listing, single-scenario fetch, and submissions.
- **Repo placement:** `apps/web/tests/model-inquiry-studio-integration.test.ts` over `src/server/handlers/model-inquiry/route` (GET, POST).
- **Rules:**
  - GET without id returns all 5 canonical Gedankenexperiment scenarios; the first is galileo_falling_bodies; GET with id returns one.
  - Responses carry ok envelopes (PLAT-1159).
  - POST accepts a submission through the same handler surface.
- **Acceptance:**
  - [ ] The 5-scenario catalog returns 200 with ok true and the pinned first id.
- **Baseline:** [x] Implemented: `apps/web/tests/model-inquiry-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1159, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1404 (canonical implementation entry).
- **Notes:** The scenario catalog is canonical and pinned, so a content change is a deliberate test change.

### PLAT-1212 Schema distillation studio contract

- **What it does:** tests/schema-distillation-studio-integration.test.ts (77 lines) pins Meaningful Learning & Schema Distillation on the web: ConceptSchemaHUD and the studio render with real rigor metrics.
- **Repo placement:** `apps/web/tests/schema-distillation-studio-integration.test.ts` over `src/ui/ConceptSchemaHUD`, `src/components/SchemaDistillationStudio`, and `@learning-hub/core/knowledge-graph` (CALIBRATED_CONCEPT_SCHEMAS, evaluateSchemaRigor).
- **Rules:**
  - The cognitive_memory_architecture calibrated schema drives the fixtures; evaluateSchemaRigor computes the displayed metrics.
  - ConceptSchemaHUD renders PVS, CSD, the Meaningful Learning Index, and a sound status.
  - The studio renders through SSR discipline (PLAT-987).
- **Acceptance:**
  - [ ] HUD HTML contains the PVS, CSD, and index values from the rigor evaluation.
- **Baseline:** [x] Implemented: `apps/web/tests/schema-distillation-studio-integration.test.ts` shipped.
- **Dependencies:** DISC-665, PLAT-987.
- **Notes:** Web renders the same calibrated schemas core ships; no web-side schema copies.

### PLAT-1213 Self-explanation studio contract

- **What it does:** tests/self-explanation-studio-integration.test.ts (63 lines) pins the Self-Explanation HUD and Studio SSR over the core explanation engine.
- **Repo placement:** `apps/web/tests/self-explanation-studio-integration.test.ts` over `src/ui/SelfExplanationHUD`, `src/components/SelfExplanationStudio`, and `@learning-hub/core/explanation/self-explanation-engine` (CALIBRATED_EXPLANATION_PROBLEMS, evaluateSelfExplanationAttempt).
- **Rules:**
  - Calibrated problems and the evaluator come from core; the web layer only renders.
  - HUD and studio render to string without client-only APIs (PLAT-987).
- **Acceptance:**
  - [ ] SSR output reflects the pinned calibrated problem data.
- **Baseline:** [x] Implemented: `apps/web/tests/self-explanation-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Notes:** Follows the studio integration pattern: core owns the engine, the web test proves the render path uses it.

### PLAT-1214 Skills studio contract

- **What it does:** tests/skills-studio-integration.test.ts (131 lines) pins the Agent Skills & Autonomous Engineering Studio: skills catalog API, simulation execution, and HUD render.
- **Repo placement:** `apps/web/tests/skills-studio-integration.test.ts` over `src/server/handlers/skills/route` (GET, POST), `src/ui/SkillsHUD`, and `@learning-hub/core/skills` (CANONICAL_SKILLS, executeSkillSimulation).
- **Rules:**
  - GET /api/skills returns the complete canonical skills catalog.
  - POST runs a skill simulation through executeSkillSimulation.
  - SkillsHUD renders the catalog and simulation state via SSR.
- **Acceptance:**
  - [ ] The catalog endpoint returns every canonical skill.
- **Baseline:** [x] Implemented: `apps/web/tests/skills-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1159, PLAT-987.
- **Cross-references:** Test-side pair of PLAT-1380 (canonical implementation entry).
- **Notes:** The simulation executes in-process against core; no external agents or network.
