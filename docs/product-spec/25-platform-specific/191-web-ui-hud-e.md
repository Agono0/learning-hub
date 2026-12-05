# Platform UI: web HUDs E (dual process, model inquiry, interleaving, metacognition radar, counterfactual)

Grounded in `apps/web/src/ui/{DualProcessHUD,ModelInquiryHUD,InterleavingHUD,MetacognitionRadar,CounterfactualHUD}.tsx` (read this session).

### PLAT-1366 Dual process HUD contract

- **What it does:** DualProcessHUD.tsx (219 lines) renders the dual-process diagnostic panel: the three mind systems and the reflective tier.
- **Repo placement:** `apps/web/src/ui/DualProcessHUD.tsx` over core `dualprocess` (MindSystem, DualProcessSessionMetrics, evaluateReflectiveMindTier), the engine specified in DISC-839.
- **Rules:**
  - System labels map through SYSTEM_CONFIG keyed on the core MindSystem union: autonomous_mind renders System 1 with its description, and each system has exactly one label, description, and tone.
  - The reflective tier computes in core through evaluateReflectiveMindTier; the HUD displays it.
  - Mind-system selection is opt-in through onMindSystemSelect; the active system always renders distinctly; scenarioTitle is required context.
  - The header cites Kahneman 2011, Stanovich 2009 and 2011, and Croskerry 2002 and 2003 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Every core mind system has a configured label and tone.
  - [ ] The displayed tier equals the core evaluation.
- **Baseline:** [x] Implemented: `apps/web/src/ui/DualProcessHUD.tsx` shipped.
- **Dependencies:** DISC-839, DISC-840, PLAT-1352.
- **Notes:** The scenario title anchors the telemetry to the exact diagnostic scenario the learner is inside.

### PLAT-1367 Model inquiry HUD contract

- **What it does:** ModelInquiryHUD.tsx (183 lines) renders the model-based inquiry panel: the maturity tier and the inquiry phase.
- **Repo placement:** `apps/web/src/ui/ModelInquiryHUD.tsx` over core `model-inquiry` (InquiryEvaluation, ModelMaturityTier).
- **Rules:**
  - Maturity tiers map through MATURITY_CONFIG keyed on the core union: folk_intuition (Tier 1, relies on unexamined experiential heuristics) and qualitative_mechanist (Tier 2, linear cause-and-effect that struggles under boundary perturbations) carry fixed labels, tones, and descriptions.
  - The active phase is one of initial_model, extreme_perturbation, simulative_animation, or bridging_synthesis, rendered only when provided.
  - scenarioTitle is required; metrics render from the evaluation only.
- **Acceptance:**
  - [ ] Every core maturity tier has a configured label and description.
  - [ ] An absent activePhase renders no phase indicator.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ModelInquiryHUD.tsx` shipped.
- **Dependencies:** PLAT-1366, DISC-338.
- **Notes:** Tier descriptions name the failure mode of each tier, which is what makes the ladder instructional rather than decorative.

### PLAT-1368 Interleaving HUD contract

- **What it does:** InterleavingHUD.tsx (284 lines) renders the interleaving and structural discrimination telemetry: the confusion matrix, per-category recall, and the ratio analyzer.
- **Repo placement:** `apps/web/src/ui/InterleavingHUD.tsx` over core interleaving structural-invariance-engine (DiscriminationTelemetry, SequenceMetrics, ProblemCategory, CategoryContrastCell).
- **Rules:**
  - The confusion matrix highlights surface lures; discrimination accuracy and per-category recall render from the telemetry.
  - The ratio analyzer displays entropy, blocking factor, spacing lag, and contrast exposure from SequenceMetrics.
  - practiceAccuracy is the practice-phase accuracy of the current session, displayed as the metacognitive-illusion indicator against predicted accuracy (worse in practice can be better for learning).
  - The header cites Gick and Holyoak 1983, Rohrer and Taylor, and Kornell and Bjork as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Every matrix cell traces to the contrastMatrix prop.
  - [ ] The illusion indicator renders practice against predicted accuracy, not one alone.
- **Baseline:** [x] Implemented: `apps/web/src/ui/InterleavingHUD.tsx` shipped.
- **Dependencies:** DISC-718, PLAT-1357.
- **Notes:** The practice-versus-prediction pair is the whole point of the panel: it makes the interleaving illusion visible while it is happening.

### PLAT-1369 Metacognition radar contract

- **What it does:** MetacognitionRadar.tsx (164 lines) renders the compact calibration status: Brier score, bias, diagnosis, and the friction recommendation.
- **Repo placement:** `apps/web/src/ui/MetacognitionRadar.tsx`.
- **Rules:**
  - brierScore displays as 0 (perfect alignment) to 1 (maximum error); bias displays as minus 1 to 1 (overconfidence versus underconfidence).
  - Status is exactly one of expertly_calibrated (Calibrated Intuition), mild_overconfidence, fluency_illusion, or underconfident, each with a fixed label, tone, icon, color, and description.
  - difficultyAdjustment is one of escalate_to_free_production, maintain_standard_spacing, or support_with_cues, rendered only when provided, with the guidance message and sample size optional.
- **Acceptance:**
  - [ ] A fluency_illusion status renders its fixed label and tone.
  - [ ] A missing difficultyAdjustment renders no recommendation row.
- **Baseline:** [x] Implemented: `apps/web/src/ui/MetacognitionRadar.tsx` shipped.
- **Dependencies:** PLAT-1355, DISC-800.
- **Notes:** This is the compact sibling of PLAT-1355: the studio computes, the radar summarizes on other surfaces.

### PLAT-1370 Counterfactual HUD contract

- **What it does:** CounterfactualHUD.tsx (155 lines) renders the causal reasoning panel: ladder level, mastery, and intervention status.
- **Repo placement:** `apps/web/src/ui/CounterfactualHUD.tsx` over core CausalLadderLevel.
- **Rules:**
  - Ladder tones: L3_COUNTERFACTUAL success (LEVEL 3: COUNTERFACTUAL IMAGINING), L2_INTERVENTIONAL accent, anything below warning.
  - masteryScore displays on the 0-to-100 scale; activeInterventionsCount and lastCausalLift render when provided.
  - isBackdoorAdmissible defaults true and confounderRisk defaults LOW with the levels LOW, MODERATE, HIGH; the interventionSummary default states graph surgery with unconfounded backdoor closure.
  - A non-admissible backdoor or elevated confounder risk must render as a caution, not a pass.
- **Acceptance:**
  - [ ] confounderRisk HIGH renders a warning tone.
  - [ ] L3 renders the success tone.
- **Baseline:** [x] Implemented: `apps/web/src/ui/CounterfactualHUD.tsx` shipped.
- **Dependencies:** DISC-338, PLAT-1366.
- **Notes:** Defaults keep a partial analysis renderable while the risk flags keep it honest.
