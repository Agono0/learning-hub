# 44.1 Conceptual change (AS-BUILT)

**Status:** reachable - `apps/web/app/api/conceptual-change/route.ts` exists and the import graph reaches it; `apps/web/tests/conceptual-change-route.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Existing entries PLAT-1111, PLAT-1298, PLAT-1553 and DISC-694 describe the studio, handler and route at header level; this file records the formulas, fallbacks and gaps in `apps/web/src/server/handlers/conceptual-change/route.ts` and `packages/core/src/conceptual-change/ontological-shift-engine.ts`.

### RSN-101 Diagnosis pipeline and its formulas

- **Parent / sub-features:** RSN (conceptual change). Children: RSN-102, RSN-103.
- **What it does:** `POST /api/conceptual-change` with `action: 'diagnose'` turns a learner's attribute choices, current ontological branch and four accommodation sliders into one diagnosis: discrepancy gap, Posner accommodation index, synthetic compromise risk, readiness and a mental model stage. Nothing is stored; the call is pure computation over static content.
- **Rules and edge cases:**
  1. Gap is the share of chosen attributes whose catalog branch is `direct_process`, rounded to 3 decimals. The handler passes `Object.values(selectedAttributes)`, so the dimension keys are not checked against each attribute's own category.
  2. An empty selection returns the neutral gap 0.5. The `scenario` argument of the gap function is accepted and never read.
  3. Posner index is 0.35 dissatisfaction + 0.25 intelligibility + 0.25 plausibility + 0.15 fruitfulness. Each condition must be 0 to 1 or the request fails schema validation.
  4. Risk is 0.6 times intelligibility times (1 minus dissatisfaction), plus 0.4 times gap, clamped to 0..1 and rounded to 3 decimals.
  5. Readiness is 0.5 Posner + 0.3 (1 minus gap) + 0.2 (1 minus risk), clamped and rounded.
  6. A body that fails the discriminated union returns the shared `readJson` error, not a partial result.
- **Data:** no table. Static content in `packages/core/src/conceptual-change/content.ts`: 5 scenarios, 6 p-prims, an attribute catalog.
- **API and events:** `POST /api/conceptual-change`, re-exported from `apps/web/app/api/conceptual-change/route.ts`. Response `{ ok: true, diagnosis }`. No events.
- **UI:** `apps/web/app/conceptual-change/page.tsx` and the ontological shift studio and HUD components.
- **Repo placement:** handler above, engine above, tests `packages/core/tests/ontological-shift-engine.test.ts`.
- **Dependencies:** DISC-694, PLAT-1298.
- **Acceptance:**
  - [ ] A POST with all-direct attributes returns gap 1 and a lower readiness than an all-emergent POST on the same scenario.
  - [ ] An empty selection returns gap 0.5.
  - [ ] A Posner condition of 1.2 is rejected before any computation.
- **Test plan:** handler test calling `POST` with fixed bodies and asserting the formulas above; the existing `apps/web/tests/conceptual-change-integration.test.ts` renders pages only and does not call the route.
- **Sources:** `apps/web/src/server/handlers/conceptual-change/route.ts`, `packages/core/src/conceptual-change/ontological-shift-engine.ts`, `apps/web/tests/conceptual-change-integration.test.ts` (all read).
- **Baseline:** [x] shipped in the handler and engine; no test calls the POST handler.
- **Arabic and RTL:** the response carries numbers and enum ids only. Scenario text in the GET payload is English.

### RSN-102 Two classifiers that can disagree

- **Parent / sub-features:** RSN-101. Children: none.
- **What it does:** the studio shows a mental model stage from the handler and a maturity tier from the HUD, both derived from readiness. They use different cut points, so the same diagnosis can read as scientific in one place and transitional in another.
- **Rules and edge cases:**
  1. AS-BUILT stage rule in the handler: `scientific_emergent_model` needs readiness 0.75 or more and `learnerBranch` equal to `emergent_process`. Otherwise risk above 0.5 gives `synthetic_compromise_model`. Anything else is `initial_naive_model`.
  2. `evaluateOntologicalMaturityTier` uses 0.8, 0.6 and 0.4 and returns four tiers. `OntologicalShiftHUD.tsx` calls it on `conceptualShiftReadiness`.
  3. Readiness 0.77 on the emergent branch is stage scientific and tier transitional accommodator.
  4. Readiness 0.9 with the learner on the direct branch is stage naive (or synthetic if risk is above 0.5) and tier emergent ontologist.
  5. The handler computes the Posner index inline, unrounded, to match the studio's offline fallback. The engine function rounds to 3 decimals and is used by tests, so two code paths hold one formula.
  6. The stage and tier names are never reconciled in the response; the tier is not in the payload.
- **Data:** none.
- **API and events:** `diagnosis.mentalModelStage` in the POST response. The tier is computed client side only.
- **UI:** HUD tier label and the studio stage label.
- **Repo placement:** `route.ts` (stage branch), `ontological-shift-engine.ts` (`evaluateOntologicalMaturityTier`), `apps/web/src/ui/OntologicalShiftHUD.tsx`.
- **Dependencies:** RSN-101.
- **Acceptance:**
  - [ ] A spec decision names which classifier the learner sees, or both are shown with different labels.
  - [ ] A test fixes readiness 0.77 with the emergent branch and asserts both outputs.
  - [ ] A test asserts the inline and engine Posner values differ by less than 0.0005.
- **Test plan:** unit test on the two classifiers; handler test on the stage rule.
- **Sources:** `route.ts`, `ontological-shift-engine.ts`, `apps/web/src/ui/OntologicalShiftHUD.tsx` (read).
- **Baseline:** [~] both classifiers work alone; they are not aligned.
- **Arabic and RTL:** tier and stage labels are English strings and need translation.

### RSN-103 Stale scenario ids and the flashcard generator

- **Parent / sub-features:** RSN-101. Children: none.
- **What it does:** an unknown `scenarioId` quietly becomes the first scenario, and `action: 'cards'` returns one flashcard per attribute contrast of that scenario, ignoring the diagnosis.
- **Rules and edge cases:**
  1. `requireScenario` falls back to `CALIBRATED_MISCONCEPTION_SCENARIOS[0]`, so a typo returns content for `evolution_natural_selection` with HTTP 200, not 404. The response does not say the id was replaced.
  2. Card ids are `<scenarioId>_shift_card_<n>` with n from 1, so they are stable across calls and safe to use as scheduler keys.
  3. Each answer embeds `refutationalAnomalies[0]`. A scenario with an empty list would print the word "undefined" into the answer text. The current five scenarios all have anomalies (checked by an existing test), so this is a content-edit hazard.
  4. The optional `diagnosis` is accepted and ignored. When absent the handler builds a neutral one with gap 0.5.
  5. The response is not saved: FSRS scheduling of the cards is the caller's job.
  6. The card count equals the scenario's contrast pairs, so a scenario with no pairs returns an empty array.
- **Data:** static; card shape `FSRSConceptualShiftCard` (id, scenarioDomain, attributeDimension, prompt, naiveTrap, answer, ontologicalShiftRule, posnerMechanism).
- **API and events:** `POST /api/conceptual-change` with `action: 'cards'`; response `{ ok: true, cards }`.
- **UI:** the studio card tab.
- **Repo placement:** `route.ts` (`requireScenario`, `neutralDiagnosis`), `generateFSRSConceptualShiftCards` in the engine.
- **Dependencies:** RSN-101.
- **Acceptance:**
  - [ ] An unknown id either returns an error status or sets a `scenarioId` field that shows the replacement.
  - [ ] Cards for a known scenario have ids ending `_shift_card_1` upward and one per contrast pair.
  - [ ] An empty anomaly list produces an error, not the word "undefined".
- **Test plan:** handler test with an unknown id; unit test with a cloned scenario that has no anomalies.
- **Sources:** `route.ts`, `ontological-shift-engine.ts`, `packages/core/src/conceptual-change/content.ts`, `apps/web/tests/conceptual-change-integration.test.ts` (read).
- **Baseline:** [~] generator and fallback ship; the silent replacement and the empty-anomaly case are unguarded.
- **Arabic and RTL:** card text is English templates with the scenario title inserted; mixed-direction titles are not isolated.
