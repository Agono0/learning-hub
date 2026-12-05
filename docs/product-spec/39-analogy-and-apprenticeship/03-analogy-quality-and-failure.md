# 39-03 Analogy quality and failure modes

**Status:** reachable - `apps/web/app/analogy/page.tsx` exists and the import graph reaches it; `packages/core/tests/structure-mapping-engine.test.ts` imports it; not driven in a browser.

Scope: where the analogy engine and its studio can mislead a learner or award a score the learner did not earn. Every entry is checked against `packages/core/src/analogy/structure-mapping-engine.ts` and `apps/web/src/components/AnalogicalTransferStudio.tsx`. Entry IDs APT-301 to APT-306. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation and spec 21 owns tutoring. ELB-005 owns the limit sentence on a card analogy. Where this file says "the formula" it points to APT-102 and APT-104 rather than repeating them.

### APT-301 False-analogy decoy is shown but never tested

- **Parent / sub-features:** APT-201 (suites). Related: APT-304.
- **What it does:** Each suite carries a `FalseAnalogyDecoy` (decoyId, decoyDomain, decoyTitle, narrative, `surfaceMatchingEntities`, `brokenPredicateReason`, `noviceTrapExplanation`). The studio tab `false_analogy_crucible` prints the decoy, its surface keywords, why its relation fails and why novices fall for it. The learner reads it. Nothing asks the learner to pick it out or to say why it fails, and no score depends on it.
- **Rules and edge cases:**
  - 1. `StructureMappingAttempt.decoyRejectionRationale` is an optional field in the type and the route schema, and the studio never collects it.
  - 2. `evaluateStructureMappingAttempt` does not read the field, so supplying it changes no number.
  - 3. A learner can reach 100 systematicity without ever opening the decoy tab, so the "reject surface analogies" claim in the page header is taught but not measured.
  - 4. The decoy text is fixed per suite, so a learner who has read it once can repeat it from memory.
- **Data:** `falseAnalogyDecoy` on each suite; `decoyRejectionRationale?: string` on the attempt. Neither is stored.
- **API and events:** None today. A graded decoy step would add the rationale to the attempt payload and an event `analogy.decoy_judged`.
- **UI:** Decoy inspector tab. Needed state: a choice between the true base and the decoy, then a rationale box; empty, evaluated and revealed states.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts`; `apps/web/src/components/AnalogicalTransferStudio.tsx`; tests `packages/core/tests/structure-mapping-engine.test.ts`.
- **Dependencies:** APT-102; APT-304 for the unused inputs.
- **Acceptance:**
  - [x] The decoy inspector shows the surface-matching words and the broken-relation reason.
  - [ ] A learner must pick the decoy out before the suite can be marked complete.
  - [ ] A rationale that names none of the broken-relation terms leaves the decoy step unmet.
- **Test plan:** unit test that a rationale changes the telemetry once graded; component test for the pick-the-decoy step.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, decoy type and evaluator); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, decoy tab).
- **Baseline:** [~] decoy content and viewer exist in `AnalogicalTransferStudio.tsx`; grading is [ ].
- **Arabic and RTL:** decoy keywords are English words; no direction-specific behavior in the viewer.

### APT-302 Repeated entity pairs push scores past their ranges

- **Parent / sub-features:** APT-102. Related: APT-104.
- **What it does:** The scorer counts every entry in `attempt.entityMappings` that matches the key map, and divides by the number of keys. It does not remove repeats. A direct caller who sends the same correct pair several times raises the match count above the key count.
- **Rules and edge cases:**
  - 1. In the first suite there are three keys. Sending four correct entries gives a ratio of 4/3, stored as 1.33, so `entityAlignmentAccuracy` exceeds 1.
  - 2. With full predicate credit that attempt gives `round(1.33 * 40 + 60)` = 113 systematicity (by arithmetic on the code; not executed).
  - 3. The stability bonus `1.3 + s * 1.2` then exceeds the documented 2.50 ceiling and the card's suggested stability exceeds 12.5 days.
  - 4. The studio is safe because its mappings are a record keyed by base entity id. The server route `POST /cognitive/analogy` (`apps/server/src/routes/cognitive.ts`) and the MCP tool `analogical_transfer` (`apps/mcp/src/tools/cognitive.ts`) both take `entityMappings` as a plain array with no uniqueness rule, so the inflation is reachable today through them.
  - 5. The same attempt shape with an unknown base entity counts as misaligned, so errors hide behind repeats.
- **Data:** Output fields on `MappingEvaluationTelemetry`; no storage.
- **API and events:** The inline attempt schemas of `POST /cognitive/analogy` and the MCP tool `analogical_transfer` accept arrays with no uniqueness rule (APT-802).
- **UI:** None needed beyond the existing score badge.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` (`evaluateStructureMappingAttempt`, `structureMappingAttemptSchema`); tests `packages/core/tests/structure-mapping-engine.test.ts`.
- **Dependencies:** APT-102.
- **Acceptance:**
  - [x] Duplicate entity pairs are counted once.
  - [x] `entityAlignmentAccuracy` and `systematicityScore` never exceed 1 and 100.
  - [x] The attempt schema rejects two entries for the same base entity id.
- **Test plan:** unit test with the same correct pair repeated four times; schema test for duplicates.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, steps 1 to 3 of the evaluator and the zod schemas at the end); `apps/server/src/routes/cognitive.ts` (read, `postAnalogy`); `apps/mcp/src/tools/cognitive.ts` (read, `analogical_transfer`).
- **Baseline:** [x] de-duplication by base entity id is in `evaluateStructureMappingAttempt` (`seenBaseEntities`) and tested in the APT-302 block; the earlier 'no de-duplication' mark was stale. The attempt schema uniqueness rule (`structureMappingAttemptSchema`, `entityMappings`) is added in this PR. The server route (`analogyEvaluateInputSchema`) and the MCP tool (`structureMappingAttemptSchema`) both import it from core, so the rule reaches both surfaces.
- **Arabic and RTL:** no direction-specific behavior.

### APT-303 Schema text can be matched by copying

- **Parent / sub-features:** APT-104. Related: APT-301.
- **What it does:** Schema maturity rewards words, not ideas. The scorer builds a token list from the suite's `abstractSolution` and `abstractObstacle`, keeps words longer than four characters, and counts how many appear as substrings in the learner's text. The studio's convergence schema tab prints the same `abstractSolution` and `abstractObstacle` sentences in full before any attempt, so a learner can paste them into the schema box. The evaluator also returns them as `schemaSynthesisAdvice`; the studio component does not display that field.
- **Rules and edge cases:**
  - 1. The match term is `matches / max(1, min(tokenCount, 8)) * 60`. Matches are not capped at 8, so more than eight matching words push this term past 60 before the final cap of 100.
  - 2. The solution sentence alone has about fifteen words over four letters (counted by reading); an exact copy matches them all, which saturates the term even with systematicity 0.
  - 3. Tokens keep trailing punctuation, so "fractions," only matches text that carries the same comma.
  - 4. A correct paraphrase using other words scores low; a keyword list scores high.
  - 5. Substring matching counts "target" inside "targeted" and "stargate".
- **Data:** None stored.
- **API and events:** None.
- **UI:** Schema textarea on the `convergence_schema` tab and the maturity badge.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` (step 5 of the evaluator); tests in `packages/core/tests/structure-mapping-engine.test.ts`.
- **Dependencies:** APT-104.
- **Acceptance:**
  - [ ] Pasting the revealed solution sentence does not raise maturity above the systematicity-based 40 points on a zero-mapping attempt.
  - [ ] Matches are capped at the denominator before weighting.
  - [ ] The reference schema is hidden or reworded until the learner has submitted an attempt.
- **Test plan:** unit test with the copied sentence and an empty mapping; paraphrase test with synonyms.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, schema maturity step); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, schema tab lines showing `abstractSolution`).
- **Baseline:** [ ] no copy resistance in `structure-mapping-engine.ts`.
- **Arabic and RTL:** an Arabic schema text matches none of the English tokens and scores the token term 0. See APT-804.

### APT-304 Inputs the evaluator accepts but ignores

- **Parent / sub-features:** APT-102. Related: APT-301.
- **What it does:** The attempt type carries `confidenceScore` (1 to 5), `timeSpentMs` and `decoyRejectionRationale`. The evaluator reads none of them. The session fills the first two with constants (5 and 14000).
- **Rules and edge cases:**
  - 1. A learner who is sure and wrong looks identical to one who is unsure and wrong, so the confidence signal that tutoring would use (spec 21) is lost.
  - 2. The constant confidence of 5 would mislead any later analysis that reads session attempts as real data.
  - 3. `surfaceFeatureDisparity` is a fixed 0.85 for every suite, whether the base and target are far apart or not.
  - 4. The server route and the MCP tool validate `confidenceScore` between 1 and 5 and `timeSpentMs` as non-negative, so callers of those surfaces are already promised these fields matter.
- **Data:** Fields on `StructureMappingAttempt` and `MappingEvaluationTelemetry`.
- **API and events:** `POST /cognitive/analogy` and the MCP tool `analogical_transfer` declare the same fields with their own inline zod objects; the exported `analogyEvaluateInputSchema` is not imported by either file as read.
- **UI:** A confidence selector and a real elapsed timer are not in the studio.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts`; `AnalogicalTransferStudio.tsx`.
- **Dependencies:** APT-102.
- **Acceptance:**
  - [ ] The studio asks for confidence before evaluation and passes the real value.
  - [ ] Elapsed time is measured, not constant.
  - [ ] Telemetry reports a calibration gap when high confidence meets a low score.
- **Test plan:** unit test of the gap; component test that the confidence value reaches the evaluator.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, `evaluateCurrentMapping` and the zod schemas); `apps/server/src/routes/cognitive.ts` (read, inline attempt schema).
- **Baseline:** [ ] the fields exist in `structure-mapping-engine.ts` but nothing consumes them.
- **Arabic and RTL:** no direction-specific behavior; a numeric 1 to 5 control keeps Western digits unless the locale setting says otherwise.

### APT-305 Studio copy claims numbers the engine does not model

- **Parent / sub-features:** APT-104.
- **What it does:** The analogy page banner says one analog yields about 30 percent spontaneous transfer and two isomorphic analogs "surge" it above 80 percent, and that cross-domain transfer confers up to a 2.50x stability bonus. The engine never counts how many bases the learner compared. The forecast depends only on systematicity and maturity, from one selected base.
- **Rules and edge cases:**
  - 1. A learner who maps one base perfectly sees a forecast near 0.95 while the banner says one analog gives about 30 percent.
  - 2. The 2.50 figure is the top of the engine's own formula, not a measured memory effect; the banner states it as a property of FSRS.
  - 3. The banner text is static and cannot go stale when the formula changes, so one edit to the formula leaves the copy wrong.
  - 4. No engine rule requires the second base, so the Gick and Holyoak multi-base step is advice, not a gate.
- **Data:** None.
- **API and events:** None.
- **UI:** Three information cards at the top of `apps/web/app/analogy/page.tsx`.
- **Repo placement:** `apps/web/app/analogy/page.tsx`; core `structure-mapping-engine.ts` if a base-count field is added to the attempt.
- **Dependencies:** APT-104.
- **Acceptance:**
  - [ ] Banner copy describes the stability bonus as the app's setting, not a finding.
  - [ ] The studio records which bases were compared in a suite and shows the forecast only after two.
  - [ ] Banner numbers are read from constants shared with the engine.
- **Test plan:** snapshot test of banner copy; unit test that the forecast changes with the number of bases compared once that field exists.
- **Sources:** `apps/web/app/analogy/page.tsx` (read, banner cards); `packages/core/src/analogy/structure-mapping-engine.ts` (read, forecast and bonus).
- **Baseline:** [~] banner exists in `page.tsx`; base-count logic is [ ].
- **Arabic and RTL:** banner needs translated strings and mirrored layout; numbers such as "2.50x" keep their own direction.

### APT-306 Three different pass marks for one attempt

- **Parent / sub-features:** APT-103.
- **What it does:** The same score is judged against three cut-offs. The engine marks a suite complete at systematicity 70 or more. The studio plays its success chime and haptic at 75 or more. The score badge turns "success" tone at 80 or more. The text feedback has a fourth rule: "Exceptional" needs 80 or more and maturity 70 or more.
- **Rules and edge cases:**
  - 1. A learner scoring 72 is recorded complete in session state but hears the neutral sound and sees a warning badge.
  - 2. A learner scoring 78 hears the chime and still sees a warning badge.
  - 3. `completedSuiteIds` is not removed when a later attempt drops below 70, and the studio component does not read it, so completion is never shown to the learner.
  - 4. None of the cut-offs is a named constant, so each moves independently when edited.
- **Data:** `completedSuiteIds` in session state.
- **API and events:** None.
- **UI:** Success badge, chime and haptic in the studio; no completed mark exists. After one evaluation the mapping inputs are disabled until Reset.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` (`evaluateCurrentMapping`); `AnalogicalTransferStudio.tsx` (`handleEvaluate`, badge).
- **Dependencies:** APT-103.
- **Acceptance:**
  - [ ] One exported constant defines the pass mark and the studio reads it.
  - [ ] Badge tone, sound and completion agree for every score from 0 to 100.
  - [x] A score of 100 completes the suite (existing test).
- **Test plan:** parametrised test over scores 0 to 100 comparing the three signals.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, 70 threshold and feedback bands); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, 75 threshold in `handleEvaluate`, 80 badge condition).
- **Baseline:** [ ] no shared constant; three numeric literals exist across `structure-mapping-engine.ts` and `AnalogicalTransferStudio.tsx`.
- **Arabic and RTL:** no direction-specific behavior; sound and haptic cues are language-free.
