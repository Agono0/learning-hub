# Core contracts: dual-process engine and session fatigue (diagnostics, measurement)

Grounded in `packages/core/src/dualprocess/*` and `packages/core/src/session-fatigue/*` (read this session).

### DISC-839 Dual-process forcing engine contract

- **What it does:** dualprocess/cognitive-forcing-engine.ts (294 lines) is the dual-process diagnostic and cognitive forcing engine: scenario schemas, the three-mind taxonomy, and the forcing-function logic.
- **Repo placement:** `packages/core/src/dualprocess/cognitive-forcing-engine.ts` with scenario corpora in content.ts (re-exported so existing import paths keep working).
- **Rules:**
  - MindSystemSchema is exactly autonomous_mind, algorithmic_mind, and reflective_mind, matching the tripartite model the header documents.
  - Scenario corpora (the bias catalog and calibrated diagnostic scenarios) are content, not logic: they live in content.ts so engine diffs stay about algorithms; the header marks this split the repo's TD-05 item, recorded descriptively.
  - Types flow one way: content.ts imports types type-only from the engine (type-only cycles are safe), and the engine re-exports the content constants.
  - The header cites Kahneman 2011, Stanovich and West 2000, Stanovich 2009 and 2011, Croskerry 2002 and 2003, and Evans 2008 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A mind system outside the three-value enum fails schema validation.
  - [ ] Importing the catalog through the engine and through content.ts yields the same object.
- **Baseline:** [x] Implemented: `packages/core/src/dualprocess/cognitive-forcing-engine.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Content-logic separation means a wording fix in a scenario never touches the scoring engine.

### DISC-840 Cognitive bias catalog contract

- **What it does:** dualprocess/content.ts (595 lines) holds the canonical cognitive bias catalog with forcing-function antidotes and the calibrated diagnostic scenario library (emergency medicine, distributed systems, macro finance, GPU architecture).
- **Repo placement:** `packages/core/src/dualprocess/content.ts` as CANONICAL_COGNITIVE_BIAS_CATALOG and CALIBRATED_DIAGNOSTIC_SCENARIOS.
- **Rules:**
  - Each catalog entry carries type, label, definition, classicManifestation, croskerryAntidote, and primaryCFF; premature_closure's antidote enforces the Rule of Three (never conclude until three distinct candidate mechanisms are explicitly contrasted).
  - Entries key off the CognitiveBiasType union from the engine; a catalog key outside the union is a compile-time error.
  - Scenarios are calibrated: each domain's library exists so diagnostics measure the learner, not the topic.
  - This file is content only: no scoring, no branching logic.
- **Acceptance:**
  - [ ] Every catalog entry names its forcing function from the CFF enum.
  - [ ] The catalog contains no executable logic.
- **Baseline:** [x] Implemented: `packages/core/src/dualprocess/content.ts` shipped.
- **Dependencies:** DISC-839.
- **Notes:** Anchoring, premature closure, search satisficing, confirmation bias, and framing effects are the bias families the forcing functions target, per the engine header.

### DISC-841 Session placement and difficulty control contract

- **What it does:** session-fatigue/sessions.ts (137 lines) splits a review stream into sessions and attaches each review's difficulty baseline; cues.ts (106 lines) holds the shared types and defaults.
- **Repo placement:** `packages/core/src/session-fatigue/{sessions,cues}.ts`; cues is a leaf importing nothing else from core.
- **Rules:**
  - Sessions are runs of reviews with no gap longer than gapMinutes; position and elapsed minutes count from each session's first review.
  - Difficulty control is leave-one-out: each review's baseline is its card's success rate over every other review in the window, so a hard card that happens to come late does not look like fatigue; cards with too few reviews fall back to the overall success rate.
  - The module measures the learner's own reviews and reports a pattern, never a verdict, per the cues.ts header.
  - Caps (maxReviews, maxSessions) truncate honestly with a truncated flag; reviews with an invalid time or rating are skipped and counted.
  - The header cites Mackworth 1948, Davies and Parasuraman 1982, and Ariga and Lleras 2011 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A review separated by more than the gap starts a new session at position 1.
  - [ ] A card's baseline never includes the review being scored.
- **Baseline:** [x] Implemented: `packages/core/src/session-fatigue/sessions.ts` shipped.
- **Dependencies:** DISC-800, DISC-414.
- **Notes:** Leave-one-out baselining is the core statistical honesty move; without it, hard-card clustering reads as tiredness.

### DISC-842 Position curve and knee detection contract

- **What it does:** session-fatigue/curve.ts (51 lines) bins accuracy and speed by session position corrected for card difficulty; knee.ts (161 lines) finds where performance drops with held-out validation.
- **Repo placement:** `packages/core/src/session-fatigue/{curve,knee}.ts`.
- **Rules:**
  - Bins report the Wilson interval for the Good-or-Easy rate, mean excess over each card's usual rate, and median relative speed; bins below minBin report nulls rather than noisy numbers; the last bin collects every later position.
  - Knee selection never tests on its own data: sessions split in two halves, the boundary is chosen on one half and the drop measured on the other, both ways; the reported drop and 95 percent interval come only from held-out reviews.
  - The interval resamples whole sessions (300 bootstrap rounds, boundaries every 5 positions, at least 30 reviews per side), because reviews inside one session are not independent.
  - The verdict is exactly fatigue, steady, inconclusive, or insufficient.
  - The analysis is observational and says so: tired learners may also choose harder material late in a session.
- **Acceptance:**
  - [ ] A boundary chosen on half A is scored only on half B, and vice versa.
  - [ ] A bin with too few reviews reports null rate and interval.
- **Baseline:** [x] Implemented: `packages/core/src/session-fatigue/knee.ts` shipped.
- **Dependencies:** DISC-841, DISC-806.
- **Notes:** Split-half validation is what stops the module from "finding" a drop in pure noise; the header states this threat explicitly.

### DISC-843 Fatigue audit, advice, and report contract

- **What it does:** session-fatigue/audit.ts (73 lines) runs the full audit; plan.ts (65 lines) turns a knee into session advice; report.ts (43 lines) renders the plain-language reading.
- **Repo placement:** `packages/core/src/session-fatigue/{audit,plan,report}.ts`.
- **Rules:**
  - runFatigueAudit filters reviews to the window, then composes placement, curve, knee, and advice into one FatAudit including warmup detection (first 5 reviews versus reviews 6 to 20; a negative difference means a slow start) and at most 10 recent sessions.
  - adviseSession only recommends when the verdict is fatigue with a located knee: maxReviews clamps to 10 to 200, minutes derive from the learner's own median seconds per review, and the break default is 5 minutes; steady and inconclusive verdicts recommend nothing.
  - summarizeFatigue always attaches the three standing caveats (a pattern not an experiment, difficulty-corrected but not fully controlled, held-out measurement) plus truncation and skipped counts, and writes the headline from the verdict.
  - A slow-start warmup adds a warm-up suggestion.
- **Acceptance:**
  - [ ] An inconclusive verdict produces no maxReviews recommendation.
  - [ ] Every report carries the observational caveats.
- **Baseline:** [x] Implemented: `packages/core/src/session-fatigue/audit.ts` shipped.
- **Dependencies:** DISC-842, DISC-727.
- **Notes:** Under 6 usable sessions the headline says there is too little to say anything, which is the honest answer the UI must be able to show.
