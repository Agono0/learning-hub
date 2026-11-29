# Web test-encoded contracts: SSR studio surfaces (deliberate practice, desirable difficulty, dual coding, dual process)

Grounded in `apps/web/tests/{deliberate-studio-integration,desirable-difficulty-studio-integration,dual-coding-studio-integration,dual-process-integration,curiosity-studio-integration}.test.ts` (read this session).

### PLAT-1105 Deliberate practice studio contract

- **What it does:** tests/deliberate-studio-integration.test.ts (73 lines) pins the Deliberate Practice and Progressive Error Recovery studio: the HUD renders the ZPD frontier, error taxonomy, and deliberate effort.
- **Repo placement:** `apps/web/tests/deliberate-studio-integration.test.ts` over the deliberate practice surfaces.
- **Rules:**
  - The HUD renders the zone-of-proximal-development frontier, the error taxonomy, and the deliberate-effort metrics from engine output.
  - SSR rendering is covered; the studio renders without client-only work.
  - Error recovery progression is engine state; the UI displays the taxonomy the engine assigns.
  - The ZPD frontier shown is derived from current performance, not a static band.
- **Acceptance:**
  - [ ] HUD SSR includes frontier, taxonomy, and effort.
  - [ ] The frontier reflects the seeded performance state.
- **Baseline:** [x] Implemented: `apps/web/tests/deliberate-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1415 (canonical implementation entry).
- **Notes:** ZPD targeting is the pedagogical core; a static frontier would make the studio decorative.

### PLAT-1106 Desirable difficulty studio contract

- **What it does:** tests/desirable-difficulty-studio-integration.test.ts (73 lines) pins the Bjork and Slamecka Desirable Difficulty HUD and studio over calibrated generation challenges and storage-strength math.
- **Repo placement:** `apps/web/tests/desirable-difficulty-studio-integration.test.ts`.
- **Rules:**
  - Challenges come from `CALIBRATED_GENERATION_CHALLENGES`; difficulty targets are calibrated, not arbitrary.
  - `calculateStorageHalfLifeHours` and `calculateStorageStrengthDelta` drive the displayed strength curves; the UI renders engine math.
  - HUD and studio render via SSR.
  - Difficulty recommendations follow the Bjork framework the suite names; the engine owns the thresholds.
- **Acceptance:**
  - [ ] HUD renders calibrated challenges.
  - [ ] Strength curves match engine computation.
- **Baseline:** [x] Implemented: `apps/web/tests/desirable-difficulty-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-330.
- **Cross-references:** Test-side pair of DISC-935 (canonical implementation entry).
- **Notes:** Storage versus retrieval strength is the Bjork distinction; the studio surfaces both from one engine.

### PLAT-1107 Dual coding studio contract

- **What it does:** tests/dual-coding-studio-integration.test.ts (59 lines) pins the Paivio Dual-Coding HUD and studio via web SSR, including Mayer compliance auditing.
- **Repo placement:** `apps/web/tests/dual-coding-studio-integration.test.ts`.
- **Rules:**
  - `auditMayerCompliance` checks materials against the Mayer multimedia principles; the audit result is what the HUD shows.
  - `calculateDualCodingMetrics` computes the verbal-visual balance metrics from `CALIBRATED_DUAL_CODING_SCHEMATA`.
  - SSR rendering covers HUD and studio.
  - The API sibling suite (PLAT-1063) pins the same engine through the route; both stay aligned.
- **Acceptance:**
  - [ ] The Mayer audit renders its findings.
  - [ ] Metrics match the engine computation.
- **Baseline:** [x] Implemented: `apps/web/tests/dual-coding-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1063, PLAT-987.
- **Cross-references:** Test-side pair of PLAT-1384 (canonical implementation entry).
- **Notes:** Mayer compliance is a checklist with teeth; engine-side audit means every surface grades identically.

### PLAT-1108 Dual process studio contract

- **What it does:** tests/dual-process-integration.test.ts (124 lines) pins the Dual-Process Diagnostic and Cognitive Forcing studio over calibrated scenarios and the bias catalog.
- **Repo placement:** `apps/web/tests/dual-process-integration.test.ts`.
- **Rules:**
  - Scenarios come from `CALIBRATED_DIAGNOSTIC_SCENARIOS`; biases from `CANONICAL_COGNITIVE_BIAS_CATALOG`; both are fixed core fixtures.
  - `calculateBiasVulnerabilityScore` and `calculateCognitiveDecouplingScore` produce the displayed scores; thresholds are engine-owned.
  - The cognitive-forcing flow (slow-down prompts on detected bias patterns) is engine state, rendered by the studio.
  - Handler validation and the shared envelope apply (PLAT-984).
- **Acceptance:**
  - [ ] A calibrated scenario scores through the engine.
  - [ ] Bias and decoupling scores match engine output.
- **Baseline:** [x] Implemented: `apps/web/tests/dual-process-integration.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1379 (canonical implementation entry).
- **Notes:** The bias catalog is a research vocabulary; pinning it keeps the studio's labels meaningful across versions.

### PLAT-1109 Epistemic curiosity studio contract

- **What it does:** tests/curiosity-studio-integration.test.ts (85 lines) pins the Epistemic Curiosity and Information Gap studio.
- **Repo placement:** `apps/web/tests/curiosity-studio-integration.test.ts` over the curiosity surfaces.
- **Rules:**
  - The studio surfaces information-gap analyses from the core engine; gap identification is engine work, rendered by the HUD.
  - SSR rendering covers HUD and studio; the page wires them with nav registration.
  - Curiosity prompts derive from the learner's actual knowledge state, not generic trivia.
  - Handler behavior follows the shared envelope and validation doctrine (PLAT-984).
- **Acceptance:**
  - [ ] The gap analysis renders from engine output.
  - [ ] Page and nav wiring exist.
- **Baseline:** [x] Implemented: `apps/web/tests/curiosity-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Notes:** Information-gap theory drives the prompt selection; engine-sourced gaps keep the prompts personally relevant.
