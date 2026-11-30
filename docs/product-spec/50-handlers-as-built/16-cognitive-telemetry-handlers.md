# 50.16 Cognitive telemetry handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/cognitive/{difficulty-audit,load,metacognition,hypercorrection,pretesting,tmr}/route.ts` and the core and db functions they name. `difficulty-audit` has an inventory entry (`26-local-sync-device-discovery/217-api-handlers-c.md`); the other five routes have none (checked 215 to 232). These entries add the behavior the inventory does not state. Nothing here was run; every rule was read in code.

Shared shape: every route here wraps `withRoute`, answers `{ ok: true, ... }`, and the GET paths derive from the learner's REAL data (revlog, cards) with an honest empty result when there is none; POST paths evaluate explicit input for manual mode and host parity. The sibling file `17-cognitive-engine-handlers.md` covers the seven pure-engine routes.

### CGT-101 Difficulty audit: measured telemetry plus honest self-report

- **Parent / sub-features:** CGT (cognitive telemetry handlers). Children: CGT-102..106.
- **What it does:** `GET /api/cognitive/difficulty-audit` audits spacing and interleaving from the last 7 days of revlog; `POST` adds the learner's self-reported technique minutes for the full Dunlosky audit.
- **Rules and edge cases:**
  1. The measured stream comes from `deriveMeasuredBehavior(tzOffset)` in the db layer over `AUDIT_WINDOW_DAYS` (7): retrieval minutes, per-day distribution, deck-interleaving runs.
  2. `tzOffset` is a bare `Number(...)` on GET (NaN becomes NaN minutes offset; flagged) but schema-validated -720..840 on POST.
  3. GET returns `spacing` and `interleaving` audits plus `techniqueMix: { measurable: false, note, prompts: SELF_REPORT_PROMPTS }`: the technique mix (rereading, highlighting, retrieval minutes) cannot be derived from telemetry, and the route says so instead of inventing minutes.
  4. POST validates `selfReportedBehaviorSchema` plus the optional tzOffset, then RECOMPUTES the measured stream server-side: the in-code comment states clients may not inject flattering telemetry.
  5. POST answers `{ ok, report, measured }` where `report` is `auditDesirableDifficulty` (dividend, fluency-illusion risk, verdicts, substitution plan, composite).
  6. The route also exports `auditSchemas` for parity consumers; it is not an HTTP surface.
- **Data:** reads `revlog` (undone reviews excluded per the shared trials repo); nothing written.
- **API and events:** `GET/POST /api/cognitive/difficulty-audit`. No events.
- **UI:** the difficulty studio page (`apps/web/app/difficulty/page.tsx` lines 46, 53).
- **Repo placement:** the route above; `deriveMeasuredBehavior`, `AUDIT_WINDOW_DAYS` in `packages/db`; `auditDesirableDifficulty`, `auditSpacing`, `auditInterleaving`, `SELF_REPORT_PROMPTS` in `packages/core`.
- **Dependencies:** RVQ-105 (the revlog this reads); the difficulty studio.
- **Acceptance:**
  - [ ] A POST body containing a `measured` field has it ignored (schema strips it).
  - [ ] GET on an empty revlog returns audits over zero minutes, not an error.
- **Test plan:** `apps/web/tests/cognitive-difficulty-audit-api.test.ts` and `desirable-difficulty-studio-integration.test.ts` cover the route and the studio.
- **Sources:** the route file (read); test files by name (read).
- **Baseline:** [x] works as described; the unvalidated GET tzOffset is flagged.
- **Arabic and RTL:** no direction-specific behavior.

### CGT-102 Cognitive load: real-time telemetry with append-only storage

- **Parent / sub-features:** CGT. Parent CGT-101.
- **What it does:** `GET /api/cognitive/load` lists recent telemetry events; `POST` evaluates one answer's latency, keystroke rhythm and edit churn into a Cognitive Load Index, flow zone and intervention, and appends the event.
- **Rules and edge cases:**
  1. GET takes `cardId` (optional positive int) and `limit` (1..200, default 20) via `readQuery` coercion.
  2. POST requires `responseLatencyMs` (0..3,600,000); `baselineLatencyMs`, `keystrokeTimestamps` (max 5000), `backspaceCount` and `recentErrorCount` are optional.
  3. A `cardId` that matches no card is 404 `card not found` (telemetry rows FK onto cards; the check turns a 500 into the caller's error).
  4. Keystroke timestamps are SORTED before jitter is measured, because batched input events can arrive out of order and negative gaps would inflate the variance.
  5. The stored event rounds latency to whole ms, stores `computeKeystrokeJitter` rounded to 2 decimals as `hesitationVariance` (real inter-keystroke jitter, not a placeholder per the header), `backspaceCount` as `editChurnCount` (default 0), and echoes the evaluation's `cli`, `flowZone` and `intervention`.
  6. The response is `{ ok, evaluation, eventId }`; the telemetry log is append-only.
- **Data:** reads and appends the cognitive telemetry table; reads `cards` for the existence check.
- **API and events:** `GET/POST /api/cognitive/load`. No events.
- **UI:** the review page posts telemetry at `apps/web/app/review/page.tsx` line 713.
- **Repo placement:** the route above; `evaluateCognitiveLoad`, `computeKeystrokeJitter` in `packages/core`; `cardExists`, `getRecentCognitiveTelemetry`, `recordCognitiveTelemetryEvent` in `packages/db`.
- **Dependencies:** RVQ-105 (reviews produce the telemetry).
- **Acceptance:**
  - [ ] POST with an unknown `cardId` answers 404.
  - [ ] Unsorted keystrokes store the same jitter as sorted ones.
  - [ ] GET with `limit=0` coerces to the schema minimum 1.
- **Test plan:** `apps/web/tests/cognitive-load-studio-integration.test.ts` covers the studio path; add a jitter order-independence test.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** keystroke timing is script agnostic; Arabic input through an IME produces batched events, which rule 4 absorbs.

### CGT-103 Metacognition: calibration from real review history

- **Parent / sub-features:** CGT. Parent CGT-101.
- **What it does:** `GET /api/cognitive/metacognition` derives a calibration profile (gamma, Murphy-Brier) from the learner's revlog and names the crucible drill cards; `POST` evaluates explicit judgment-of-learning trials.
- **Rules and edge cases:**
  1. Trials derive through the shared repo `getRevlogTrialRows({ limit: 1000 })` (undone reviews excluded, one definition for web, headless server and MCP); `toTrialMetacognitiveRecords` maps recorded confidence to 0.9 (confident) or 0.35 (uncertain) and outcome from the grade.
  2. An empty history returns an honest empty profile; there are no sample rows on this route.
  3. The crucible drill list is the first miss per card committed with confidence 1 (rating < 3), walking rows newest first, capped at 10 ids, with `cruciblePreviews` carrying each card's id, type and content.
  4. POST validates `{ trials: [judgmentOfLearningSchema] }` and returns `evaluateMetacognitiveProfile(trials)` under `report`.
  5. `sampleSize` in the GET response is the derived record count, so the UI can show how thin the data is.
- **Data:** reads `revlog` and `cards`.
- **API and events:** `GET/POST /api/cognitive/metacognition`. No events.
- **UI:** the metacognition studio (covered by `apps/web/tests/cognitive-metacognition-tmr-api.test.ts`).
- **Repo placement:** the route above; `getRevlogTrialRows` in `packages/db/src/repos/cognitive-trials.ts`; `evaluateMetacognitiveCalibrationProfile`, `evaluateMetacognitiveProfile`, `toTrialMetacognitiveRecords` in `packages/core`.
- **Dependencies:** CGT-104 (hypercorrection reads the same trial rows).
- **Acceptance:**
  - [ ] An undone confident miss never lands in the crucible list.
  - [ ] The crucible list never exceeds 10 cards.
- **Test plan:** the named test file; add a crucible cap test.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### CGT-104 Hypercorrection crucible: misses, corrections and the relearn queue

- **Parent / sub-features:** CGT. Parent CGT-101.
- **What it does:** `GET /api/cognitive/hypercorrection` builds the Butterfield and Metcalfe crucible report from real misses and whether later reviews corrected them, plus an FSRS relearning-priority queue; `POST` evaluates explicit trials.
- **Rules and edge cases:**
  1. Trials reconstruct through `reconstructCorrectionTrials(getRevlogTrialRows({ limit: 2000 }))`: every miss (rating < 3) with recorded confidence, joined to cards for FSRS state, undone reviews excluded.
  2. The queue is `prioritizeRelearningQueue(armedCandidates, corrections)` sliced to 12 items in the response.
  3. `sampleSize` counts the corrections, so an empty history reports 0 with an empty queue.
  4. POST takes explicit correction trials and relearn candidates (schema in core) for manual mode and parity with the headless server and MCP.
- **Data:** reads `revlog` and `cards`.
- **API and events:** `GET/POST /api/cognitive/hypercorrection`. No events.
- **UI:** the hypercorrection studio (parity coverage in `apps/web/tests/host-parity-advanced-cognitive.test.ts`).
- **Repo placement:** the route above; `reconstructCorrectionTrials` in `packages/db/src/repos/cognitive-trials.ts`; `evaluateHypercorrection`, `prioritizeRelearningQueue` in `packages/core`.
- **Dependencies:** CGT-103 (same trial source); RVQ-103 (the queue's hypercorrection-first ordering).
- **Acceptance:**
  - [ ] The queue never exceeds 12 items in the response.
  - [ ] A miss whose review was undone does not reconstruct.
- **Test plan:** the parity test file; add a slice-cap test.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### CGT-105 Pretesting over real card content

- **Parent / sub-features:** CGT. Parent CGT-101.
- **What it does:** `GET /api/cognitive/pretesting` picks the learner's weakest cards and builds deterministic pretest questions from their actual prompts; `POST` evaluates explicit pretest attempts and study episodes.
- **Rules and edge cases:**
  1. Candidates are unsuspended cards ordered by stability ascending, capped at 120 rows, then filtered to `stability < 3` with a resolvable front and back (`frontBackOf` returns null for formats without a plain pair), then `selectPretestCandidates(usable, 10)`.
  2. Each question carries `kind` from `buildPretestQuestion`, a `relatedness` score from `pretestRelatedness`, and `solidPretest: relatedness >= 0.5` (the Little and Bjork 2016 gate).
  3. An empty or all-strong deck returns an honest empty candidate list.
  4. POST maps each card through defaults (`kind` defaults to `direct_retrieval`, `relatedness` recomputed when absent) and returns `evaluatePretestingSession(states)` with `cardCount`.
- **Data:** reads `cards`.
- **API and events:** `GET/POST /api/cognitive/pretesting`. No events.
- **UI:** the pretest page (`apps/web/app/pretest/page.tsx` line 34).
- **Repo placement:** the route above; `selectPretestCandidates`, `buildPretestQuestion`, `pretestRelatedness`, `evaluatePretestingSession` in `packages/core`.
- **Dependencies:** RVQ-103 (pretest mode in the session builder).
- **Acceptance:**
  - [ ] A deck of only stability-5 cards returns zero candidates.
  - [ ] A question with relatedness 0.4 reports `solidPretest: false`.
- **Test plan:** `apps/web/tests/cognitive-pretesting-api.test.ts` covers the route.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** relatedness scoring is computed on the card text; its behavior on Arabic strings is core-defined and not line-read here.

### CGT-106 TMR sleep cue planning over real card fragility

- **Parent / sub-features:** CGT. Parent CGT-101.
- **What it does:** `GET /api/cognitive/tmr` ranks real cards by consolidation fragility and returns tonight's default plan; `POST` builds a personalized plan from an explicit sleep profile.
- **Rules and edge cases:**
  1. Candidates are `selectVulnerableCandidates(12)`: low FSRS stability, high difficulty, due soonest, with deterministic tonal signatures (`deriveBaseFrequency`, `deriveHarmonicType` from the card id). An empty deck returns an honest empty plan.
  2. The GET plan uses `DEFAULT_SLEEP_PROFILE` (23:00 to 07:00, neutral chronotype) and reshapes it into the legacy contract (`swsWindows`, `forecastedRetentionGain` capped at 0.28, `targetAcousticDba`) while also returning the full plan under `tonight` and the candidates with their `fragility` score.
  3. POST validates `tonightPlanInputSchema`: explicit `cards` get their missing frequency and harmonic derived deterministically; omitting `cards` auto-selects the same 12 vulnerable candidates.
  4. The planner runs with fixed safety limits: `minSpacingSeconds: 28`, `maxReplaysPerCard: 4`, plus the profile's acoustic ceiling (`maxCuesPerBlock` comes from the body).
  5. The route also exports `legacyDurationPlan` (`generateSleepConsolidationPlan`) for parity consumers (CLI scripts, older integrations); it is not an HTTP surface.
- **Data:** reads `cards`.
- **API and events:** `GET/POST /api/cognitive/tmr`. No events.
- **UI:** the TMR studio (covered by `apps/web/tests/cognitive-metacognition-tmr-api.test.ts`).
- **Repo placement:** the route above; `selectVulnerableCandidates` in `packages/db`; `buildTonightPlan`, `fragilityScore`, `generateSleepConsolidationPlan` in `packages/core`.
- **Dependencies:** the audio cue handlers (`/api/audio/tmr/cues`, not yet specced as-built).
- **Acceptance:**
  - [ ] The plan never schedules more than 4 replays of one card.
  - [ ] Cues are spaced at least 28 seconds apart.
  - [ ] `forecastedRetentionGain` never exceeds 0.28.
- **Test plan:** the named test file; add planner-limit assertions.
- **Sources:** the route file (read); test file by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
