# 44.2 Epistemic network analysis (AS-BUILT)

**Status:** reachable - `apps/web/app/epistemic/page.tsx` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Existing entries PLAT-1083, PLAT-1350, PLAT-1412, DISC-962 and the epistemic engine contract describe files and wiring; this file records computation rules and failure modes in `packages/core/src/epistemic/ena-engine.ts` and `apps/web/src/server/handlers/epistemic/route.ts`.

### RSN-111 Stanza co-occurrence accumulation and the ignored window setting

- **Parent / sub-features:** RSN (epistemic). Children: RSN-112, RSN-113, RSN-114.
- **What it does:** the engine reads a discourse transcript, slides a window over each conversation, and counts how often two epistemic codes appear together. The result is a symmetric matrix, an upper-triangle vector and a weighted edge list.
- **Rules and edge cases:**
  1. Utterances are sorted by `lineIndex` and grouped by `conversationId`, so windows never span two conversations.
  2. For each utterance the window holds that utterance and the previous three. Each distinct code pair in the window adds 1 once per window position, so a pair that persists across overlapping windows is counted several times.
  3. AS-BUILT: `windowSize` and `windowType` exist in `StanzaWindowConfigSchema` (size 2 to 10, three types) and the handler accepts `config`, but `buildEpistemicDiscourseModel` has no config parameter and calls the accumulator with its default of size 4 and `moving_stanza`. A request that sets `config` changes nothing, and `windowType` is not read anywhere in the function.
  4. Applied codes that are not in the supplied code list are dropped without a warning.
  5. Edge weight is the count divided by the largest count, rounded to 2 decimals. If every count is 0 the weight is 0.
  6. With fewer than two codes the matrix has no pairs and the vector is empty.
- **Data:** no table. Types `DiscourseUtterance` (id, unitId, conversationId, lineIndex, timestamp, speaker, text, appliedCodes) and `CoOccurrenceEdge`.
- **API and events:** `POST /api/epistemic` with `action: 'build_model'` (the default action).
- **UI:** `apps/web/app/epistemic/page.tsx`, `EpistemicNetworkStudio.tsx`, `EpistemicNetworkHUD.tsx`.
- **Repo placement:** `packages/core/src/epistemic/ena-engine.ts` (`accumulateStanzaCoOccurrences`), handler above, tests `packages/core/tests/ena-engine.test.ts`.
- **Dependencies:** PLAT-1083, DISC-962.
- **Acceptance:**
  - [ ] Two conversations with the same codes never produce a cross-conversation pair.
  - [ ] A `config` of `{ windowSize: 2 }` changes the matrix, or the field is removed from the request schema.
  - [ ] An unknown applied code id is reported in the response, not silently dropped.
- **Test plan:** unit test on a three-utterance fixture and on a windowSize 2 request; handler test posting `config`.
- **Sources:** `ena-engine.ts`, `epistemic/route.ts`, `packages/core/tests/ena-engine.test.ts` (read).
- **Baseline:** [~] accumulation works; the configurable window is accepted but not applied.
- **Arabic and RTL:** utterance text is stored but not analysed; the codes are applied by the caller, so Arabic transcripts work if pre-coded.

### RSN-112 Projection and trajectory are fixed heuristics

- **Parent / sub-features:** RSN-111. Children: none.
- **What it does:** the engine places the learner's discourse on two axes and draws four trajectory points. The numbers look like a dimensionality reduction but are fixed weights and constants.
- **Rules and edge cases:**
  1. The test title in `apps/web/tests/epistemic-studio-integration.test.ts` says "SVD coordinates". The code computes a dot product of the normalised vector with two hand-set loading vectors built from code categories, not an SVD.
  2. Axis 1 adds 0.7 for each code pair that includes a `domain_knowledge` code and subtracts 0.7 when it includes `epistemic_practice`. Axis 2 adds 1.0 for `metacognitive_regulation`, 0.4 for `cognitive_process`, and subtracts 0.3 for an `epistemic_practice` and `domain_knowledge` pair in that order.
  3. `varianceExplainedDim1` is the constant 42.5 and `varianceExplainedDim2` is 28.3, whatever the input.
  4. The interpretation sentence is chosen by four threshold branches on the two coordinates (for example both above 0.5 and 0.3), with a default of "Balanced multi-faceted epistemic stance".
  5. The first two trajectory points are the final coordinates shifted by fixed offsets (minus 0.3 and minus 0.2, then minus 0.1 and plus 0.1), with density scaled by 0.5 (floor 0.1) and 0.8 and fixed text for the strongest connection. The expert point is fixed at (0.65, 0.45) with density 0.85. They do not come from the first or middle thirds of the transcript, despite their labels.
  6. The normalised vector is the upper triangle scaled to unit length; a zero vector stays all zeros.
- **Data:** `DimensionalProjection` and `EpistemicTrajectoryPoint` objects inside the model; not stored.
- **API and events:** returned in `model.projection` and `model.trajectory`.
- **UI:** the HUD and studio plot the points.
- **Repo placement:** `ena-engine.ts` (`normalizeNetworkSphere`, `projectEpistemicSpace`, `buildEpistemicDiscourseModel`).
- **Dependencies:** RSN-111.
- **Acceptance:**
  - [ ] The studio labels the early and middle points as illustrative, or computes them from transcript thirds.
  - [ ] The variance values are removed or computed.
  - [ ] An all-zero vector yields (0, 0) and the balanced interpretation.
- **Test plan:** unit tests on fixed vectors for each interpretation branch.
- **Sources:** `ena-engine.ts`, `epistemic/route.ts` (read).
- **Baseline:** [~] shipped as a deterministic heuristic; labels overstate what is computed.
- **Arabic and RTL:** interpretation sentences are English constants.

### RSN-113 Gap detection and the maturity score

- **Parent / sub-features:** RSN-111. Children: none.
- **What it does:** the model compares the learner's weighted edges with a fixed expert edge list, reports where the learner is weaker by more than a threshold, and folds density and gap size into a 10 to 100 score.
- **Rules and edge cases:**
  1. A gap is listed only when expert weight minus learner weight is above 0.25.
  2. Only pairs in the expert list are checked. A learner connection the experts lack is never reported.
  3. The expert list is four constant edges (weights 0.9, 0.85, 0.8 and 0.75) unless a caller passes `expertBenchmarkEdges`; the handler does not, so it always uses the constant, whatever the domain.
  4. Edge keys are `source--target` in list order, so a reversed pair in learner edges is not matched. Whether a pair matches therefore depends on the code-list order.
  5. Gaps are sorted by magnitude, largest first. The prompt text has two special cases keyed on substrings of the code ids.
  6. Score is round(density x 100 x 0.45 + (100 minus average gap x 100) x 0.55), clamped to 10 to 100, so even an empty transcript scores at least 10 and no gaps scores 55 plus the density share.
- **Data:** `SubtractiveGapItem` objects inside the model.
- **API and events:** `model.subtractiveGaps` and `model.overallMaturityScore` in the build response.
- **UI:** gap list and score in the studio.
- **Repo placement:** `ena-engine.ts` (`detectEpistemicGaps`, score in `buildEpistemicDiscourseModel`).
- **Dependencies:** RSN-111.
- **Acceptance:**
  - [ ] A learner edge at or above the expert weight produces no gap.
  - [ ] A custom code order that reverses a pair still matches, or the limitation is documented.
  - [ ] An empty transcript returns score 10.
- **Test plan:** unit tests on the 0.25 boundary and an empty input.
- **Sources:** `ena-engine.ts`, `packages/core/tests/ena-engine.test.ts` (read).
- **Baseline:** [~] works for the standard code set only.
- **Arabic and RTL:** prompts are English and name codes by label.

### RSN-114 One shared model for every caller, and the bridge

- **Parent / sub-features:** RSN-111. Children: none.
- **What it does:** the epistemic handler keeps one model in process memory. Every `build_model` call overwrites it, `GET` returns it, and `bridge_curriculum` reads it, not the caller's input.
- **Rules and edge cases:**
  1. AS-BUILT: `activeModel` is a module-level object seeded with a sample about Amdahl's law, built when the module loads. `Object.assign` replaces its fields on each build.
  2. Two users of one server share it, so one learner's POST changes what another learner's GET returns. It resets to the sample on restart.
  3. A build without `utterances`, `codes`, `title` or `domain` reuses the current model's value for each, so an omitted field means "keep whatever the last caller sent". The model id is always kept.
  4. `bridge_curriculum` uses `baseMastery` (default 0.75) and the stored model's density: multiplier = 0.8 + density x 0.5, modulated mastery = base x multiplier, capped at 1.0, both rounded to 2 decimals. It ignores any utterances in the request.
  5. A density of 1 gives multiplier 1.3; a density of 0 gives 0.8, so mastery can go down.
  6. Nothing is written to the database and there is no per-user key.
- **Data:** module variable `activeModel`; no table.
- **API and events:** `GET /api/epistemic`, `POST /api/epistemic` (`build_model`, `bridge_curriculum`). Bodies validated by `EpistemicActionSchema`.
- **UI:** the studio reads and writes this one model.
- **Repo placement:** `apps/web/src/server/handlers/epistemic/route.ts`; tests `apps/web/tests/epistemic-studio-integration.test.ts` (GET, recompute, bridge cases).
- **Dependencies:** RSN-111, DISC-962.
- **Acceptance:**
  - [ ] Two sequential POSTs from different callers do not change each other's GET, or the spec states the shared model is intended for a single-user host.
  - [ ] `bridge_curriculum` accepts a model or utterances in its own body.
  - [ ] A density 0 case is covered by a test that asserts mastery drops to 0.8 times base.
- **Test plan:** handler tests with interleaved callers; unit test on the multiplier bounds.
- **Sources:** `epistemic/route.ts`, `ena-engine.ts`, `apps/web/tests/epistemic-studio-integration.test.ts` (read).
- **Baseline:** [~] works for a single-user local host; unsafe as a multi-user server design.
- **Arabic and RTL:** no direction-specific behavior.
