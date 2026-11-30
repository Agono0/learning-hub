# Platform UI: web HUDs B (reciprocal teaching, CPS, contrasting cases, item preview, calibration)

Grounded in `apps/web/src/ui/{ReciprocalTeachingHUD,ComplexProblemSolvingHUD,ContrastingCasesHUD,ItemPreviewModal,MetacognitiveCalibrationCard}.tsx` (read this session).

### PLAT-1351 Reciprocal teaching HUD contract

- **What it does:** ReciprocalTeachingHUD.tsx (233 lines) renders the reciprocal teaching and dialogic questioning telemetry panel.
- **Repo placement:** `apps/web/src/ui/ReciprocalTeachingHUD.tsx` over core `reciprocal-teaching` (ReciprocalEvaluation).
- **Rules:**
  - All scores (strategy balance, elaboration depth, metacognitive repair ratio, and the composite dialogue maturity score) come from the core evaluation; the HUD renders them.
  - The active passage title is optional context.
  - The header cites Brown and Palincsar 1984, Chi and Wylie 2014 (ICAP), and King 1990 and 1999 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Every displayed score traces to the evaluation prop.
  - [ ] The panel renders without an active passage.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ReciprocalTeachingHUD.tsx` shipped.
- **Dependencies:** PLAT-1349, DISC-414.
- **Notes:** Same HUD discipline as the inquiry panel: one core evaluation type in, display only.

### PLAT-1352 Complex problem solving HUD contract

- **What it does:** ComplexProblemSolvingHUD.tsx (206 lines) renders the CPS telemetry panel: the cognitive control tier and pathology flags per scenario cycle.
- **Repo placement:** `apps/web/src/ui/ComplexProblemSolvingHUD.tsx` over core `complex-problem-solving` (CPSSessionEvaluation, CognitiveControlTier, DornerPathology).
- **Rules:**
  - Control tiers map from core's CognitiveControlTier through a fixed config; the lowest tier is labeled Ballistic Reactive (Tier 1) with its description, and every tier has exactly one label, tone, and description.
  - Pathology flags render from core's DornerPathology evaluation, never recomputed client-side.
  - scenarioTitle is required context; currentCycle is optional and renders only when provided.
- **Acceptance:**
  - [ ] Every core tier has a configured label and tone.
  - [ ] The panel renders without currentCycle.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ComplexProblemSolvingHUD.tsx` shipped.
- **Dependencies:** PLAT-1351, DISC-414.
- **Notes:** Tier labels come from a Record keyed on the core union, so a new core tier fails type-check until the UI names it.

### PLAT-1353 Contrasting cases HUD contract

- **What it does:** ContrastingCasesHUD.tsx (252 lines) renders the contrasting cases and preparation-for-future-learning telemetry: the four 0-to-100 scores and maturity badges.
- **Repo placement:** `apps/web/src/ui/ContrastingCasesHUD.tsx` over core `contrasting` (ContrastingEvaluation).
- **Rules:**
  - The four scores (differentiation and transfer, feature discrimination rigor, invented metric invariance, and future readiness) render from the core evaluation on the 0-to-100 scale.
  - Maturity badges follow the fixed ladder: Superficial Observer, Proto-Inventor, Differentiating Theorist, Canonical Synthesizer.
  - The header commits to mode-aware tokens and zero ghost classes (kit-first design), and cites Schwartz and Bransford 1998 and 2004 as the repo's framework note, recorded descriptively.
- **Acceptance:**
  - [ ] Badge assignment matches the score thresholds for every evaluation.
  - [ ] No class outside the design-token set appears.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ContrastingCasesHUD.tsx` shipped.
- **Dependencies:** PLAT-1352, PLAT-1226.
- **Notes:** The PFL framing means the panel rewards invention before instruction, which is why the badge ladder tops out at synthesis.

### PLAT-1354 Item preview modal contract

- **What it does:** ItemPreviewModal.tsx (179 lines) renders the 3D marketplace item preview: a live ItemPreviewStage with buy and equip actions.
- **Repo placement:** `apps/web/src/ui/ItemPreviewModal.tsx` over `lib/three/ItemPreview` with Badge, IconButton, and cx.
- **Rules:**
  - The modal renders only while an item is selected; onClose dismisses.
  - The action row reflects state exactly: an unlocked item shows Equip instead of Buy; isEquipped and canAfford gate their actions.
  - Rarity rings map from the fixed set common, rare, epic, legendary; an unknown rarity gets no ring.
  - priceCoins displays with the coin affordance; buying calls onBuy with the item id, equipping calls onEquip.
- **Acceptance:**
  - [ ] An unaffordable item cannot fire onBuy.
  - [ ] An unlocked item never shows Buy.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ItemPreviewModal.tsx` shipped.
- **Dependencies:** DISC-831, PLAT-1348.
- **Notes:** The 3D stage is preview-only: purchase and equip are economy writes that flow through the world repo, not the modal.

### PLAT-1355 Metacognitive calibration card contract

- **What it does:** MetacognitiveCalibrationCard.tsx (568 lines) is the calibration and fluency-illusion diagnostic studio: an interactive SVG calibration curve of confidence against accuracy with live Brier scoring and a mini-drill.
- **Repo placement:** `apps/web/src/ui/MetacognitiveCalibrationCard.tsx` over core `metacognition` (calculateMetacognitiveReport, JudgmentOfLearning, MetacognitiveReport).
- **Rules:**
  - The report computes only through calculateMetacognitiveReport; the component plots the returned curve and Brier score.
  - The calibration curve plots subjective confidence (judgment of learning) against empirical accuracy from the same judgments.
  - Haptics fire through the platform haptics helpers (hapticLight, hapticMedium, hapticWarning) on drill interactions, never through navigator.vibrate directly.
  - The header cites Brier 1950, Koriat and Bjork 2005, and Bjork and Bjork 2011 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The displayed Brier score equals the core report's value.
  - [ ] A drill interaction triggers the platform haptic, not a raw vibration call.
- **Baseline:** [x] Implemented: `apps/web/src/ui/MetacognitiveCalibrationCard.tsx` shipped.
- **Dependencies:** DISC-800, PLAT-1226, DISC-414.
- **Notes:** The mini-drill exists to give the learner immediate evidence against their own fluency illusion, inside the same panel that names it.
