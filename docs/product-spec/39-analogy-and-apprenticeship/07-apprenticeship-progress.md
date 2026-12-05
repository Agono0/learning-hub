# 39-07 Apprenticeship progress measures

**Status:** reachable - `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` exists and the import graph reaches it; `packages/core/tests/cognitive-apprenticeship-engine.test.ts` imports it; not driven in a browser.

Scope: the numbers the apprenticeship engine computes about a learner and the review cards it exports. All formulas are in `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts`; the same primitives are called by `apps/web/src/server/handlers/apprenticeship/route.ts`. Entry IDs APT-701 to APT-705. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation and spec 21 owns tutoring. These measures describe a learner's walk through fixed expert content. They are not a mastery model of the subject and are not used by scheduling.

### APT-701 Tacit extraction rate and its ceiling

- **Parent / sub-features:** APT. Related: APT-404 (unlock), APT-702, APT-703.
- **What it does:** `calculateTacitExtractionRate(extracted, totalPrinciples, scores)` returns `min(1, ratio * 0.6 + meanArticulation * 0.4)` rounded to two places, where `ratio = min(1, extracted / totalPrinciples)` and `meanArticulation` is the mean of the recorded option scores (0 with no answers). It returns 0 when the suite has no principles.
- **Rules and edge cases:**
  - 1. The rate has a ceiling below 1 in practice. Only some principles can be unlocked by an answer (Raft 2 of 4, zk-SNARKs 1 of 3, GNC 1 of 2), so with every option correct the best rate is 0.70 for Raft (2/4 * 0.6 + 0.4), 0.60 for zk-SNARKs (1/3 * 0.6 + 0.4) and 0.70 for GNC (1/2 * 0.6 + 0.4).
  - 2. The mean counts wrong answers too. One right and one wrong answer in Raft gives mean 0.55 and, with one principle unlocked, a rate of 1/4 * 0.6 + 0.55 * 0.4 = 0.37.
  - 3. A learner with no answers has rate 0 even after viewing every trace; trace viewing earns nothing here.
  - 4. The percentage shown to the learner is a rounded two-decimal number, so values near each other (0.70 and 0.72) look equal in a bar.
  - 5. The weights 0.6 and 0.4 are the engine's own design values with no calibration data in the repo.
- **Data:** Computed on demand; not stored.
- **API and events:** Returned as `tacitExtractionRate` in the `metrics` action.
- **UI:** Metrics panel in the studio.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`calculateTacitExtractionRate`); tests `packages/core/tests/cognitive-apprenticeship-engine.test.ts`.
- **Dependencies:** APT-404.
- **Acceptance:**
  - [x] The rate is computed from unlocked principles and the articulation mean (existing test).
  - [ ] Every principle in a suite can be unlocked, so a full run can reach 1.0.
  - [ ] The UI explains that the rate is a score of this walkthrough, not of the learner's knowledge.
- **Test plan:** table test over the three suites with all-correct answers asserting the maximum; edge tests for zero principles and zero answers.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read); `packages/core/src/apprenticeship/content.ts` (read, option scores and `principleId`); `packages/core/tests/cognitive-apprenticeship-engine.test.ts` (read).
- **Baseline:** [x] formula implemented; reachable ceiling of 1.0 is [ ].
- **Arabic and RTL:** percent and decimals follow the locale numeral setting; no direction-specific logic.

### APT-702 Fading index

- **Parent / sub-features:** APT-403. Related: APT-703.
- **What it does:** `calculateFadingIndex(stage, completed, total)` is `min(1, stageWeight * 0.6 + min(1, completed/total) * 0.4)`, rounded to two places, with weights in `STAGE_AUTONOMY_WEIGHTS`: modeling 0.10, coaching 0.25, scaffolding 0.45, articulation 0.65, reflection 0.85, exploration 1.0. It is meant to show how far the scaffolds have faded and the learner works alone.
- **Rules and edge cases:**
  - 1. The stage is chosen by the learner. Selecting "exploration" with no answers gives fading 0.60 at once.
  - 2. `completed` is the count of recorded scores, not of correct answers or of different prompts, so repeat clicks raise it (APT-704).
  - 3. With zero prompts in a suite the completion part is 0, not 1.
  - 4. The exploration readiness gate needs fading 0.7 or more, which stage "articulation" with all prompts answered already reaches (0.79).
  - 5. The weights mirror the order of the Collins, Brown and Newman stages. The numbers are the app's own settings.
- **Data:** None stored.
- **API and events:** `fadingIndex` in the metrics response and in each articulation result.
- **UI:** Fading meter in the studio.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`calculateFadingIndex`, `STAGE_AUTONOMY_WEIGHTS`); `CognitiveApprenticeshipHUD` in `@/ui` (imported by the studio, not opened).
- **Dependencies:** APT-403.
- **Acceptance:**
  - [x] The index rises with the stage weight (existing test across stages).
  - [ ] The stage used in the formula is the highest stage whose gate is met, not a free selection.
  - [ ] Only distinct prompts count toward completion.
- **Test plan:** parametrised test over six stages and completion ratios 0, 0.5 and 1; test that stage selection without gates does not raise the index.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read); `packages/core/tests/cognitive-apprenticeship-engine.test.ts` (read).
- **Baseline:** [x] implemented; gate-derived stage and distinct-prompt counting are [ ].
- **Arabic and RTL:** a progress meter needs to fill from the right in right-to-left locales; no direction-specific logic in the formula.

### APT-703 Participation level

- **Parent / sub-features:** APT-701, APT-702.
- **What it does:** `determineParticipationLevel(fading, rate)` takes `composite = fading * 0.5 + rate * 0.5` and returns `master_modeler` at 0.85 or more, `autonomous_practitioner` at 0.65, `guided_contributor` at 0.38 and `peripheral_observer` below. The names follow Lave and Wenger's idea of moving from the edge of a practice toward its centre.
- **Rules and edge cases:**
  - 1. For zk-SNARKs the best composite through articulation is 1.0 * 0.5 + 0.60 * 0.5 = 0.80, so master is out of reach there; for Raft and GNC it is 1.0 * 0.5 + 0.70 * 0.5 = 0.85, exactly on the boundary, so the result depends on floating-point rounding of 0.85 (not run).
  - 2. Because stage is a free selection (APT-702), a learner who picks "exploration" and answers every prompt correctly is "master modeler" with no reflection done.
  - 3. A learner with correct answers but stage "modeling" is capped below `autonomous_practitioner` (fading 0.06 + 0.4 = 0.46 at best).
  - 4. The level is a label for a bar, not a permission; nothing unlocks from it.
  - 5. The label wording "master" can read as a certificate; the copy must say it is a walkthrough status.
- **Data:** None stored.
- **API and events:** `participationLevel` in the metrics response and the articulation result.
- **UI:** Level badge in the studio and in `CognitiveApprenticeshipHUD`.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`determineParticipationLevel`); tests in `cognitive-apprenticeship-engine.test.ts`.
- **Dependencies:** APT-701, APT-702.
- **Acceptance:**
  - [x] The four thresholds are implemented as listed (existing LPP test).
  - [ ] The master level needs the exploration gate (APT-403), not only a high composite.
  - [ ] Boundary values 0.38, 0.65 and 0.85 are tested with exact inputs.
- **Test plan:** boundary table test with composites built from chosen inputs; test that a stage-only change cannot reach master.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read); `packages/core/tests/cognitive-apprenticeship-engine.test.ts` (read, LPP test).
- **Baseline:** [x] thresholds implemented; gate requirement is [ ].
- **Arabic and RTL:** level names need translation; badge icons that imply direction (arrows) must mirror.

### APT-704 Repeated answers inflate engine session progress

- **Parent / sub-features:** APT-404, APT-702.
- **What it does:** In `CognitiveApprenticeshipSession`, `submitArticulation` pushes a score on every call. There is no record of which prompt was answered, so the session counts attempts, not prompts. The studio avoids this by keeping one answer per prompt in a record and sending the scores derived from it. A host that drives the engine session directly does not get that protection.
- **Rules and edge cases:**
  - 1. In a Raft session (2 prompts), answering the first prompt correctly twice makes `articulationScores.length` 2, so the articulation gate turns on and the completion ratio is 1.0 with the second prompt untouched.
  - 2. The mean uses all pushes, so a learner can retry a wrong answer and keep both scores in the mean, lowering it unfairly, or answer the easy prompt many times to raise it.
  - 3. Unlocking is guarded (a principle unlocks once), but scores are not.
  - 4. The handler `metrics` action trusts the score array it receives, so the same inflation is reachable by request (APT-602).
- **Data:** `articulationScores: number[]` private to the session.
- **API and events:** Result fields `score`, `isAccurate`, `fadingIndex` per call.
- **UI:** Studio keeps one answer per prompt, so the UI path is safe.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`submitArticulation`, `getMetrics`).
- **Dependencies:** APT-404, APT-702.
- **Acceptance:**
  - [ ] The session stores the latest score per prompt id.
  - [ ] Answering one prompt twice leaves the attempted-prompt count at 1.
  - [ ] The handler takes answers as `{ promptId, optionId }` pairs, not raw scores.
- **Test plan:** engine test answering one prompt three times; handler test with the pair format.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read); `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (read, `articulationAnswers` record).
- **Baseline:** [ ] not guarded in `cognitive-apprenticeship-engine.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### APT-705 Tacit heuristic review cards

- **Parent / sub-features:** APT-701. Related: APT-601.
- **What it does:** `exportFSRSCards()` returns one `FSRSTacitHeuristicCard` per principle in the suite, extracted or not. Each has id `fsrs_<suiteId>_<principleId>`, a prompt that asks how an expert models the principle with its core maxim, the expert's tacit heuristic quote from the matching trace, the principle description, the common novice trap, a fixed pedagogical note, the current stage, and `recommendedStabilityMultiplier`: 1.4 if the principle was extracted, 0.85 if not. The hub `deck` action builds the same cards by replaying the learner's extracted principles into a fresh session.
- **Rules and edge cases:**
  - 1. Locked principles still get cards, with the lower multiplier, so a learner can study maxims they have not unlocked.
  - 2. The matching trace is found through the prompt whose option unlocks the principle. For a principle with no unlocking option the card quotes the first trace, which may be unrelated.
  - 3. If no trace exists the quote is a generic line about boundary conditions.
  - 4. The replay in the handler uses the first option with `tacitAlignmentScore >= 0.8` for each id; unknown principle ids are ignored.
  - 5. Cards are objects; nothing creates a real card or a schedule entry, and the multiplier is advice to a scheduler that does not read it here.
- **Data:** `FSRSTacitHeuristicCard` (id, suiteId, principleId, stage, prompt, expertThinkAloudQuote, underlyingTacitHeuristic, commonNoviceTrap, collinsPedagogicalNote, recommendedStabilityMultiplier). Not stored.
- **API and events:** `POST /api/apprenticeship` with `action: 'deck'` returns `{ ok, cards }`.
- **UI:** Deck tab in the studio.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`exportFSRSCards`); handler `buildDeckCards` in `apprenticeship/route.ts`.
- **Dependencies:** APT-404; card model of spec 10 for insertion.
- **Acceptance:**
  - [x] Cards exist for each principle and use multipliers 1.4 and 0.85.
  - [ ] A principle with no unlocking option quotes its own trace, not the first.
  - [ ] An add-to-deck action creates real cards and reads the multiplier.
- **Test plan:** engine test counting cards against principles; handler test replaying one extracted id; test for the no-option principle quote.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read); `apps/web/src/server/handlers/apprenticeship/route.ts` (read, `buildDeckCards`).
- **Baseline:** [~] card objects and endpoint exist; insertion into decks is [ ].
- **Arabic and RTL:** card text is English; formulas stay left to right in any layout.
