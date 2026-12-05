# Platform UI: web studios Q (reciprocal teaching, contrasting cases, threshold, audio commute, sleep consolidation)

Grounded in `apps/web/src/components/{ReciprocalTeachingStudio,ContrastingCasesStudio,ThresholdStudio,AudioCommuteStudio,SleepConsolidationStudio}.tsx` (read this session).

### PLAT-1446 Reciprocal teaching studio contract

- **What it does:** ReciprocalTeachingStudio.tsx (743 lines) is the reciprocal teaching and dialogic questioning studio.
- **Repo placement:** `apps/web/src/components/ReciprocalTeachingStudio.tsx`.
- **Rules:**
  - Uses `CANONICAL_TEXT_PASSAGES` and the `CalibratedReciprocalDeck`, `DialogueTurn`, `ReciprocalEvaluation`, and `ReciprocalRole` types from core; sessions synthesize a calibrated FSRS-6 deck.
  - The header cites Brown and Palincsar 1984 (reciprocal teaching), Chi and Wylie 2014 (ICAP framework), and King 1990 and 1999 (guided reciprocal peer questioning) as the repo's framework notes, recorded descriptively, and notes the repo's UI signature constraint, recorded descriptively.
- **Acceptance:**
  - [ ] A canonical passage supports a full dialogue session.
  - [ ] The session synthesizes its calibrated deck.
- **Baseline:** [x] Implemented: `apps/web/src/components/ReciprocalTeachingStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` reciprocal teaching engine.
- **Notes:** Core computes, UI displays (PLAT-1375).

### PLAT-1447 Contrasting cases studio contract

- **What it does:** ContrastingCasesStudio.tsx (632 lines) is the contrasting cases and inventing-with-examples studio.
- **Repo placement:** `apps/web/src/components/ContrastingCasesStudio.tsx`.
- **Rules:**
  - Four stages: juxtaposed contrasting cases with perceptual feature discrimination; invention of a metric or general invariant rule; a time for telling (canonical lecture reveal); far transfer application with a calibrated FSRS-6 review deck.
  - All computation lives in core: `CANONICAL_CONTRASTING_SETS`, `evaluateContrastingAttempt`, and `generateContrastingFSRSDeck`, typed across `ContrastingCaseSet` and siblings.
  - The header cites Schwartz and Bransford 1998 (a time for telling) and Schwartz and Martin 2004 as the repo's framework notes, recorded descriptively, and notes the repo's UI signature constraint, recorded descriptively.
- **Acceptance:**
  - [ ] All four stages run against a canonical set.
  - [ ] The far-transfer deck exports.
- **Baseline:** [x] Implemented: `apps/web/src/components/ContrastingCasesStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` contrasting cases engine.
- **Cross-references:** PLAT-1113 pins the test file.
- **Notes:** Stage order is fixed by the macro-script.

### PLAT-1448 Threshold studio contract

- **What it does:** ThresholdStudio.tsx (522 lines) is the threshold concepts and liminality studio.
- **Repo placement:** `apps/web/src/components/ThresholdStudio.tsx`.
- **Rules:**
  - All computation lives in core: `getStandardThresholdConcepts`, `getStandardMimicryProbes`, `computeThresholdSignificanceIndex`, `evaluateLiminalTrajectory`, and `bridgeThresholdToCurriculum`, typed across `LiminalPhase` and `ThresholdDiagnosticResult`.
  - Display goes through `ThresholdLiminalHUD` from the ui kit per the HUD family pattern (PLAT-1375).
- **Acceptance:**
  - [ ] Standard concepts and mimicry probes load from core.
  - [ ] The liminal trajectory evaluates and renders through the HUD.
- **Baseline:** [x] Implemented: `apps/web/src/components/ThresholdStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` threshold engine; ThresholdLiminalHUD (PLAT-1375).
- **Cross-references:** PLAT-1228 pins the test file.
- **Notes:** Curriculum bridging goes through `bridgeThresholdToCurriculum` only.

### PLAT-1449 Audio commute studio contract

- **What it does:** AudioCommuteStudio.tsx (455 lines) is the hands-free audio review studio for commutes.
- **Repo placement:** `apps/web/src/components/AudioCommuteStudio.tsx`.
- **Rules:**
  - Speech recognition is structural: the component declares local `SpeechRecognitionResultItem`, `SpeechRecognitionResultList`, and `SpeechRecognitionEventLike` shapes instead of relying on DOM lib types.
  - Spoken answers are scored with `spokenMatchPercent` and language detection from `@/lib/speech-text`.
  - Haptics through the platform helpers (`hapticLight`, `hapticWarning`); styling through `cx`.
- **Acceptance:**
  - [ ] A spoken answer scores through `spokenMatchPercent`.
  - [ ] Recognition events flow through the declared structural types.
- **Baseline:** [x] Implemented: `apps/web/src/components/AudioCommuteStudio.tsx` shipped.
- **Dependencies:** `@/lib/speech-text`; platform haptics.
- **Notes:** The structural speech types keep the build independent of DOM lib versions.

### PLAT-1450 Sleep consolidation studio contract

- **What it does:** SleepConsolidationStudio.tsx (467 lines) is the targeted memory reactivation sleep session studio.
- **Repo placement:** `apps/web/src/components/SleepConsolidationStudio.tsx`.
- **Rules:**
  - All computation lives in `@learning-hub/core`: `calculateSwsWindows`, `earconPartials`, and `evaluateConsolidationGain`, typed across `TmrEarcon`.
  - The cue queue item shape is cardId, frontText, earcon, difficulty, and replaysToday.
  - Audio plays through the shared audio graph; haptics through the platform helpers.
  - Telemetry display pairs with SleepConsolidationHUD (DISC-899).
- **Acceptance:**
  - [ ] SWS windows and earcon partials come from core only.
  - [ ] A queued cue plays its earcon through the shared audio context.
- **Baseline:** [x] Implemented: `apps/web/src/components/SleepConsolidationStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core` TMR engine; `@/lib/audio-graph`; SleepConsolidationHUD (DISC-899).
- **Notes:** Studio and HUD split follows the family pattern (PLAT-1375).
