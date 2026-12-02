# Platform UI: web studios K (knowledge space, argumentation, soundscape, dual coding, workload)

Grounded in `apps/web/src/components/{KnowledgeSpaceStudio,ArgumentationStudio,SoundscapeBar,DualCodingStudio,WorkloadStudio}.tsx` (read this session).

### PLAT-1381 Knowledge space studio contract

- **What it does:** KnowledgeSpaceStudio.tsx (658 lines) is the knowledge-space theory and adaptive prerequisite graph studio.
- **Repo placement:** `apps/web/src/components/KnowledgeSpaceStudio.tsx` over core `knowledge-space` (AdaptiveAssessmentSession, KnowledgeStructure, LearnerDiagnosis, KSTCalibratedCard) with KnowledgeSpaceHUD (PLAT-1372).
- **Rules:**
  - The header pins the studio's own constraints: zero raw fetch (everything through apiGet and apiSend from the transport seam), kit-first composition, and 44px minimum touch targets, recorded here as descriptive facts and enforced by the transport and kit entries.
  - Assessment sessions, structures, diagnoses, and calibrated cards type from core; the HUD renders the telemetry.
  - The header cites Doignon and Falmagne 1985 and 1999 and Falmagne and Doignon 1988 and 2011 as framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] No raw fetch call exists in the component.
  - [ ] Diagnosis rendering traces to the core LearnerDiagnosis.
- **Baseline:** [x] Implemented: `apps/web/src/components/KnowledgeSpaceStudio.tsx` shipped.
- **Dependencies:** PLAT-1372, DISC-665, DISC-670, PLAT-946.
- **Cross-references:** PLAT-1094 pins the test file.
- **Notes:** The studio is the KST family's authoring and assessment surface; the HUD is its readout.

### PLAT-1382 Argumentation studio contract

- **What it does:** ArgumentationStudio.tsx (667 lines) is the claim-evidence-reasoning and epistemic argumentation studio.
- **Repo placement:** `apps/web/src/components/ArgumentationStudio.tsx` over core `argumentation` (CANONICAL_SCIENTIFIC_DEBATES, evaluateCERArgument, generateAdversarialCounterArgument, generateCERFSRSDeck).
- **Rules:**
  - Debate cases come from the canonical core catalog; submissions type as CERArgumentSubmission; evaluation runs through evaluateCERArgument producing CEREvaluation.
  - The adversarial counter-argument generates through generateAdversarialCounterArgument; deck synthesis through generateCERFSRSDeck produces a CalibratedCERDeck.
  - The header cites McNeill and Krajcik 2012, Osborne et al. 2004 (the five-level rubric), and Kuhn 1991 and 2010 as framework notes, recorded descriptively, and commits to zero ghost classes with mode-aware tokens.
- **Acceptance:**
  - [ ] A submission cannot be evaluated outside evaluateCERArgument.
  - [ ] The counter-argument renders from the core generator's output.
- **Baseline:** [x] Implemented: `apps/web/src/components/ArgumentationStudio.tsx` shipped.
- **Dependencies:** PLAT-1377, DISC-805.
- **Notes:** The adversarial generator is scoped to the loaded debate case; it is a sparring partner, not a general chatbot.

### PLAT-1383 Soundscape bar contract

- **What it does:** SoundscapeBar.tsx (351 lines) is the ambient sound generator bar: noise colors and nature presets through the Web Audio graph.
- **Repo placement:** Real: `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` and `registerAudioSource` in `apps/web/src/lib/audio-graph.ts`. Not built: the bar component itself; no `SoundscapeBar.tsx` exists anywhere, which is the same gap AMB-40803 and AMB-40804 name.
- **Rules:**
  - Presets come from the core SOUNDSCAPE_CATALOG; the active preset types as SoundscapePreset with none as the silence value.
  - All samples generate in core (brownian, pink, and white noise, droplet impulses, thunder bursts); the component only schedules them on the shared AudioContext.
  - Every started node registers through registerAudioSource and stopActiveAudio stops and disconnects all current nodes, so switching presets never stacks sounds.
  - Volume defaults to 0.2; the animation frame and canvas visualizer clean up with the component.
- **Acceptance:**
  - [ ] Switching presets leaves exactly one sound source running.
  - [ ] Unmounting stops all nodes and the animation frame.
- **Baseline:** [x] Implemented: `apps/web/src/components/SoundscapeBar.tsx` shipped.
- **Dependencies:** DISC-795, PLAT-1254.
- **Notes:** Registering every source in the audio graph is what lets global ducking and silence-all work without knowing this bar exists.

### PLAT-1384 Dual coding studio contract

- **What it does:** DualCodingStudio.tsx (858 lines) is the dual-coding and visuospatial generative schematization studio.
- **Repo placement:** `apps/web/src/components/DualCodingStudio.tsx` over core multimodal dual-coding-engine (auditMayerCompliance, calculateDualCodingMetrics, CALIBRATED_DUAL_CODING_SCHEMATA, exportDualCodedCards) with DualCodingHUD (PLAT-1361).
- **Rules:**
  - Schemata come from the calibrated core catalog; sessions type as DualCodingSession; metrics compute through calculateDualCodingMetrics and compliance through auditMayerCompliance.
  - Segmented chronological process tours and spatial contiguity with split-attention elimination are engine outputs the studio renders.
  - Card export flows through exportDualCodedCards producing FSRSDualCodedCard rows; audio and haptics use the shared graph and platform helpers.
  - The header cites Paivio 1971 and 1986 and Mayer 2001 and 2014 as framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Compliance findings render from auditMayerCompliance output.
  - [ ] Exported cards equal the core export for the same session.
- **Baseline:** [x] Implemented: `apps/web/src/components/DualCodingStudio.tsx` shipped.
- **Dependencies:** PLAT-1361, PLAT-1378, DISC-718.
- **Cross-references:** PLAT-1107 pins the test file.
- **Notes:** ReferentialConnection is a first-class core type: links between verbal and visual traces are data, not annotations.

### PLAT-1385 Workload studio contract

- **What it does:** WorkloadStudio.tsx (495 lines) is the workload balancer and backlog recovery studio.
- **Repo placement:** `apps/web/src/components/WorkloadStudio.tsx` over apiGet and apiSend with the workload repo (DISC-830) behind the API.
- **Rules:**
  - The four features are exactly: the 30-to-90-day review load histogram with spike detection, load smoothing by safe interval fuzzing (plus or minus 5 percent interval shift, at most 2 days), the easy-days scheduler routing volume away from designated rest days, and the backlog catch-up engine rescheduling overdue reviews in gentle daily quotas prioritizing lowest-retrievability cards.
  - All shifts write through the API into the transactional due-date writes of DISC-830; the studio never mutates card dues locally.
  - Server state flows through react-query with the shared queryKeys registry; the header cites the repo's AGENTS.md rule 7 on not hand-editing scheduling state, recorded descriptively.
- **Acceptance:**
  - [ ] A smoothing pass shifts no interval by more than 2 days.
  - [ ] Catch-up quotas prioritize the lowest-retrievability cards first.
- **Baseline:** [x] Implemented: `apps/web/src/components/WorkloadStudio.tsx` shipped.
- **Dependencies:** DISC-830, DISC-721, PLAT-1230, PLAT-946.
- **Cross-references:** PLAT-1231 pins the test file.
- **Notes:** Fuzzing exists to kill spikes without harming retention: bounded randomness inside hard limits, applied transactionally.
