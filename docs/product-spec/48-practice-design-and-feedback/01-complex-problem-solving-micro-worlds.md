# 48-01 Complex problem solving micro-worlds

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Existing coverage: PLAT-entries in `25-platform-specific/211-api-handlers-d.md` (route contract), `133-web-test-studio-api.md` (test contract), `188-web-ui-hud-b.md` and `200-web-components-o.md` (HUD and studio). This file states the as-built simulation and scoring rules they do not.

### CPX-101 AS-BUILT: the micro-world step is stateless and a collapsed state can recover

- **Parent / sub-features:** Parent: area 48. Related: the route entry in `25-platform-specific/211-api-handlers-d.md`.
- **What it does:** AS-BUILT: `POST /api/complex-problem-solving` with `action: "step"` takes the whole `MicroWorldState` from the client, applies one decision cycle with `simulateMicroWorldStep` and returns `{ ok: true, result: { nextState, stepFeedback, collapseWarning? } }`. The server stores nothing. The code comment in the step function mentions "autonomous systemic drift", but no drift is applied: values change only through matured delays and selected policies. The divergence is against the function's own comment; no owned entry states it.
- **Rules and edge cases:**
  1. Order inside a cycle: first every pending delay with `cyclesRemaining` of 1 or less is added to its target variable, and the rest count down by one. Then each selected policy adds `directDelta` to its `primaryTargetId`. Then each side effect of that policy is queued with `delta = directDelta * multiplier`. A side effect queued this cycle starts counting next cycle, so a `delayPeriods` of 1 matures on the next step.
  2. All numbers are rounded to one decimal after each addition.
  3. A variable missing from the client's `variableValues` starts at 0 for a policy or delay, not at the scenario's `initialValue`, but the collapse check does use `initialValue` for a missing variable. A client that sends a partial state gets a different base for the two steps.
  4. Collapse means a critical variable outside `minSafe` to `maxSafe` after the cycle. The check stops at the first breach and sets `systemCollapsed` and `collapseReason`. Non-critical variables never collapse the system.
  5. The incoming `systemCollapsed` flag is ignored. A client can post a collapsed state back and, if the values are now safe, receive `systemCollapsed: false`. Collapse is not terminal on the server; the client must stop the game.
  6. Unknown policy ids are skipped in the simulation but still appended to `executedPolicyIds`, so they count in the scoring in CPX-102. Unknown inspected ids are also stored.
  7. An unknown `scenarioId` silently uses the first scenario (`tanaland_desert_ecosystem`), while `GET ?id=` for an unknown id returns a 404 `Scenario not found`. The two reads disagree.
  8. The state schema requires `currentCycle` of 1 or more and an integer `cyclesRemaining`, but accepts negative or zero remaining cycles, which mature at once.
- **Data:** None stored. State shape is `MicroWorldStateSchema`.
- **API and events:** `POST /api/complex-problem-solving`. No events.
- **UI:** `ComplexProblemSolvingHUD` and the studio hold the state in the browser; this entry does not claim which of them calls the route.
- **Repo placement:** `apps/web/src/server/handlers/complex-problem-solving/route.ts`, `packages/core/src/complex-problem-solving/complex-problem-solving-engine.ts` (`simulateMicroWorldStep`).
- **Dependencies:** CPX-102.
- **Acceptance:**
  - [ ] A policy with a side effect of `delayPeriods` 2 changes the target variable on the second following step and not on the first.
  - [ ] A step whose critical variable leaves its safe range returns `systemCollapsed: true` and a `collapseWarning` naming it.
  - [ ] A step with an unknown scenario id either returns a 404 or reports the scenario it used.
- **Test plan:** Engine tests for the first two checks; the third needs the change first.
- **Sources:** `apps/web/src/server/handlers/complex-problem-solving/route.ts` (read), `packages/core/src/complex-problem-solving/complex-problem-solving-engine.ts` (read, lines 131 to 178 and 358 to 460), `packages/core/src/complex-problem-solving/content.ts` (read, scenario ids only).
- **Baseline:** [x] `simulateMicroWorldStep` in `complex-problem-solving-engine.ts`; no drift and no server state.
- **Arabic and RTL:** Feedback lines such as "Executed <policy>: delta +2" and the collapse text are English literals with Western digits.

### CPX-102 AS-BUILT: the session score can be raised by inspecting variables that are not observable

- **Parent / sub-features:** Parent: CPX-101. Related: `25-platform-specific/200-web-components-o.md`.
- **What it does:** `evaluateCPSSession` scores a finished state with four parts and a composite index, then adds up to three Dörner pathologies. The route action `evaluate` also builds the deck and returns `{ ok, evaluation, deck }` in one call. AS-BUILT: the monitoring and focus parts accept inputs that do not match their names, and one pathology is labelled for the wrong behavior. The divergence is against each function's own description; no owned entry states it.
- **Rules and edge cases:**
  1. Control efficiency (DCE): 0 when the system collapsed; otherwise the share of variables inside their safe range, weighted 2 for a critical variable and 1 for the rest, rounded to a percent.
  2. Side-effect anticipation (SEAI): 50 with no policies. Each executed policy adds 15 when it is sustainable, subtracts 5 when it is not and has delayed side effects, and changes nothing otherwise. The result is clamped to 0 to 100.
  3. Thematic focus (TFS): 70 with fewer than 2 policies. More than 3 categories within 4 or fewer policies gives 45 ("vagabonding"). One category with 3 or more policies gives 55 ("encapsulation"). Everything else is 85.
  4. Feedback monitoring (FMR): 100 when no variable is observable, 20 when nothing was inspected, else unique inspected ids over the count of observable variables, clamped to 20 to 100. The inspected ids are not filtered to observable variables, so inspecting non-observable or unknown ids raises the ratio.
  5. Composite is `0.35*DCE + 0.25*SEAI + 0.20*TFS + 0.20*FMR`, rounded. Tiers: 85 or more `systems_governor`, 65 `strategic_coordinator`, 40 `symptom_firefighter`, else `ballistic_reactive`.
  6. Pathologies: `ballistic_action` when FMR is under 50; `thematic_vagabonding` when TFS is under 60 and at least 3 policies ran; `repair_service_behavior` when SEAI is under 50. The 55 score from a single-category run also triggers the vagabonding text ("scattered interventions across disparate domains"), the opposite of what happened.
  7. `cyclesCompleted` is `currentCycle - 1`, taken from the client. `fsrsCardCount` is the scenario's own card count and ignores the pathology card that the deck can add.
  8. An unknown scenario id uses the first scenario, as in CPX-101.
- **Data:** None stored.
- **API and events:** `action: "evaluate"` in `POST /api/complex-problem-solving`.
- **UI:** The HUD shows the tier and pathologies (call path not confirmed).
- **Repo placement:** `packages/core/src/complex-problem-solving/complex-problem-solving-engine.ts` (`evaluateCPSSession` and the four `calculate*` functions), test `apps/web/tests/complex-problem-solving-studio-integration.test.ts`.
- **Dependencies:** CPX-101.
- **Acceptance:**
  - [ ] A collapsed final state returns control efficiency 0.
  - [ ] Inspecting only ids that are not observable does not give FMR above 20 (fails today).
  - [ ] A run of 3 policies in one category reports encapsulation, not vagabonding (fails today).
- **Test plan:** Engine tests; the second and third pin a decision when changed.
- **Sources:** `packages/core/src/complex-problem-solving/complex-problem-solving-engine.ts` (read, lines 200 to 357 and 460 to 523), `apps/web/src/server/handlers/complex-problem-solving/route.ts` (read).
- **Baseline:** [~] scoring exists in `complex-problem-solving-engine.ts`; FMR and pathology naming diverge.
- **Arabic and RTL:** Tier and pathology texts are English literals.

### CPX-103 Session deck: scenario cards plus one pathology card

- **Parent / sub-features:** Parent: CPX-102.
- **What it does:** `generateCPSFSRSDeck` returns one card per scenario learning item and, when the evaluation lists any pathology, one extra card for the first one. The route `deck` action accepts an optional `evaluation`, and `evaluate` builds the deck from the evaluation it just computed.
- **Rules and edge cases:**
  1. Scenario card ids are `fsrs_cps_<scenarioId>_<n>` from 1, with initial stability 2.5 and the item's own difficulty. The front is prefixed with the scenario title.
  2. The pathology card id is `fsrs_cps_<scenarioId>_pathology_review`, stability 2.0, difficulty 6. Only the first pathology in the list is used; the others get no card.
  3. A `deck` call with no evaluation returns the scenario cards only. A client-supplied evaluation is validated by schema but not checked against the scenario, so a forged pathology list yields a pathology card.
  4. Regenerating gives the same ids, so a caller that stores cards must upsert by id.
  5. Nothing is written to the card tables by this route; it returns plain objects.
  6. The deck length can differ from `evaluation.fsrsCardCount` by one.
- **Data:** None stored.
- **API and events:** `evaluate` and `deck` actions of `POST /api/complex-problem-solving`.
- **UI:** The studio's export (call path not confirmed).
- **Repo placement:** `packages/core/src/complex-problem-solving/complex-problem-solving-engine.ts` (`generateCPSFSRSDeck`), the route file.
- **Dependencies:** CPX-102.
- **Acceptance:**
  - [ ] A `deck` call without an evaluation returns only scenario cards with ids numbered from 1.
  - [ ] An evaluation with two pathologies adds exactly one pathology card.
  - [ ] Two calls with the same input return identical ids.
- **Test plan:** Engine tests for the three checks.
- **Sources:** `packages/core/src/complex-problem-solving/complex-problem-solving-engine.ts` (read, lines 524 to 557), `apps/web/src/server/handlers/complex-problem-solving/route.ts` (read).
- **Baseline:** [x] `generateCPSFSRSDeck` in `complex-problem-solving-engine.ts`.
- **Arabic and RTL:** Card text is English; the back uses asterisk markers for emphasis.

### CPX-104 CLOSED: engine sentences in Arabic (Dec 5)

`simulateMicroWorldStep` and `evaluateCPSSession` take an optional trailing `locale` (`en` default, `ar`). The route reads it from `Accept-Language` through `resolveCPSLocale`. Step feedback, the collapse warning, the four tier descriptions and the four Dörner pathology texts (title, evidence, mitigation) come back in Arabic; numbers, ids, tiers and pathology keys are identical in both languages. Scenario content (policy and variable names, delay descriptions) stays as authored in `content.ts` and is not translated. Digits stay Western; the surface shapes them. Pinned by `packages/core/tests/complex-problem-solving-arabic.test.ts` and the route test in `apps/web/tests/complex-problem-solving-studio-integration.test.ts`. CPX-101 unknown scenario, CPX-102 FMR filter and encapsulation text, and the CPX-103 evaluation check were already on main before this change.
