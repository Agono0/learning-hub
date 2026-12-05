# 39-04 Apprenticeship path

**Status:** reachable - `apps/web/app/apprenticeship/page.tsx` exists and the import graph reaches it; `packages/core/tests/cognitive-apprenticeship-engine.test.ts` imports it; not driven in a browser.

Scope: the six-stage cognitive apprenticeship path in `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (content in `packages/core/src/apprenticeship/content.ts`, barrel `packages/core/src/apprenticeship/index.ts`). Entry IDs APT-401 to APT-404. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation (the learner explains to a simulated peer) and spec 21 owns tutoring. Here the learner watches an expert, answers prompts and reflects, all against fixed content. Scoring formulas for progress are in `07-apprenticeship-progress.md`; this file covers the path and its content.

### APT-401 Calibrated apprenticeship suites and the six stages

- **Parent / sub-features:** APT. Children: APT-402, APT-403, APT-404.
- **What it does:** `CALIBRATED_APPRENTICESHIP_SUITES` (in `content.ts`, re-exported by the engine file and the barrel) holds three suites keyed by id: `distributed_consensus_raft` (Raft consensus), `zero_knowledge_snarks` (zk-SNARK circuit design) and `aerospace_fault_tolerant_gnc` (Kalman fusion for guidance). A `CognitiveApprenticeshipSuite` has an expert persona, a problem context, a target mastery outcome, `traces`, `principles`, `prompts` and `reflectionContrasts`. The path runs through six stages typed as `ApprenticeshipStage`: modeling, coaching, scaffolding, articulation, reflection, exploration.
- **Rules and edge cases:**
  - 1. The session constructor throws `Unknown cognitive apprenticeship suite: <id>` for a bad id; the web handler turns the same case into a 404.
  - 2. The studio instead falls back to `distributed_consensus_raft` for an unknown selected id, so the two entry points disagree on a bad id.
  - 3. Suite sizes differ: Raft has 3 traces, 4 principles, 2 prompts and 2 reflection contrasts; zk-SNARKs has 2, 3, 1 and 1; the GNC suite has 1, 2, 1 and 1 (counted from ids in `content.ts`). Progress percentages therefore move in very different steps per suite.
  - 4. The stage is a value the caller sets (`setCurrentStage`), not one the engine advances. A learner can sit in "exploration" without finishing earlier stages.
  - 5. Content is English text about technical subjects with no review record in the repo; a factual error in a trace is a content bug, not a code bug.
- **Data:** TypeScript constants. No table or migration.
- **API and events:** Served read-only by `GET /api/apprenticeship` in `apps/web/src/server/handlers/apprenticeship/route.ts`, which returns `{ ok: true, suites }`. No events.
- **UI:** `apps/web/app/apprenticeship/page.tsx` mounts `CognitiveApprenticeshipStudio` with tabs `traces`, `articulation`, `reflection` and `deck`.
- **Repo placement:** core `packages/core/src/apprenticeship/`; handler above; component `apps/web/src/components/CognitiveApprenticeshipStudio.tsx`; tests `packages/core/tests/cognitive-apprenticeship-engine.test.ts`.
- **Dependencies:** none outside the package; `zod` is not used here.
- **Acceptance:**
  - [x] The Raft suite has 3 traces and 4 principles (asserted in the engine test).
  - [ ] An unknown suite id behaves the same in the studio, the engine and the handler.
  - [ ] The stage advances from readiness gates, not only from a manual selector.
- **Test plan:** existing suite tests for Raft, zk-SNARKs and GNC; add a bad-id parity test across the three entry points.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read); `packages/core/src/apprenticeship/content.ts` (read); `apps/web/src/server/handlers/apprenticeship/route.ts` (read); `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (read).
- **Baseline:** [x] implemented in the engine, `content.ts`, the handler and the studio; bad-id parity is [ ].
- **Arabic and RTL:** content is English only; formulas such as `Timeout ~ Uniform(T, 2T)` stay left to right inside any right-to-left layout.

### APT-402 Expert think-aloud traces

- **Parent / sub-features:** APT-401.
- **What it does:** A trace (`ExpertThinkAloudTrace`) is one step of an expert's reasoning: step number, title, a `ThinkAloudPhase` (orientation, decomposition, execution, validation, backtracking), the observable action, the tacit heuristic, tradeoffs considered, rejected alternatives with reasons, and a metacognitive self-correction. The learner steps through traces in the traces tab. `observeTrace(traceId)` records a trace as seen and returns true, or returns false for an id that is not in the suite.
- **Rules and edge cases:**
  - 1. Observing is recorded in a set, so viewing the same trace twice counts once.
  - 2. An unknown trace id returns false and changes nothing; the caller must check the result.
  - 3. Observation says only that a trace was opened. It does not check that the learner read it, so skipping through the list in seconds still satisfies the coaching gate.
  - 4. The suite with one trace (GNC) satisfies "all traces seen" after a single click.
  - 5. The studio keeps `activeTraceIndex` in React state, so a reload returns to trace 0 and forgets every observed trace.
- **Data:** `observedTraceIds` is a `Set<string>` in the studio and in the engine session. Not stored.
- **API and events:** The `metrics` action of `POST /api/apprenticeship` takes `observedTraceIds` (max 64 ids, deduplicated).
- **UI:** Traces tab with a step selector; states: first trace, mid-list, all observed. Offline: the bundled corpus renders if the API fails.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`observeTrace`); `CognitiveApprenticeshipStudio.tsx`.
- **Dependencies:** APT-401.
- **Acceptance:**
  - [x] `observeTrace('trace_raft_step1_election')` returns true and an unknown id returns false.
  - [ ] A trace counts as observed only after a minimum dwell time or a scroll to its end.
  - [ ] The studio restores the active trace after reload.
- **Test plan:** engine test already covers the true path; add the false path and a duplicate observation; component test for restore once persistence exists (APT-801).
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read); `packages/core/src/apprenticeship/content.ts` (read, trace ids); `packages/core/tests/cognitive-apprenticeship-engine.test.ts` (read).
- **Baseline:** [x] `observeTrace` implemented; dwell checking and restore are [ ].
- **Arabic and RTL:** step numbers use the locale digit setting; the persona name is a proper noun. Trace layout needs to mirror in right-to-left locales.

### APT-403 Stage readiness gates

- **Parent / sub-features:** APT-401. Related: APT-702 (fading index).
- **What it does:** `ApprenticeshipMetrics.stageReadiness` is a record of six booleans telling the studio which stages are earned: modeling when at least one trace is observed; coaching when all traces are observed; scaffolding when at least one articulation was answered; articulation when the number of answers reaches the prompt count; reflection when at least one reflection is completed; exploration when the fading index is 0.7 or more and every reflection contrast is completed. The handler computes the same six values for externally held state.
- **Rules and edge cases:**
  - 1. The gates are informational. Nothing stops `setCurrentStage('exploration')`.
  - 2. The articulation gate compares the count of answers, not the count of different prompts answered, so repeated answers to one prompt can satisfy it in the engine session (see APT-704).
  - 3. The exploration gate needs fading 0.7. At stage weight 0.65 (articulation) the best fading is `0.65*0.6 + 0.4` = 0.79, so the gate is reachable before the exploration stage is selected; at stage "reflection" the value is 0.91.
  - 4. The engine session and the handler duplicate the six rules, so a change must be made twice.
  - 5. Readiness is recomputed on every call; leaving a gate once met is not remembered.
- **Data:** `stageReadiness: Record<ApprenticeshipStage, boolean>` in the metrics object. Not stored.
- **API and events:** `POST /api/apprenticeship` with `action: 'metrics'` returns `{ ok, metrics }`.
- **UI:** Stage chips in the studio header show earned and not earned states.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`getMetrics`); handler `computeApprenticeshipMetrics` in `apprenticeship/route.ts`.
- **Dependencies:** APT-402, APT-404, APT-702.
- **Acceptance:**
  - [x] Observing all traces turns the coaching gate on.
  - [ ] The handler calls one shared readiness function instead of a copy of the rules.
  - [ ] The studio refuses to select a stage whose previous gate is unmet, or warns when it is skipped.
- **Test plan:** engine test with partial and full observation; handler test that engine and handler agree for the same inputs.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read, `getMetrics`); `apps/web/src/server/handlers/apprenticeship/route.ts` (read, `computeApprenticeshipMetrics`).
- **Baseline:** [~] gates exist in two places; sharing and enforcement are [ ].
- **Arabic and RTL:** no direction-specific behavior in the gates.

### APT-404 Articulation prompts and scored options

- **Parent / sub-features:** APT-401. Related: APT-501 (free-form side), APT-701.
- **What it does:** Each `ApprenticeArticulationPrompt` ties to a trace step and offers fixed options (`ArticulationOption`) with a `tacitAlignmentScore` from 0 to 1, a diagnostic feedback string and, for the good option, a `principleId`. `submitArticulation(promptId, optionId)` looks both up, records the score, and when the option has a `principleId` and a score of 0.8 or more it unlocks that principle once. The result has `score`, `isAccurate` (score 0.8 or more), feedback, the unlocked principle, the new participation level and the fading index.
- **Rules and edge cases:**
  - 1. A bad prompt id or option id throws an `Error`; the studio must only offer known ids.
  - 2. Seeded options score 1.0 for the expert answer and between 0.05 and 0.2 for distractors, so scoring is effectively right or wrong.
  - 3. Only some principles have a unlocking option: Raft has 2 of 4, zk-SNARKs 1 of 3 and GNC 1 of 2 (from `principleId` lines in `content.ts`). The other principles can never be unlocked by an answer.
  - 4. `GET /api/apprenticeship` returns every option with its `tacitAlignmentScore` and feedback, so the correct answer is readable in the network response before the learner chooses.
  - 5. Choosing again after a wrong answer is allowed in the engine and appends another score.
- **Data:** `articulationScores: number[]` in the session; the studio keeps `articulationAnswers` keyed by prompt id with `{ optionId, score, principleId }`.
- **API and events:** Scores are sent as an array in the `metrics` action (each 0 to 1, max 64).
- **UI:** Articulation tab: option list, feedback panel, unlock toast with a tone for success, alert or unlock.
- **Repo placement:** `cognitive-apprenticeship-engine.ts` (`submitArticulation`); `content.ts` (options); `CognitiveApprenticeshipStudio.tsx`.
- **Dependencies:** APT-401, APT-402.
- **Acceptance:**
  - [x] Option `opt_raft_p1_shatter` scores 1.0 and unlocks `principle_randomized_symmetry_breaking`.
  - [ ] The corpus endpoint withholds option scores until an option is chosen.
  - [ ] Every principle in every suite has an option that can unlock it, or is marked reflection-only.
- **Test plan:** engine tests exist for the Raft first prompt; add a test that lists principles with no unlocking option per suite.
- **Sources:** `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read, `submitArticulation`); `packages/core/src/apprenticeship/content.ts` (read, option scores and `principleId`); `apps/web/src/server/handlers/apprenticeship/route.ts` (read, GET).
- **Baseline:** [x] scoring and unlock implemented; answer hiding and full unlock coverage are [ ].
- **Arabic and RTL:** option text is English; lists must mirror in right-to-left locales and keep technical terms in Latin script.

### APT-408 Reflection contrasts are self-attested and their question is never shown

- **Parent / sub-features:** APT-401. Related: APT-403 (exploration gate), APT-505 (ungraded articulation box).
- **What it does:** Each suite carries reflection contrasts with an aspect, a novice approach, an expert approach, a mental model shift, a `reflectionQuestion` and a golden insight (Raft 2, zk-SNARKs 1, aerospace GNC 1). The studio's third tab shows the aspect, the two approaches, the model shift and the golden insight, then a "Mark Reflected" button that toggles the contrast id in `completedReflectionIds`. The `reflectionQuestion` text is not rendered anywhere in the studio, and no field accepts the learner's answer. Completing every contrast is half of the exploration gate (APT-403).
- **Rules and edge cases:**
  - 1. A contrast counts as reflected on one click with no input, so the exploration gate can be met by clicking one button per contrast.
  - 2. The click is a toggle: a second click removes the contrast, so the count can fall again.
  - 3. Both the check and the uncheck play the success tone and a light haptic; an uncheck should not sound like progress.
  - 4. The question must be shown before the button is enabled, and the answer must be kept as text on the contrast, with an optional self rating of 1 to 5 against the golden insight.
  - 5. Grading of that answer is out of scope here; it belongs with the explanation features in spec 28 and tutoring in spec 21. Until then the entry is recorded as "answered", never as "correct".
  - 6. The metrics call sends only `completedReflectionIds`, so the server cannot tell an answered contrast from a clicked one.
- **Data:** Proposed `reflectionAnswers: Record<contrastId, { text: string, rating?: 1|2|3|4|5 }>` in studio state. Today only `completedReflectionIds: Set<string>` exists.
- **API and events:** `POST /api/apprenticeship` with `action: 'metrics'` takes `completedReflectionIds`; keep it and derive it from contrasts with a non-empty answer.
- **UI:** Reflection tab: question line above the two approach cards, a textarea, then "Mark Reflected" disabled until the textarea has text. Silent uncheck.
- **Repo placement:** `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (`handleToggleReflection`, reflection tab); contrast data in `packages/core/src/apprenticeship/content.ts`.
- **Dependencies:** APT-401, APT-403, APT-505, APT-801.
- **Acceptance:**
  - [ ] The `reflectionQuestion` of the open contrast is visible on the reflection tab.
  - [ ] "Mark Reflected" does nothing while the answer is empty.
  - [ ] Unchecking a contrast plays no success tone.
  - [ ] The exploration gate counts only contrasts with an answer.
- **Test plan:** extend `apps/web/tests/apprenticeship-studio-integration.test.ts` to assert the question text appears in the reflection tab markup; add an engine or handler test that metrics with zero ids keeps `reflection` false.
- **Sources:** `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (read, `handleToggleReflection`, reflection tab, `localMetrics`); `packages/core/src/apprenticeship/content.ts` (read, `reflectionContrasts`, 4 `reflectionQuestion` fields)
- **Baseline:** [~] contrast content and the toggle exist; question display and answers are [ ].
- **Arabic and RTL:** the question and the answer box follow the document direction; golden insight formulas stay left to right inside the text.
