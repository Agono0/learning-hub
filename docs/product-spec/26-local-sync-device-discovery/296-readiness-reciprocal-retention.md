# Local Sync Spec Entries - Readiness Reciprocal Retention

**Status:** reachable - `packages/core/src/readiness/aggregate.ts` exists and the import graph reaches it; `packages/core/tests/reciprocal-engine.test.ts` imports it; not driven in a browser.

Local-sync and device-discovery entries for the local-sync lane. Batch 169, file 2 of 3: readiness aggregation, the reciprocal-teaching engine, retention planner, and retrieval-forgetting clusters. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1326 Readiness aggregate contract

What it does: Readiness aggregation over the model types: MIN_USEFUL_REPS, CardForecast, ReadinessConfidence, GroupReadiness and ReadinessCard, with a local mean helper (empty list means 0).

Repo placement: `packages/core/src/readiness/aggregate.ts` (100 lines).

Rules:

- Aggregation consumes the readiness model types only.
- Empty inputs aggregate to 0, never NaN.

Acceptance:

- [x] Type-safe readiness aggregation with empty-safe means

Baseline: Implemented. Readiness aggregate shipped.

Dependencies: readiness model (the type source); readiness route vein.

Notes: The empty-safe mean is small but load-bearing: forecasts render before any reps exist.

### DISC-1327 Reciprocal teaching engine contract

What it does: Reciprocal Teaching and Dialogic Questioning Engine. Grounded in recorded citations (descriptive): Palincsar and Brown 1984 reciprocal teaching (the header records d approximately 0.88); Chi and Wylie 2014 ICAP framework (Interactive over Constructive over Active over Passive); King 1990/1994/1999 guided reciprocal peer questioning and thought-provoking question stems.

Repo placement: `packages/core/src/reciprocal-teaching/reciprocal-engine.ts` (733 lines).

Rules:

- Three recorded research traditions frame the engine.
- ICAP ordering recorded: Interactive, Constructive, Active, Passive.

Acceptance:

- [x] Reciprocal-teaching engine with recorded grounding

Baseline: Implemented. Reciprocal teaching engine shipped.

Dependencies: reciprocal-teaching studio/route entries.

Cross-references: DISC-695 pins the test file.

Notes: One of the largest core engines; question stems trace to the King citations.

### DISC-1328 Retention planner recommend contract

What it does: The retention planner's recommendation core, driven by the planner model types (Calibration, GridPoint, PlannerInput, PlannerOptions, PlannerResult) and bounded by recorded limits: DEFAULT_GRID, DEFAULT_HORIZON_DAYS, DEFAULT_SEED, DEFAULT_SIMULATED_CARDS, MAX_BUDGET_MINUTES, MAX_GRID_POINTS, MAX_HORIZON_DAYS, MAX_RETENTION.

Repo placement: `packages/core/src/retention-planner/recommend.ts` (244 lines).

Rules:

- Simulation is seeded (DEFAULT_SEED) for reproducibility.
- Hard caps on budget minutes, grid points, horizon days and retention.

Acceptance:

- [x] Seeded, capped retention simulation

Baseline: Implemented. Retention planner recommend shipped.

Dependencies: retention-planner model; FSRS optimizer DISC-1329 (calibration source).

Notes: Seeded simulation makes planner output reproducible for the same history.

### DISC-1329 Retention planner validate contract

What it does: Measured calibration of predicted versus observed recall on a held-out fifth of CARDS (every 5th card id, HOLDOUT_EVERY = 5), each with its COMPLETE review history; MIN_HOLDOUT = 200. Uses evaluateFsrsWeights and FSRS6_DEFAULT_WEIGHTS from the FSRS optimizer.

Repo placement: `packages/core/src/retention-planner/validate.ts` (53 lines).

Rules:

- Holdout is every 5th card with complete history; needs at least 200 held-out cards.
- Calibration is measured, never assumed.

Acceptance:

- [x] Held-out calibration with recorded thresholds

Baseline: Implemented. Retention planner validate shipped.

Dependencies: fsrs-optimizer (evaluateFsrsWeights, FSRS6_DEFAULT_WEIGHTS); DISC-1328.

Notes: Card-level holdout (not review-level) keeps a card's history from leaking into both sides.

### DISC-1330 Retrieval forgetting clusters contract

What it does: Competitor clusters: groups of cards that share a retrieval cue but have different answers - the cards that can suppress each other. Builds RifEdge pairs over the cues module's RIF_DEFAULTS, jaccard and tokens.

Repo placement: `packages/core/src/retrieval-forgetting/clusters.ts` (178 lines).

Rules:

- Cluster membership requires a shared cue with different answers.
- Similarity math reuses jaccard/tokens from cues.

Acceptance:

- [x] Competitor cluster construction

Baseline: Implemented. Retrieval forgetting clusters shipped.

Dependencies: retrieval-forgetting cues; interference similarity PLAT-1833 (sibling pair analysis).

Notes: Suppression candidates come from cue-sharing, not surface similarity alone.

---

_Batch 169, file 2 of 3. Entries DISC-1326 through DISC-1330. Sources: packages/core/src heads (readiness/aggregate.ts, reciprocal-teaching/reciprocal-engine.ts, retention-planner/recommend.ts, validate.ts, retrieval-forgetting/clusters.ts), 2026-11-29._
