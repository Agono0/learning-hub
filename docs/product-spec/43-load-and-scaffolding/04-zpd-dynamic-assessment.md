# 43-04 Dynamic assessment (ZPD) route

**Status:** reachable - `apps/web/app/zpd/page.tsx` exists and the import graph reaches it; `packages/core/tests/zpd-engine.test.ts` imports it; not driven in a browser.

### CLO-107 ZPD route defaults and learning-potential metrics as built

- **Parent / sub-features:** Parent: area 43. Related: DISC-748 (engine tests), PLAT-1517 and PLAT-1233 (route and studio contracts).
- **What it does:** `POST /api/zpd` runs one of four actions: `calculate_metrics` (default), `evaluate_problem`, `request_prompt` and `generate_deck`. Metrics come from `calculateZpdMetrics`: actual level (ADL), potential level (PDL), learning potential score (LPS), prompt efficiency, transfer autonomy, a cognitive modifiability index (CMI), a scaffolding decay rate, a learner typology and a frustration horizon. `generate_deck` returns the metrics and an FSRS deck. `GET` lists the scenarios. The studio on `/zpd` imports the core module and makes no API call, so no assessment is stored.
- **Rules and edge cases:**
  1. Scores are clamped to 0 to 100. PDL is `max(ADL, post)`, so a post-test below the pre-test never gives a negative gain.
  2. LPS is `(PDL - ADL) / (100 - ADL)`, and 1.0 when ADL is 100 or more. Prompt efficiency is `1 - n/5` with `n` clamped to 0 to 5.
  3. Transfer autonomy is the mean of the transfer scores divided by 100, and 0.5 when there are none. CMI is `((PDL - ADL) / (n(n+1)/2 + 1)) * (0.5 + 0.5 * TAS) / 15`, clamped to 0 to 1.
  4. Typology: ADL of 75 or more is `high_achiever` whatever the gain; else LPS of 0.45 or more `high_potential_gainer`, 0.18 or more `moderate_gainer`, else `emerging_learner`.
  5. Frustration horizon is `min(100, PDL + max(8, (100 - PDL) * 0.4))`.
  6. Decay rate is `ln(first / last)` of the first and last prompt `timeSpentMs` when at least two events exist, clamped to -1 to 2; a zero duration counts as 1000 ms. With fewer events it is efficiency times 0.8, so the same learner can show a different rate depending only on whether history was sent.
  7. Missing inputs are invented: pre 25, post 75, prompts 2, transfer [75]. A bare POST therefore returns a plausible learner (LPS 0.667, TAS 0.75, CMI 0.729, `high_potential_gainer`, horizon 85) and never an error.
  8. An unknown `scenarioId` silently uses the first scenario. `evaluate_problem` without `selectedOptionIndex` grades option 0. A missing phase, or `transfer` without a known `probeId`, is a 404 `{ success: false, error: 'Target problem or probe not found' }`, a different error shape from the other routes.
  9. `request_prompt` defaults to tier 1, clamps tiers to 1 to 5 and returns `prompt: undefined` (a missing key in the JSON) when the problem has no prompt at that tier.
- **Data:** None stored. Scenarios come from `listZpdScenarios()`.
- **API and events:** `GET` and `POST /api/zpd`. No events.
- **UI:** `app/zpd/page.tsx` renders the studio only.
- **Repo placement:** `apps/web/src/server/handlers/zpd/route.ts`, `packages/core/src/dynamic-assessment/zpd-engine.ts`, test `packages/core/tests/zpd-engine.test.ts`.
- **Dependencies:** None.
- **Acceptance:**
  - [ ] An empty POST returns the metrics in rule 7.
  - [ ] A post-test lower than the pre-test returns LPS 0 and PDL equal to ADL.
  - [ ] `evaluate_problem` with phase `transfer` and no probe returns 404 with the documented body.
- **Test plan:** Handler tests for the three checks; engine tests exist and are not duplicated.
- **Sources:** `apps/web/src/server/handlers/zpd/route.ts` (read), `packages/core/src/dynamic-assessment/zpd-engine.ts` (read, lines 225 to 348), `apps/web/app/zpd/page.tsx` (read).
- **Baseline:** [x] route and engine in the two files above; defaults are as described.
- **Arabic and RTL:** Typology descriptions and feedback strings are English literals in `zpd-engine.ts`.

**Dec 5 acceptance update:** CLO-107: post below pre-test (LPS 0) and the transfer-without-probe 404 body are pinned in `apps/web/tests/load-scaffolding-acceptance.test.ts`.
