# 10.10 Retrieval, spacing and interference

**Status:** reachable - `apps/web/app/review/page.tsx` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the study techniques that change what a session does rather than what a card holds: retrieval practice, free recall, pretesting, generation, productive failure, successive relearning, interleaving, context variety, interference and retrieval-induced forgetting. Card formats are in `05-card-formats-and-authoring.md` and the session engine in `04-review-session-and-card-state.md`.

The tree already holds one module per technique, each with its own constants, schemas and pure functions. The entries below make the contract of each one testable. A number quoted as a repo value was read in the tree; anything else is marked `proposal`.

Read in the tree before writing:

- `packages/core/src/free-recall/`: `MIN_UNIT_WORDS`, `RECALLED_AT`, `PARTIAL_AT`, `INTRUSION_BELOW`, `passageSchema`, `splitIdeaUnits`, `scoreRecall`, `gapList`, `gapsToEiFacts`, `nextStep`, `suggestedDelayMinutes`.
- `packages/core/src/pretesting/`: `pretestKindSchema`, `pretestAttemptSchema`, `studyEpisodeSchema`, `pretestCardStateSchema`, `pretestRelatedness`, `pickPretestKind`, `buildPretestQuestion`, `gradeGuess`, `auditPretestCard`, `evaluatePretestingSession`, `selectPretestCandidates`.
- `packages/core/src/generation/`: `bjorkQuadrantEnum`, `classifyBjorkQuadrant`, `calculateStorageHalfLifeHours`, `calculateRetrievalStrengthDecay`, `calculateStorageStrengthDelta`, `calculateCognitiveEffortIndex`, `CALIBRATED_GENERATION_CHALLENGES`, `generationLadderSchema`, `exportGenerativeChallengesToFSRSCards`.
- `packages/core/src/productive-failure/`: `PFPhaseEnum`, `CANONICAL_PF_SCENARIOS`, `ImpasseAnalysisSchema`, `JuxtapositionMappingSchema`, `CanonicalConsolidationSchema`, `PFTransferProbeSchema`, `PFMasteryBandEnum`.
- `packages/core/src/successive-relearning/`: `DEFAULT_SR_CRITERION`, `OPTIMAL_SR_CRITERION`, `MAX_SR_CRITERION`, `CANONICAL_RELEARNING_SCHEDULE_DAYS`, `calculateEbbinghausSavings`, `predictRetentionAtDays`, `createRelearningItem`, `recordItemTrial`, `computeQueueState`, `advancePlanToNextSession`.
- `packages/core/src/interleaving/`: `calculateCategoryEntropy`, `calculateBlockingFactor`, `generateDiscriminationPrompt`, `computeInterleavingSchedule`, `interleavingResultSchema`, confusion matrix and discrimination attempt types.
- `packages/core/src/context-variability/`: `attributeReviews`, `CTX_DEFAULTS`, `NOISE_LEVELS`, `UNLOGGED`, `normalizePlace`, `localHour`, `localWeekday`, `bucketOfHour`, `suggestContext`, `goalReadiness`, `GOAL_FAMILIAR`, `GOAL_PARTIAL`, `PLAN_LIMITS`, `summarizeContext`.
- `packages/core/src/interference/`: `findCandidates`, `INF_DEFAULTS`, `EVIDENCE_BOOST`, `CONFIRM_BOOST`, `orderedPair`, `pairKey`, `runInterferenceAudit`, `PairStatus`, `Band`.
- `packages/core/src/retrieval-forgetting/`: `RIF_DEFAULTS`, `runAudit`, `buildClusters`, `competitorEdge`, `rescueQueue`, `expandSession`, `interleaveByCluster`, `clusterRisk`, `bandFor`, `summarizeAudit`.
- `packages/core/src/tmr/`: `calculateSwsWindows`, `calculateRetentionGain`, `generateSleepConsolidationPlan`, `scheduledTmrCueSchema`, `sleepProfileSchema`, `evaluateConsolidationGain`.
- Tables: `rifAudits`, `rifDismissals`, `interferencePairs`, `interferenceDrills`, `contextSessions`, `contextGoals`, `eiFacts`, `eiFactStates`, `eiAttempts`, `tmrCues`.

### TEC-001 Retrieval before recognition

- **Parent / sub-features:** root of 10.10. Children TEC-002 (free recall), TEC-003 (pretesting), TEC-004 (generation). Related SES-001.
- **What it does:** When a card can be answered by producing rather than recognizing, the session asks for production first. The choice of prompt is a rule in code, not a per-card preference, so a learner cannot drift into recognition-only study without noticing.
- **Rules and edge cases:**
  - 1. A `basic` card is asked for production by default: the front is a question and the learner answers before revealing.
  - 2. A `mcq` card is the exception, and its stepwise reveal (CRD-004) exists to keep the options from priming the answer.
  - 3. A deck setting may turn production off, and the setting shows a one-line note that recognition is the weaker test.
  - 4. A card whose answer is a diagram, a proof or a drawing is asked in its own format (CRD-005 to CRD-007) rather than being forced into text.
  - 5. The session never shows the answer before the first attempt, including after a reload (SES-007).
  - 6. Self-grading after production is allowed but labelled, and the log records it as self-graded so stats can separate it from automatic grading.
  - 7. A card graded by production and a card graded by recognition on the same content are not comparable, so the two counts are kept apart in the deck stats.
  - 8. The production default applies to cram sessions too, since cram is the last chance to test rather than re-read.
  - 9. A card with no gradable answer (an empty back) fails validation rather than becoming a reveal-only card (CRD-001 rule 7).
  - 10. The setting is per deck and is exported with the deck, and an import never turns production off silently.
- **Data:** `cards` and `revlog` (exist); a `proposal` `decks.productionFirst` boolean would hold the setting.
- **API and events:** session build (`packages/core/src/review.ts`, exists), deck settings route. Event `session.production.disabled` when a learner turns it off (`proposal`).
- **UI:** the review screen's reveal control, a deck setting with its note, and a stats line that separates produced from recognized answers.
- **Repo placement:** `packages/core/src/review.ts` (session build), `packages/core/src/cards.ts` (`pickCardPrompt`, exists), page `apps/web/app/review/page.tsx` (exists), tests `review.test.ts`.
- **Dependencies:** SES-001, CRD-004, TEC-002, TEC-004.
- **Acceptance:**
  - [ ] The answer is not visible before the first attempt in any mode.
  - [ ] Turning production off is recorded and shown in the deck settings.
  - [ ] Self-graded reviews are marked apart in stats.
  - [ ] A card with an empty answer fails validation.
  - [ ] An imported deck does not change the setting.
- **Test plan:** session tests asserting no reveal state; a stats test for the two counters; a validation test; an import test.
- **Sources:** our design; the modules and functions named were read in the tree. Retrieval practice in `../research/quizlet-inventory-01-study-modes-srs.md` and `../research/anki-inventory-01-core-model-studying.md` is an idea input only.
- **Baseline:** `[~]` the session engine and card prompts exist; the deck setting and the separated counters are `[ ]`.
- **Arabic and RTL:** The reveal control sits at the reading end of the answer area in both directions, and the setting note is translated rather than shown in English.

### TEC-002 Free recall of a passage

- **Parent / sub-features:** TEC-001. Children TEC-002.1 (idea units), TEC-002.2 (scoring), TEC-002.3 (gaps to cards), TEC-002.4 (next step).
- **What it does:** The learner reads a passage, then writes everything they remember with the passage hidden. The app splits the passage into idea units, marks which ones came back, lists the gaps, and can turn a gap into a card.
- **Rules and edge cases:**
  - 1. `splitIdeaUnits` cuts a passage into units and `MIN_UNIT_WORDS` sets the shortest unit kept, so a stray heading does not become a scored unit.
  - 2. Scoring thresholds are the repo's own: `RECALLED_AT` for a unit counted as recalled, `PARTIAL_AT` for a partial, and `INTRUSION_BELOW` for text that is in the answer but not in the passage.
  - 3. `scoreRecall` returns per-unit status plus the intrusions, and an intrusion is reported, not silently ignored, because a confident wrong idea is the most useful signal in the report.
  - 4. `gapList` orders the gaps by unit position, so the report reads in the passage's own order.
  - 5. `gapsToEiFacts` converts a gap into an elaborative interrogation fact (ELB entries in `16-explanation-and-representation.md`), which keeps the follow-up question tied to the text.
  - 6. `nextStep` decides between rereading, a second recall, or moving on, from the score and the number of rounds.
  - 7. `suggestedDelayMinutes` gives the wait before the next recall of the same passage, and the wait is a suggestion the learner can override.
  - 8. The passage is hidden during writing and cannot be revealed without ending the attempt, so a partial reveal does not contaminate the score.
  - 9. A recall attempt with fewer than a stated number of words is refused as too short to score (`proposal`: 20 words).
  - 10. A gap turned into a card links back to the passage and the unit index, so a later edit to the passage can flag the card (LRN-001 drift rule).
  - 11. The score is stored as an attempt with its units and intrusions, and the passage's history shows each attempt so progress is visible.
  - 12. Arabic text is split on Arabic sentence and clause markers, not on spaces alone, and diacritics do not change a unit's identity.
- **Data:** `proposal` `recall_attempts(id, page_id, passage_id, units JSON, intrusions JSON, score, created_at)`; `ei_facts` already exists for the converted gaps.
- **API and events:** `POST /api/free-recall/score` (`new`), `POST /api/free-recall/:id/cards` (`new`). Events `recall.scored`, `recall.gap.cardified`.
- **UI:** a reading view with a hide action, a writing area with a word count, a result view with the units marked and the intrusions listed, and a per-gap "make a card" action.
- **Repo placement:** `packages/core/src/free-recall/` (`splitIdeaUnits`, `scoreRecall`, `gapList`, `gapsToEiFacts`, `nextStep`, `suggestedDelayMinutes`, all exist), page `apps/web/app/reading` (exists) or a new free-recall page, tests (`new`).
- **Dependencies:** TEC-001, LRN-001, ELB-001, area 18 reading entries.
- **Acceptance:**
  - [ ] A heading shorter than `MIN_UNIT_WORDS` is not scored.
  - [ ] An intrusion is listed in the report.
  - [ ] Gaps are ordered by unit position.
  - [ ] The passage cannot be revealed mid-attempt without ending it.
  - [ ] An Arabic passage splits into units without breaking a word.
- **Test plan:** unit tests over an English and an Arabic passage with known units; a scoring boundary test at each threshold; a UI test for the reveal rule.
- **Sources:** our design; the module and its constants were read in the tree.
- **Baseline:** `[~]` the scoring module exists; the attempts table, the card conversion path and the UI are `[ ]`.
- **Arabic and RTL:** The writing area is right aligned for Arabic, unit highlighting follows the text direction, and the word count uses the learner's digits.

### TEC-003 Pretesting before study

- **Parent / sub-features:** TEC-001. Children TEC-003.1 (kind), TEC-003.2 (question build), TEC-003.3 (guess grading), TEC-003.4 (candidate selection).
- **What it does:** Before a lesson is studied, the learner answers a few questions about it and gets them wrong on purpose. The wrong guesses make the later study stickier, and the app records them so the effect can be checked rather than assumed.
- **Rules and edge cases:**
  - 1. `pickPretestKind` chooses the pretest kind from the material and `pretestRelatedness` scores how closely the pretest covers the lesson, so an unrelated pretest is not used.
  - 2. `buildPretestQuestion` builds a question from the lesson's objectives and key terms; a lesson with no objective yields no pretest and the session says so.
  - 3. `gradeGuess` grades a guess without a penalty to the card's schedule, because a pretest is not a review.
  - 4. `selectPretestCandidates` picks the cards worth pretesting, so the pretest is short and not a full quiz.
  - 5. A pretest answer never writes a `revlog` row; it writes a `pretestAttempt` with the guess and its grade.
  - 6. `auditPretestCard` and `evaluatePretestingSession` report whether pretested material did better later, and the report shows the counts it rests on.
  - 7. The learner can skip a pretest, and the skip is recorded, because forcing it would turn a technique into a toll.
  - 8. A pretest shows no correctness feedback until after the lesson, so the guess is not corrected before study.
  - 9. Pretests are capped at 5 questions per lesson (`proposal`).
  - 10. In `SessionMode` pretest (SES-001 rule 6) the session surfaces never-reviewed cards first, and the two paths use the same selection function so they cannot disagree.
- **Data:** `pretestCardStateSchema` and `pretestAttemptSchema` exist as schemas; a `proposal` `pretest_attempts` table stores them.
- **API and events:** `POST /api/pretest/attempt`, `GET /api/pretest/candidates` (`new`). Events `pretest.attempted`, `pretest.skipped`.
- **UI:** a pretest card before the lesson with a guess field, a skip action, and the result withheld until the lesson's end.
- **Repo placement:** `packages/core/src/pretesting/` (all functions above exist), page `apps/web/app/courses/lesson` (exists), tests (`new`).
- **Dependencies:** TEC-001, CRS-002 objectives, SES-001.
- **Acceptance:**
  - [ ] A pretest attempt writes no `revlog` row.
  - [ ] A lesson without an objective produces no pretest.
  - [ ] No correctness feedback appears before the lesson.
  - [ ] A skip is recorded.
  - [ ] The pretest session and the pretest lesson path select the same cards.
- **Test plan:** unit tests for relatedness and question build; a no-write test on `revlog`; a parity test between the two selection paths.
- **Sources:** our design; the schemas and functions were read in the tree. Test-before-study in `../research/brilliant-inventory-01-assessment.md` is a comparison only.
- **Baseline:** `[~]` the module exists; the attempts table and the UI are `[ ]`.
- **Arabic and RTL:** Guess fields accept Arabic and the comparison folds diacritics (CRD-003); the withheld result area keeps its height so the layout does not jump in either direction.

### TEC-004 Generation ladder and effort accounting

- **Parent / sub-features:** TEC-001. Children TEC-004.1 (ladder), TEC-004.2 (effort index), TEC-004.3 (card export).
- **What it does:** Instead of being shown an answer, the learner generates it, from a hint at the easiest rung to a bare prompt at the hardest. The app tracks which rung was used and how much effort the answer took.
- **Rules and edge cases:**
  - 1. `generationLadderSchema` defines the rungs for a challenge, and a challenge without at least two rungs is invalid.
  - 2. `classifyBjorkQuadrant` places a card by storage and retrieval strength, which decides whether generation or restudy is the better next step.
  - 3. `calculateStorageHalfLifeHours` and `calculateRetrievalStrengthDecay` produce the two strengths from review history, and both are pure functions of the log.
  - 4. `calculateStorageStrengthDelta` records the change after a successful generation, so the ladder's effect is measurable.
  - 5. `calculateCognitiveEffortIndex` turns the effort signals into one number, and the number is shown to the learner only as a band, never as a score to maximize.
  - 6. A rung is only offered when the previous rung was answered, so a learner cannot jump to the bare prompt and claim the hardest level.
  - 7. The calibrated challenge set is fixed data, not generated at runtime, so the ladder behaves the same offline.
  - 8. `exportGenerativeChallengesToFSRSCards` turns a challenge into cards with a `sourceKey` derived from the challenge, so re-export updates rather than duplicates.
  - 9. Effort is never used to lengthen an interval on its own; the scheduler still decides, and the effort index is reporting only.
  - 10. A challenge that a learner abandons twice in a row is offered at a lower rung next time, and the change is stated.
- **Data:** `cards.sourceKey` (exists) for exported cards; a `proposal` `generation_trials` table for rung and effort history.
- **API and events:** `POST /api/generation/trial` (`new`), export through the existing card path. Events `generation.trial.recorded`, `generation.rung.dropped`.
- **UI:** a challenge view with the current rung, a hint ladder that unlocks rung by rung, and a band-only effort readout.
- **Repo placement:** `packages/core/src/generation/` (all functions above exist), tests (`new`).
- **Dependencies:** TEC-001, CRD-001, SCH-001.
- **Acceptance:**
  - [ ] A ladder with one rung is invalid.
  - [ ] A later rung is unreachable before the earlier one is answered.
  - [ ] Effort never changes a due date, proven by a scheduler comparison.
  - [ ] Re-export updates cards by `sourceKey`.
  - [ ] Two abandonments drop the rung and say so.
- **Test plan:** unit tests for the quadrant classifier and the two strength functions; a scheduler isolation test; an export idempotency test.
- **Sources:** our design; the module's schemas and functions were read in the tree.
- **Baseline:** `[~]` the module exists with its calibrated challenges; the trial table and the UI are `[ ]`.
- **Arabic and RTL:** Rungs render in the challenge's language; the effort band is a translated word; hint text keeps its own direction inside the ladder.

### TEC-005 Productive failure before instruction

- **Parent / sub-features:** TEC-001. Children TEC-005.1 (phases), TEC-005.2 (impasse record), TEC-005.3 (consolidation), TEC-005.4 (transfer probe).
- **What it does:** For a hard concept the learner first attempts a problem they cannot yet solve, records where they got stuck, then sees the canonical solution side by side with their own attempt and finally answers a transfer question.
- **Rules and edge cases:**
  - 1. The phase order is fixed by `PFPhaseEnum`: attempt, impasse, juxtaposition, consolidation, transfer. A later phase cannot start before the earlier one is complete.
  - 2. `CANONICAL_PF_SCENARIOS` supplies the problem set, and a scenario declares its transfer distance so the transfer probe matches it.
  - 3. The impasse record (`ImpasseAnalysisSchema`) asks what the learner tried and where it broke, in their own words, and is stored with the attempt.
  - 4. The juxtaposition step (`JuxtapositionMappingSchema`) maps the learner's attempt onto the canonical one, so the difference is shown as a mapping rather than as a verdict.
  - 5. The consolidation step (`CanonicalConsolidationSchema`) states the rule in one line and links it to the card that will carry it.
  - 6. The transfer probe (`PFTransferProbeSchema`) is a different problem from the same family, and passing it is the only signal that counts for mastery.
  - 7. `PFMasteryBandEnum` gives the band from the transfer result, never from the first attempt, because the first attempt is expected to fail.
  - 8. A learner who solves the first attempt correctly skips to consolidation and the session says why, since failure is not required.
  - 9. Abandoning mid-sequence keeps the attempt and the impasse, and the sequence resumes at the next phase.
  - 10. A scenario with no transfer probe is invalid, since the sequence would have no success signal.
- **Data:** `proposal` `pf_attempts(id, scenario_id, phase, attempt JSON, impasse JSON, transfer_score, created_at)`; `cards.sourceKey` for the consolidation card.
- **API and events:** `POST /api/pf/:scenarioId/phase` (`new`). Events `pf.attempt.recorded`, `pf.transfer.passed`.
- **UI:** a stepper across the five phases, a side-by-side view in juxtaposition, and a transfer question that looks like a normal card.
- **Repo placement:** `packages/core/src/productive-failure/` (schemas and scenario set exist), page (`new`), tests (`new`).
- **Dependencies:** TEC-001, CRS-003, CRD-001.
- **Acceptance:**
  - [ ] A phase cannot start before its predecessor completes.
  - [ ] A scenario without a transfer probe is refused.
  - [ ] A correct first attempt skips to consolidation with a stated reason.
  - [ ] Mastery comes only from the transfer result.
  - [ ] Abandoning keeps the attempt and the impasse.
- **Test plan:** phase-order tests; a scenario validation test; a resume test; a mastery band test.
- **Sources:** our design; the module's schemas and enums were read in the tree.
- **Baseline:** `[~]` the module and its scenario set exist; the attempt table and the UI are `[ ]`.
- **Arabic and RTL:** The stepper mirrors; the side-by-side view places the learner's attempt and the canonical one on opposite reading sides consistently, and the transfer question follows the page direction.

### TEC-006 Successive relearning criterion

- **Parent / sub-features:** TEC-001. Children TEC-006.1 (criterion), TEC-006.2 (schedule), TEC-006.3 (queue), TEC-006.4 (savings).
- **What it does:** A card is not considered learned until it has been recalled correctly a set number of times in separate sessions. The app tracks how many correct recalls a card has and stops asking once the criterion is met for the cycle.
- **Rules and edge cases:**
  - 1. `DEFAULT_SR_CRITERION` is the default number of correct recalls, with `OPTIMAL_SR_CRITERION` and `MAX_SR_CRITERION` bounding what a learner may choose.
  - 2. `CANONICAL_RELEARNING_SCHEDULE_DAYS` sets the day gaps between the relearning sessions, and the schedule is applied in order.
  - 3. `computeQueueState` decides what is still owed for a card, from its trial history rather than a counter on the card.
  - 4. `advancePlanToNextSession` moves a card to the next session only when the current one is passed; a miss resets the count to zero for the cycle and says so.
  - 5. `calculateEbbinghausSavings` reports the savings between the first and later relearning, and `predictRetentionAtDays` gives the retention curve used to place the gaps.
  - 6. A criterion above `MAX_SR_CRITERION` is refused, and the ceiling is shown in the setting.
  - 7. The successive-relearning state is separate from the FSRS state, and both are reported (CRD-008 rule 7).
  - 8. A card that meets the criterion still follows its normal schedule; the criterion changes reporting and session priority, not the interval.
  - 9. A cycle ends at the criterion and a new cycle starts only if the learner opts in, so a mastered card does not silently restart.
  - 10. The queue is per deck and respects the daily limit (SCH-006), so a relearning backlog cannot break the day's plan.
- **Data:** `proposal` `sr_trials(card_id, session_index, passed, at)` and `sr_cycles(card_id, cycle_index, criterion, completed_at)`.
- **API and events:** `POST /api/sr/trial` (`new`), queue read in the session build. Events `sr.criterion.met`, `sr.cycle.reset`.
- **UI:** a small badge on the card showing correct recalls out of the criterion, a queue view for the day, and a savings line in the card stats.
- **Repo placement:** `packages/core/src/successive-relearning/` (all functions above exist), `packages/core/src/practice/successive-relearning.ts` (exists), tests (`new`).
- **Dependencies:** TEC-001, SCH-006, CRD-008.
- **Acceptance:**
  - [ ] A miss resets the count for the cycle and says so.
  - [ ] A criterion above the maximum is refused with the ceiling.
  - [ ] The criterion never changes an FSRS interval, proven by a comparison test.
  - [ ] The queue respects the daily limit.
  - [ ] Savings are reported for the second cycle onward.
- **Test plan:** unit tests over a scripted sequence of passes and misses; a scheduler isolation test; a queue limit test.
- **Sources:** our design; the module's constants and functions were read in the tree.
- **Baseline:** `[~]` the module exists with a criterion set and a schedule; the tables and the badge are `[ ]`.
- **Arabic and RTL:** The badge shows a translated fraction with the learner's digits; the queue view mirrors and the day gaps use the learner's calendar.

### TEC-007 Interleaving and discrimination training

- **Parent / sub-features:** TEC-001. Children TEC-007.1 (schedule), TEC-007.2 (entropy and blocking), TEC-007.3 (discrimination prompt), TEC-007.4 (confusion matrix).
- **What it does:** Practice mixes categories instead of blocking them, and where two categories are easily confused the app asks a discrimination question that forces the learner to name the difference.
- **Rules and edge cases:**
  - 1. `computeInterleavingSchedule` orders a practice set so categories alternate, with the options in `interleavingScheduleOptionsSchema`.
  - 2. `calculateCategoryEntropy` measures how mixed a sequence is and `calculateBlockingFactor` measures how blocked it is; both are reported so a schedule's mix is auditable.
  - 3. A blocked schedule is still allowed, because a first exposure may need blocking, and the choice is recorded with the session.
  - 4. `generateDiscriminationPrompt` builds a question from a confusion pair, and a prompt with no pair is not generated.
  - 5. Discrimination answers are stored as attempts and feed the confusion matrix; a cell is shown only when it has at least the minimum attempts, otherwise the matrix says the cell is thin (`proposal`: 5).
  - 6. The schedule is deterministic for a fixed seed, so a learner can repeat a session and compare.
  - 7. Interleaving applies across decks only when the learner chooses a multi-deck session (SES-001 rule 10).
  - 8. A category with fewer than two items cannot be interleaved and is placed last with a note.
  - 9. The calibrated invariance problems are fixed data, so the practice works offline and does not change between versions without a version bump.
  - 10. Discrimination results never change card schedules; they change which pairs get discrimination prompts next time.
- **Data:** `proposal` `interleaving_sessions(id, seed, categories JSON, blocking_factor, entropy, created_at)` and `discrimination_attempts(id, session_id, pair, correct, at)`.
- **API and events:** `POST /api/interleaving/schedule` (`new`), `POST /api/interleaving/discrimination` (`new`). Events `interleaving.session.started`, `discrimination.answered`.
- **UI:** a practice view with the mixed order, a discrimination card with the two items, and a confusion matrix with thin cells marked.
- **Repo placement:** `packages/core/src/interleaving/` (all functions above exist), tests (`new`).
- **Dependencies:** TEC-001, CRD-008, SES-009.
- **Acceptance:**
  - [ ] The same seed gives the same order.
  - [ ] Blocking factor and entropy are reported for every schedule.
  - [ ] A confusion cell below the minimum is marked thin, not shown as a number.
  - [ ] A category with one item is placed last with a note.
  - [ ] Discrimination never writes to `revlog`.
- **Test plan:** determinism test; entropy and blocking tests over two known sequences; a thin-cell test; a no-write test.
- **Sources:** our design; the module's functions and schemas were read in the tree.
- **Baseline:** `[~]` the module exists with its calibrated problems; the session tables and the UI are `[ ]`.
- **Arabic and RTL:** Discrimination prompts render in the items' language; the matrix mirrors and its row and column headers keep their own direction.

### TEC-008 Context variety across study sessions

- **Parent / sub-features:** TEC-001. Children TEC-008.1 (context record), TEC-008.2 (goal), TEC-008.3 (suggestion), TEC-008.4 (audit).
- **What it does:** The app records where and when each review happened, in coarse buckets, and suggests studying a card in a different place or time when its reviews have all been in one context.
- **Rules and edge cases:**
  - 1. `attributeReviews` attaches a context to a review from what the client reports, and an unknown context is recorded as `UNLOGGED` rather than guessed.
  - 2. `normalizePlace` folds place names to a coarse label; a raw address is never stored, only the folded label.
  - 3. `localHour`, `localWeekday` and `bucketOfHour` produce the time bucket, and the buckets are fixed by `CTX_DEFAULTS` rather than invented per screen.
  - 4. `NOISE_LEVELS` records the reported background noise band, and a missing answer stays missing.
  - 5. `goalReadiness` reports how far a card is from `GOAL_FAMILIAR` or `GOAL_PARTIAL`, so a variety goal is measurable.
  - 6. `suggestContext` proposes a different place or time bucket for the next session, and the suggestion names the context the card has always had.
  - 7. `PLAN_LIMITS` bounds how many suggestions a day can carry, so the feature does not become nagging.
  - 8. Context is never used to schedule a card; it changes suggestions and reporting only.
  - 9. A learner who turns context capture off gets no context rows, and the audit then reports that variety cannot be measured rather than assuming zero variety.
  - 10. `summarizeContext` produces the report with the counts per bucket and the number of reviews with no context.
- **Data:** `context_sessions`, `context_goals` (exist); `proposal` per-review context columns or a side table.
- **API and events:** `POST /api/context/attribute` (`new`), `GET /api/context/report` (`new`). Events `context.recorded`, `context.suggestion.shown`.
- **UI:** a setting to turn capture on or off with what is stored explained, a variety card in the deck stats, and a suggestion chip in the session.
- **Repo placement:** `packages/core/src/context-variability/` (all functions above exist), repo `packages/db/src/repos/context-variability.ts` (exists), tests (`new`).
- **Dependencies:** TEC-001, PRM-030 privacy, area 12 sync.
- **Acceptance:**
  - [ ] A raw address is never stored, only the folded label.
  - [ ] An unknown context is recorded as unlogged.
  - [ ] Context never changes a due date.
  - [ ] Turning capture off stops new rows and the report says variety is unmeasurable.
  - [ ] Suggestions per day respect `PLAN_LIMITS`.
- **Test plan:** folding tests with real place strings; a no-schedule-change test; a capture-off test; a suggestion cap test.
- **Sources:** our design; the module's functions and constants were read in the tree.
- **Baseline:** `[~]` the module and its two tables exist; the per-review attribution and the UI are `[ ]`.
- **Arabic and RTL:** Place labels are stored folded and shown in the learner's language; the suggestion chip mirrors and the time bucket word is translated.

### TEC-009 Interference and confusable pairs

- **Parent / sub-features:** TEC-001. Children TEC-009.1 (candidate detection), TEC-009.2 (evidence), TEC-009.3 (drill).
- **What it does:** When two cards keep getting confused with each other, the app detects the pair, confirms it with evidence, and offers a drill that teaches the difference instead of repeating both cards.
- **Rules and edge cases:**
  - 1. `findCandidates` compares card cue and target tokens with `jaccard` similarity and proposes pairs; a candidate is not a confirmed pair.
  - 2. `pairKey` and `orderedPair` give a stable identity to a pair, so the same two cards are one pair in both orders.
  - 3. `EVIDENCE_BOOST` and `CONFIRM_BOOST` are the thresholds that move a candidate to evidence and then to confirmed, and both are repo constants.
  - 4. `runInterferenceAudit` produces the audit with per-pair status, and `PairStatus` distinguishes candidate, evidenced and confirmed.
  - 5. A confirmed pair gets a drill that asks the learner to state the difference in one line, and the drill is graded against both cards' answers.
  - 6. A confirmed pair is never merged automatically; merging is a separate action with its own confirmation (DKC-005 rule 2 for decks, and a card-level equivalent here).
  - 7. The drill never changes either card's schedule; it writes a drill row and, if the learner asks, a new contrast card.
  - 8. `INF_DEFAULTS` bounds the audit size, and a library above the bound is audited in slices with the slice stated.
  - 9. A pair whose one card was deleted is dropped from the audit and its rows are archived rather than deleted.
  - 10. The pair list is per deck by default and cross-deck only when the learner asks, because cross-deck confusion is often a false positive from shared tags.
- **Data:** `interference_pairs`, `interference_drills` (exist). No new table.
- **API and events:** `GET /api/interference/audit` (`new`), `POST /api/interference/drill` (`new`). Events `interference.pair.confirmed`, `interference.drill.completed`.
- **UI:** a pair list with status badges, a drill view showing both cards and one answer field, and a contrast-card action.
- **Repo placement:** `packages/core/src/interference/` (all functions above exist), repo `packages/db/src/repos/interference.ts` (exists), tests (`new`).
- **Dependencies:** TEC-001, DKC-005, CRD-001.
- **Acceptance:**
  - [ ] The same two cards in either order produce one pair key.
  - [ ] A candidate is not shown as confirmed before the evidence threshold.
  - [ ] A drill writes no `revlog` row.
  - [ ] A deleted card removes its pairs from the audit.
  - [ ] An audit above the default bound states which slice it covered.
- **Test plan:** similarity tests over known token sets; a pair-key symmetry test; a status transition test; a no-write test.
- **Sources:** our design; the module's functions and constants were read in the tree.
- **Baseline:** `[~]` the module and its two tables exist; the audit route and the drill UI are `[ ]`.
- **Arabic and RTL:** Token comparison folds Arabic diacritics and letter forms before similarity, so two spellings of one word are not reported as a pair; the drill shows both cards stacked in reading order.

### TEC-010 Retrieval-induced forgetting audit and rescue

- **Parent / sub-features:** TEC-001. Children TEC-010.1 (clusters), TEC-010.2 (competitor edges), TEC-010.3 (rescue queue), TEC-010.4 (dismissal).
- **What it does:** Studying one card can make a closely related card harder to recall. The app finds clusters of related cards, measures which ones are being suppressed by their neighbours, and puts the suppressed ones in a rescue queue.
- **Rules and edge cases:**
  - 1. `buildClusters` groups cards by cue and target similarity with `jaccard`, and `competitorEdge` marks a directed competitor relation inside a cluster.
  - 2. `runAudit` produces the audit with `clusterRisk` and `bandFor`, and `RIF_DEFAULTS` fixes the thresholds so the audit is comparable between runs.
  - 3. A card is a rescue candidate only when its own reviews show a drop that the model attributes to a competitor, and the drop is reported as a band, not a percentage.
  - 4. `rescueQueue` orders the candidates, and `expandSession` builds a session that includes the rescued card next to its competitor so the difference is practised.
  - 5. `interleaveByCluster` keeps two cards from one cluster apart within a session, which is the opposite of the rescue session's intent and the reason both exist.
  - 6. A dismissed candidate is recorded in `rif_dismissals` and does not return for a stated period (`proposal`: 30 days).
  - 7. The audit writes to `rif_audits` so a learner can compare audits over time, and an audit never changes a schedule.
  - 8. A cluster with fewer than three cards is not audited, since suppression needs competitors.
  - 9. `summarizeAudit` reports the counts per band and the number of dismissed items.
  - 10. The rescue session respects the daily limit and is labelled apart in the session summary, like a cram review.
- **Data:** `rif_audits`, `rif_dismissals` (exist). No new table.
- **API and events:** `POST /api/rif/audit` (`new`), `POST /api/rif/rescue-session` (`new`), `POST /api/rif/dismiss` (`new`). Events `rif.audit.completed`, `rif.candidate.dismissed`.
- **UI:** a risk band per cluster, a rescue list with the competitor named, and a dismiss action with its period stated.
- **Repo placement:** `packages/core/src/retrieval-forgetting/` (all functions above exist), repo `packages/db/src/repos/retrieval-forgetting.ts` (exists), tests (`new`).
- **Dependencies:** TEC-001, TEC-009, SES-008 labelling, SCH-006.
- **Acceptance:**
  - [ ] A cluster of two cards is not audited.
  - [ ] A dismissed candidate stays out for the stated period.
  - [ ] The rescue session includes the competitor.
  - [ ] The audit writes no `revlog` row.
  - [ ] Risk is shown as a band.
- **Test plan:** clustering tests over a fixture; a dismissal window test; a rescue session composition test; a no-write test.
- **Sources:** our design; the module's functions and defaults were read in the tree. The underlying effect is named in the module, and no vendor claim is made here.
- **Baseline:** `[~]` the module and its two tables exist; the routes and the UI are `[ ]`.
- **Arabic and RTL:** Cluster labels are translated; the rescue list mirrors and each card title keeps its own direction; the risk band is a word.

### TEC-011 Targeted reactivation at sleep, opt in only

- **Parent / sub-features:** TEC-001. Children TEC-011.1 (window), TEC-011.2 (cue plan), TEC-011.3 (gain report), TEC-011.4 (audio limits).
- **What it does:** A learner who wants it can have a small set of cues played quietly during a chosen sleep window, chosen from material studied that evening. It is off by default, has no medical claim, and can be stopped in one action.
- **Rules and edge cases:**
  - 1. The feature is off by default and is never inferred from location, language or habit; only an explicit opt-in turns it on.
  - 2. `calculateSwsWindows` computes the window from the learner's own sleep profile (`sleepProfileSchema`), and a profile without a bedtime and wake time produces no window.
  - 3. `generateSleepConsolidationPlan` selects the cues and their order, and `scheduledTmrCueSchema` stores each cue with its time.
  - 4. `calculateRetentionGain` and `evaluateConsolidationGain` report the measured difference, and the report always shows the counts and says that the effect is uncertain at small samples.
  - 5. The audio path uses a quiet volume ceiling and a stated maximum number of cues per night (`proposal`: 8), and the app never plays anything when the device is on silent.
  - 6. The plan never plays while the phone is in a call, and it stops when the alarm is set to ring.
  - 7. A cue is a short spoken term, not a full card, so the audio cannot become a lecture at 3 AM.
  - 8. The learner can stop the plan mid-night from the lock screen action, and stopping is logged.
  - 9. No health, memory or medical claim appears in the copy; the screen states that results vary and that the feature is experimental.
  - 10. Cue audio is generated locally when a local voice exists, and a provider voice is opt-in with the disclosure from TTS-002.
  - 11. A learner who turns the feature off keeps the past reports and stops new cues.
- **Data:** `tmr_cues` (exists), `proposal` `tmr_nights(id, profile JSON, cue_count, started_at, stopped_at)`.
- **API and events:** `POST /api/tmr/plan` (`new`), `POST /api/tmr/stop` (`new`). Events `tmr.night.started`, `tmr.night.stopped`, `tmr.gain.reported`.
- **UI:** an opt-in screen with the window, the cue count, the volume ceiling and the experimental wording; a report card with counts.
- **Repo placement:** `packages/core/src/tmr/` (all functions above exist), repo `packages/db/src/repos/tmr.ts` (`[~]`), `packages/core/src/audio/` (exists), tests (`new`).
- **Dependencies:** TEC-001, TTS-001, PRM-030, PLAT entries for background audio in area 25.
- **Acceptance:**
  - [ ] The feature is off after a fresh install.
  - [ ] A profile without a bedtime produces no plan.
  - [ ] The cue count respects the ceiling.
  - [ ] Stopping mid-night stops playback and is logged.
  - [ ] No copy on the screen makes a medical claim, checked by a string test.
- **Test plan:** window computation tests; a plan cap test; a stop test; a copy grep test for forbidden words.
- **Sources:** our design; the module's functions and schemas were read in the tree. No study result is claimed as ours.
- **Baseline:** `[~]` the module and `tmr_cues` exist; the night table, the stop path and the UI are `[ ]`.
- **Arabic and RTL:** Cue audio uses the card's language voice; the screen mirrors, the window times use the learner's clock format, and the stop action label is translated.
