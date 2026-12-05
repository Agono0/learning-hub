# Web test-encoded contracts: cognitive API route suites

Grounded in `apps/web/tests/{cognitive-expansion-routes,cognitive-metacognition-tmr-api,cognitive-pretesting-api,cognitive-difficulty-audit-api,cognitive-feynman-api,cognitive-generation-api,cognitive-interleaving-api,cognitive-structural-invariance-api,cognitive-dual-coding-flow-api}.test.ts` (read this session).

### PLAT-1059 Cognitive expansion routes contract

- **What it does:** tests/cognitive-expansion-routes.test.ts (912 lines) runs the cognitive-expansion API routes end-to-end against an isolated temp database: commute, TMR, GKT, cognitive load, dialectic, ingest, and 3D-palace handlers.
- **Repo placement:** `apps/web/tests/cognitive-expansion-routes.test.ts` over the cognitive route handlers.
- **Rules:**
  - The isolated database comes from `LEARNING_HUB_DB` pointing at an empty temp file; `ensureSchema()` creates every table and runs migrations on first open, so tests never touch dev data.
  - Zod query and body validation is exercised per route; invalid input is a 400 envelope.
  - The 404 and 409 paths are pinned per route, not just the happy path.
  - There is a single grading path: every route that grades an answer goes through the same engine; the answer-key and XP rules apply uniformly.
- **Acceptance:**
  - [ ] Each covered route rejects bad input with a 400 envelope.
  - [ ] Missing entities are 404; conflicting claims are 409.
  - [ ] Grading awards XP through the single path only.
- **Baseline:** [x] Implemented: `apps/web/tests/cognitive-expansion-routes.test.ts` shipped.
- **Dependencies:** PLAT-983, PLAT-984, DISC-338.
- **Notes:** The empty-file database trick makes every route test hermetic; no seeding infrastructure to drift.

### PLAT-1060 Metacognition and TMR API contract

- **What it does:** tests/cognitive-metacognition-tmr-api.test.ts (367 lines) drives the metacognition and TMR endpoints against an isolated empty database, with the metacognition GET deriving its report from real revlog rows.
- **Repo placement:** `apps/web/tests/cognitive-metacognition-tmr-api.test.ts` over the metacognition and TMR handlers.
- **Rules:**
  - The metacognition report derives from real per-review confidence rows persisted by `executeReview`; the suite seeds review history and asserts the derived monitoring metrics.
  - No hardcoded sample reports: a change in the derivation changes the test expectation, so the derivation cannot silently drift.
  - The TMR endpoints run against the same isolated database; initDb creates every table itself.
  - Validation errors are 400 envelopes (PLAT-984).
- **Acceptance:**
  - [ ] The report changes when the seeded review history changes.
  - [ ] A database with no review history yields an honest empty report, not fabricated metrics.
- **Baseline:** [x] Implemented: `apps/web/tests/cognitive-metacognition-tmr-api.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-338.
- **Notes:** Derived-from-revlog is the honesty property: metacognition metrics are only as real as the rows behind them.

### PLAT-1061 Pretesting API contract

- **What it does:** tests/cognitive-pretesting-api.test.ts (175 lines) drives the pretesting endpoints against an isolated temp database: GET builds pretest questions from real card content, POST evaluates protocol trials through the pure engine.
- **Repo placement:** `apps/web/tests/cognitive-pretesting-api.test.ts` over the pretesting handlers.
- **Rules:**
  - Pretest questions come from real card content, restricted to young cards; mature cards are excluded from pretests by construction.
  - GET scores the Little and Bjork solid-pretest gate from the actual question set.
  - POST evaluates explicit protocol trials through the pure core engine; the route adds no logic of its own.
  - The isolated database keeps the suite hermetic (LEARNING_HUB_DB temp file).
- **Acceptance:**
  - [ ] Only young cards feed pretest questions.
  - [ ] The gate score reflects the actual question set.
  - [ ] POST evaluation matches the pure engine output.
- **Baseline:** [x] Implemented: `apps/web/tests/cognitive-pretesting-api.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-338.
- **Notes:** The young-cards-only rule encodes the research: pretesting works on not-yet-learned material.

### PLAT-1062 Difficulty audit API contract

- **What it does:** tests/cognitive-difficulty-audit-api.test.ts (158 lines) drives the difficulty-audit endpoints: a measured stream from revlog rows, a self-reported stream through zod, and an explicit honesty boundary.
- **Repo placement:** `apps/web/tests/cognitive-difficulty-audit-api.test.ts` over the difficulty-audit handlers.
- **Rules:**
  - The measured stream derives from seeded revlog rows; the suite asserts the derivation, not a canned payload.
  - The self-reported stream validates through zod; bad self-reports are 400s.
  - The honesty boundary is asserted explicitly: technique mix is not measurable from telemetry, and the API says so rather than implying a measurement.
  - Measured and self-reported streams stay separate in the response; they are never blended into one number.
- **Acceptance:**
  - [ ] Measured metrics track the seeded revlog.
  - [ ] The response marks technique mix as not measurable.
  - [ ] The two streams are distinguishable fields.
- **Baseline:** [x] Implemented: `apps/web/tests/cognitive-difficulty-audit-api.test.ts` shipped.
- **Dependencies:** PLAT-984, PLAT-1060.
- **Notes:** Declaring unmeasurability in the API is a product honesty rule: the suite pins the disclaimer as behavior, not documentation.

### PLAT-1063 Cognitive sample-endpoint suites contract

- **What it does:** the smaller cognitive route suites (feynman-eval, generation, interleaving, structural-invariance, dual-coding, flow-state; 45 to 116 lines each) pin each endpoint's envelope shape, sample payload, and POST validation.
- **Repo placement:** `apps/web/tests/cognitive-{feynman-api,generation-api,interleaving-api,structural-invariance-api,dual-coding-flow-api}.test.ts`.
- **Rules:**
  - GET returns 200 with the shared envelope (`ok: true` plus `result`) and the documented sample payload: a diagnostic evaluation report (feynman), a generation ladder with masked stems (generation), an optimization schedule with bounded blocking factor (interleaving, at most 0.25), a calibrated plan with interleaved-versus-blocked comparators (structural invariance).
  - POST validates its body through zod; invalid bodies are 400 envelopes.
  - Handlers live under `src/server/handlers/cognitive/*/route.ts` and are imported directly, so the tests exercise the real route modules.
  - Dual-coding and flow-state share one suite covering both endpoints.
- **Acceptance:**
  - [ ] Each GET answers the documented envelope and payload shape.
  - [ ] Each POST rejects invalid bodies with 400.
  - [ ] The interleaving schedule respects its blocking-factor bound.
- **Baseline:** [x] Implemented: the five suites shipped under `apps/web/tests/`.
- **Dependencies:** PLAT-984, DISC-338.
- **Notes:** Sample payloads are documented shapes, pinned so client surfaces can rely on the fields existing.
