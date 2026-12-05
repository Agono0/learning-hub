# 46.02 Metacognition, calibration and hypercorrection

**Status:** reachable - `apps/web/app/api/cognitive/metacognition/route.ts` exists and the import graph reaches it; `packages/core/tests/hypercorrection-engine.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`, code read at `main`. Template: `../00-entry-template.md`. This file owns the confidence calibration profile built from the review log, the hypercorrection (confident miss) logic and the `/metacognition` studio. Review forecast calibration (Brier of forecasts) is 19.30 and the route contract inventory is PLAT-1546 in 25/227; neither is repeated here.

### MTC-201 Review log to metacognitive trial mapping

- **Parent / sub-features:** root of 46.02. Children: MTC-202 to MTC-205.
- **What it does:** The calibration profile is built from real reviews, not from a separate quiz. `getRevlogTrialRows({limit:1000})` reads the newest 1000 non-undone revlog rows joined to their cards (stability, difficulty), and `toTrialMetacognitiveRecords` converts each into a trial: the self-rated confidence becomes a forecast, the rating becomes correct or not, and a confident miss becomes a hypercorrection candidate.
- **Rules and edge cases:**
  - 1. Undone reviews are excluded through `revlog_undos`, so an undone grade never enters the profile.
  - 2. `confidenceToForecast` maps confidence 1 to 0.9 and confidence 0 to 0.35.
  - 3. `isCorrect` is `rating >= 3`; Again (1) and Hard (2) both count as wrong.
  - 4. `isHypercorrectionCandidate` tests the forecast against 0.7. Stored confidence is binary (`StoredConfidence` 0 or 1), so the forecast is only 0.9 or 0.35 and a candidate is exactly a wrong review rated confident.
  - 5. `epistemicSurpriseScore` is the forecast times 1 for a wrong trial and 0 for a correct one, so it is 0.9 or 0.
  - 6. `responseLatency` defaults to 2500 ms when the row has none.
  - 7. Because confidence is binary, the profile has two confidence levels only; the calibration bins and gamma are coarse, and gamma over a single forecast level is 0.
- **Data:** reads `revlog` (rating, confidence, reviewed_at), `revlog_undos`, `cards` (stability, difficulty). No new table.
- **API and events:** consumed by `GET /api/cognitive/metacognition` (MTC-205).
- **UI:** none directly; the studio at `/metacognition` does not read this data (MTC-206).
- **Repo placement:** `packages/db/src/repos/cognitive-trials.ts` for the query; `packages/core/src/metacognition/correction-crucible.ts` for the mapping.
- **Dependencies:** 10 for review logging and the confidence capture on review.
- **Acceptance:**
  - [ ] A review undone through `revlog_undos` does not appear among the trial rows.
  - [ ] Rating 2 with confidence 1 yields a wrong trial and a hypercorrection candidate.
  - [ ] Rating 3 with confidence 0 yields a correct trial with forecast 0.35.
- **Test plan:** repo test with seeded revlog, undo and card rows; mapping unit tests on confidence 0, 0.5, 1.
- **Sources:** `packages/db/src/repos/cognitive-trials.ts`, `packages/core/src/metacognition/correction-crucible.ts`, `packages/core/tests/metacognition.test.ts`; read.
- **Baseline:** [x] `packages/db/src/repos/cognitive-trials.ts` and `packages/core/src/metacognition/correction-crucible.ts` implement the mapping.
- **Arabic and RTL:** The trial mapping reads revlog rows and card numbers only, never display text.

### MTC-202 Calibration profile: gamma, Brier decomposition and the calibration index

- **Parent / sub-features:** child of MTC-201.
- **What it does:** `evaluateMetacognitiveCalibrationProfile` summarises how well confidence predicts correctness. It computes Goodman-Kruskal gamma over trial pairs, the Murphy decomposition of the Brier score with calibration bins, the overconfidence bias (field `absoluteOverconfidenceBias`, mean forecast minus accuracy, negative when underconfident) and a 0..100 metacognitive calibration index (MCI) that is 40 percent Brier, 35 percent gamma and 25 percent bias.
- **Rules and edge cases:**
  - 1. Gamma is (C-D)/(C+D) over concordant and discordant pairs and is 0 when C+D is 0 or fewer than two trials exist.
  - 2. MCI = round(40*max(0,1-brier) + 35*max(0,(gamma+1)/2) + 25*max(0,1-|bias|)), clamped to 0..100.
  - 3. Status in order: `severe_fluency_illusion` when bias exceeds 0.25, or bias is positive and Brier exceeds 0.35; `mild_overconfidence` when bias exceeds 0.1; `underconfident_impostor` when bias is below -0.15; `uncalibrated_guessing` when gamma is under 0.2 with at least 4 trials; else `expertly_calibrated`.
  - 4. `dominantCognitiveIllusion` is the most frequent per-trial `detectedIllusion`.
  - 5. Because the status checks run in that order, a learner with bias 0.3 and gamma 0.9 is `severe_fluency_illusion` even though discrimination is good.
  - 6. Ties in gamma pairs (equal forecast or equal outcome) are not counted as concordant or discordant.
- **Data:** computed on demand; nothing stored. Output `profile` with gamma, brier, reliability, resolution, bias, mci, status, bins, dominantCognitiveIllusion, recommendations.
- **API and events:** returned as `profile` by `GET /api/cognitive/metacognition`.
- **UI:** not shown by the studio; see MTC-206.
- **Repo placement:** `packages/core/src/metacognition/hypercorrection-engine.ts`.
- **Dependencies:** MTC-201.
- **Acceptance:**
  - [ ] Perfect forecasts give Brier 0 and MCI near 100.
  - [ ] Bias 0.3 yields `severe_fluency_illusion`.
  - [ ] Fewer than 2 trials gives gamma 0.
  - [ ] Bias -0.2 with gamma 0.5 yields `underconfident_impostor`.
- **Test plan:** unit tests per status branch and a gamma test with ties and with fewer than two trials.
- **Sources:** `packages/core/src/metacognition/hypercorrection-engine.ts`, `packages/core/tests/hypercorrection-engine.test.ts`, `packages/core/tests/metacognition-calibration-comprehensive.test.ts`; read.
- **Baseline:** [x] `packages/core/src/metacognition/hypercorrection-engine.ts` implements the profile.
- **Arabic and RTL:** Gamma, the Brier decomposition and the calibration index are numeric; the profile statuses are English labels.

### MTC-203 Empty history and thin history report no evidence

- **Parent / sub-features:** gap for 46.02.
- **What it does:** AS-BUILT: diverges from a sibling in the same module. With no trials the calibration profile returns status `expertly_calibrated` and MCI 100 together with one recommendation to complete calibration trials. The hypercorrection evaluation in the same package returns `no_evidence` for the same empty state, so the two disagree. A new learner is shown the best possible label.
- **Rules and edge cases:**
  - 1. Below `METACOGNITION_MIN_TRIALS` (4) the profile is built by one `noEvidenceProfile` helper: accuracy 0, Brier 0, gamma 0, `metacognitiveCalibrationIndex` 0 and status `no_evidence`, with the real `sampleSize` kept, so the score is never derived from too few trials.
  - 2. The status itself carries the empty state now; the recommendation text is no longer the only signal.
  - 3. `GET /api/cognitive/metacognition` returns `sampleSize` and `profile.status`, so a client can show a not-enough-data state.
  - 4. Four is the minimum because gamma needs pairs to rank and the confidence bins need trials to fill; at four the profile grades normally.
- **Data:** no storage.
- **API and events:** `GET /api/cognitive/metacognition` returns `profile.status` and `sampleSize`.
- **UI:** any future UI must treat `sampleSize` below the minimum as no data.
- **Repo placement:** `packages/core/src/metacognition/hypercorrection-engine.ts`; `apps/web/src/server/handlers/cognitive/metacognition/route.ts`.
- **Dependencies:** MTC-202.
- **Acceptance:**
  - [x] With zero trials the profile status is `no_evidence` and not `expertly_calibrated`.
  - [x] With one to three trials the status is still `no_evidence` and the index is 0, with `sampleSize` reporting how short the history was.
  - [x] `sampleSize` is present in every response, including the below-minimum one.
- **Test plan:** unit test on the empty and on the one-trial input.
- **Sources:** `packages/core/src/metacognition/hypercorrection-engine.ts`, `apps/web/src/server/handlers/cognitive/metacognition/route.ts`; read.
- **Baseline:** [x] built: the empty branch in `hypercorrection-engine.ts` returns `no_evidence` and `sampleSize` 0 (the old `expertly_calibrated` / MCI 100 literal is gone); the panel in MTC-206 shows no score below `MIN_CALIBRATION_SAMPLE`.
- **Baseline:** [x] `packages/core/src/metacognition/hypercorrection-engine.ts`: empty and below-minimum histories report `no_evidence` with their sample size; four trials grade. Still open: the studio does not yet render the not-enough-data state (MTC-206).
- **Arabic and RTL:** The empty-history status 'expertly_calibrated' and its recommendation are English strings; the MCI value is numeric.

### MTC-204 Correction trials, the crucible and the relearning queue

- **Parent / sub-features:** child of MTC-201.
- **What it does:** A hypercorrection effect is the finding that high-confidence errors are corrected more often. `correctionTrialsFromRows` walks rows oldest to newest: a miss arms its card and the next success on that card is the correction. The crucible banks confidence into low (below 0.4), medium, high (0.7 and up) and extreme (0.9 and up), labels the shock (minor surprise, moderate shock, severe shock, total collapse), and predicts correction probability. `prioritizeRelearningQueue` ranks cards to relearn.
- **Rules and edge cases:**
  - 1. Misses never followed by a success stay in `armedMisses` and are not counted as failed corrections.
  - 2. `predictedCorrectionProbability` starts from baselines low 0.45, medium 0.58, high 0.72, extreme 0.82 and blends 0.8 empirical plus 0.2 baseline once a band has at least 3 trials.
  - 3. `evaluateHypercorrection` index is the corrected rate of high plus extreme minus the corrected rate of low; status `no_evidence`, `dormant`, `operating` (0.1 and up), `strongly_operating` (0.25 and up).
  - 4. Queue priority = 100 * correctedFactor * (0.45*errorConfidence + 0.35*(1 - stability/21) + 0.2*(difficulty-1)/9) where correctedFactor is 0.35 once corrected and 1 otherwise.
  - 5. Fragility is `1 - stability/21` clamped to 0..1, so a card with stability of 21 days or more contributes 0 fragility.
  - 6. A card with several misses arms once; the next success closes it, then a later miss arms it again.
- **Data:** computed on demand from revlog rows. Types `CorrectionTrial`, `HypercorrectionReport`.
- **API and events:** `POST /api/cognitive/metacognition` with `trials` returns `report` through `evaluateMetacognitiveProfile`.
- **UI:** none in the studio; the studio runs its own `HypercorrectionSession` on fixed problems.
- **Repo placement:** `packages/core/src/metacognition/correction-crucible.ts`, `packages/core/src/metacognition/hypercorrection-engine.ts`.
- **Dependencies:** MTC-201.
- **Acceptance:**
  - [ ] A miss on card 5 followed by a success arms and then closes one correction trial.
  - [ ] A miss with no later success stays armed and is not counted corrected.
  - [ ] An already corrected card has priority 35 percent of an uncorrected one with the same inputs.
- **Test plan:** unit tests on the band edges 0.4, 0.7, 0.9 and on the blend at 2 and 3 trials per band.
- **Sources:** `packages/core/src/metacognition/correction-crucible.ts`, `packages/core/src/metacognition/hypercorrection-engine.ts`, `packages/core/tests/hypercorrection-engine.test.ts`; read.
- **Baseline:** [x] `packages/core/src/metacognition/correction-crucible.ts` and `packages/core/src/metacognition/hypercorrection-engine.ts` implement the logic.
- **Arabic and RTL:** The correction walk reads grades and timestamps only; crucible prompts are built from the card's text in its own script.

### MTC-205 GET and POST /api/cognitive/metacognition

- **Parent / sub-features:** child of MTC-201.
- **What it does:** One handler serves two shapes. GET builds the profile from the real review log and also returns the confident-miss drill list. POST evaluates a client-supplied list of judgment-of-learning trials and returns a report without touching the database. The same two verbs and a hypercorrection GET exist in `apps/server/src/routes/cognitive.ts`.
- **Rules and edge cases:**
  - 1. GET returns `{ ok, profile, crucibleDrillIds, cruciblePreviews, sampleSize }`.
  - 2. `crucibleDrillIds` holds up to 10 card ids whose most recent miss had confidence 1; `cruciblePreviews` holds id, type and content for them.
  - 3. POST body is `{ trials: judgmentOfLearningSchema[] }` and an invalid trial returns a validation error.
  - 4. POST is read-only and writes nothing, so it is safe to retry.
  - 5. The web route is registered as `cognitive/metacognition` in the handlers registry; the file under `apps/web/app/api/cognitive/metacognition/route.ts` is a shim.
  - 6. The web handler and the server routes are separate implementations of the same contract and can drift.
- **Data:** reads only; see MTC-201.
- **API and events:** `GET /api/cognitive/metacognition` and `POST /api/cognitive/metacognition`; no events.
- **UI:** no web component calls it.
- **Repo placement:** `apps/web/src/server/handlers/cognitive/metacognition/route.ts`, `apps/web/app/api/cognitive/metacognition/route.ts`, `apps/web/src/hub/handlers-registry.ts`, `apps/server/src/routes/cognitive.ts`.
- **Dependencies:** MTC-201 to MTC-204.
- **Acceptance:**
  - [ ] GET on an empty database returns `ok` true and `sampleSize` 0.
  - [ ] POST with a malformed trial returns a validation error and no 500.
  - [ ] `crucibleDrillIds` never exceeds 10.
- **Test plan:** handler tests with seeded revlog; a parity test comparing the web handler and the server route outputs.
- **Sources:** `apps/web/src/server/handlers/cognitive/metacognition/route.ts`, `apps/server/src/routes/cognitive.ts`; read.
- **Baseline:** [x] `apps/web/src/server/handlers/cognitive/metacognition/route.ts`.
- **Arabic and RTL:** The route speaks JSON only; the statuses and recommendations in the report are English strings.

### MTC-206 AS-BUILT: the studio uses fixed problems and never calls the review log route

- **Parent / sub-features:** gap for 46.02.
- **What it does:** AS-BUILT: diverges from the route it should present. `/metacognition` renders `MetacognitionStudio`, a client-only session over `EPISTEMIC_CRUCIBLE_PROBLEMS` with two sliders (prospective judgment of learning default 0.7, retrospective confidence default 0.8), tabs, haptics and sound. It makes no fetch, so the learner's real calibration profile and confident-miss drill list (MTC-205) are never shown.
- **Rules and edge cases:**
  - 1. The sliders are not tied to the learner's own cards; the problems are fixed content.
  - 2. No result of the studio session is saved.
  - 3. `MetacognitionRadar` (164 lines) draws a radar from in-memory values only.
  - 4. The route supplies `crucibleDrillIds`, which would let the studio drill the learner's own confident errors.
  - 5. Until a UI uses the route, a learner can only see calibration through the fixed demo problems.
- **Data:** none today; the studio holds in-memory state.
- **API and events:** proposal: the studio calls `GET /api/cognitive/metacognition` and shows `profile` plus the drill list.
- **UI:** add a real-data tab; keep the demo session as a tutorial.
- **Repo placement:** `apps/web/src/components/MetacognitionStudio.tsx`, `apps/web/app/metacognition/page.tsx`, `apps/web/src/ui/MetacognitionRadar.tsx`.
- **Dependencies:** MTC-203 first, so an empty profile is not shown as perfect.
- **Acceptance:**
  - [ ] The page shows the learner's MCI and status from the route.
  - [ ] With no history the page shows a no-data state, not a perfect score.
  - [ ] Drill cards come from `crucibleDrillIds`.
- **Test plan:** component test with a mocked route response; empty-state test.
- **Sources:** `apps/web/src/components/MetacognitionStudio.tsx`, `apps/web/app/metacognition/page.tsx`; read.
- **Baseline:** [~] `MetacognitionCalibrationPanel` on `/metacognition` reads the route (profile HUD, not-enough-data state below 5 rated reviews, drill cards from `crucibleDrillIds`, EN and AR). The studio's fixed-problem session still saves nothing and the radar still draws in-memory values.
- **Arabic and RTL:** labels are English; the radar has no mirrored layout rule.
