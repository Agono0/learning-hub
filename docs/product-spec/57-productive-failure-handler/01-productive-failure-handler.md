# 57.1 Productive failure handler

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/productive-failure/route.ts` (about 150 lines, read in full). The browser studio component is owned by `../25-platform-specific/157-web-test-onboarding-permission-studios.md` and the studio flow by `../16-mobile-native-accessibility/93-productive-failure-studio.md` (prefix PFS); this file covers only the API handler, which no existing entry describes. This folder uses prefix PFM because PFS was taken by 16/93 on the live head after clearance.

### PFM-101 /api/productive-failure: scenarios and the three-action contract

- **Parent / sub-features:** area 57 productive failure handler. Children PFM-102.
- **What it does:** The handler serves the Productive Failure and Canonical Consolidation Studio: GET returns the canonical multidisciplinary scenarios, and POST evaluates student representations, computes the quantitative PF metrics (PFI, GDI, ISS, CIG, ATS) or exports calibrated FSRS-6 card decks.
- **Rules and edge cases:**
  1. Runtime-neutral per AGENTS.md rule 2 with Zod at the boundary (rule 5); every computation lives in `@learning-hub/core/productive-failure`.
  2. GET returns `{ success: true, scenarios }` from `getCanonicalPFScenarios()`; no parameters.
  3. POST validates against `PFActionSchema`: `action` is an enum of `calculate_metrics`, `evaluate_representation`, `generate_deck` and defaults to `calculate_metrics`.
  4. `scenarioId` defaults to `pf-variance-dispersion`; resolution is `resolvePFScenario(id)`, which falls back to the first canonical scenario for an unknown id and returns `scenarioFallback: true` so the caller can see the substitution.
  5. `evaluate_representation` is the only action that does not compute the metrics bundle: it calls `evaluateStudentRepresentation(scenario.id, input)` and returns `{ success, action, representation, scenarioId, scenarioFallback, substituted }`.
  6. A missing `representationInput` falls back to a fixed placeholder (`title: "Intuitive Hypothesis"`, empty description, mechanism and structural features), so the action never fails for lack of input; `resolveRepresentationInput` reports that substitution as `substituted: ["representationInput"]`.
  7. The consolidation ratings each default to 80 and the transfer probe confidence to 3 inside the schema.
- **Data:** canonical PF scenarios, `StudentGeneratedRepresentationSchema`, `ImpasseAnalysisSchema`.
- **API and events:** `GET` and `POST /api/productive-failure`.
- **UI:** none directly; consumed by `ProductiveFailureStudio` and `app/productive-failure/page.tsx` (folder 25, file 157).
- **Repo placement:** `apps/web/src/server/handlers/productive-failure/route.ts` (schema lines 27 to 58, GET lines 60 to 66, POST lines 68 to end).
- **Dependencies:** PFM-102; `@learning-hub/core/productive-failure`; folder 25 file 157 (component owner).
- **Acceptance:**
  - [x] A POST with no action computes metrics for the default scenario (`apps/web/tests/pf-handler.test.ts`).
  - [x] An unknown scenarioId falls back to the first scenario and the response carries `scenarioFallback: true` (`pf-handler.test.ts`).
  - [x] `evaluate_representation` with no input returns the placeholder evaluation and reports it in `substituted` (`pf-handler.test.ts`).
- **Test plan:** handler tests over the schema defaults, the scenario fallback and the substitution record.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/productive-failure/route.ts` (read in full).
- **Baseline:** [x] implemented: the handler ships.
- **Arabic and RTL:** scenario and representation text keep their own script.

### PFM-102 The metrics default chain and deck generation

- **Parent / sub-features:** PFM-101. Children: none.
- **What it does:** For `calculate_metrics` and `generate_deck` the handler assembles the four inputs to `calculatePFMetrics`, substituting fixed stand-ins for anything the caller omitted, then optionally wraps the metrics in a calibrated deck.
- **Rules and edge cases:**
  1. Missing or empty `representations` are replaced by the first two exemplar student representations of the resolved scenario.
  2. A missing `impasse` is replaced by a fixed encounter: impasse encountered, failure mode "Boundary distribution breakdown", boundary conditions Outliers and Zeros, gap "Need canonical invariant mapping", affective rating 4, depth 75.
  3. Missing `consolidationRatings` default to 80 across featureAlignment, parameterMapping and invariantGrasp; missing `transferResults` default to a single correct probe at confidence 4 using the scenario's first probe.
  4. The result is that a bare POST returns meaningful-looking metrics computed entirely from scenario exemplars and constants; callers must not present those as a real learner's scores, and the response now names every stand-in in `substituted` (in the order representations, impasse, consolidationRatings, transferResults) so a client can refuse to present them as a learner's scores.
  5. `generate_deck` feeds the computed metrics to `generatePFFSRSCards(scenario, metrics)` and returns `{ success, action, scenarioId, metrics, deck }`; plain `calculate_metrics` returns the same without `deck`.
  6. Provided inputs pass through untouched; the substitutions apply per field, not all-or-nothing.
  7. The chain lives in `packages/core/src/productive-failure/request-defaults.ts` (`resolvePFRequest`). The metrics and deck responses carry `substituted` and `scenarioFallback`; both fields are additive. Falling back is fine, falling back quietly is not.
- **Data:** the PF metrics bundle (PFI, GDI, ISS, CIG, ATS) and the FSRS deck.
- **API and events:** `POST /api/productive-failure` actions `calculate_metrics`, `generate_deck`.
- **UI:** none directly.
- **Repo placement:** `packages/core/src/productive-failure/request-defaults.ts` (the stand-in chain) and `apps/web/src/server/handlers/productive-failure/route.ts` (the deck branch and the response).
- **Dependencies:** PFM-101.
- **Acceptance:**
  - [x] A metrics request with some fields provided substitutes only the missing ones, and the response lists them in `substituted` (`packages/core/tests/pf-request-defaults.test.ts`, `pf-handler.test.ts`).
  - [x] `generate_deck` includes the metrics alongside the deck in one response (`pf-handler.test.ts`).
- **Test plan:** handler tests for the per-field substitution and the deck response shape.
- **Sources:** repo verified at 6324989: `apps/web/src/server/handlers/productive-failure/route.ts` (read in full).
- **Baseline:** [x] implemented: both actions ship.
- **Arabic and RTL:** deck prompts keep the scenario's script.
