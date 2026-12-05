# Web test contracts: mastery golden snapshot, memory palace 3D, metacognition studios, nemesis panel

Grounded in `apps/web/tests/{mastery-golden,memory-palace-3d-studio-integration,metacognition-studio-integration,metacognitive-journal-studio-integration,nemesis-panel}.test.ts` (read this session).

### PLAT-1194 Mastery golden suite contract

- **What it does:** tests/mastery-golden.test.ts (169 lines) pins the golden behavior snapshot for exam-submit mastery and Elo updates: the literals are the current behavior, and any refactor must keep the suite passing unchanged.
- **Repo placement:** `apps/web/tests/mastery-golden.test.ts` over `src/server/handlers/curriculum/exam/route` and `@learning-hub/db`, against an isolated temp database.
- **Rules:**
  - The snapshot was captured from the pre-refactor submit handler; the mastery-service refactor must produce the same mastery rows and elo_events rows.
  - Intentional behavior change happens only as a separate commit that edits these values explicitly, never silently (recorded in the suite header as its rule).
  - The seed fixture exercises both branches: skill 42 has existing mastery (UPDATE branch), skill 43 does not (INSERT branch).
  - Floats freeze at 10 decimal places via the r10 helper: exact enough to catch drift, robust to REAL representation.
  - The handler is driven over HTTP with the temp-database pattern.
- **Acceptance:**
  - [ ] Both insert and update branches reproduce their pinned rows.
  - [ ] Any drift in a frozen value fails the suite.
- **Baseline:** [x] Implemented: `apps/web/tests/mastery-golden.test.ts` shipped.
- **Dependencies:** DISC-449, PLAT-983.
- **Notes:** A golden suite is a change detector, not a specification of correctness; its value is that refactors cannot move behavior without naming the move.

### PLAT-1195 Memory palace 3D studio suite contract

- **What it does:** tests/memory-palace-3d-studio-integration.test.ts (134 lines) pins the Memory Palace 3D Studio and WebXR integration surfaces: the SpatialLocusHUD and the studio render.
- **Repo placement:** `apps/web/tests/memory-palace-3d-studio-integration.test.ts` over `src/ui/SpatialLocusHUD`, `src/components/MemoryPalace3DStudio`, and `@learning-hub/core/spatial` (`SpatialLocus`).
- **Rules:**
  - A SpatialLocus carries id, title, 3D position, rotationY, assetType, and contentPreview (the hippocampal circuitry fixture).
  - The HUD renders the locus with its linked card content (front text fixture).
  - The studio renders SSR-safe with renderToString.
- **Acceptance:**
  - [ ] The HUD renders the locus and its card content from the fixture.
- **Baseline:** [x] Implemented: `apps/web/tests/memory-palace-3d-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Notes:** Spatial memory content is positional data; the fixture pins the full 3D tuple so a coordinate regression fails loudly.

### PLAT-1196 Metacognition studio suite contract

- **What it does:** tests/metacognition-studio-integration.test.ts (85 lines) pins the metacognitive calibration web integration: the HUD render over trial records and the studio.
- **Repo placement:** `apps/web/tests/metacognition-studio-integration.test.ts` over `src/ui/MetacognitiveCalibrationHUD`, `src/components/MetacognitionStudio`, and `@learning-hub/core/metacognition` (`evaluateMetacognitiveCalibrationProfile`, `TrialMetacognitiveRecord`).
- **Rules:**
  - Sample trials carry the full record shape: ids, correctness, prospective JOL, retrospective confidence, latency, surprise score (a high-confidence error fixture with surprise 0.95).
  - The HUD renders the calibration profile the core evaluator produces from those trials.
  - The studio renders SSR-safe.
- **Acceptance:**
  - [ ] The HUD reflects the evaluator's profile for the pinned trials.
- **Baseline:** [x] Implemented: `apps/web/tests/metacognition-studio-integration.test.ts` shipped.
- **Dependencies:** DISC-654, PLAT-987.
- **Notes:** The web layer renders core's verdict; the calibration math itself is pinned in DISC-654.

### PLAT-1197 Metacognitive journal studio suite contract

- **What it does:** tests/metacognitive-journal-studio-integration.test.ts (94 lines) pins the journal studio integration: calibration analysis, Gibbs and friction markdown formatting, action card generation, and the journal route.
- **Repo placement:** `apps/web/tests/metacognitive-journal-studio-integration.test.ts` over `@learning-hub/core` (`analyzeMetacognitiveCalibration`, `formatGibbsMarkdown`, `formatFrictionMarkdown`, `generateMetacognitiveActionCard`) and `src/server/handlers/journal/route`.
- **Rules:**
  - `analyzeMetacognitiveCalibration(95, 60)` returns zone overconfident with biasPct 35 and a diagnosis naming overconfidence bias.
  - `formatGibbsMarkdown` and `formatFrictionMarkdown` produce the structured markdown for their pinned entries.
  - `generateMetacognitiveActionCard` converts an analysis into an action card; the journal GET and POST round-trip entries.
- **Acceptance:**
  - [ ] The calibration fixture returns its exact zone and bias.
  - [ ] Markdown formats match their pinned structure.
- **Baseline:** [x] Implemented: `apps/web/tests/metacognitive-journal-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1196, PLAT-983.
- **Notes:** The bias number is predicted minus actual (95 minus 60); the sign convention is pinned so dashboards never flip it.

### PLAT-1198 Nemesis panel suite contract

- **What it does:** tests/nemesis-panel.test.ts (39 lines) pins the nemesis panel: the reason mapping for why a card is flagged as a nemesis.
- **Repo placement:** `apps/web/tests/nemesis-panel.test.ts` over `src/components/arena/NemesisPanel` (`nemesisReason`, `NemesisCard`).
- **Rules:**
  - A NemesisCard carries attempts, correct, misses, accuracy, overconfidentMisses, avgTimeMs, streaks, recentDelta, tier, and nemesisScore (the shaky-tier 40-score fixture).
  - `nemesisReason` maps card state to the human reason string for each nemesis cause.
- **Acceptance:**
  - [ ] Each nemesis cause maps to its pinned reason.
- **Baseline:** [x] Implemented: `apps/web/tests/nemesis-panel.test.ts` shipped.
- **Dependencies:** PLAT-1040.
- **Notes:** The nemesis concept names the cards that keep beating you; the reason string is what makes the panel diagnostic rather than just a shame list.
