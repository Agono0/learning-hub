# 45.03 Spatial cognition studio: mental rotation, kinematics, scenarios and index

**Status:** reachable - `apps/web/app/spatial/page.tsx` exists and the import graph reaches it; `packages/core/tests/spatial-rotation-engine.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`, code read at `main` 3f6964447995e8a7b70dfbe5e2dd07ff91421b29. Template: `../00-entry-template.md`. The route `/spatial` renders one client studio with four tabs. There is no API route for it and no table: everything below lives in the page's memory and is lost on reload. Numbers marked "by calculation" were worked out from the code, not run.

### SPR-301 Mental rotation trials and the latency model

- **Parent / sub-features:** none in this folder; children SPR-302, SPR-303, SPR-304 share the studio
- **What it does:** On the first tab the user sees a reference polycube and a second one rotated by an angle. They answer "congruent" (the same shape turned) or "not congruent" (a mirror image). The studio times the answer, marks it right or wrong, and compares the time with the time the model expects for that angle.
- **Rules and edge cases:**
  1. Three canonical polycubes exist (`sm_canonical_alpha`, `sm_canonical_beta`, `sm_canonical_gamma`). `generateShepardMetzlerTrial(shapeId, disparityDeg = 60, forceEnantiomer?)` falls back to the first shape for an unknown id.
  2. Unless `forceEnantiomer` is given, the trial is congruent with probability 0.5. A non-congruent trial uses the mirror image (`createChiralEnantiomer`, a reflection) before the rotation. The first trial after mount is forced congruent.
  3. The rotation axis is picked at random from yaw, pitch, roll and an oblique axis. The reported `angularDisparityDeg` is the measured angle of the rotation matrix, rounded.
  4. `predictShepardMetzlerReactionTimeMs` is `950 + 4.5 * |angle|` ms, which is a rate of about 222 degrees per second. `calculateMentalRotationVelocity` is `angle / ((rt - 950) / 1000)`, with the active time floored at 100 ms, and 0 for angles of 5 degrees or less.
  5. The studio's answer time is `max(200 ms, now - start)`. If no start time was set it uses 1200 ms. A response is correct when it equals the trial's `isCongruent` flag.
  6. The history keeps the newest 50 attempts, newest first.
  7. `checkCongruenceUnderSO3` tests the 24 proper rotations of a cube against a shape's centred voxels. Its `_tolerance` argument is unused. The studio does not call it: correctness comes from the flag the trial was built with.
  8. The trial angle and ids come from `Math.random` and `Date.now`, so a trial is not reproducible.
- **Data:** none stored. In-memory `RotationPerformanceAttempt { trialId, userResponseCongruent, isCorrect, reactionTimeMs, angularDisparityDeg, timestamp }`.
- **API and events:** none.
- **UI:** the "crucible" tab with a shape selector, left and right rotation controls, congruent and not-congruent buttons, a result banner ("Correct Judgment!" or "Incorrect.") with latency and angle, and a telemetry banner above the tabs.
- **Repo placement:** `packages/core/src/spatial/spatial-rotation-engine.ts`, `packages/core/src/spatial/content.ts` (shapes), `apps/web/src/components/SpatialCognitionStudio.tsx`, `apps/web/app/spatial/page.tsx`, `apps/web/src/ui/SpatialCognitionHUD.tsx`, tests `packages/core/tests/spatial-rotation-engine.test.ts` and `apps/web/tests/spatial-cognition-integration.test.ts` (exist, contents not read).
- **Dependencies:** none beyond core.
- **Acceptance:**
  - [ ] A 60 degree trial expects 1220 ms (950 + 4.5 * 60).
  - [ ] A forced enantiomer trial is never congruent.
  - [ ] Answering "congruent" on a congruent trial is correct.
  - [ ] The history never holds more than 50 attempts.
  - [ ] `checkCongruenceUnderSO3` finds a match for a shape and a rotated copy of itself.
- **Test plan:** unit tests on the latency formulas and the 24-rotation set; a trial test with a seeded `Math.random`; a component test that answers 51 trials and checks the cap.
- **Sources:** `packages/core/src/spatial/spatial-rotation-engine.ts`, `packages/core/src/spatial/content.ts`, `apps/web/src/components/SpatialCognitionStudio.tsx` (read, verified).
- **Baseline:** [x] engine and studio tab; [ ] no persistence of attempts.
- **Arabic and RTL:** the stimuli are 3D drawings with no text. Tab labels and result text are English in the code read.

### SPR-302 Kinematic chain solver and prediction scoring

- **Parent / sub-features:** SPR-301 (same studio)
- **What it does:** On the "Hegarty Kinematics" tab the user sees a gear train with a driven input and predicts, step by step, which way each part turns. The studio shows the true direction after each guess.
- **Rules and edge cases:**
  1. `solveKinematicChain` walks the chain breadth first from the input node, so each node is solved after the node that drives it. Parts that no input reaches keep their starting values.
  2. Speed follows `parent rpm * parent radius / child radius` for four couplings (external mesh, internal mesh, open belt, crossed belt). A rigid shaft copies speed and direction. Any other coupling copies both. Speeds are rounded to two decimals.
  3. External mesh and crossed belt flip the direction and count one reversal. Internal mesh, open belt and rigid shaft keep it.
  4. `cognitiveLoadScore` is `1.0 + 0.35 * nodes in the sequence + 0.5 * reversals`, rounded to one decimal. The sequence includes the input node.
  5. `evaluatePiecemealKinematicPredictions` compares direction only; a guessed rpm is ignored. A missing guess is an error and adds `step number` to the drift. A wrong guess adds `1.5 * step number`. The drift index is `drift / (2 * steps)` capped at 1.
  6. AS-BUILT: the studio does not call the scoring function. It sets step coherence to `max(0.6, guesses made / steps)`, which counts guesses, not correct guesses, so a wrong guess raises it as much as a right one. With no steps it uses 0.85.
  7. The default chain is the epicyclic scenario: sun gear (radius 20) drives two planet gears (radius 15) by external mesh at 120 rpm clockwise, and the carrier arm is a rigid shaft from a planet gear.
- **Data:** none stored. `KinematicChainState` is held in the studio.
- **API and events:** none.
- **UI:** a gear animation with a simulate toggle, a node telemetry table, a direction guess per node with right or wrong feedback.
- **Repo placement:** `solveKinematicChain` and `evaluatePiecemealKinematicPredictions` in `packages/core/src/spatial/spatial-rotation-engine.ts`, chain data in `packages/core/src/spatial/content.ts`, `apps/web/src/components/SpatialCognitionStudio.tsx`.
- **Dependencies:** SPR-304 (consumes the coherence value).
- **Acceptance:**
  - [ ] A sun gear of radius 20 driving a planet of radius 15 at 120 rpm gives 160 rpm, counter clockwise.
  - [ ] A crossed belt flips direction and adds one reversal.
  - [ ] A missing guess is listed in `errorNodes`.
  - [ ] Guessing every node of the chain wrongly gives coherence 1 in the studio today (AS-BUILT, change this entry when the studio uses the scoring function).
- **Test plan:** unit tests per coupling type and for an unreachable node; drift tests; a studio test that guesses wrong and checks the coherence value.
- **Sources:** `packages/core/src/spatial/spatial-rotation-engine.ts`, `packages/core/src/spatial/content.ts`, `apps/web/src/components/SpatialCognitionStudio.tsx` (read, verified).
- **Baseline:** [x] solver; [~] studio scoring is a guess count.
- **Arabic and RTL:** direction words are clockwise and counter clockwise on the screen, not the reading direction. The gear drawing does not mirror.

### SPR-303 STEM scenarios and the flashcard deck

- **Parent / sub-features:** SPR-301
- **What it does:** The "scenarios" tab offers five spatial problems from different fields, each with a rotatable view and multiple-choice questions. The "flashcards" tab shows five spatial cards: look at the question, pick an option, reveal the explanation, rate.
- **Rules and edge cases:**
  1. The scenarios are `stereochem_cip_chiral_center` (stereochemistry), `mech_epicyclic_planetary_train` (mechanical kinematics), `geology_fault_block_anticline` (structural geology), `neuro_ventricular_cross_section` (neuroanatomy) and `robotics_se3_gimbal_lock` (robotics frames). Each question has `correctOptionIndex`.
  2. The scenario view starts at pitch 20, yaw 45, roll 0. Answers are kept per question in memory.
  3. `generateFSRSSpatialDeck()` returns five cards: `fsrs_sm_01`, `fsrs_sm_02`, `fsrs_cip_01`, `fsrs_kinematic_01`, `fsrs_mri_01`. Each has `initialStabilityDays` and `initialDifficulty` (for example 2.5 and 3.2 for `fsrs_sm_01`).
  4. AS-BUILT: the four rating buttons (Again 1, Hard 2, Good 3, Easy 4) all do the same thing. They add one to the "reviewed" count, hide the answer, clear the choice and move to the next card, wrapping to the first after the last. The rating is not used.
  5. AS-BUILT: no scheduler is called. The stability and difficulty numbers are never used, so the cards are never due.
  6. The counter reads `n / 5 (m reviewed)` and `m` keeps growing across laps.
- **Data:** none stored. Card shape `FSRSSpatialFlashcard` has `id`, `scenarioDomain`, `prompt`, `visualRepresentationType`, `disparityDeg`, `question`, `options`, `correctAnswerIndex`, `explanation`, `initialStabilityDays`, `initialDifficulty`.
- **API and events:** none.
- **UI:** scenario selector, rotation controls, answer buttons with right or wrong colouring, a card panel with a "FSRS Cognitive Explanation" block.
- **Repo placement:** `MULTIDISCIPLINARY_SPATIAL_SCENARIOS` in `packages/core/src/spatial/content.ts`, `generateFSRSSpatialDeck` in `packages/core/src/spatial/spatial-rotation-engine.ts`, `apps/web/src/components/SpatialCognitionStudio.tsx`.
- **Dependencies:** SPR-301; the review engine of area 10 if the cards are ever scheduled.
- **Acceptance:**
  - [ ] The deck has five cards and every `correctAnswerIndex` is a valid option index.
  - [ ] Pressing any rating moves to the next card and wraps at the end.
  - [ ] Choosing an option on a scenario question shows right or wrong at once.
  - [ ] No rating changes any stored card (AS-BUILT).
- **Test plan:** content test for option bounds; a component test for the wrap and the counter; manual script through all five scenarios.
- **Sources:** `packages/core/src/spatial/content.ts`, `packages/core/src/spatial/spatial-rotation-engine.ts` (`generateFSRSSpatialDeck`), `apps/web/src/components/SpatialCognitionStudio.tsx` (read, verified).
- **Baseline:** [x] content and viewer; [ ] scheduling.
- **Arabic and RTL:** the question text is English in the code read. The chemistry card uses Latin R and S labels that stay left to right in a right-to-left page.

### SPR-304 Spatial visualization index and skill tier

- **Parent / sub-features:** SPR-301, SPR-302
- **What it does:** A banner above the tabs shows a single score from 0 to 1 and a named tier, built from the user's attempts in this tab session, with advice lines.
- **Rules and edge cases:**
  1. With no attempts the function returns fixed defaults: velocity 180, accuracy 0.75, tolerance 120, index 0.72, tier `constrained_3d_animator`, and two starter tips.
  2. Velocity is the mean over correct attempts above 15 degrees (default 180 if none). Accuracy is the share of correct attempts, rounded to two decimals.
  3. Tolerance starts at 60 degrees. Attempts are grouped in 30 degree buckets, and the largest bucket with at least 70 percent correct sets it. The source comment says 75 percent but the code uses 0.7.
  4. Index is `(0.25 * min(1, velocity / 300) + 0.30 * accuracy + 0.25 * coherence + 0.20 * min(1, tolerance / 180)) * (1 - bias)`, where velocity and tolerance terms are floored at 0.2 and bias is capped at 0.8. The studio passes bias 0.12 always, and coherence from SPR-302.
  5. Tiers: below 0.52 `piecemeal_2d_rotator`, 0.52 up to 0.72 `constrained_3d_animator`, 0.72 up to 0.88 `holistic_spatial_synthesizer`, 0.88 and above `master_spatial_modeler`.
  6. AS-BUILT: the no-attempt default of 0.72 would fall in the `holistic_spatial_synthesizer` band by rule 5, but the function returns `constrained_3d_animator` with it.
  7. Recommendations fire on accuracy below 0.75, velocity below 150, coherence below 0.75 and bias above 0.25. With none, one praise line is returned. By calculation the fixed bias 0.12 never triggers the bias tip in the studio.
- **Data:** none stored. `SpatialVisualizationMetrics` is recomputed on every render from the in-memory history.
- **API and events:** none.
- **UI:** `SpatialCognitionHUD` banner with the index, tier, velocity, expected and measured latency and the stimulus type.
- **Repo placement:** `calculateSpatialVisualizationMetrics` in `packages/core/src/spatial/spatial-rotation-engine.ts`, `apps/web/src/ui/SpatialCognitionHUD.tsx`, `apps/web/src/components/SpatialCognitionStudio.tsx`.
- **Dependencies:** SPR-301, SPR-302.
- **Acceptance:**
  - [ ] No attempts returns index 0.72 and the starter tips.
  - [ ] An index of 0.51 maps to `piecemeal_2d_rotator` and 0.52 to `constrained_3d_animator`.
  - [ ] Ten correct attempts at 90 degrees raise accuracy to 1 and tolerance to at least 90.
  - [ ] The index is lower for a larger bias with the same attempts.
- **Test plan:** unit tests at each tier boundary and for the empty history; a table test for the recommendation triggers.
- **Sources:** `packages/core/src/spatial/spatial-rotation-engine.ts`, `apps/web/src/components/SpatialCognitionStudio.tsx`, `apps/web/src/ui/SpatialCognitionHUD.tsx` (header read) (verified).
- **Baseline:** [x] function and banner; [~] defaults and bias are fixed constants.
- **Arabic and RTL:** numbers and tier names are shown as Latin text in the code read. No direction-specific behavior in the formula.
