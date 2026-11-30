# Device sync: web UI HUD B (anchored instruction, cognitive load flow, information gap, sleep consolidation, ontological shift)

Grounded in `apps/web/src/ui/{AnchoredInstructionHUD,CognitiveLoadFlowHUD,InformationGapHUD,SleepConsolidationHUD,OntologicalShiftHUD}.tsx` (read this session).

### DISC-896 Anchored instruction HUD contract

- **What it does:** AnchoredInstructionHUD.tsx (252 lines) is the telemetry HUD for anchored instruction and situated macrocontext problem solving.
- **Repo placement:** `apps/web/src/ui/AnchoredInstructionHUD.tsx`.
- **Rules:**
  - Visualizes four 0-100 indices: IKRS (Inert Knowledge Resistance Score), SGAI (Sub-Goal Alignment Index, Catrambone 1998), EIER (Embedded Information Extraction Ratio, signal vs distractor), and CPR (Constraint Propagation Rigor), plus situated problem solving maturity badges (CTGV 1990).
  - Props take an `AnchoredEvaluation` from `@learning-hub/core/anchored`; purely presentational, following the HUD family pattern (PLAT-1375).
  - The header notes the UI signature constraint (mode-aware tokens, zero ghost classes) as the repo's own styling note, recorded descriptively.
- **Acceptance:**
  - [ ] All four indices and the maturity badges render from the evaluation prop.
- **Baseline:** [x] Implemented: `apps/web/src/ui/AnchoredInstructionHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/anchored`; HUD pattern (PLAT-1375).
- **Notes:** Framework citations in the header are the repo's framework notes, recorded descriptively.

### DISC-897 Cognitive load flow HUD contract

- **What it does:** CognitiveLoadFlowHUD.tsx (328 lines) is the Cognitive Load Theory and flow-state HUD.
- **Repo placement:** `apps/web/src/ui/CognitiveLoadFlowHUD.tsx`.
- **Rules:**
  - Props take a `ComprehensiveCognitiveLoadEvaluation` from `@learning-hub/core/cognitive-load`; purely presentational, following the HUD family pattern (PLAT-1375).
  - The header cites Sweller 1988 and 2011 (tripartite cognitive load against the Cowan 4-chunk limit), Paas and Van Merrienboer 1993 (2D instructional cognitive efficiency E-score), Csikszentmihalyi 1990 (flow channel) with Yerkes-Dodson 1908 (inverted-U arousal), and FSRS-6 dynamic spaced repetition modulation as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The evaluation renders its load decomposition and efficiency readout.
- **Baseline:** [x] Implemented: `apps/web/src/ui/CognitiveLoadFlowHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/cognitive-load`; HUD pattern (PLAT-1375).
- **Notes:** Display only; the load evaluation math stays in core.

### DISC-898 Information gap HUD contract

- **What it does:** InformationGapHUD.tsx (210 lines) is the epistemic curiosity and information-gap HUD.
- **Repo placement:** `apps/web/src/ui/InformationGapHUD.tsx`.
- **Rules:**
  - Props carry `CuriosityMetrics`, a `CollativeVariable`, the current mystery title, and an optional `onKnowledgeAdjust` callback, typed from `@learning-hub/core/curiosity`.
  - Collative variables map through a `COLLATIVE_BADGES` Record to labelled badge tones: novelty (accent), complexity (violet), and the remaining union members with their own tones.
  - The header cites Loewenstein 1994 (information gap theory), Berlyne 1960 (collative arousal dynamics), and Kang et al. 2009 (dopaminergic memory facilitation) as the repo's framework notes, recorded descriptively.
  - Purely presentational apart from the knowledge-adjust callback, following the HUD family pattern (PLAT-1375).
- **Acceptance:**
  - [ ] Metrics and the active collative variable badge render from props.
  - [ ] `onKnowledgeAdjust` fires with the chosen level when provided.
- **Baseline:** [x] Implemented: `apps/web/src/ui/InformationGapHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/curiosity`; HUD pattern (PLAT-1375).
- **Notes:** The Record is keyed on the full `CollativeVariable` union, so a new variable fails type-check until badged.

### DISC-899 Sleep consolidation HUD contract

- **What it does:** SleepConsolidationHUD.tsx (147 lines) is the Targeted Memory Reactivation (TMR) sleep consolidation HUD.
- **Repo placement:** `apps/web/src/ui/SleepConsolidationHUD.tsx`.
- **Rules:**
  - Props carry active and played cue counts, an optional forecasted retention gain (for example 0.22 shown as +22%), the current frequency in Hz (nullable), night-mode state with its toggle, and an optional mint-queue trigger with a loading flag.
  - Minting converts recent reviews into TMR cues through the `onMintQueue` callback; the HUD itself stays presentational, following the HUD family pattern (PLAT-1375).
  - Night mode is a full-night OLED-friendly screen state owned by the parent.
- **Acceptance:**
  - [ ] Cue counts, forecast gain, and current frequency render from props.
  - [ ] The night-mode toggle and mint trigger call their callbacks.
- **Baseline:** [x] Implemented: `apps/web/src/ui/SleepConsolidationHUD.tsx` shipped.
- **Dependencies:** Badge, Button, and cx from the ui kit; HUD pattern (PLAT-1375).
- **Notes:** A null frequency renders as no active tone, not zero Hz.

### DISC-900 Ontological shift HUD contract

- **What it does:** OntologicalShiftHUD.tsx (226 lines) is the ontological category shift and conceptual change telemetry HUD.
- **Repo placement:** `apps/web/src/ui/OntologicalShiftHUD.tsx`.
- **Rules:**
  - Props take an `OntologicalDiagnosisResult` and `PosnerConditions` from `@learning-hub/core/conceptual-change`, and the HUD also reads `CANONICAL_PPRIM_CATALOG` and `evaluateOntologicalMaturityTier` from core for labeling.
  - The header cites Chi 2013 (ontological discrepancy gap, direct vs emergent attributes), Posner, Strike, Hewson and Gertzog 1982 (accommodation index: dissatisfaction, intelligibility, plausibility, fruitfulness), Vosniadou 1994 (synthetic compromise model risk), and diSessa 1993 (dominant phenomenological primitive interference) as the repo's framework notes, recorded descriptively.
  - Display follows the HUD family pattern: core computes, UI displays (PLAT-1375).
- **Acceptance:**
  - [ ] The diagnosis result renders its discrepancy, accommodation, and p-prim readouts.
- **Baseline:** [x] Implemented: `apps/web/src/ui/OntologicalShiftHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/conceptual-change`; HUD pattern (PLAT-1375); pairs with the ontological shift studio (PLAT-1393).
- **Notes:** This HUD is the display counterpart of the studio covered in PLAT-1393.
