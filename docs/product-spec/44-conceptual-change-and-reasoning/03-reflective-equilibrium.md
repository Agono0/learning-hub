# 44.3 Reflective equilibrium and calibration (AS-BUILT)

**Status:** reachable - `apps/web/src/components/ReflectiveEquilibriumStudio.tsx` exists and the import graph reaches it; `packages/core/tests/reflective-equilibrium-engine.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. AS-BUILT: there is no `apps/web/src/server/handlers/equilibrium` handler and no `apps/web/app/api/equilibrium` route. The web studio `apps/web/src/components/ReflectiveEquilibriumStudio.tsx` calls the engine in the browser. The only HTTP, MCP and CLI entry points are `apps/server/src/routes/cognitive.ts` (`POST /cognitive/equilibrium`), `apps/mcp/src/tools/cognitive.ts` (`reflective_equilibrium`) and `apps/cli/src/commands/cognitive.ts` (`equilibriumCommand`). Rules below come from `packages/core/src/equilibrium/reflective-equilibrium-engine.ts`.

### RSN-121 Brier calibration metrics and grades

- **Parent / sub-features:** RSN (equilibrium). Children: none.
- **What it does:** turns a list of confidence statements and their true outcomes into a Brier score, an overconfidence gap, five confidence buckets and a grade.
- **Rules and edge cases:**
  1. Confidence is limited to 0.5 to 1.0 by `calibratedProbabilityPredictionSchema`. The score is the mean of (confidence minus outcome) squared, rounded to 3 decimals; the index is 1 minus that.
  2. Because confidence is never below 0.5, a prediction counts as correct exactly when `actualOutcome` is true. Accuracy is therefore the share of true outcomes, not the share of right calls. The `< 0.5` branch in the hit test cannot run for schema-valid input.
  3. An empty list returns a fixed neutral result: Brier 0.25, index 0.75, confidence 0.5, accuracy 0.5, grade Well-Calibrated and no buckets.
  4. Grade: Superforecaster when Brier is below 0.12 and the gap is 0.05 or less; Severe Dunning-Kruger when the gap is above 0.25; Moderate Overconfidence above 0.12; otherwise Well-Calibrated. A gap measured on rounded two-decimal values can differ from one on raw values.
  5. Buckets are 50-59, 60-69, 70-79, 80-89 and 90-100. All five are always returned; an empty bucket reports 0 for mean and observed frequency, which looks like a 0% hit rate.
  6. Brier index and gap use different rounding (3 and 2 decimals).
- **Data:** none stored. Type `BrierCalibrationMetrics`.
- **API and events:** returned inside `evaluation.brierMetrics`.
- **UI:** `ReflectiveEquilibriumHUD` shows the grade and index.
- **Repo placement:** `reflective-equilibrium-engine.ts` (`calculateBrierCalibration`), test `packages/core/tests/reflective-equilibrium-engine.test.ts`.
- **Dependencies:** DISC-696 and PLAT-1110 (structure only).
- **Acceptance:**
  - [ ] An empty bucket is shown as "no data", not 0%.
  - [ ] A test pins the 0.12 and 0.25 boundaries.
  - [ ] A test shows accuracy equals the true-outcome share.
- **Test plan:** unit tests on four fixtures, one per grade, plus empty input.
- **Sources:** `reflective-equilibrium-engine.ts`, `reflective-equilibrium-engine.test.ts` (read).
- **Baseline:** [x] shipped and tested; the bucket display is [~].
- **Arabic and RTL:** band labels are fixed English strings with a percent sign.

### RSN-122 Coherence index, composite score and the unused adjustments

- **Parent / sub-features:** RSN-121. Children: none.
- **What it does:** scores how fully a learner has resolved the dissonant triads of a suite and blends that with calibration.
- **Rules and edge cases:**
  1. Coherence starts at 60. Each resolved triad adds the `resultingCoherenceGain` of the chosen strategy; each unresolved triad subtracts 20. The result is clamped to 0 to 100.
  2. Unresolved count is triad count minus the number of triads actually resolved. A strategy stored under an id the suite does not contain is skipped, listed in `skippedTriadIds`, and cannot resolve a triad or push the count below zero; `resolvedTriadCount` reports the real number.
  3. A chosen strategy that the triad does not offer adds nothing and leaves that triad unresolved.
  4. Composite = round(coherence x 0.6 + Brier index x 100 x 0.4), clamped to 0 to 100.
  5. Equilibrium is achieved only when the unresolved count is exactly 0 and coherence is 80 or more. The third feedback branch ("Partial Coherence ...") is reached when the count is 0 but coherence is under 80; it says only that edge friction between competing principles keeps coherence below the threshold, because nothing in the session moves the score except triad resolutions and calibration.
  6. Session state carries no confidence-adjustment input. Unknown keys are rejected rather than dropped: the shared core schema, the inline schema of `POST /cognitive/equilibrium` and the MCP tool's `sessionState` are all strict, so a payload with an undeclared key answers 400 with the key named in the detail.
- **Data:** `EquilibriumSessionState` (suiteId, resolvedTriadStrategies, recordedPredictions).
- **API and events:** `POST /cognitive/equilibrium` body `{ sessionState, exportCards }` in the API server; MCP tool `reflective_equilibrium` takes `suiteKey` plus `sessionState`.
- **UI:** `ReflectiveEquilibriumStudio.tsx` merges local state and evaluates in the browser.
- **Repo placement:** engine function `evaluateReflectiveEquilibrium`; callers listed above.
- **Dependencies:** RSN-121.
- **Acceptance:**
  - [x] Unknown triad ids in `resolvedTriadStrategies` are rejected or ignored in the count.
  - [x] Adjustments change the coherence score, or the field and the feedback branch are removed.
  - [x] An undeclared key in a session payload answers 400 and the error names the key, on the core schema, the headless route and the MCP tool.
  - [ ] A test covers count 0 with coherence below 80.
- **Test plan:** unit tests with an unknown triad key, an unoffered strategy and low-gain resolutions.
- **Sources:** engine file, `reflective-equilibrium-engine.test.ts`, `apps/web/src/components/ReflectiveEquilibriumStudio.tsx` (read).
- **Baseline:** [~] works for well-formed state only.
- **Arabic and RTL:** feedback strings are English.

### RSN-123 Entry points disagree on suite lookup, and FSRS card export

- **Parent / sub-features:** RSN-122. Children: none.
- **What it does:** the same evaluation is exposed three ways that pick the suite differently, and an optional export turns each triad into a review card.
- **Rules and edge cases:**
  1. The API route lists suites when `sessionState` is absent, and otherwise looks up the suite by `sessionState.suiteId`. An unknown id returns 404 with `Unknown suite`. It reads no `suiteKey`.
  2. The MCP tool lists suites unless both `suiteKey` and `sessionState` are given, and looks up the suite by `suiteKey`. A `suiteKey` that differs from `sessionState.suiteId` evaluates the key's suite. An unknown key returns `ok: false` with an error in a 200 reply.
  3. The MCP tool limits `recordedPredictions` to 100 and `suiteKey` to three names. The API route sets no limit.
  4. The CLI replaces the prediction bank with `--predict` JSON only when it parses and is a non-empty array; bad JSON prints a warning and falls back to the bank.
  5. Card export makes one card per triad, using `availableResolutions[0]` as the "best" resolution whatever its gain. A triad with no resolutions throws. `replace('_', ' ')` changes only the first underscore of the strategy name.
  6. Stability multiplier = 1 + 0.3 x Brier index minus 0.2 x max(0, gap), rounded to 2 decimals. Card ids are `wre_<suiteId>_<triadId>`.
- **Data:** cards are returned, not stored.
- **API and events:** `POST /cognitive/equilibrium`, MCP `reflective_equilibrium`, CLI `learning-hub equilibrium evaluate --suite <key>`.
- **UI:** the studio exports cards from the same engine call.
- **Repo placement:** `apps/server/src/routes/cognitive.ts`, `apps/mcp/src/tools/cognitive.ts`, `apps/cli/src/commands/cognitive.ts`, engine `exportEquilibriumToFSRSCards`.
- **Dependencies:** RSN-122.
- **Acceptance:**
  - [ ] The three entry points accept the same suite selector and report unknown suites the same way.
  - [ ] A triad without resolutions returns a clear error.
  - [ ] The best resolution is the one with the highest coherence gain, or the order is documented.
- **Test plan:** contract tests per entry point with a mismatched key and id; engine test with an empty resolution list.
- **Sources:** `packages/core/src/equilibrium/reflective-equilibrium-engine.ts`, the Node route `apps/server/src/routes/cognitive.ts` (the 404 `Unknown suite` check), the MCP tool `apps/mcp/src/tools/cognitive.ts` and the CLI `apps/cli/src/commands/cognitive.ts` (read).
- **Baseline:** [~] shipped; inconsistent selector and error shape.
- **Arabic and RTL:** card prompts are English markdown.
