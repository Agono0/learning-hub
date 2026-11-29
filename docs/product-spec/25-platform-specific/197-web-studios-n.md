# Platform UI: web studios N (mindmap, interleaving, tonight consolidation, planner matrix, inquiry)

Grounded in `apps/web/src/components/{InteractiveMindmapStudio,InterleavingStudio,TonightConsolidationPanel,StudyPlannerMatrix,InquiryStudio}.tsx` (read this session).

### PLAT-1396 Interactive mindmap studio contract

- **What it does:** InteractiveMindmapStudio.tsx (425 lines) is the mind-map authoring surface: markdown outline to radial map to cards.
- **Repo placement:** `apps/web/src/components/InteractiveMindmapStudio.tsx` over core visual (calculateRadialLayout, mindmapToCards, parseMarkdownOutline, MindmapNode).
- **Rules:**
  - The markdown outline is the source of truth: parseMarkdownOutline builds nodes, calculateRadialLayout positions them, and edits re-derive both.
  - Card export flows through mindmapToCards producing front-back pairs delivered via onExportCards; saving delivers title, markdown, and nodes via onSaveMindmap.
  - Haptics use the platform helpers; the studio ships a default sample outline (human memory architecture) for first paint.
  - Persisted maps land in the mindmaps table (DISC-856).
- **Acceptance:**
  - [ ] Editing the markdown re-derives nodes and layout.
  - [ ] Exported cards equal the core mindmapToCards output.
- **Baseline:** [x] Implemented: `apps/web/src/components/InteractiveMindmapStudio.tsx` shipped.
- **Dependencies:** DISC-829, DISC-856, PLAT-1347.
- **Notes:** Markdown-as-source keeps the map diffable, importable, and exportable; the canvas is a view.

### PLAT-1397 Interleaving studio contract

- **What it does:** InterleavingStudio.tsx (656 lines) is the interleaved problem solving and structural invariance studio.
- **Repo placement:** `apps/web/src/components/InterleavingStudio.tsx` over core interleaving structural-invariance-engine (CALIBRATED_INVARIANCE_CATEGORIES, CALIBRATED_INVARIANCE_PROBLEMS, computeCategoryContrastMatrix, computeDiscriminationTelemetry, computeSequenceMetrics, exportFSRSInterleavingDeck).
- **Rules:**
  - Categories and problems come from the calibrated core catalogs; sessions type as StructuralInvarianceSession.
  - The confusion matrix, discrimination telemetry, and sequence metrics compute through the core compute functions; the HUD is InterleavingHUD (PLAT-1368).
  - Deck export flows through exportFSRSInterleavingDeck producing identify-the-invariant cards.
  - The header cites Rohrer and Taylor 2007, Kornell and Bjork 2008, and Gick and Holyoak 1983 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Every telemetry number equals the core compute output for the session.
  - [ ] Exported cards carry the invariant-identification framing.
- **Baseline:** [x] Implemented: `apps/web/src/components/InterleavingStudio.tsx` shipped.
- **Dependencies:** PLAT-1368, DISC-718.
- **Notes:** The studio runs blocked and shuffled practice against each other so the learner sees the illusion, not just hears about it.

### PLAT-1398 Tonight consolidation panel contract

- **What it does:** TonightConsolidationPanel.tsx (354 lines) renders the sleep-architecture model against the learner's real FSRS card state on /sleep-tmr.
- **Repo placement:** `apps/web/src/components/TonightConsolidationPanel.tsx` over POST /api/cognitive/tmr with core tmr sleep-architecture.
- **Rules:**
  - Renders a cycle-accurate hypnogram, delta-weighted slow-wave blocks, a fragility-ranked cue playlist, per-card consolidation audits, an acoustic-safety audit, and the modelling assumptions.
  - Everything is honest and labelled advisory: the panel displays model output plus its assumptions, never medical claims.
  - Data loads through apiSend against the TMR endpoint with real card state; loading and empty states use the kit Skeleton and EmptyState.
  - Server state flows through a react-query mutation.
- **Acceptance:**
  - [ ] The assumptions render alongside the plan.
  - [ ] The acoustic-safety audit appears before any cue playlist is actionable.
- **Baseline:** [x] Implemented: `apps/web/src/components/TonightConsolidationPanel.tsx` shipped.
- **Dependencies:** DISC-721, DISC-722, PLAT-946.
- **Notes:** Advisory labelling is the contract: the panel plans a night, it does not prescribe one.

### PLAT-1399 Study planner matrix contract

- **What it does:** StudyPlannerMatrix.tsx (410 lines) is the interactive 7-day study block scheduler with exam pressure radar and countdown pacing.
- **Repo placement:** `apps/web/src/components/StudyPlannerMatrix.tsx`.
- **Rules:**
  - Blocks schedule across a 7-day matrix; the exam radar derives from real course progress and exam proximity.
  - Pacing follows distributed practice gaps with a pre-exam expressive writing and mock checkpoint slot.
  - The header cites Cepeda et al. 2006 and 2008 and Ramirez and Beilock 2011 as the repo's framework notes, recorded descriptively.
  - Plans persist through the study-plan repo (PLAT-1330): one active weekly plan.
- **Acceptance:**
  - [ ] The radar reflects actual course progress and exam dates.
  - [ ] Saving updates the single active plan.
- **Baseline:** [x] Implemented: `apps/web/src/components/StudyPlannerMatrix.tsx` shipped.
- **Dependencies:** PLAT-1330, DISC-822, PLAT-1348.
- **Notes:** The matrix is the editor; buildStudyPlan in core is the math; the repo row is the memory.

### PLAT-1400 Inquiry studio contract

- **What it does:** InquiryStudio.tsx (689 lines) is the dual-space scientific discovery and inquiry simulation studio.
- **Repo placement:** `apps/web/src/components/InquiryStudio.tsx` over core inquiry (getCanonicalInquiryLabs, runInquiryTrial, calculateInquiryMetrics, generateInquiryFSRSCards).
- **Rules:**
  - Labs come from the canonical core set; trials run through runInquiryTrial producing InquiryTrialResult; metrics compute through calculateInquiryMetrics.
  - Anomalous data reactions submit as AnomalousDataSubmission and evaluate in core; FSRS cards generate through generateInquiryFSRSCards.
  - The HUD is InquiryHUD (PLAT-1349); the header cites Klahr and Dunbar 1988, Chen and Klahr 1999, and Chinn and Brewer 1993 as the repo's framework notes, recorded descriptively, and commits to zero ghost classes with mode-aware tokens.
- **Acceptance:**
  - [ ] A trial's metrics equal the core calculation for the trial history.
  - [ ] Generated cards come from the core generator.
- **Baseline:** [x] Implemented: `apps/web/src/components/InquiryStudio.tsx` shipped.
- **Dependencies:** PLAT-1349, PLAT-1377.
- **Cross-references:** PLAT-1091 pins the test file.
- **Notes:** Dynamic parameter simulation means the lab responds like a system, not a quiz: hypotheses meet simulated data.
