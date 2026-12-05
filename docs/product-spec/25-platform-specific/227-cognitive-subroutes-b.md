# Platform: cognitive sub-routes B (GKT, hypercorrection, interleaving, load, metacognition)

Grounded in `apps/web/src/server/handlers/cognitive/{gkt,hypercorrection,interleaving,load,metacognition}/route.ts` (read this session).

### PLAT-1545 GKT route contract

- **What it does:** cognitive/gkt/route.ts (137 lines) is graph knowledge tracing: Bayesian belief propagation and root-cause diagnosis over a concept DAG.
- **Repo placement:** `apps/web/src/server/handlers/cognitive/gkt/route.ts`.
- **Rules:**
  - GET returns the optionally course-scoped concept DAG, topologically sorted; POST actions are `upsert_node`, `add_edge` (refused with 409 when it would create a cycle, since a prerequisite graph must stay a DAG), and `evaluate_review` (one pass/fail on a concept updates BKT with upstream blame and downstream credit, persisted atomically, plus a root-cause alert naming the weakest prerequisite).
- **Acceptance:**
  - [ ] Cycles are refused with 409.
  - [ ] Review evaluation persists atomically.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/gkt/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` GKT propagation.
- **Notes:** Feeds the knowledge graph surface in PLAT-1465's family.

### PLAT-1546 Hypercorrection route contract

- **What it does:** cognitive/hypercorrection/route.ts (83 lines) is the hypercorrection engine, per the header's Butterfield and Metcalfe 2001 citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/hypercorrection/route.ts`.
- **Rules:**
  - GET derives error-correction trials from real revlog history: every miss (rating under 3) committed with a recorded confidence, and whether a later review of the same card succeeded; returns the crucible report plus the FSRS relearning-priority queue; POST evaluates explicitly supplied trials for manual mode parity.
- **Acceptance:**
  - [ ] Trials derive from real revlog rows, not samples.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/hypercorrection/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` hypercorrection; revlog.
- **Notes:** Confident-wrong pairs with PLAT-1548's calibration.

### PLAT-1547 Interleaving route contract

- **What it does:** cognitive/interleaving/route.ts (37 lines) is the interleaving practice scheduler and discrimination engine, per the header's Rohrer and Taylor citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/interleaving/route.ts`.
- **Rules:**
  - GET returns a sample optimization demonstration; POST computes the optimal interleaved sequence for candidate items with category entropy and reflection prompts through `computeInterleavingSchedule`.
- **Acceptance:**
  - [ ] Schedules carry entropy metrics.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/interleaving/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` interleaving.
- **Notes:** Distinct from structural invariance in PLAT-1551.

### PLAT-1548 Cognitive load telemetry route contract

- **What it does:** cognitive/load/route.ts (72 lines) is real-time cognitive load telemetry, evaluation, and flow intervention.
- **Repo placement:** `apps/web/src/server/handlers/cognitive/load/route.ts`.
- **Rules:**
  - GET returns recent telemetry events, optionally for one card; POST evaluates one answer's latency, keystroke rhythm, and edit churn into a Cognitive Load Index plus flow zone plus suggested intervention, and appends the event to the append-only telemetry log; stored hesitation variance is real inter-keystroke jitter, not a placeholder.
- **Acceptance:**
  - [ ] Telemetry is append-only.
  - [ ] Jitter computes from real keystrokes.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/load/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` load evaluation and jitter.
- **Notes:** Distinct from the difficulty-audit audit in PLAT-1465's cohort.

### PLAT-1549 Metacognition route contract

- **What it does:** cognitive/metacognition/route.ts (75 lines) is the metacognitive calibration and fluency-illusion engine, fed by real review history, per the header's Koriat and Bjork citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/metacognition/route.ts`.
- **Rules:**
  - GET derives trial records from revlog (per-review confidence persisted by executeReview maps confident to 0.9 and uncertain to 0.35, outcome from the grade), evaluates with the gamma and Murphy-Brier profile, and surfaces the crucible drill list of confident-wrong cards; empty history returns an honest empty profile; POST evaluates explicit JOL trials.
- **Acceptance:**
  - [ ] Confidence mapping follows the recorded 0.9/0.35 constants.
  - [ ] Empty history yields an empty profile, never samples.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/metacognition/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` metacognition; revlog.
- **Notes:** Real-history derivation is the honesty rule.
