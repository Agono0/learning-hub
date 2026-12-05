# 44.9 Epistemic curiosity and the information gap (AS-BUILT)

**Status:** reachable - `apps/web/app/api/curiosity/route.ts` exists and the import graph reaches it; `apps/web/tests/curiosity-route-hardening.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/curiosity/route.ts`, `apps/web/app/api/curiosity/route.ts` and `packages/core/src/curiosity/information-gap-engine.ts`. Numbers marked "measured" come from running the engine in a scratch vitest file that was not kept in the repo. Existing contract entries PLAT-1470, DISC-659, PLAT-1109 and PLAT-1417 cover structure only.

### RSN-181 Tension curve and the memory multiplier

- **Parent / sub-features:** RSN (curiosity). Children: RSN-182, RSN-183.
- **What it does:** converts perceived knowledge into an inverted-U tension score, then into a retention multiplier and a drive status.
- **Rules and edge cases:**
  1. Perceived knowledge is clamped to 0.01 to 0.99. Tension = 4k(1 minus k) x (1 + collative weight), capped at 1 and rounded to 2 decimals. Weights are novelty 0.15, complexity 0.20, ambiguity 0.25, surprise 0.35 and incongruity 0.45.
  2. Measured at k = 0.5, 0.25 and 0.95: novelty 1 / 0.86 / 0.22; incongruity 1 / 1 / 0.28. From k = 0.25 upward, a high weight saturates the cap, so the curve is flat at 1 over a range of k for surprise and incongruity. Provenance: measured in the original authoring run; not independently re-verified in the later audit (the formula itself matches the engine).
  3. Multiplier = 1 + 0.75 x tension x (1 minus clues revealed / (2 x total clues)), clamped to 1.0 to 1.85 and rounded. The maximum reachable value is 1.75, at tension 1 and no clues, so the 1.85 cap named in the handler comment is never hit. Measured: (1, 0, 4) gives 1.75; (1, 4, 4) gives 1.38. Provenance: measured in the original authoring run; not independently re-verified in the later audit.
  4. A clue count above twice the total makes the dampener exceed 1 and the raw value fall below 1, so the clamp returns 1. Measured: 12 clues of 4 gives 1. The metrics action allows any non-negative integer for revealed clues.
  5. With 0 total clues the dampener is 0, so the multiplier is 1.38 at tension 0.5.
  6. Drive status: resolved gives `satiated`; tension of 0.75 or more `peak_tension`; 0.4 or more `aroused`; else `dormant`.
- **Data:** type `CuriosityMetrics`.
- **API and events:** `POST /api/curiosity` with `action: 'metrics'` and `priorKnowledgeLevel` 0 to 1.
- **UI:** the curiosity studio HUD.
- **Repo placement:** `calculateLoewensteinEpistemicTension`, `calculateMemoryFacilitationMultiplier`, `evaluateEpistemicDriveStatus`.
- **Dependencies:** PLAT-1470, DISC-659 (structure only).
- **Acceptance:**
  - [ ] The metrics action rejects a clue count above the mystery's clue total.
  - [ ] The handler comment states the real maximum of 1.75 or the cap is changed.
  - [ ] A test pins tension saturation at k = 0.5 for every weight.
- **Test plan:** the existing engine tests plus a clue overflow case and a saturation table.
- **Sources:** engine, `packages/core/tests/information-gap-engine.test.ts`, handler (read).
- **Baseline:** [x] formulas shipped and tested; overflow input is [ ].
- **Arabic and RTL:** no text input; mystery text is English.

### RSN-182 Resolve action starts from a fresh session

- **Parent / sub-features:** RSN-181. Children: none.
- **What it does:** `action: 'resolve'` builds a new `InformationGapSession` on every request, resolves it with one option and returns the result with metrics.
- **Rules and edge cases:**
  1. The session has no memory between calls. It starts with perceived knowledge 0.25 and no clues revealed, so `resolve` cannot know which clues the learner opened.
  2. An unknown mystery or option id returns 404 (`Unknown curiosity mystery`, `Unknown resolver option`).
  3. An accurate option sets resolved true and perceived knowledge 0.95. Measured on the quantum eraser mystery: tension 0.28, multiplier 1.21, status `satiated`, clue count 0.
  4. A wrong option returns 200 with `isAccurate: false` and leaves the session unresolved. Measured: tension 1, multiplier 1.75, status `peak_tension`. The reply carries the feedback text, and the multiplier rewards the unresolved state, which is the highest value in the range.
  5. The handler comment says the returned multiplier is the post-resolution value, which is true, but because clues are always 0 it is the no-clue multiplier at k = 0.95, not the learner's own.
  6. The engine functions `calculateIncidentalPrimingScore` (45 percent boost, 120 second half-life) and `calculateEpistemicDeprivationGradient` are exported and tested but not reachable from any handler action.
- **Data:** none stored; 4 mysteries in `CALIBRATED_CURIOSITY_MYSTERIES`, each with 3 clues and 2 or 3 resolver options (one accurate).
- **API and events:** `{ ok, result, metrics }`.
- **UI:** the studio composes its own result in the browser and keeps the pre-resolution peak.
- **Repo placement:** handler above; `InformationGapSession.resolveMystery`.
- **Dependencies:** RSN-181.
- **Acceptance:**
  - [ ] The resolve action accepts the revealed clue ids so metrics match the learner.
  - [ ] A wrong option reports a retention multiplier of 1.0, or the field is omitted.
  - [ ] A test covers a wrong option through the handler.
- **Test plan:** handler tests for accurate, wrong and unknown option.
- **Sources:** handler, engine (read).
- **Baseline:** [~] works; the stateless session limits what it reports.
- **Arabic and RTL:** feedback strings are English.

### RSN-183 Clue progress and the one-card export

- **Parent / sub-features:** RSN-181. Children: none.
- **What it does:** `action: 'fsrsCards'` replays the revealed clues into a session, optionally resolves it, and exports one review card with the multiplier as a stability hint.
- **Rules and edge cases:**
  1. Each revealed clue raises perceived knowledge by 0.2 x its narrowing score, capped at 0.9. The clue scores of the quantum mystery are 0.25, 0.55 and 0.9, so the three clues together move 0.25 to 0.59. Measured: all three clues give tension 1, multiplier 1.38, status `peak_tension`, unresolved.
  2. The handler skips unknown clue ids without error. Duplicate ids are safe, because the session stores a set, but the knowledge gain is applied again for each duplicate and can exceed the single-reveal value. Order does not matter for the final sum.
  3. `resolvedOptionId` is checked against the mystery (404 if unknown) and resolved before export. A wrong option leaves the session unresolved.
  4. The export is always exactly one card, with id `fsrs_curiosity_<mysteryId>`, and `recommendedStabilityMultiplier` equal to the current multiplier.
  5. The retention note on the card states a figure of 85 percent as a fixed string, whatever the multiplier.
  6. `setPerceivedKnowledge` limits k to 0.05 to 0.95, but the handler never calls it, so the HTTP routes cannot set a value directly outside `metrics`.
- **Data:** type `FSRSCuriosityCard`; not stored.
- **API and events:** `{ ok, cards, metrics }`.
- **UI:** the studio offers the card after resolution.
- **Repo placement:** `InformationGapSession.revealClue`, `exportFSRSCards`; handler above.
- **Dependencies:** RSN-181, RSN-182.
- **Acceptance:**
  - [ ] Duplicate clue ids do not add knowledge twice.
  - [ ] The retention note is not shown as a result for this learner.
  - [ ] A test checks the three-clue export for each mystery.
- **Test plan:** handler tests with duplicates, unknown ids and a resolved export.
- **Sources:** handler, engine, `information-gap-engine.test.ts` (read).
- **Baseline:** [~] works; duplicate handling is untested.
- **Arabic and RTL:** the card prompts are English.
