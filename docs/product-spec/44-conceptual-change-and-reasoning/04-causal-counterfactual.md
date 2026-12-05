# 44.4 Causal ladder and counterfactuals (AS-BUILT)

**Status:** reachable - `apps/web/app/api/causal/route.ts` exists and the import graph reaches it; `apps/web/tests/causal-route-actions.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/causal/route.ts`, `apps/web/app/api/causal/route.ts` and `packages/core/src/causal/counterfactual-engine.ts`. The numbers marked "measured" were produced by running the engine functions in a scratch vitest file that was not kept in the repo.

### RSN-131 Causal handler actions and default fallbacks

- **Parent / sub-features:** RSN (causal). Children: RSN-132, RSN-133.
- **What it does:** one endpoint runs five actions against a fixed education model that is rebuilt on every call. Each action has defaults that fill in missing input.
- **Rules and edge cases:**
  1. `action` defaults to `evaluate_counterfactual`. The choice is a Zod enum, so an unknown action fails validation through `readJson`.
  2. The model is `createStandardEducationSCM()` with six variables. A caller cannot send a model, so every action runs on that one graph.
  3. `evaluate_counterfactual` with no body uses evidence Aptitude 50, StudyHours 6, SleepRest 50, ExamScore 52, interventions StudyHours 16 and SleepRest 80, target ExamScore. Measured result: factual 52, counterfactual 58.8, lift 6.8.
  4. `check_dsep` defaults to treatment `StudyTechnique`, outcome `ExamScore`, conditioning `['Aptitude']`. Variable names are not checked against the model, so a typo returns an empty path list and "separated".
  5. `grade_diagnostics` with no responses scores 0 and bridges with base mastery 0.75.
  6. The last branch is `bridge_curriculum`, reached by fall-through, with defaults mastery 0.75, score 85 and level `L3_COUNTERFACTUAL`. `interventions` and `evidence` values are plain numbers with no range check; the equations clamp them later.
- **Data:** none stored; the model is in code.
- **API and events:** `GET /api/causal` returns model, problems and a baseline from `simulateIntervention(model, {})`. `POST /api/causal` returns `success` and `action` plus action-specific keys: `interventionalValues` for `simulate_intervention`, `result` for `evaluate_counterfactual`, `dsep` and `backdoor` for `check_dsep`, `assessment` and `bridge` for `grade_diagnostics`, and `bridge` for `bridge_curriculum`.
- **UI:** `apps/web/app/causal` page and its studio.
- **Repo placement:** handler above; re-export `apps/web/app/api/causal/route.ts`.
- **Dependencies:** PLAT-1080, DISC-958 (contracts only; not re-specified here).
- **Acceptance:**
  - [ ] An unknown variable id in `check_dsep` returns 200 with an empty path list and `isSeparated` true (as built; rejecting it would be a new rule).
  - [ ] Each action has a handler test with and without a body.
  - [ ] The response documents which defaults were applied.
- **Test plan:** handler tests per action; `packages/core/tests/counterfactual-engine.test.ts` covers the engine; `apps/web/tests/causal-studio-integration.test.ts` already calls the handler for GET and for `simulate_intervention`, `evaluate_counterfactual` and `check_dsep`, so the missing handler cases are `grade_diagnostics`, `bridge_curriculum`, the empty-body defaults and the unknown-action rejection.
- **Sources:** the three files above (read); `apps/web/tests/causal-studio-integration.test.ts` (read), which imports GET and POST from the handler.
- **Baseline:** [~] works; the web handler test covers GET and three of the five actions only.
- **Arabic and RTL:** variable names and labels are English.

### RSN-132 Abduction, intervention and d-separation rules

- **Parent / sub-features:** RSN-131. Children: none.
- **What it does:** implements Pearl's three steps and a path-based d-separation check on the fixed model.
- **Rules and edge cases:**
  1. Abduction: variables missing from the evidence are computed with their default exogenous term, then each exogenous term is solved as observed value minus the equation's parent part. Evidence values are not clamped first, so evidence outside a variable's range gives a term that a later clamp cannot reproduce.
  2. Action: edges into intervened variables are removed and the intervened value is set directly, even outside its domain (for example StudyHours above 40 is kept as given for that variable but clamped where it feeds equations that clamp).
  3. `causalLift` is counterfactual minus factual, rounded to 2 decimals.
  4. Path search is depth first, over edges in both directions, with a limit of 6 nodes per path. Longer paths are never examined.
  5. A path with 2 nodes is never blocked, so a direct edge keeps X and Y connected. Measured: `StudyTechnique` to `ExamScore` given `Aptitude` is not separated.
  6. Segment type is collider or fork, else chain. A collider blocks unless it or a descendant is in the conditioning set; a non-collider blocks when it is in the set.
  7. Backdoor admissibility reports each conditioning variable that is a descendant of the treatment, and each path whose second node points into the treatment that stays open. Measured: `[Aptitude]` is admissible for `StudyTechnique` to `ExamScore`; an empty set reports the path StudyTechnique, Aptitude, ExamScore as open.
- **Data:** none.
- **API and events:** `evaluate_counterfactual`, `simulate_intervention`, `check_dsep`.
- **UI:** causal studio renders paths with their blocking reasons.
- **Repo placement:** `counterfactual-engine.ts` (`evaluateCounterfactual`, `simulateIntervention`, `mutilateGraph`, `findAllPaths`, `isPathBlocked`, `checkDSeparation`, `evaluateBackdoorAdmissibility`).
- **Dependencies:** RSN-131.
- **Acceptance:**
  - [ ] Evidence outside a variable's domain is rejected or clamped before abduction.
  - [ ] A test fixes the 6-node path limit with a longer chain.
  - [ ] The studio explains why a direct edge cannot be separated.
- **Test plan:** extend the six existing engine tests with an out-of-range evidence case and a direct-edge case.
- **Sources:** `counterfactual-engine.ts`, `packages/core/tests/counterfactual-engine.test.ts` (read).
- **Baseline:** [~] correct for the standard graph and in-range inputs.
- **Arabic and RTL:** narrative strings are English templates.

### RSN-133 Diagnostic grading and the transfer multiplier

- **Parent / sub-features:** RSN-131. Children: none.
- **What it does:** grades three multiple-choice problems and converts the result into a mastery adjustment.
- **Rules and edge cases:**
  1. There is one problem per ladder level (confounding, collider, abduction), so each accuracy field is 0 or 100 and the overall score is 0, 33, 67 or 100.
  2. Level L3 needs problem 3 correct and all three correct. Level L2 needs problem 2 correct and at least two correct. Everything else is L1, including a learner who got only problem 3 right.
  3. A wrong chosen option adds its misconception code, so the same code can appear twice. An unanswered problem or an unknown option id adds nothing and counts as wrong.
  4. Multiplier = 0.85 + causal share x 0.3 x ladder weight (1.0, 1.1 or 1.25), rounded to 2 decimals. Measured: 0 score at L1 gives 0.85; 100 at L3 gives 1.23 (the exact 1.225 rounds up); mastery 0.75 with score 85 at L3 gives 0.88.
  5. Modulated mastery is capped at 1.0, but a score of 0 lowers mastery to 85 percent of its value.
  6. The bridge accepts `causalMasteryScore` and a ladder level independently, so a caller can pair a score of 100 with L3 without any grading.
- **Data:** none stored.
- **API and events:** `grade_diagnostics` returns `assessment` and `bridge`; `bridge_curriculum` returns `bridge`.
- **UI:** diagnostic cards in the causal studio.
- **Repo placement:** `counterfactual-engine.ts` (`getStandardDiagnosticProblems`, `evaluateDiagnosticResponses`, `bridgeCausalToCurriculum`).
- **Dependencies:** RSN-131.
- **Acceptance:**
  - [ ] Repeated misconception codes are de-duplicated.
  - [ ] A caller cannot raise mastery through `bridge_curriculum` without a graded assessment, or the spec says it is allowed.
  - [ ] A test pins the 1.23 rounding case.
- **Test plan:** table test over all eight answer patterns and the multiplier corners.
- **Sources:** engine file and its test (read).
- **Baseline:** [~] works; granularity is coarse with three problems.
- **Arabic and RTL:** problem text and option explanations are English.
