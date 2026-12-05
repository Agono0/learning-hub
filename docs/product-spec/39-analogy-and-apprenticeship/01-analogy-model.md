# 39-01 Analogy model

**Status:** reachable - `apps/web/app/analogy/page.tsx` exists and the import graph reaches it; `packages/core/tests/structure-mapping-engine.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Scope: the data model and scoring of the analogical transfer engine in `packages/core/src/analogy/structure-mapping-engine.ts` (barrel `packages/core/src/analogy/index.ts`). Entry IDs APT-101 to APT-104. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation (a learner explaining to a simulated peer) and spec 21 owns tutoring. This folder owns the two studios that teach by structure: analogical transfer and cognitive apprenticeship. Card-level analogy fields and the limit sentence on a shared analogy belong to ELB-005 in `10-learning-integration/16-explanation-and-representation.md`; this file does not restate them.

### APT-101 Analogical transfer suite data model

- **Parent / sub-features:** APT (analogy and apprenticeship). Children: APT-102, APT-103, APT-104.
- **What it does:** Defines the shape of one teachable analogy. An `AnalogicalTransferSuite` holds a `targetProblem`, two `baseAnalogs`, a `convergenceSchema`, a `falseAnalogyDecoy` and `keyRelationalAlignments`, a map from a base entity id to the target entity id it must be paired with. Each scenario (`AnalogDomainScenario`) lists `entities` (`DomainEntity`: id, name, role, surfaceAttributes) and `predicates` (`RelationalPredicate`: id, predicateType, predicateName, source and target entity ids, higherOrderExplanation). The learner never sees a blank page; every suite is a closed, checkable puzzle.
- **Rules and edge cases:**
  - 1. `predicateTypeSchema` is a closed enum of six values: `causal_result`, `enabling_condition`, `preventing_condition`, `proportional_relation`, `central_attraction`, `hierarchical_part_of`. A suite using any other type fails type checking.
  - 2. Entity matching is by id through `keyRelationalAlignments`, so renaming an entity id in a base analog without updating that map makes every correct mapping count as wrong.
  - 3. Predicate matching compares only `predicateType`, not names, so two target predicates of the same type are interchangeable for scoring.
  - 4. A suite with an empty `keyRelationalAlignments` scores entity accuracy 0 for every attempt, because the engine divides by the key count and returns 0 when it is zero.
  - 5. Surface attributes are display data. They are never read by the scorer, so a suite cannot reward surface matching or penalise it through them.
- **Data:** TypeScript interfaces and zod enum in memory only. No table and no migration. Suites are constants in `CALIBRATED_ANALOGICAL_SUITES`.
- **API and events:** None. The module is pure core code, exported through `packages/core/src/analogy/index.ts`. No event is emitted.
- **UI:** Rendered by `apps/web/src/components/AnalogicalTransferStudio.tsx` on `apps/web/app/analogy/page.tsx`.
- **Repo placement:** core `packages/core/src/analogy/structure-mapping-engine.ts`; tests `packages/core/tests/structure-mapping-engine.test.ts`.
- **Dependencies:** `zod`; APT-201 for the content bank.
- **Acceptance:**
  - [ ] A suite whose `keyRelationalAlignments` names an entity id missing from the target problem is rejected when the suite is loaded.
  - [ ] Every shipped suite has two base analogs, one decoy and at least two predicates per scenario.
  - [ ] Changing a surface attribute never changes a score.
- **Test plan:** unit test that loads each shipped suite and checks every alignment key and value resolves to a real entity id; unit test that scores are identical with surface attributes blanked.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, types and `CALIBRATED_ANALOGICAL_SUITES`); `packages/core/src/analogy/index.ts` (read).
- **Baseline:** [~] types and three suites exist in `structure-mapping-engine.ts`; no load-time validation of alignment keys exists.
- **Arabic and RTL:** no direction-specific behavior in the model. Entity names are plain strings; translated suites would keep ids in Latin.

### APT-102 Structure mapping score

- **Parent / sub-features:** APT-101 (model). Related: APT-104 (forecasts), APT-302 (counting failure).
- **What it does:** `evaluateStructureMappingAttempt(suite, attempt)` turns a learner's pairing into numbers. It picks the chosen base analog (falling back to the first base when the id is unknown), counts entity pairs that match `keyRelationalAlignments`, counts base predicates that have a mapped target predicate of the same type, and combines them into `systematicityScore = round(entityAccuracy * 40 + predicateAccuracy * 60)`. It also returns `misalignedEntities` (base entity ids that were paired wrongly) and `missingPredicates` (names of base predicates with no valid mapping), then a feedback line chosen by band: 80 or more with maturity 70 or more is "Exceptional", 50 or more "Intermediate", otherwise "Surface-Level Fixation".
- **Rules and edge cases:**
  - 1. Relational mapping carries 60 points and entity mapping 40, so correct entity pairs with no predicate mapping can reach at most 40.
  - 2. A pair for a base entity that has no key is counted as misaligned, not ignored.
  - 3. A predicate mapping counts only if its target predicate id exists in the target problem and has the same type as the base predicate.
  - 4. An unknown `selectedBaseAnalogId` silently scores against base 0 and does not return an error.
  - 5. A direct caller that scores an empty attempt gets systematicity 0 and the surface-fixation message. The studio blocks this case: its Evaluate button is disabled until at least one entity is mapped and the schema text is not blank.
- **Data:** Output type `MappingEvaluationTelemetry` (entityAlignmentAccuracy, predicatePreservationAccuracy, systematicityScore, misalignedEntities, missingPredicates, feedbackMessage and the fields in APT-104). Not stored.
- **API and events:** Pure function, no route. Studio calls it through `AnalogicalTransferSession.evaluateCurrentMapping` (APT-103).
- **UI:** The studio shows the score badge, misaligned entities and feedback after the Evaluate button.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` function `evaluateStructureMappingAttempt`; tests in `packages/core/tests/structure-mapping-engine.test.ts`.
- **Dependencies:** APT-101.
- **Acceptance:**
  - [x] A perfect pairing of the fortress analog onto the tumor problem scores systematicity 100 (asserted in the session test).
  - [x] A pairing that swaps fortress and healthy tissue scores below 40 and lists `ent_fortress` as misaligned.
  - [x] The studio keeps Evaluate disabled until one entity is mapped and the schema box has text.
  - [ ] The core evaluator returns a neutral message, not the surface-fixation text, for an empty attempt.
- **Test plan:** the existing perfect, faulty and hydraulic cases; add an empty-attempt case and an unknown-base-id case in the core evaluator.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, `evaluateStructureMappingAttempt`); `packages/core/tests/structure-mapping-engine.test.ts` (read).
- **Baseline:** [x] implemented in `structure-mapping-engine.ts`; the neutral empty-attempt message in the core is [ ].
- **Arabic and RTL:** feedback strings are English literals; numerals are formatted by the studio, not the engine.

### APT-103 Analogical transfer session state

- **Parent / sub-features:** APT-101. Related: APT-201 (suite selection), APT-202 (card export).
- **What it does:** `AnalogicalTransferSession` keeps one learner's working state: current suite id, selected base analog index, `activeEntityMappings`, `activePredicateMappings`, the schema text, `lastTelemetry`, `suiteHistory` and `completedSuiteIds`. Methods are `selectSuite`, `selectBaseAnalog`, `setEntityMapping`, `setPredicateMapping`, `setSchemaText` and `evaluateCurrentMapping`. A suite counts as completed when systematicity reaches 70 or more and it is not already in the list.
- **Rules and edge cases:**
  - 1. `selectSuite` with an unknown id does nothing and gives no error, so the studio keeps showing the old suite.
  - 2. `selectSuite` clears mappings, schema text and last telemetry; `selectBaseAnalog` clears mappings but keeps the schema text.
  - 3. Mappings are stored as a record, so setting the same base entity twice overwrites rather than adds.
  - 4. `evaluateCurrentMapping` passes a fixed `confidenceScore` of 5 and `timeSpentMs` of 14000 to the scorer, whatever the learner did.
  - 5. `getState()` returns a shallow copy; the nested records are the live objects, so a caller that edits them changes the session.
  - 6. A completed suite stays completed if a later attempt scores lower.
- **Data:** `AnalogicalSessionState`, in memory in the studio component. Nothing is saved when the page closes.
- **API and events:** None.
- **UI:** `AnalogicalTransferStudio` holds the session in React state and copies the object after each mutation to force a re-render.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` class `AnalogicalTransferSession`; UI `apps/web/src/components/AnalogicalTransferStudio.tsx`.
- **Dependencies:** APT-102.
- **Acceptance:**
  - [x] Selecting the hydraulic suite makes `base_water_pipes` the selected base analog.
  - [x] A 100-point attempt adds the suite id to `completedSuiteIds`.
  - [ ] `getState()` returns a deep copy so callers cannot mutate session records.
- **Test plan:** the existing state-machine test; add a mutation-isolation test and a lower-score-after-completion test.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read); `packages/core/tests/structure-mapping-engine.test.ts` (read, session describe block); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, session handlers).
- **Baseline:** [x] implemented; deep-copy state is [ ].
- **Arabic and RTL:** no direction-specific behavior in the state machine.

### APT-104 Schema maturity, transfer forecast and stability bonus

- **Parent / sub-features:** APT-102. Related: APT-202 (cards use the bonus), APT-303 (gaming of maturity).
- **What it does:** After the mapping score, the engine derives three more numbers. Schema maturity compares the learner's written schema with the suite's `abstractSolution` and `abstractObstacle` text. `spontaneousTransferProbability = 0.25 + systematicity/100 * 0.45 + maturity/100 * 0.25`, rounded to two places. `fsrsStabilityBonus = 1.3 + systematicity/100 * 1.2`, so a perfect score gives 2.5. `surfaceFeatureDisparity` is a constant 0.85.
- **Rules and edge cases:**
  - 1. Maturity is capped at 100; the token term is `matches / max(1, min(tokenCount, 8)) * 60` and systematicity adds up to 40.
  - 2. Only words longer than four characters count, and a match is a plain substring test on the lower-cased schema text.
  - 3. The forecast is a heuristic of the engine, not a measured probability for this learner. Copy that calls it a prediction overstates it.
  - 4. The bonus range of 1.30 to 2.50 holds only while systematicity stays between 0 and 100 (see APT-302).
  - 5. The disparity value never varies, so it carries no information about the pair.
- **Data:** Fields on `MappingEvaluationTelemetry`. Not stored.
- **API and events:** None.
- **UI:** Maturity and forecast are shown in the studio evaluation panel; the forecast is also printed on the exported card back.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts`; tests in `packages/core/tests/structure-mapping-engine.test.ts`.
- **Dependencies:** APT-102, APT-101.
- **Acceptance:**
  - [ ] The studio labels the forecast as an estimate from the mapping, not a prediction of the learner's real-world transfer.
  - [ ] A schema text of one unrelated sentence scores maturity at or below 40 on a zero-mapping attempt.
  - [x] A perfect mapping with a matching schema yields a stability bonus of 2.5.
- **Test plan:** table test of systematicity values 0, 50, 100 against the three formulas; copy check in the studio test.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, steps 4 to 7 of the evaluator).
- **Baseline:** [x] formulas implemented in `structure-mapping-engine.ts`; estimate labelling is [ ].
- **Arabic and RTL:** schema matching is English substring matching; an Arabic schema text would score maturity 0 on token matches. See APT-804.
