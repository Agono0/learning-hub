# 46.01 Self-regulated learning (SRL)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read on branch `docs/product-spec-1`, code read at `main`. Template: `../00-entry-template.md`. This file owns the Zimmerman cycle studio at `/srl`: the maturity index, the goal attainment scale, the attribution taxonomy, the calibrated challenges and the regulatory card export. Calibration of confidence is in 46.02. Review forecast calibration is 19.30 and is not repeated.

### MTC-101 SRL maturity index and tier

- **Parent / sub-features:** root of 46.01. Children: MTC-102, MTC-103.
- **What it does:** The studio turns three 0..1 scores into one cyclical maturity index and a named tier. `calculateSRLMaturityIndex(forethought, volitional, attribution)` clamps each input to [0,1], weights them 0.35, 0.35 and 0.30, and rounds to two decimals. `evaluateSRLMaturityTier` maps the index to `autonomous_master` (0.85 and up), `strategic_regulator` (0.65 and up), `emerging_regulator` (0.45 and up) or `naive_regulator`. The index is a self-report summary of one session, not a measure of retention.
- **Rules and edge cases:**
  - 1. `calculateSRLMaturityIndex` clamps each argument with min 0 and max 1 before weighting, so a score of 1.4 counts as 1.0 and a negative counts as 0.
  - 2. The result is `Math.round(x*100)/100`, so tier boundaries are tested against the rounded value: 0.845 rounds to 0.85 and lands in `autonomous_master`.
  - 3. Weights sum to 1.00, so the index of three perfect scores is exactly 1.0 and of three zero scores is exactly 0.
  - 4. Tier thresholds are inclusive at the lower bound: exactly 0.65 is `strategic_regulator`, exactly 0.45 is `emerging_regulator`.
  - 5. The tier is computed again on every state change in the studio through `useMemo`; nothing is stored between visits.
- **Data:** no storage. In-memory value `cyclicalMaturityIndex` (0..1, two decimals) and `currentMaturityTier` on `SRLSessionMetrics`.
- **API and events:** none. Pure functions exported from `@learning-hub/core` and called inside the studio.
- **UI:** `/srl` shows the index and tier in the studio header area (`SelfRegulatedLearningStudio`).
- **Repo placement:** `packages/core/src/srl/self-regulated-learning-engine.ts` for both functions; `apps/web/src/components/SelfRegulatedLearningStudio.tsx` for the call site; `packages/core/src/srl.ts` and `packages/core/src/srl/index.ts` re-export.
- **Dependencies:** none outside the browser; 46.01 MTC-102 supplies the three inputs.
- **Acceptance:**
  - [ ] Inputs 1, 1, 1 return 1.0 and tier `autonomous_master`.
  - [ ] Inputs 0.2, 0.2, 0.2 return 0.2 and tier `naive_regulator`.
  - [ ] An input of 2 is treated as 1 and an input of -1 as 0.
  - [ ] Index 0.65 maps to `strategic_regulator` and 0.64 to `emerging_regulator`.
- **Test plan:** unit tests on the boundary values 0.45, 0.65 and 0.85 and on out-of-range inputs.
- **Sources:** `packages/core/src/srl/self-regulated-learning-engine.ts`, `apps/web/src/components/SelfRegulatedLearningStudio.tsx`, `packages/core/tests/self-regulated-learning-engine.test.ts`; read.
- **Baseline:** [x] `packages/core/src/srl/self-regulated-learning-engine.ts` implements the index and tiers.
- **Arabic and RTL:** The maturity index is numeric; the tier names and the index readout in the studio are English labels with no mirrored layout rule.

### MTC-102 Session inputs: forethought, volitional and attribution scores

- **Parent / sub-features:** child of MTC-101.
- **What it does:** The studio derives the three index inputs from what the learner typed and ticked. Forethought is 0.5 when the trimmed goal statement is longer than 15 characters (else 0.2) plus 0.5 for a mastery approach orientation (else 0.3). Volitional is completed checkpoints divided by the checkpoints of the chosen challenge. Attribution is the `adaptiveScore` of the chosen attribution, or 0.5 while none is chosen. The same rules live in the `SelfRegulatedLearningSession` class in core.
- **Rules and edge cases:**
  - 1. Goal length is tested on `goalStatement.trim().length > 15`, so exactly 15 characters count as not specific.
  - 2. Forethought ranges from 0.5 (vague goal, performance orientation) to 1.0 (specific goal, mastery approach).
  - 3. Volitional uses `Math.max(1, checkpoints.length)` as the divisor and caps at 1.0, so a challenge with zero checkpoints cannot divide by zero.
  - 4. Before any attribution is chosen the attribution input is the neutral 0.5, so a learner who skips reflection is not scored as maladaptive.
  - 5. Phase completeness: forethought is complete when the goal is specific, performance when at least one checkpoint is ticked, reflection when an attribution is chosen. `completedPhasesCount` is the number of true flags (0..3).
  - 6. The `SelfRegulatedLearningSession` class throws on an unknown challenge id, checkpoint id or attribution id. The React studio instead falls back to `distributed_systems_consensus` for an unknown challenge id and ignores an unknown attribution id.
- **Data:** in-memory React state only: `goalOrientation`, `goalStatement`, `completedCheckpointIds` (Set), `selectedAttributionId`, `selfEvalScore` (default 0.85), `adaptivePlan`. No table.
- **API and events:** none. No fetch is made by the studio.
- **UI:** tabs `forethought`, `performance`, `reflection`, `deck`; a phase tracker highlights the active Zimmerman phase from the active tab.
- **Repo placement:** `apps/web/src/components/SelfRegulatedLearningStudio.tsx` (`metrics` memo); `packages/core/src/srl/self-regulated-learning-engine.ts` (`SelfRegulatedLearningSession.getMetrics`).
- **Dependencies:** MTC-101 for the index.
- **Acceptance:**
  - [ ] A 16-character goal with mastery orientation yields forethought 1.0.
  - [ ] A 15-character goal with performance orientation yields 0.5.
  - [ ] Ticking 2 of 3 checkpoints yields volitional 0.67 (rounded in the display).
  - [ ] With no attribution chosen the attribution score reads 0.5 and phase 3 is incomplete.
- **Test plan:** component test that sets each input and reads the displayed scores; a core test that expects the thrown error on an unknown id.
- **Sources:** `apps/web/src/components/SelfRegulatedLearningStudio.tsx`, `packages/core/src/srl/self-regulated-learning-engine.ts`, `apps/web/tests/srl-studio-integration.test.ts`; read.
- **Baseline:** [x] `apps/web/src/components/SelfRegulatedLearningStudio.tsx` computes the inputs; the class in `packages/core/src/srl/self-regulated-learning-engine.ts` mirrors them.
- **Arabic and RTL:** The forethought score only measures goal-text length, so a goal in any script is accepted; the orientation and attribution choices are English labels.

### MTC-103 Goal attainment scale from -2 to +2

- **Parent / sub-features:** child of MTC-101.
- **What it does:** `calculateGoalAttainmentScale(volitionalEfficiency, isAccurateAttribution, selfEvaluationScore)` returns an integer from -2 to +2, a Kiresuk-style outcome rating of the session. The studio passes `chosenAttr?.controllability === 'controllable'` as the accuracy flag, so choosing an uncontrollable attribution counts as an inaccurate one.
- **Rules and edge cases:**
  - 1. -2 when the attribution is not accurate and the self-evaluation is below 0.5.
  - 2. -1 when volitional efficiency is below 0.4 or self-evaluation is below 0.5 (and the -2 case did not match).
  - 3. +2 when both volitional efficiency and self-evaluation are at least 0.9.
  - 4. +1 when either is at least 0.75; otherwise 0.
  - 5. Rules are checked in the order -2, -1, +2, +1, so a session with volitional 0.95 but self-evaluation 0.4 is -1, not +1.
  - 6. With no attribution chosen the accuracy flag is false, so a learner with self-evaluation under 0.5 sees -2 before reflecting.
- **Data:** no storage. `goalAttainmentScale` on `SRLSessionMetrics`; the self-evaluation input defaults to 0.85 in the studio.
- **API and events:** none.
- **UI:** the reflection tab holds the self-evaluation slider and shows the scale value in the metrics panel.
- **Repo placement:** `packages/core/src/srl/self-regulated-learning-engine.ts`; `apps/web/src/components/SelfRegulatedLearningStudio.tsx`.
- **Dependencies:** MTC-102 for the inputs.
- **Acceptance:**
  - [ ] (0.3, false, 0.4) returns -2.
  - [ ] (0.3, true, 0.9) returns -1.
  - [ ] (0.95, true, 0.95) returns +2.
  - [ ] (0.8, true, 0.6) returns +1.
- **Test plan:** table-driven unit test over the four branches and the order of evaluation.
- **Sources:** `packages/core/src/srl/self-regulated-learning-engine.ts` (`calculateGoalAttainmentScale`, read), `apps/web/src/components/SelfRegulatedLearningStudio.tsx` (reflection tab, read).
- **Baseline:** [x] `packages/core/src/srl/self-regulated-learning-engine.ts` implements the scale.
- **Arabic and RTL:** The attainment scale is a signed integer from -2 to +2; its studio labels are English strings.

### MTC-104 Causal attribution taxonomy

- **Parent / sub-features:** child of 46.01.
- **What it does:** Five canonical attributions give the reflection tab its choices, each tagged by locus, controllability and stability and carrying an `adaptiveScore`. `strategic_effort` scores 1.0 and `focused_perseverance` 0.9. `inherent_genius` is internal, uncontrollable and stable (0.25), `task_impossibility` is external, uncontrollable and stable (0.15), and `arbitrary_luck` is external, uncontrollable and unstable (0.10). The taxonomy follows Weiner's three dimensions.
- **Rules and edge cases:**
  - 1. Only `strategic_effort` and `focused_perseverance` are controllable. Picking either plays the attribution chime and a heavy haptic; picking another plays a light haptic with no chime and the message about a fixed mindset.
  - 2. Each challenge offers four of the five. The Raft scenario omits `arbitrary_luck`; two other scenarios list it, so the choice set differs per challenge.
  - 3. The studio does not store the choice. Reset clears it to null and also sets self-evaluation back to 0.85.
  - 4. The adaptive score feeds the index with weight 0.30, so choosing `inherent_genius` over `strategic_effort` lowers the index by 0.225.
  - 5. The code comment for `arbitrary_luck` describes score 0.1; the other four values are the source of truth for the ordering strategic > perseverance > genius > impossibility > luck.
- **Data:** constant `CANONICAL_CAUSAL_ATTRIBUTIONS`: id, name, locus, controllability, stability, adaptiveScore, plus explanatory text. No table.
- **API and events:** none.
- **UI:** radio-style choice cards on the reflection tab; the toast text differs for controllable and uncontrollable picks.
- **Repo placement:** `packages/core/src/srl/self-regulated-learning-engine.ts`; `apps/web/src/components/SelfRegulatedLearningStudio.tsx` (`handleSelectAttribution`).
- **Dependencies:** MTC-101 consumes the adaptive score.
- **Acceptance:**
  - [ ] The five ids and their locus, controllability and stability values match the table above.
  - [ ] Selecting `strategic_effort` raises the attribution score to 1.0 and phase 3 to complete.
  - [ ] Reset returns the selection to null.
- **Test plan:** unit test of the constant and a component test of the toast text for one controllable and one uncontrollable pick.
- **Sources:** `packages/core/src/srl/self-regulated-learning-engine.ts` (causal attribution taxonomy, read), `apps/web/src/components/SelfRegulatedLearningStudio.tsx` (attribution choices, read).
- **Baseline:** [x] `packages/core/src/srl/self-regulated-learning-engine.ts` holds the taxonomy.
- **Arabic and RTL:** The five canonical attributions are English ids and labels; the locus, controllability and stability tags are enum strings.

### MTC-105 Calibrated challenges, COPES defaults and volitional checkpoints

- **Parent / sub-features:** child of 46.01.
- **What it does:** Four hard-coded challenge scenarios drive the studio: Raft leader election (45 min, frontier), FlashAttention-2 kernel engineering (60 min, mastery), TCA cycle metabolic control (40 min, advanced) and VCG incentive compatibility (50 min, mastery). Each has a COPES default (conditions, operations, products, evaluations, standards), two to three volitional checkpoints with an obstacle, tactic, self-instruction maxim, disruption intensity and recovery efficacy, an expert forethought heuristic and a self-reflection prompt.
- **Rules and edge cases:**
  - 1. The default challenge is `distributed_systems_consensus` and the default goal text mentions Raft ElectionSafety.
  - 2. Each checkpoint has an id with the prefix `vol_`; ticking toggles membership in a Set, so ticking twice unticks.
  - 3. All four challenges default to `mastery_approach`.
  - 4. The challenge list is code, not data. A learner cannot add, edit or delete a challenge, and the topics are advanced technical subjects that may not match the learner's decks.
  - 5. `estimatedSessionMinutes` is shown as information; no timer enforces it.
  - 6. Choosing another challenge does not clear ticked checkpoint ids from state, so ids from the previous challenge stay in the Set and count toward the numerator until Reset.
- **Data:** constant `CALIBRATED_SRL_CHALLENGES` keyed by id. No table.
- **API and events:** none.
- **UI:** a challenge selector and a COPES panel on the forethought tab; checkpoint rows on the performance tab.
- **Repo placement:** `packages/core/src/srl/self-regulated-learning-engine.ts`; `apps/web/src/components/SelfRegulatedLearningStudio.tsx`.
- **Dependencies:** MTC-102 reads the checkpoint count.
- **Acceptance:**
  - [ ] Four challenges exist with the ids listed in this entry.
  - [ ] Every challenge has at least two checkpoints whose ids start with `vol_`.
  - [ ] Ticking a checkpoint twice leaves it unticked.
- **Test plan:** unit test over the constant; component test that ticks and unticks a checkpoint.
- **Sources:** `packages/core/src/srl/self-regulated-learning-engine.ts` (challenge scenarios and COPES defaults, read), `apps/web/src/components/SelfRegulatedLearningStudio.tsx` (challenge tab, read).
- **Baseline:** [x] `packages/core/src/srl/self-regulated-learning-engine.ts` holds the challenges.
- **Arabic and RTL:** challenge text is English only; no RTL layout is specified for the COPES panel.

### MTC-106 FSRS regulatory card export (copy only)

- **Parent / sub-features:** child of 46.01.
- **What it does:** The deck tab builds two cards, one forethought and one self-reflection, with ids `fsrs_srl_<challengeId>_forethought` and `..._reflection`. Each carries a prompt, a tactic rule, a calibration insight, the Zimmerman phase and `recommendedStabilityMultiplier = 1.0 + 0.75 * maturity`. The only action is Copy deck, which writes the JSON array to the clipboard. The cards are not created in any deck.
- **Rules and edge cases:**
  - 1. The multiplier is between 1.0 and 1.75 and is not applied to any FSRS state anywhere in the repo; it is advice text only.
  - 2. Copy uses `navigator.clipboard.writeText` with no permission check or failure handling, so a denied clipboard raises an unhandled rejection and the toast still says copied.
  - 3. Card ids are deterministic per challenge, so copying twice yields identical ids.
  - 4. There is no import path: nothing reads the JSON back.
  - 5. The forethought card embeds the learner's goal text, so exports contain whatever the learner typed.
- **Data:** in-memory `FSRSRegulatoryCard[]`; no row is written to `cards`.
- **API and events:** none. No API call.
- **UI:** deck tab with the two card previews and a Copy deck button; toast 'Copied FSRS Regulatory Flashcards to clipboard!'.
- **Repo placement:** `apps/web/src/components/SelfRegulatedLearningStudio.tsx` (`exportedCards`, `handleCopyDeck`); type in `packages/core/src/srl/self-regulated-learning-engine.ts`.
- **Dependencies:** none. A later import would use the card creation API in 08.
- **Acceptance:**
  - [ ] The export contains exactly two cards with the phases forethought and self_reflection.
  - [ ] The multiplier equals 1.0 + 0.75 * the displayed index.
  - [ ] No `cards` row is created by copying.
- **Test plan:** component test with a stubbed clipboard asserting the JSON; test that a rejected clipboard call is surfaced (currently fails, see MTC-107).
- **Sources:** `apps/web/src/components/SelfRegulatedLearningStudio.tsx`, `packages/core/src/srl/self-regulated-learning-engine.ts`; read.
- **Baseline:** [~] `apps/web/src/components/SelfRegulatedLearningStudio.tsx` exports; nothing persists or applies the multiplier.
- **Arabic and RTL:** exported text is English; JSON keys are ASCII.

### MTC-107 AS-BUILT gaps: no persistence, unused evaluate schema, unreported clipboard failure

- **Parent / sub-features:** gaps for 46.01.
- **What it does:** AS-BUILT: diverges from the surface it sits beside. The SRL studio is a client-only calculator: no API route exists, a refresh loses the session, and no history of maturity over time is kept. `srlEvaluateInputSchema` (forethought, performance and reflection scores each 0 to 10, optional `challengeId`) is exported from core but referenced only by a contract-schema test, and its 0..10 scale differs from the engine's 0..1 scale. These are findings to fix or accept, not wanted behavior.
- **Rules and edge cases:**
  - 1. Built: `/api/srl/sessions` exists (GET history or one session, POST `start` and `complete`) and the studio calls it. `requirePrincipal` is the first call in both handlers and the owner is the principal's actor id.
  - 2. Built: a cycle is a `srl_sessions` row. The studio resumes the open cycle of the challenge it is on, so a reload keeps the plan, and each completed cycle stores the three phase scores and the index they produce, so the index can be trended.
  - 3. `srlEvaluateInputSchema` expects 0..10 while the engine expects 0..1; wiring it as is would silently clamp every score above 1.
  - 4. Copy deck reports success regardless of the clipboard result (MTC-106).
  - 5. The studio and the `SelfRegulatedLearningSession` class duplicate the scoring rules, so a change to one does not reach the other.
  - 6. The page header mixes author citations into user-facing copy.
- **Data:** built: `srl_sessions` (migration 272, inside the reserved 271-276 block) holds the plan as the learner set it, the three phase scores and the index and tier on completion. Every read and write filters by owner, and completing twice is a no-op that keeps the index the learner already saw.
- **API and events:** built: `GET /api/srl/sessions` (newest first, `?limit=`, or `?id=` for one) and `POST /api/srl/sessions` with `action: 'start'` or `action: 'complete'`. Strict schemas, so a body that names an owner is refused. The scores are 0..1, the engine's scale.
- **UI:** built: the studio opens or resumes one cycle per challenge, and a `Save this cycle` button at the end of the reflection phase stores it and reports the stored index and how many cycles are on record. The button stays disabled until a causal attribution is chosen, because that is what closes the reflection phase.
- **Repo placement:** `packages/core/src/srl/self-regulated-learning-engine.ts` (schema and class); `apps/web/src/components/SelfRegulatedLearningStudio.tsx` (duplicate rules); `packages/core/tests/td02-contract-schemas.test.ts` (only reference).
- **Dependencies:** MTC-101 to MTC-106.
- **Acceptance:**
  - [ ] `rg srlEvaluateInputSchema` outside core tests returns no route or UI use until a route is added.
  - [~] A reload restores the open cycle; the studio shows how many cycles are on record, not yet the index over time.
  - [ ] The scale of any new input schema matches the engine (0..1) or documents a conversion.
- **Test plan:** a grep-based guard test for unused exports; a route test once a route exists.
- **Sources:** `packages/core/src/srl/self-regulated-learning-engine.ts`, `apps/web/src/components/SelfRegulatedLearningStudio.tsx`, `packages/core/tests/td02-contract-schemas.test.ts`; read. Not verified: the 0..10 versus 0..1 scale difference (rule 3) and the clipboard behavior (rule 4); the missing route and the schema references were checked.
- **Baseline:** [~] persistence, the route and the studio wiring are built. Still open: `srlEvaluateInputSchema`'s 0..10 scale, the scoring rules duplicated between the studio and the `SelfRegulatedLearningSession` class, and the author citations in the page header.
- **Arabic and RTL:** not applicable.
