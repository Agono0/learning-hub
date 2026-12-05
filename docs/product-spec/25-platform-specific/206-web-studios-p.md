# Platform UI: web studios P (self regulated learning, element interactivity, system dynamics, metacognitive journal, cognitive load)

Grounded in `apps/web/src/components/{SelfRegulatedLearningStudio,ElementInteractivityStudio,SystemDynamicsStudio,MetacognitiveJournalStudio,CognitiveLoadStudio}.tsx` (read this session).

### PLAT-1441 Self regulated learning studio contract

- **What it does:** SelfRegulatedLearningStudio.tsx (841 lines) is the self-regulated learning and metacognitive matrix studio.
- **Repo placement:** `apps/web/src/components/SelfRegulatedLearningStudio.tsx`.
- **Rules:**
  - The header cites Zimmerman 2000 and 2002 (tripartite cyclical model: forethought, performance/volitional control, self-reflection), Pintrich 2004 (4 phases across 4 domains), Winne and Hadwin 1998 (COPES model), and Weiner 1985 and 1986 (attributional dimensions: locus, stability, controllability) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The matrix renders its phase-by-domain structure from core data.
- **Baseline:** [x] Implemented: `apps/web/src/components/SelfRegulatedLearningStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` SRL engine.
- **Notes:** Framework citations are descriptive provenance, not runtime config.

### PLAT-1442 Element interactivity studio contract

- **What it does:** ElementInteractivityStudio.tsx (1053 lines) is the cognitive load and element interactivity studio.
- **Repo placement:** `apps/web/src/components/ElementInteractivityStudio.tsx`.
- **Rules:**
  - All computation lives in `@learning-hub/core/interactivity`: `analyzeElementInteractivity`, `calculateInstructionalEfficiency`, and `CALIBRATED_INTERACTIVITY_SUITES`, typed across `ElementInteractivitySuite`, `FSRSElementCard`, and `ScaffoldPhase`.
  - Display goes through `ElementInteractivityHUD` (PLAT-1429) per the HUD family pattern (PLAT-1375).
  - Audio cues use the shared audio graph and haptics use the platform haptics helpers (`hapticLight`, `hapticMedium`, `hapticHeavy`).
  - The header cites Sweller 1988 and 2011, Pollock, Chandler and Sweller 2002 (isolated-elements effect), and Paas 1992 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A calibrated suite analyzes and displays through the HUD.
  - [ ] The FSRS element deck exports.
- **Baseline:** [x] Implemented: `apps/web/src/components/ElementInteractivityStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/interactivity`; ElementInteractivityHUD (PLAT-1429); `@/lib/audio-graph`; platform haptics.
- **Cross-references:** PLAT-1092 pins the test file.
- **Notes:** Display counterpart pairing follows the family pattern.

### PLAT-1443 System dynamics studio contract

- **What it does:** SystemDynamicsStudio.tsx (711 lines) is the system dynamics modeling studio.
- **Repo placement:** `apps/web/src/components/SystemDynamicsStudio.tsx`.
- **Rules:**
  - All computation lives in `@learning-hub/core/system-dynamics`: `CANONICAL_SYSTEM_DYNAMICS_SCENARIOS`, `evaluateLearnerModel`, `generateSystemDynamicsFSRSDeck`, and `runEulerSimulation`, typed across scenario, variable nature, loop polarity, archetype, learner hypothesis, evaluation, simulation run, and deck types.
  - Display goes through `SystemDynamicsHUD` from the ui kit per the HUD family pattern (PLAT-1375).
  - Simulations run as Euler integrations through core only.
- **Acceptance:**
  - [ ] A canonical scenario simulates through `runEulerSimulation`.
  - [ ] The learner model evaluates and the FSRS deck exports.
- **Baseline:** [x] Implemented: `apps/web/src/components/SystemDynamicsStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/system-dynamics`; SystemDynamicsHUD (PLAT-1375).
- **Cross-references:** PLAT-1219 pins the test file.
- **Notes:** No simulation math in the component.

### PLAT-1444 Metacognitive journal studio contract

- **What it does:** MetacognitiveJournalStudio.tsx (555 lines) is the metacognitive journal and reflection studio.
- **Repo placement:** `apps/web/src/components/MetacognitiveJournalStudio.tsx`.
- **Rules:**
  - Implements structured reflection frameworks: Gibbs reflective cycle, a cognitive friction audit with implementation intentions, and judgment-of-learning calibration with overconfidence diagnostics, plus one-click conversion of takeaways into active recall spaced flashcards.
  - All computation lives in `@learning-hub/core`: `analyzeMetacognitiveCalibration`, `formatFrictionMarkdown`, `formatGibbsMarkdown`, and `generateMetacognitiveActionCard`, typed across `FrictionAuditSteps`, `GibbsReflectionSteps`, and `MetacognitiveFramework`.
  - The header cites Gibbs 1988, Gollwitzer 1999, and Dunlosky and Metcalfe 2009 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A Gibbs reflection formats to markdown through core.
  - [ ] A takeaway converts into a flashcard in one click.
- **Baseline:** [x] Implemented: `apps/web/src/components/MetacognitiveJournalStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` metacognitive engine.
- **Notes:** Flashcard export flows through the cards repo (DISC-797).

### PLAT-1445 Cognitive load studio contract

- **What it does:** CognitiveLoadStudio.tsx (1018 lines) is the cognitive load theory and flow state balancer studio.
- **Repo placement:** `apps/web/src/components/CognitiveLoadStudio.tsx`.
- **Rules:**
  - All computation lives in `@learning-hub/core/cognitive-load`: `CALIBRATED_COGNITIVE_LOAD_SCENARIOS` and `evaluateComprehensiveCognitiveLoad`, typed across `BenchmarkLoadScenario`, `ComprehensiveCognitiveLoadEvaluation`, and `ElementScaffoldStage`.
  - Display goes through `CognitiveLoadFlowHUD` (DISC-897) per the HUD family pattern (PLAT-1375).
  - The header cites Sweller 1988 and 2011, Paas and Van Merrienboer 1993, Csikszentmihalyi 1990, Yerkes and Dodson 1908, Pollock, Chandler and Sweller 2002, and FSRS-6 dynamic modulation as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A benchmark scenario evaluates and renders through the HUD.
- **Baseline:** [x] Implemented: `apps/web/src/components/CognitiveLoadStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/cognitive-load`; CognitiveLoadFlowHUD (DISC-897).
- **Notes:** Pairs studio and HUD across the two spec folders.
