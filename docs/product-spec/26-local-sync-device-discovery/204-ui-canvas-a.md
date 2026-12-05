# Device sync: web UI canvas and HUD A (world canvas, arena canvas, feedback HUD, desirable difficulty HUD, argumentation HUD)

Grounded in `apps/web/src/ui/{WorldCanvas,ArenaCanvas,FeedbackStudioHUD,DesirableDifficultyHUD,ArgumentationHUD}.tsx` (read this session).

### DISC-891 World canvas contract

- **What it does:** WorldCanvas.tsx (187 lines) is the React wrapper over the three.js `WorldSceneManager`.
- **Repo placement:** `apps/web/src/ui/WorldCanvas.tsx`.
- **Rules:**
  - All rendering state lives inside the scene manager; React talks to it through a forwarded `WorldCanvasHandle`.
  - The handle exposes `setProgress`, `setTimerTheme`, `setViewMode` (diorama, third_person, or hybrid), `setCharacter` (with head accessory, hand accessory, robe color), `setCompanion`, `setUnlockedDecor`, `setMood`, `setQuality`, and `setPlantedPlots` (tree type, position, growth stage).
  - Timer themes are tree, hourglass, campfire, clockwork, or crystal.
- **Acceptance:**
  - [ ] Prop changes reach the scene through the handle without React re-rendering three.js state.
  - [ ] Quality changes apply through `setQuality`.
- **Baseline:** [x] Implemented: `apps/web/src/ui/WorldCanvas.tsx` shipped.
- **Dependencies:** `@/lib/three/SceneManager`; opened through WorldModal (DISC-890).
- **Notes:** React re-renders never touch three.js directly.

### DISC-892 Arena canvas contract

- **What it does:** ArenaCanvas.tsx (83 lines) is the thin React wrapper over `ArenaSceneManager`.
- **Repo placement:** `apps/web/src/ui/ArenaCanvas.tsx`.
- **Rules:**
  - Loaded via `next/dynamic` with `ssr: false` from the arena page, the same heavy-three.js pattern as WorldCanvas.
  - The page talks to the scene through the forwarded handle after every graded exchange; all rendering state lives inside the manager.
  - The handle exposes `setArchetype` (warden, colossus, or shade), `setEnraged`, `setPhase` (1, 2, or 3), `strike` (with crit flag), `countered`, `shieldRaise`, `shieldBreak`, `guardianDefeated`, `playerDefeated`, `setProgress`, and `reset`.
- **Acceptance:**
  - [ ] A graded exchange drives the matching handle call and scene reaction.
  - [ ] The canvas never mounts during SSR.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ArenaCanvas.tsx` shipped.
- **Dependencies:** `@/lib/three/ArenaSceneManager`.
- **Notes:** React re-renders never touch three.js directly.

### DISC-893 Feedback studio HUD contract

- **What it does:** FeedbackStudioHUD.tsx (125 lines) is the composite metric display for the Feedback Literacy and Formative Assessment Studio.
- **Repo placement:** `apps/web/src/ui/FeedbackStudioHUD.tsx`.
- **Rules:**
  - Renders the Feedback Quality Index (FQI, 0-100) with three components: Formative Alignment (Shute 2008), Level Balance against the canonical Hattie and Timperley 2007 mix, and Self-Focus Safety (Kluger and DeNisi 1996 FIT risk load), each 0-100, plus the analyzed statement count.
  - Purely presentational; all math lives in `@learning-hub/core/feedback-studio`, following the HUD family pattern (PLAT-1375).
  - Framework citations in the header are the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] All four scores and the statement count render from props.
- **Baseline:** [x] Implemented: `apps/web/src/ui/FeedbackStudioHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/feedback-studio`; HUD pattern (PLAT-1375).
- **Notes:** Props are plain numbers, so the HUD never imports evaluator functions.

### DISC-894 Desirable difficulty HUD contract

- **What it does:** DesirableDifficultyHUD.tsx (287 lines) is the real-time Bjork storage vs retrieval strength matrix and generative effort HUD.
- **Repo placement:** `apps/web/src/ui/DesirableDifficultyHUD.tsx`.
- **Rules:**
  - Props carry a `BjorkMemoryState`, optional `GenerativeEvaluationTelemetry`, and the active `GenerationTier`, all typed from `@learning-hub/core/generation`.
  - The header cites Bjork and Bjork 2011 (storage vs retrieval strength state space), Slamecka and Graf 1978 (4-rung generation difficulty ladder), and Karpicke and Roediger 2008 (testing effect and cognitive effort index) as the repo's framework notes, recorded descriptively.
  - Purely presentational, following the HUD family pattern (PLAT-1375).
- **Acceptance:**
  - [ ] The memory state renders into the storage vs retrieval matrix.
  - [ ] Telemetry, when present, updates the generative effort readout.
- **Baseline:** [x] Implemented: `apps/web/src/ui/DesirableDifficultyHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/generation`; HUD pattern (PLAT-1375).
- **Notes:** Quadrant labeling comes from the core `BjorkQuadrant` type.

### DISC-895 Argumentation HUD contract

- **What it does:** ArgumentationHUD.tsx (218 lines) is the Claim-Evidence-Reasoning (CER) and epistemic argumentation telemetry HUD.
- **Repo placement:** `apps/web/src/ui/ArgumentationHUD.tsx`.
- **Rules:**
  - Props carry a `CEREvaluation` from `@learning-hub/core/argumentation` plus an optional active debate title.
  - Tracks an Evidence Quality Index (EQI), a Reasoning Depth Index (RDI), and a composite Epistemic Rigor Score (ERS) in the range 0 to 100.
  - The header cites McNeill and Krajcik 2012 (CER framework), Osborne, Erduran and Simon 2004 (TAP 5-level rubric), and Kuhn 1991 and 2010 (epistemic argumentation and rebuttal skills) as the repo's framework notes, recorded descriptively.
  - Purely presentational, following the HUD family pattern (PLAT-1375).
- **Acceptance:**
  - [ ] EQI, RDI, and ERS render from the evaluation prop.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ArgumentationHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/argumentation`; HUD pattern (PLAT-1375).
- **Notes:** Band metadata is a Record keyed on the evaluation band union.
