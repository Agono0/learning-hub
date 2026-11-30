# Platform UI: web studios O (dual coding canvas, prototype exemplar, successive relearning, embodied learning, constellation)

Grounded in `apps/web/src/components/{DualCodingCanvasStudio,PrototypeExemplarStudio,SuccessiveRelearningStudio,EmbodiedLearningStudio,ConstellationStudio}.tsx` (read this session).

### PLAT-1436 Dual coding canvas studio contract

- **What it does:** DualCodingCanvasStudio.tsx (843 lines) is the Paivio dual coding theory interactive studio.
- **Repo placement:** `apps/web/src/components/DualCodingCanvasStudio.tsx`.
- **Rules:**
  - Couples verbal propositions with non-verbal imagistic anchors (sketches, spatial maps, flow diagrams) for dual-memory trace potentiation.
  - Provides a responsive vector/sketch canvas, an automatic Paivio retention boost calculation `P = 1 - (1 - Rv)(1 - Rimg)`, diagram presets, and one-click card export.
  - The header cites Paivio 1971 and 1986 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Sketching on the canvas pairs with the verbal proposition.
  - [ ] Card export works in one click.
- **Baseline:** [x] Implemented: `apps/web/src/components/DualCodingCanvasStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` dual coding engine.
- **Notes:** The retention boost formula is stated in the header.

### PLAT-1437 Prototype exemplar studio contract

- **What it does:** PrototypeExemplarStudio.tsx (905 lines) is the prototype and exemplar categorization studio, a 4-phase macro-script.
- **Repo placement:** `apps/web/src/components/PrototypeExemplarStudio.tsx`.
- **Rules:**
  - Phases: Study (exemplars of both categories with features), Rate (typicality on Rosch's 1-7 scale), Classify (old plus never-seen transfer items), Insight (formal model comparison, diagnostic trials, FSRS deck).
  - No AI dependency: every computation is the pure core engine (`CANONICAL_CATEGORIZATION_SETS`, `evaluateCategorizationSession`), computed by the runtime-neutral handler and mirrored by an in-browser fallback so the studio works with the API unreachable, per the repo's manual-mode guarantee note, recorded descriptively.
  - The header cites Rosch 1975, Rosch and Mervis 1975, Posner and Keele 1968/1970, Medin and Schaffer 1978, Nosofsky 1986, and Ashby and Gott 1988 as the repo's framework notes, recorded descriptively.
  - All transport goes through `@/lib/transport` only.
- **Acceptance:**
  - [ ] All four phases run against the canonical sets.
  - [ ] The in-browser fallback matches the handler values.
- **Baseline:** [x] Implemented: `apps/web/src/components/PrototypeExemplarStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` categorization engine; transport seam (PLAT-1375).
- **Notes:** Fallback parity is the manual-mode guarantee.

### PLAT-1438 Successive relearning studio contract

- **What it does:** SuccessiveRelearningStudio.tsx (575 lines) is the successive relearning practice studio.
- **Repo placement:** `apps/web/src/components/SuccessiveRelearningStudio.tsx`.
- **Rules:**
  - Uses `CALIBRATED_SUCCESSIVE_SUITES` and the `RelearningAuditReport` type from core; display goes through `SuccessiveRelearningHUD` from the ui kit per the HUD family pattern (PLAT-1375).
  - Server access goes through the apiGet/apiSend transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] A calibrated suite loads and runs a relearning session.
  - [ ] The audit report renders into the HUD.
- **Baseline:** [x] Implemented: `apps/web/src/components/SuccessiveRelearningStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` successive relearning engine; SuccessiveRelearningHUD (PLAT-1375).
- **Cross-references:** PLAT-1218 pins the test file.
- **Notes:** Core computes, UI displays.

### PLAT-1439 Embodied learning studio contract

- **What it does:** EmbodiedLearningStudio.tsx (427 lines) is the embodied cognition practice loop.
- **Repo placement:** `apps/web/src/components/EmbodiedLearningStudio.tsx`.
- **Rules:**
  - Loads canonical scenarios; the learner evaluates gesture plans, probes gesture-speech mismatch, validates concreteness-fading ladders, and scores enactment sessions.
  - All logic lives in `@learning-hub/core/embodied-learning`; the component holds view state and the `GestureSpec` (element, channel, gestureDescription, verbalAnchor, rationale) and Scenario shapes.
  - Server access goes through the apiGet/apiSend transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] Scenarios load and each practice mode scores through core.
- **Baseline:** [x] Implemented: `apps/web/src/components/EmbodiedLearningStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/embodied-learning`; transport seam (PLAT-1375).
- **Notes:** Core computes, UI displays (PLAT-1375).

### PLAT-1440 Constellation studio contract

- **What it does:** ConstellationStudio.tsx (903 lines) is the 3D knowledge constellation explorer.
- **Repo placement:** `apps/web/src/components/ConstellationStudio.tsx`.
- **Rules:**
  - All computation lives in core: `computeOptimalLearningPath`, `detectConceptClusters`, `identifyCurriculumBottlenecks`, `project3DTo2D`, `stepConstellationPhysics`, and `suggestCrossDomainSyntheses`, typed across `ConstellationEdge` and siblings.
  - The component owns view state (camera moves, zoom, audio mute) and renders the projected graph.
- **Acceptance:**
  - [ ] The constellation projects 3D to 2D through the core projector.
  - [ ] Physics steps advance through `stepConstellationPhysics` only.
- **Baseline:** [x] Implemented: `apps/web/src/components/ConstellationStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` constellation engine; IconButton from the ui kit.
- **Notes:** Core computes, UI displays (PLAT-1375).
