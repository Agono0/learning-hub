# Core test contracts: cognitive engines (apprenticeship, flexibility, forcing, load, collaborative)

Grounded in `packages/core/tests/{cognitive-apprenticeship-engine,cognitive-flexibility-engine,cognitive-forcing-engine,cognitive-load-engine,collaborative-engine}.test.ts` (read this session).

### DISC-598 Cognitive apprenticeship engine contract

- **What it does:** tests/cognitive-apprenticeship-engine.test.ts (122 lines) pins the apprenticeship engine, grounded in Collins, Brown and Newman 1989 and Lave and Wenger's legitimate peripheral participation.
- **Repo placement:** `packages/core/tests/cognitive-apprenticeship-engine.test.ts` over the apprenticeship engine.
- **Rules:**
  - The engine models the apprenticeship sequence (modeling, coaching, scaffolding, fading) as explicit session state; the phases follow the cited framework.
  - `CALIBRATED_APPRENTICESHIP_SUITES` fixtures (consumed by the studio, PLAT-1078) validate and score deterministically.
  - Expert modeling output derives from the suite's calibrated expert traces; the engine never improvises expert behavior.
  - Scoring rewards the framework's progression; the rubric is pinned.
- **Acceptance:**
  - [ ] A suite session advances through the documented phases.
  - [ ] Scores match the pinned rubric.
- **Baseline:** [x] Implemented: `packages/core/tests/cognitive-apprenticeship-engine.test.ts` shipped.
- **Dependencies:** PLAT-1078, DISC-338.
- **Notes:** Grounding citations in the suite keep the engine honest to the research it claims to implement.

### DISC-599 Cognitive flexibility engine contract

- **What it does:** tests/cognitive-flexibility-engine.test.ts (164 lines) pins the flexibility engine: criss-cross density and the perspective dispersion index.
- **Repo placement:** `packages/core/tests/cognitive-flexibility-engine.test.ts` over the flexibility engine.
- **Rules:**
  - `calculateCrissCrossDensity` measures how thoroughly a case has been revisited from multiple angles (Spiro-style criss-crossing).
  - `calculatePerspectiveDispersionIndex` quantifies how spread the learner's perspectives are; both metrics are pinned on fixtures.
  - Metrics derive from session records; no stored scores.
  - Recommendations for the next perspective come from the dispersion state, deterministic for the same history.
- **Acceptance:**
  - [ ] A single-perspective history scores low dispersion.
  - [ ] Density grows with distinct-angle revisits.
- **Baseline:** [x] Implemented: `packages/core/tests/cognitive-flexibility-engine.test.ts` shipped.
- **Dependencies:** DISC-338; PLAT flexibility studio.
- **Notes:** Flexibility is measured, not asserted: the two indices turn "think about it differently" into trackable state.

### DISC-600 Cognitive forcing engine contract

- **What it does:** tests/cognitive-forcing-engine.test.ts (160 lines) pins the dual-process engine: Stanovich reflective-mind indices, Kahneman System 1/2 decoupling, Croskerry forcing-function compliance, and FSRS debiasing cards.
- **Repo placement:** `packages/core/tests/cognitive-forcing-engine.test.ts` over the forcing engine.
- **Rules:**
  - Reflective-mind indices and decoupling scores compute per the named frameworks; the suite pins the scoring on calibrated scenarios (PLAT-1108 consumes them).
  - Forcing-function compliance follows Croskerry: the engine verifies the debiasing strategy matches the detected bias class.
  - FSRS debiasing cards generate from detected vulnerabilities; the deck loop closes into the scheduler.
  - All scoring is deterministic over the same responses.
- **Acceptance:**
  - [ ] A pinned scenario yields its documented indices.
  - [ ] A detected bias produces the matching forcing function.
  - [ ] Debiasing cards generate and schedule.
- **Baseline:** [x] Implemented: `packages/core/tests/cognitive-forcing-engine.test.ts` shipped.
- **Dependencies:** PLAT-1108, DISC-593.
- **Cross-references:** Test-side pair of DISC-1306 (canonical implementation entry).
- **Notes:** Matching the forcing function to the bias class is the Croskerry point; a generic "slow down" prompt would not be it.

### DISC-601 Cognitive load engine contract

- **What it does:** tests/cognitive-load-engine.test.ts (254 lines) pins the load engine: calibrated scenarios, keystroke jitter, Paas efficiency, tripartite decomposition, and flow channel evaluation.
- **Repo placement:** `packages/core/tests/cognitive-load-engine.test.ts` over the load engine.
- **Rules:**
  - `CALIBRATED_COGNITIVE_LOAD_SCENARIOS` are the fixed fixtures; `evaluateComprehensiveCognitiveLoad` scores them deterministically.
  - `decomposeTripartiteLoad` separates intrinsic, extraneous, and germane load; the decomposition sums honestly to the total.
  - `calculateKeystrokeJitter` derives the behavioral load signal from timing variance; `calculatePaasEfficiency` computes the Paas mental-effort efficiency measure.
  - `evaluateFlowChannel` places the learner in the challenge-skill band; band thresholds are pinned.
- **Acceptance:**
  - [ ] The three load kinds decompose and sum correctly.
  - [ ] A known scenario yields its documented efficiency.
- **Baseline:** [x] Implemented: `packages/core/tests/cognitive-load-engine.test.ts` shipped.
- **Dependencies:** PLAT-1114, PLAT-1092.
- **Cross-references:** Test-side pair of DISC-1097 (canonical implementation entry).
- **Notes:** Keystroke jitter is the telemetry half of load measurement; the suite pins it as signal, separate from self-report.

### DISC-602 Collaborative engine contract

- **What it does:** tests/collaborative-engine.test.ts (155 lines) pins the collaborative scripts engine: canonical scenario integrity, schema compliance, and the discourse metrics (TDI, EED).
- **Repo placement:** `packages/core/tests/collaborative-engine.test.ts` over the collaborative engine.
- **Rules:**
  - Canonical scenarios validate against their schema; the five scenarios the API lists (PLAT-1081) are these fixtures.
  - The Transactive Discourse Index and Epistemic Elaboration Depth compute per the engine's formulas; pinned on fixtures.
  - SCR, CEI, and maturity compose from the base metrics; the composition is pinned.
  - The Socratic partner turn and deck generation (API actions) run through this engine; host suites verify the same outputs.
- **Acceptance:**
  - [ ] Every canonical scenario validates.
  - [ ] Metrics match pinned fixture outputs.
- **Baseline:** [x] Implemented: `packages/core/tests/collaborative-engine.test.ts` shipped.
- **Dependencies:** PLAT-1081, DISC-338.
- **Cross-references:** Test-side pair of DISC-1103 (canonical implementation entry).
- **Notes:** Engine-level pinning plus API-level pinning (PLAT-1081) covers both the math and the wire shape.
