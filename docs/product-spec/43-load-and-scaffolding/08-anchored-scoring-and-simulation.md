# 43-08 Anchored instruction scoring, simulation and deck

**Status:** reachable - `apps/web/src/server/handlers/anchored/route.ts` exists and the import graph reaches it; `packages/core/tests/anchored-engine.test.ts` imports it; not driven in a browser.

Existing coverage: DISC-609, DISC-949 and PLAT-1077 state the engine, route and studio contracts. CLO-108 covers the route's synthetic default answer. This file covers the scoring rules and the two other actions as built.

### CLO-112 AS-BUILT: anchored scoring checks keywords and sequence, not the decision itself

- **Parent / sub-features:** Parent: CLO-108. Related: DISC-609.
- **What it does:** AS-BUILT: `evaluateAnchoredSolution` returns four scores. Information extraction (EIER) and sub-goal alignment (SGAI) compare the learner's data and sequence with the case. Constraint rigor (CPR) is a keyword match on the free-text justification. The decision approval flag only checks that a decision string is not empty. A learner who picks the wrong decision with a long justification can still be approved and reach a high band. The divergence is against the field name `finalDecisionChoice` and the case's own `optimalDecisionSummary`, which the evaluator never reads; no owned entry states it, and it stays open for reconciliation.
- **Rules and edge cases:**
  1. EIER is `round(recall - 20 * distractors)` clamped to 0 to 100. Recall is accurate relevant values (within 0.01) over all relevant data points. An inaccurate relevant value adds nothing and costs nothing. A distractor counts when its id appears at all, whatever the value.
  2. SGAI is `round((sequenceRatio * 0.5 + calculationRatio * 0.5) * 100)`. Unknown sub-goal ids are skipped. A sub-goal whose prerequisites were not yet seen is `dependency_violated` and is never marked seen.
  3. A sub-goal id repeated in `subGoalSequence` is counted again each time (the seen set is not checked before counting), so the ratios can pass 1 and SGAI can pass 100. Nothing clamps SGAI; only IKRS is clamped.
  4. A missing output gives `omitted`. The error test divides by `expectedValue`, so an expected value of 0 yields an infinite or NaN error. Tolerance is the sub-goal's `tolerancePct`, else 5.
  5. CPR is 60 points for constraints plus up to 40 for length. A constraint counts as acknowledged when any word longer than 4 characters from its name appears in the lowercased justification. The length part is 40 at 25 words or more, else proportional. Keyword stuffing satisfies it; meaning is not read.
  6. Approval needs SGAI 70 or more, EIER 60 or more, a justification of at least 30 characters and a non-empty decision.
  7. IKRS is `round(0.35*SGAI + 0.30*EIER + 0.25*CPR + 0.10*(approved ? 100 : 40))`, capped at 100. Bands: 85 or more `macrocontext_master`, 70 `contextual_strategist`, 50 `procedural_solver`, else `inert_knower`.
  8. A case with no relevant data points or no sub-goals divides by zero. The shipped cases have both, so this is only reachable with a new case.
- **Data:** None stored.
- **API and events:** Output of `evaluate_solution` in `POST /api/anchored`.
- **UI:** `AnchoredInstructionStudio` (only its `generate_deck` call was confirmed).
- **Repo placement:** `packages/core/src/anchored/anchored-engine.ts`, test `packages/core/tests/anchored-engine.test.ts`.
- **Dependencies:** CLO-108.
- **Acceptance:**
  - [ ] A submission repeating one correct sub-goal id three times returns SGAI of at most 100.
  - [ ] A wrong `finalDecisionChoice` with an otherwise perfect answer is not approved (fails today).
  - [ ] A justification of constraint keywords with no sentence structure does not reach full CPR (proposed; fails today).
- **Test plan:** Engine tests for the three checks; the second and third pin a decision when changed.
- **Sources:** `packages/core/src/anchored/anchored-engine.ts` (read, lines 173 to 378), `packages/core/src/anchored/content.ts` (read, case ids and constraint ids only).
- **Baseline:** [x] corrected Dec 2: `packages/core/src/anchored/anchored-engine.ts:356` compares the submission with the case's best decision through `decisionAgreesWithCase` (`:190`), so a wrong `finalDecisionChoice` is not approved.
- **Arabic and RTL:** The keyword match splits constraint names on whitespace and lowercases them, and requires the English constraint words to appear in the justification, so an Arabic justification scores 0 on the constraint part.

### CLO-113 AS-BUILT: the sensitivity simulation is real for one case and invented for the other four

- **Parent / sub-features:** Parent: CLO-108. Related: DISC-949.
- **What it does:** AS-BUILT: `simulateAnchoredSensitivity` recomputes outputs and constraint checks only for `case-jasper-flight`, with fuel, speeds, clock times and limits written into the function. For every other case it returns `genericMetric = variedValue * 1.2` and one constraint impact that is always satisfied with margin 10, using the case's first constraint id. A what-if call on the other four cases (`case-submersible-vent`, `case-mars-oxygen`, `case-pandemic-containment`, `case-microgrid-blackstart`) therefore reports a safe result for any input. The divergence is against the function's own doc comment ("propagates through the causal sub-goal network") and against the constraints those cases define in `content.ts`; no owned entry states it.
- **Rules and edge cases:**
  1. Jasper constants: tank 36 gal, reserve 5 gal, departure 16.0 h, 0.5 h on the ground, sunset 18.75 h, default headwind 20, airspeed 100, one-way distance 120, burn 8.0 per hour. Only four parameters are read: headwind, cruising speed, one-way distance, fuel burn. Any other parameter id returns the baseline numbers.
  2. Outbound groundspeed is `max(10, airspeed - headwind)`; inbound is `airspeed + headwind`. A tailwind on the way out is not modeled. A negative or huge headwind is accepted.
  3. Fuel is satisfied at 5.0 gal remaining or more; daylight at a return clock of 18.75 or earlier. Margins are rounded to one and two decimals. The total fuel in the case data (`data-total-fuel`) is not read, so changing it has no effect.
  4. `originalValue` is the case data value of the parameter, or 0 for an unknown id, which gives `originalValue: 0` with no error.
  5. The route's defaults (`data-headwind`, 30) apply on a bare call; the route does not check that the parameter exists in the case.
  6. The route-level input schema `anchoredSensitivityInputSchema` requires `caseId`, `parameterId` and `variedValue`; the web route uses its own looser schema with defaults. Not verified: the first half of this rule was not checked against the core schema.
  7. The web route bounds every field it accepts: `caseId` and `parameterId` 120 characters, `extractedDataValues` and `calculatedSubGoalOutputs` 200 keys, `subGoalSequence` 40 entries of 200 characters, `finalDecisionChoice` 200 and `decisionJustification` 5000. Anything larger is a 400 before the engine runs. `variedValue` is a plain number with no bound, so rule 2's negative or huge headwind still reaches `simulateAnchoredSensitivity`.
- **Data:** None stored.
- **API and events:** `simulate_sensitivity` in `POST /api/anchored`.
- **UI:** No page call to this action was confirmed.
- **Repo placement:** `packages/core/src/anchored/anchored-engine.ts` (`simulateAnchoredSensitivity`), `apps/web/src/server/handlers/anchored/route.ts`.
- **Dependencies:** CLO-108.
- **Acceptance:**
  - [ ] Jasper with headwind 30 reports remaining fuel 36 minus the computed burn and a fuel impact with a numeric margin.
  - [ ] A non-Jasper case does not return an always-satisfied constraint; it returns each constraint's real result or a "not simulated" marker.
  - [ ] An unknown parameter id returns a 400 or a flag, not `originalValue: 0`.
- **Test plan:** Engine tests for the three checks; the second and third need the change first.
- **Sources:** `packages/core/src/anchored/anchored-engine.ts` (read, lines 380 to 470 and 552 to 563), `apps/web/src/server/handlers/anchored/route.ts` (read), `packages/core/src/anchored/content.ts` (read, case and constraint ids).
- **Baseline:** [~] Jasper only, per `anchored-engine.ts`; the other four cases are fallback output.
- **Arabic and RTL:** Warning strings such as "Fuel reserve breached!" are English literals with decimal points.

### CLO-114 Anchored deck: four cards whose stability follows the evaluated score

- **Parent / sub-features:** Parent: CLO-108. Related: DISC-949.
- **What it does:** `generateAnchoredFSRSDeck(case, evaluation)` returns four cards for one case: data extraction, sub-goal decomposition, constraint trade-off and macrocontext synthesis. Starting stability and difficulty follow the evaluation's IKRS: stability is `3.0 + ikrs/100 * 4.5` (3.0 to 7.5 days) and difficulty `7.0 - ikrs/100 * 3.0` (7.0 down to 4.0), each rounded to one decimal.
- **Rules and edge cases:**
  1. Card multipliers: sub-goal card stability times 1.1; constraint card difficulty times 1.1; synthesis card stability times 1.25 and difficulty minus 1.0 with a floor of 2.5.
  2. Card ids are `anchored-card-<caseId>-1` to `-4`, so the same case always gives the same ids. Regenerating after a better attempt reuses them with new FSRS values; whether the caller replaces or duplicates cards is not defined here.
  3. The fourth card back text is fixed and the same for every case; it names CTGV (1990) and Bransford (1990).
  4. Card one lists relevant data as label, value, unit and distractors by label and distractor type (default `irrelevant`). Card three prints the bound as `minSafeValue ?? maxSafeValue`, so a constraint with neither prints "undefined".
  5. The route evaluates a submission first (see CLO-108) and the deck inherits its IKRS, so a deck from an empty POST is calibrated as if the learner solved the case. The deck input schema `anchoredDeckInputSchema` with an optional `ikrsBaseline` is not used by the web route.
  6. The route returns the deck object without a `success` field.
- **Data:** None stored; the deck is returned, not saved to the card tables.
- **API and events:** `generate_deck` in `POST /api/anchored`.
- **UI:** `AnchoredInstructionStudio` calls `generate_deck`.
- **Repo placement:** `packages/core/src/anchored/anchored-engine.ts` (`generateAnchoredFSRSDeck`), `apps/web/src/server/handlers/anchored/route.ts`.
- **Dependencies:** CLO-108, CLO-112.
- **Acceptance:**
  - [ ] IKRS 100 gives stability 7.5 and difficulty 4.0 on card one; IKRS 0 gives 3.0 and 7.0.
  - [ ] The deck has exactly four cards with the documented ids.
  - [ ] The synthesis card difficulty never falls below 2.5.
- **Test plan:** Engine tests for the three checks.
- **Sources:** `packages/core/src/anchored/anchored-engine.ts` (read, lines 475 to 563), `apps/web/src/server/handlers/anchored/route.ts` (read).
- **Baseline:** [x] `generateAnchoredFSRSDeck` in `anchored-engine.ts`; the route wiring differs from the schema.
- **Arabic and RTL:** Card text is English literals with bullet characters; no direction handling.

**Dec 5 acceptance update:** CLO-112: keyword-only justifications no longer earn length credit (reasoning words only), and zero-length cases no longer divide by zero. CLO-113: the engine reports `parameterKnown` and a note for an unknown parameter, and the route answers 400. CLO-114: the constraint card prints "not set" instead of "undefined". All pinned in `load-scaffolding-spec43.test.ts` and `apps/web/tests/load-scaffolding-acceptance.test.ts`.

**Dec 5 Arabic update:** CLO-112 constraint matching now also accepts Arabic keywords (`ARABIC_CONSTRAINT_KEYWORDS` in `anchored-engine.ts`, matched after `normalizeArabic`), so an Arabic justification that names the concepts scores like its English twin.
