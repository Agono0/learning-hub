# Platform: occlusion cards and cognitive sub-routes A

**Status:** reachable - `apps/web/src/server/handlers/cards/occlusion/route.ts` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{cards/occlusion,cognitive/dual-coding,cognitive/feynman-eval,cognitive/flow-state,cognitive/generation}/route.ts` (read this session).

### PLAT-1540 Occlusion cards route contract

- **What it does:** cards/occlusion/route.ts (38 lines) batch-generates individual review cards for each occlusion region of an image.
- **Repo placement:** `apps/web/src/server/handlers/cards/occlusion/route.ts`.
- **Rules:**
  - Body takes deckId, imageId, and an array of rects; creation goes through `batchCreateOcclusionCards`.
- **Acceptance:**
  - [ ] One call creates one card per rect.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cards/occlusion/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` occlusion batch.
- **Notes:** Image occlusion UI kin to the images surface in PLAT-1465's family.

### PLAT-1541 Dual coding route contract

- **What it does:** cognitive/dual-coding/route.ts (48 lines) analyzes dual-coding viability and multimodal reinforcement, per the header's Paivio citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/dual-coding/route.ts`.
- **Rules:**
  - GET analyzes a text snippet or card (optional cardId); POST evaluates composite retention, channel forgetting reduction, and modality suggestions through core `analyzeDualCoding`.
- **Acceptance:**
  - [ ] Analysis and evaluation delegate to core.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/dual-coding/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` dual coding.
- **Notes:** One of the cognitive studio family pinned in PLAT-1375's pattern.

### PLAT-1542 Feynman eval route contract

- **What it does:** cognitive/feynman-eval/route.ts (25 lines) is the Feynman teach-back simplification and Socratic reflection engine.
- **Repo placement:** `apps/web/src/server/handlers/cognitive/feynman-eval/route.ts`.
- **Rules:**
  - GET returns a sample diagnostic evaluation report; POST evaluates an explanation against Flesch-Kincaid and Rozenblit-Keil metrics through `evaluateFeynmanExplanation` with its input schema.
- **Acceptance:**
  - [ ] Evaluation validates through the core input schema.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/feynman-eval/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` Feynman evaluation.
- **Notes:** Deterministic sibling of the AI grader in DISC-1021.

### PLAT-1543 Flow state route contract

- **What it does:** cognitive/flow-state/route.ts (34 lines) assesses flow state and ultradian rhythm sessions.
- **Repo placement:** `apps/web/src/server/handlers/cognitive/flow-state/route.ts`.
- **Rules:**
  - GET gives a quick assessment of the current focus block and ultradian phase (elapsedMinutes defaults 0); POST evaluates session telemetry (accuracy, latency, strain) into a flow zone plus recommendations through `evaluateFlowState` with `sessionTelemetrySchema`.
- **Acceptance:**
  - [ ] Telemetry validates before evaluation.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/flow-state/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` flow evaluation.
- **Notes:** Focus telemetry kin to PLAT-1465's cohort.

### PLAT-1544 Generation effect route contract

- **What it does:** cognitive/generation/route.ts (63 lines) is the generation effect and desirable difficulties engine, per the header's Slamecka and Graf citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/generation/route.ts`.
- **Rules:**
  - GET returns a sample generation ladder; POST creates a tiered ladder or evaluates a learner's generation trial through `createGenerationLadder` and `evaluateGenerationTrial`, with tiers validated by `generationTierEnum`.
- **Acceptance:**
  - [ ] Ladders carry tiered difficulty.
  - [ ] Trials validate against the tier enum.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/generation/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` generation engine.
- **Notes:** Tiered ladders feed practice sessions.
