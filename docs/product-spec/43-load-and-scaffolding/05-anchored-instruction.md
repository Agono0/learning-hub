# 43-05 Anchored instruction route

**Status:** reachable - `apps/web/app/anchored/page.tsx` exists and the import graph reaches it; `packages/core/tests/anchored-engine.test.ts` imports it; not driven in a browser.

### CLO-108 AS-BUILT: an empty anchored POST scores as a correct solution

- **Parent / sub-features:** Parent: area 43. Related: DISC-609, DISC-949, PLAT-1077.
- **What it does:** AS-BUILT: `POST /api/anchored` accepts `evaluate_solution` (default), `simulate_sensitivity` and `generate_deck`. When no `submission` and no top-level answer fields are sent, the handler builds the answer itself from the case: the six default extracted values of the Jasper flight case, the sub-goal ids in hierarchy order, each sub-goal's own `expectedValue` as its output, the decision `delay_departure` and a stock justification. That answer is then scored by `evaluateAnchoredSolution`, so an empty body evaluates a model solution and returns a high score. The divergence is between the handler and the purpose of an evaluation route; no owned entry covers it, and it stays open for reconciliation.
- **Rules and edge cases:**
  1. An unknown `caseId` uses the first canonical case. The synthetic submission still carries the unknown id in its `caseId`, while the evaluation runs on the first case.
  2. The synthetic extracted values are the Jasper case's ids. For any other case they do not match its data items, so the result on a non-Jasper case is neither the model answer nor an empty one.
  3. `simulate_sensitivity` defaults `parameterId` to `data-headwind` and `variedValue` to 30, so a bare call simulates a 30 knot headwind on the Jasper case.
  4. Dependency order and tolerance are scored by the engine (default tolerance 5 percent), and each distractor datum extracted costs 20 points.
  5. `generate_deck` returns the deck object directly, without the `{ success, action }` envelope used by the other two actions, so a client that checks `success` reads it as a failure.
  6. A partial payload mixes real and invented fields: sending only `finalDecisionChoice` is graded with the model data for everything else.
- **Data:** None stored. Cases are `CANONICAL_MACROCONTEXT_CASES`.
- **API and events:** `GET` and `POST /api/anchored`. No events.
- **UI:** `app/anchored/page.tsx` renders `AnchoredInstructionStudio`, which calls this route for `generate_deck`.
- **Repo placement:** `apps/web/src/server/handlers/anchored/route.ts`, `packages/core/src/anchored/anchored-engine.ts`, test `packages/core/tests/anchored-engine.test.ts`.
- **Dependencies:** None.
- **Acceptance:**
  - [ ] An empty `evaluate_solution` POST is rejected, or its response says the answer was synthesized.
  - [ ] `generate_deck` returns `success: true` with the deck.
  - [ ] An unknown `caseId` returns a 404 or reports the case actually used.
- **Test plan:** Handler tests; the first and third fail today by design and pin the decision when changed.
- **Sources:** `apps/web/src/server/handlers/anchored/route.ts` (read), `packages/core/src/anchored/anchored-engine.ts` (read, `evaluateAnchoredSolution` head), `apps/web/app/anchored/page.tsx` (read).
- **Baseline:** [x] corrected Dec 2: `apps/web/src/server/handlers/anchored/route.ts:74` rejects an empty `evaluate_solution` with a 400, `:122` returns `{ success: true, action }` for `generate_deck`, and `:50` 404s an unknown `caseId`.
- **Arabic and RTL:** Case text and the stock justification are English literals.

**Dec 5 acceptance update:** CLO-108: empty POST 400, unknown case 404, generate_deck success and the `defaulted` list are pinned in `apps/web/tests/load-scaffolding-acceptance.test.ts`.
