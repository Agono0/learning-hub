# 44.5 Dual-process diagnosis and reflective mind index (AS-BUILT)

**Status:** reachable - `apps/web/app/api/dual-process/route.ts` exists and the import graph reaches it; `apps/web/tests/dual-process-route.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/dual-process/route.ts`, its re-export `apps/web/app/api/dual-process/route.ts` and `packages/core/src/dualprocess/cognitive-forcing-engine.ts`. Numbers marked "measured" come from running the engine in a scratch vitest file that was not kept in the repo.

### RSN-141 Session evaluation derives hidden inputs from raw state

- **Parent / sub-features:** RSN (dual-process). Children: RSN-142, RSN-143.
- **What it does:** `POST /api/dual-process` with `action: 'evaluate'` takes the studio's raw session and computes the metrics itself, so the caller never sends a score.
- **Rules and edge cases:**
  1. The body is a Zod discriminated union on `action` with six variants: evaluate, decoupling, vulnerability, reflectiveIndex, tier and deck. Confidence values must be 0 to 1; counts are non-negative integers.
  2. An unknown `scenarioId` returns 404 `Unknown diagnostic scenario`, never a fallback scenario.
  3. Hypotheses considered is a studio heuristic: 3 when two or more forcing steps are completed, otherwise 1. It is not read from the request.
  4. Forcing and anomaly progress is the array length of `completedForcingStepIds` and `discoveredAnomalies`. Ids are not checked against the scenario and duplicates count, so a client can send the same id five times and reach full coverage.
  5. Diagnostic accuracy is true only when `system2ChoiceId` is non-empty and equals the scenario's target hypothesis. Reflective override needs both choices set, different from each other, and accuracy true; a correct System 1 choice that stays correct is not an override.
  6. An empty `system1ChoiceId` or `system2ChoiceId` is allowed and means "not chosen yet", so a partial session evaluates without error.
- **Data:** none stored; the response echoes the metrics object.
- **API and events:** `POST /api/dual-process` returns `{ ok, metrics, tier }`. `GET` returns `{ ok, scenarios, biasCatalog }`.
- **UI:** `apps/web/app/dual-process` page and the `DualProcessStudio` HUD, which mirrors the same calculation in the browser.
- **Repo placement:** handler above; scoring in `cognitive-forcing-engine.ts`.
- **Dependencies:** PLAT-1477, DISC-839 (contracts only; not re-specified here).
- **Acceptance:**
  - [ ] Step and anomaly ids are de-duplicated and checked against the scenario before counting.
  - [ ] A test shows five copies of one anomaly id count once.
  - [ ] A correct System 1 choice that stays unchanged is reported as no override.
- **Test plan:** handler tests with duplicate ids, unknown scenario and empty choices. `apps/web/tests/dual-process-integration.test.ts` renders the UI only.
- **Sources:** the handler, engine, `packages/core/tests/cognitive-forcing-engine.test.ts`, `apps/web/tests/dual-process-integration.test.ts` (read).
- **Baseline:** [~] works; id handling is trusting.
- **Arabic and RTL:** scenario text is English.

### RSN-142 Scoring formulas and tier thresholds

- **Parent / sub-features:** RSN-141. Children: none.
- **What it does:** three bounded scores and a four-tier label.
- **Rules and edge cases:**
  1. Decoupling = 0.35 x min(1, hypotheses / 3) + 0.35 x min(1, anomalies / 3) + 0.3 x forcing coverage, clamped to 0 to 1 and rounded to 3 decimals. Forcing coverage is not capped before the sum, so surplus steps can offset missing anomalies. Measured: 1 hypothesis with nothing else gives 0.117; oversized counts give 1.
  2. The anomaly factor divides by a fixed 3, not by the scenario's anomaly total (4 in each shipped scenario).
  3. Vulnerability = 1 + snap penalty minus (0.55 x forcing coverage + 0.4 x anomaly coverage), clamped to 0.05 to 1. The penalty is 0.35 under 3000 ms and 0.05 otherwise, so the 3000 ms boundary itself counts as slow. Measured: 100 ms with nothing done gives 1; 5000 ms with everything done gives 0.1.
  4. The vulnerability floor of 0.05 is unreachable by the formula alone: the best case is 0.1.
  5. Reflective index = 0.3 x decoupling + 0.3 x (1 minus vulnerability) + 0.2 x override (1 or 0.2) + 0.2 x accuracy (1 or 0.3). Measured: worst case 0.1, best case 0.985. 1.0 is never reached.
  6. Tier: at least 0.85 master_diagnostician, 0.65 reflective_calibrator, 0.4 algorithmic_novice, else heuristic_impulsive. A total of 0 forcing steps gives coverage 0, not an error.
- **Data:** type `DualProcessSessionMetrics`.
- **API and events:** actions `decoupling`, `vulnerability`, `reflectiveIndex` and `tier` expose each function.
- **UI:** the tier badge in the HUD.
- **Repo placement:** `cognitive-forcing-engine.ts`.
- **Dependencies:** RSN-141.
- **Acceptance:**
  - [ ] A test pins the 3000 ms boundary.
  - [ ] The best-case index 0.985 is documented, or the maximum is made 1.0.
  - [ ] The anomaly divisor uses the scenario total, or the spec states 3 is intended.
- **Test plan:** table tests at each tier boundary 0.4, 0.65, 0.85.
- **Sources:** engine file, `cognitive-forcing-engine.test.ts` (read).
- **Baseline:** [x] formulas shipped and tested; boundary cases are [ ].
- **Arabic and RTL:** tier labels are code identifiers.

### RSN-143 Debiasing deck size and card shape

- **Parent / sub-features:** RSN-141. Children: none.
- **What it does:** `action: 'deck'` returns FSRS review cards for one scenario.
- **Rules and edge cases:**
  1. One card per forcing step, then one card per subtle anomaly. Each shipped scenario has 4 steps and 4 anomalies, so 8 cards. Measured for all four scenarios: emergency medicine chest pain, distributed systems consensus partition, macro finance liquidity freeze and GPU kernel synchronization stall.
  2. Step cards are named `<scenarioId>_debiasing_cff_<n>` and anomaly cards `<scenarioId>_anomaly_card_<n>`, numbered from 1 in array order.
  3. Every anomaly card is tagged `confirmation_bias` and `disconfirmation_crucible`, whatever bias the anomaly relates to.
  4. A step whose `targetBiasMitigated` is missing from the catalog throws at `bias.label`, which the handler turns into a server error, not a 4xx.
  5. Cards carry no due date, stability or difficulty; the FSRS fields are added by whoever imports them.
  6. Output is deterministic and has no model call.
- **Data:** type `FSRSDebiasingCard`; not stored.
- **API and events:** `POST /api/dual-process` `{ action: 'deck', scenarioId }` returns `{ ok, cards }`.
- **UI:** the studio offers the deck after a session.
- **Repo placement:** `generateFSRSDebiasingDeck` in the engine.
- **Dependencies:** RSN-141.
- **Acceptance:**
  - [ ] Each scenario returns steps plus anomalies cards, with unique ids.
  - [ ] A catalog gap fails a content test, not a request.
  - [ ] Anomaly cards use the bias that the anomaly relates to, or the spec states the single tag.
- **Test plan:** engine test over all scenarios; handler test for 404.
- **Sources:** engine file, `content.ts`, test file (read).
- **Baseline:** [~] works for shipped content.
- **Arabic and RTL:** card text is English.
