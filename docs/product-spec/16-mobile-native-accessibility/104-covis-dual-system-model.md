# 16.104 Dual system category model

**Status:** reachable - `packages/core/src/categorization/covis-dual-system.ts` exists and the import graph reaches it; `packages/core/tests/covis-dual-system.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the rule pool and rule evaluator, the procedural learner and the session report of the dual system module. Outputs were observed by running a copy of the module on fixed streams, not the repo test runner. Observed defects: the session changes the caller's rule pool, an empty pool throws, 3 categories break the rule side, wrong answers push the correct centroid away so the procedural side learns below chance, and a report with no participant choices still states findings about a participant.

### CVD-001 Verbal rules: the candidate pool and how a rule answers

- **Parent / sub-features:** CVD-000 dual system category learning model. Children CVD-002, CVD-003.
- **What it does:** The rule side of the model: how the rule pool is built and what one rule returns, observed on concrete inputs.
- **Rules and edge cases:**
  1. Verified: the pool for `d` dimensions at granularity 4 holds, per dimension, 4 thresholds at equal steps (0.2, 0.4, 0.6, 0.8 for a 0 to 1 range) in two directions (at least, below), plus one conjunctive rule for each pair among the first 3 dimensions with both thresholds at the midpoint and a weight of 0.7. Observed sizes: 1 dimension gives 8 rules, 2 dimensions 17 (16 plus 1), 5 dimensions 43 (40 plus 3). Rule ids carry a running counter (`rule-1d-d0-g1`, `rule-1d-d0-l2`, `rule-1d-d0-g3`).
  2. Verified: the type allows disjunctive rules and the evaluator handles them, but the pool never builds one; the conjunctive pairs stop at the first 3 dimensions.
  3. Verified: a rule answers its target category when the test passes and its alternate otherwise; its confidence is `0.5 + 0.5 * tanh(3 * distance from the threshold)` limited to 0.55 to 0.99. Observed: a feature exactly at the threshold gives confidence 0.55 (the test passes, so the choice is the target); a feature 0.3 over gives 0.973.
  4. Observed: a missing feature (an array shorter than the dimension index) is read as 0 without a message: `[0.2]` for a rule on dimension 1 reads 0 and answers as if the value were 0.
  5. Verified: the rule weight (`salienceWeight`, 1 or 0.7) is stored and never used by the session function (search of the file), so the 0.7 discount for conjunctive rules has no effect.
  6. Verified: a rule on the second dimension of a conjunctive pair uses the secondary direction, and when it is absent the test is treated as `less than` (the check is written as 'is greater or equal, else below').
  7. Observed defect: the session changes the rules it is given. After a 30 trial run on a caller supplied pool the first rule's failure counter went from 0 to 2 in the caller's own object; reusing the pool for a second learner starts that learner with another learner's counters.
  8. Observed defect: an empty pool throws a TypeError ('Cannot read properties of undefined (reading dimensionIndex)') instead of returning a message.
  9. Observed defect: with 3 categories the rule side only ever answers the first two category names, so a stream whose correct category is always C gives rule accuracy 0 and a rule switch every 2 trials (15 switches in 30 trials); the procedural side handles 3 categories (accuracy 0.967 on the same stream).
  10. Rule: rules are copied before a session; a session never changes its inputs.
  11. Rule: an empty pool or a feature array shorter than the highest used dimension is rejected with a message naming the problem.
  12. Rule: a model with more than 2 categories either builds one rule family per category or states plainly that the rule side supports two categories, and the session refuses 3 or more for the rule side.
  13. Rule: the pool builder takes a list of dimension pairs and the types to build (so disjunctive rules can be included), the weight is applied or the field is removed, and the missing feature value is `undefined` that makes the rule answer 'no data'.
- **Data:** No stored fields. Types `VerbalHypothesis` with 15 fields as in the file.
- **API and events:** `generateCandidateRulePool(dimensionCount, categoryA, categoryB, min, max, granularity)` and `evaluateVerbalRule(rule, features)` (exist in core).
- **UI:** None in this module; a later screen would show the rule in words (the description text already exists on each rule).
- **Repo placement:** packages/core/src/categorization/covis-dual-system.ts (exists)
- **Dependencies:** CVD-002, CVD-003
- **Acceptance:**
  - [ ] The pool sizes are 8, 17 and 43 for 1, 2 and 5 dimensions.
  - [ ] A feature at the threshold gives confidence 0.55 and 0.3 over gives 0.973.
  - [ ] The caller's pool is unchanged after a session.
  - [ ] An empty pool is rejected with a message.
  - [ ] Three categories are refused for the rule side, with a message.
  - [ ] A short feature array is rejected.
- **Test plan:** Tests (core; the repo test file was not read): `pool_size_1_2_5_dims_8_17_43`, `pool_thresholds_0_2_0_4_0_6_0_8`, `pool_ids_running_counter`, `pool_has_no_disjunctive_rule_today` (documents), `rule_confidence_at_threshold_0_55`, `rule_confidence_0_3_over_0_973`, `rule_missing_feature_read_as_zero_today` (documents), `rule_missing_feature_rejected` (fails today), `salience_weight_unused_today` (documents), `session_mutates_caller_pool_today` (documents), `session_leaves_pool_unchanged` (fails today), `empty_pool_throws_today` (documents), `empty_pool_message` (fails today), `three_categories_rule_accuracy_0_today` (documents), `three_categories_refused_for_rule_side` (fails today).
- **Sources:** `packages/core/src/categorization/covis-dual-system.ts` (588 lines, the logic read in full); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner) on a fixed pseudo random stimulus stream (seed 7 for the sessions, seed 3 for the 200 trial run) of 2 features in 0 to 1 with category A when the first feature is 0.5 or more. The header comments cite brain science claims and a 1998 paper; those are repo text, recorded as unverified claims and not used as sources. Folder 29 has its own entries on the same module (29/06); these entries add observed behavior only.
- **Baseline:** `[x]` the pool builder and the rule evaluator exist (read and run); copying the pool, input checks, disjunctive rules, applying the weight and the category count guard are `[ ]`; observed defects: the session changes the caller's pool, an empty pool throws, 3 categories break the rule side.
- **Arabic and RTL:** Rule descriptions are English text built in code and need message keys for Arabic; no direction dependent behavior.

### CVD-002 The procedural side: a learner that moves the wrong way

- **Parent / sub-features:** CVD-001, CVD-003.
- **What it does:** The implicit learner of the model, with the trial by trial update, observed learning on a plain one dimension rule.
- **Rules and edge cases:**
  1. Verified: each category has a centroid starting at 0.5 in every dimension and a weight of 1; the answer is the category with the largest weight times `exp(-2.5 * squared distance)`, normalized to probabilities; ties go to the first category. Observed: at the start every stimulus gets 0.5 and 0.5 and answers the first category.
  2. Verified: the update changes only the centroid of the correct category: it moves by `rate (0.08) * delta * (feature - centroid)` where `delta = reward - 0.7` when the chosen category was the correct one and `reward - 0.3` otherwise, with reward 1 for a correct answer and 0 for a wrong one; so a right answer has delta +0.3 and a wrong answer has delta -0.3. The weight of the correct category rises by 0.02 after a right answer and nothing changes after a wrong one.
  3. Observed: from the start state, a wrong answer on `[0.9, 0.9]` with correct category A moves A's centroid from 0.5 to 0.4904, away from the stimulus (a negative delta times a positive gap); a right answer moves it to 0.5096, toward it. A wrong answer therefore pushes the correct category's centroid away from the very example it should learn.
  4. Observed: on a stream where category A is the first feature at 0.5 or more, a run of 200 trials had 3, 10, 6 and 25 correct answers in successive blocks of 50 (6, 20, 12 and 50 percent); on the first 60 trials the procedural accuracy was 0.117, below the chance level of 0.5 for two categories; the centroid of A ended at `[-1.72, 0.25]`, outside the feature range 0 to 1, and B's at `[0.78, 0.76]`.
  5. Observed: the model is trained with the correct label on every trial whatever the participant answered, so it is an ideal learner fed feedback, not a model fitted to the participant's own choices; the participant's choices only enter the likelihood numbers (CVD-003).
  6. Verified: the learning rate and sensitivity are fixed per session (0.08 and 2.5, a rate may be passed in); no value is fitted to data.
  7. Verified: the update returns a new state object (the state passed in is not changed), unlike the rule pool.
  8. Rule: the update moves the correct category's centroid toward the stimulus after every trial (a standard prototype update with a fixed step), and moves the chosen wrong category's centroid away; the 0.7 and 0.3 expectation terms are removed or explained in a test with a derivation.
  9. Rule: centroids are limited to the feature range (`min` to `max` of the stream); a centroid outside the range is a failed invariant.
  10. Rule: acceptance for a learner on a plain one dimension rule: after 200 trials the last 50 trials are at least 90 percent correct (proposal, to be checked by a run before it is adopted).
  11. Rule: the weights that rise by 0.02 per right answer are capped at 2 so one category cannot dominate by count alone (proposal); the weights of other categories are left alone.
- **Data:** No stored fields. `ProceduralWeightState` holds centroids, weights, rate and sensitivity.
- **API and events:** `initProceduralState`, `evaluateProceduralSystem`, `updateProceduralState` (exist in core).
- **UI:** None in this module.
- **Repo placement:** packages/core/src/categorization/covis-dual-system.ts (exists)
- **Dependencies:** CVD-001, CVD-003
- **Acceptance:**
  - [ ] After one wrong answer the correct category's centroid is closer to the stimulus than before.
  - [ ] After 200 trials on the plain rule the last 50 are at least 90 percent correct.
  - [ ] No centroid leaves the feature range.
  - [ ] The state passed to the update is unchanged.
  - [ ] The 0.7 and 0.3 terms have a written derivation or are gone.
  - [ ] Weights are capped at 2.
- **Test plan:** Tests (core): `initial_probabilities_0_5_each`, `tie_answers_first_category`, `wrong_answer_moves_centroid_away_today_0_4904` (documents), `wrong_answer_moves_centroid_toward` (fails today), `right_answer_moves_centroid_to_0_5096`, `right_answer_weight_1_02`, `wrong_answer_weight_unchanged`, `plain_rule_200_trials_blocks_3_10_6_25_today` (documents), `plain_rule_last_50_over_90_percent` (fails today), `centroid_leaves_range_today` (documents), `centroid_stays_in_range` (fails today), `update_does_not_change_input_state`, `weights_capped_2` (fails today), `three_categories_learn_to_0_967_on_constant_stream`.
- **Sources:** `packages/core/src/categorization/covis-dual-system.ts` (588 lines, the logic read in full); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner) on a fixed pseudo random stimulus stream (seed 7 for the sessions, seed 3 for the 200 trial run) of 2 features in 0 to 1 with category A when the first feature is 0.5 or more. The header comments cite brain science claims and a 1998 paper; those are repo text, recorded as unverified claims and not used as sources. Folder 29 has its own entries on the same module (29/06); these entries add observed behavior only.
- **Baseline:** `[x]` the evaluator and the update exist (read and run); a correct update direction, range limit, a convergence test and the weight cap are `[ ]`; observed defect: wrong answers repel the correct centroid, with accuracy below chance on a plain rule.
- **Arabic and RTL:** No direction dependent behavior.

### CVD-003 The session report: arbitration, fit numbers and what it says with no data

- **Parent / sub-features:** CVD-001, CVD-002.
- **What it does:** How the two sides are combined per trial and how the report words its findings, observed on streams with and without participant choices.
- **Rules and edge cases:**
  1. Verified: the gate gives the verbal side the trial when `1 / (1 + exp(-4 * (verbal trust - procedural trust)))` is 0.5 or more; trust starts at 0.65 and 0.35, rises by 0.04 (verbal, to at most 0.95) or 0.03 (procedural) on a right answer and falls by 0.08 (verbal, at least 0.1) or 0.03 on a wrong one; after 2 failures in a row the active rule is replaced by the next in the pool. Observed gate values: 0.65 against 0.35 gives 0.769 (verbal); equal trust gives 0.5 (verbal); 0.1 against 0.95 gives 0.032 (procedural).
  2. Observed on 60 trials of the plain rule with a participant who always answers right: verbal accuracy 0.8, procedural 0.117, combined 0.8, 53 conflicts, 2 rule switches, bias `verbal_dominant`, automaticity index 0.5, best system `verbal`; log likelihoods -27.18, -51.28 (procedural) and -26.91 (dual).
  3. Observed defect: with no participant choices at all (same 60 trials) the report still says the best system is `verbal`, the bias `balanced_hybrid`, all three likelihoods 0 and the insight 'Participant behaves primarily via explicit hypothesis-testing'; an empty stream (0 trials) and a stream of 1 trial give the same words. With no participant data the report states a finding about a participant that does not exist (the tie goes to the verbal model because its fit number is compared first).
  4. Verified: the fit numbers use fixed parameter counts of 2, 2 and 4 and no fitted parameter, so the information criteria penalty is a constant; the 'AIC difference' field is verbal minus procedural while the 'BIC difference' is verbal minus dual (observed: -48.2 and -7.64 in the first run), two different pairs under similar names.
  5. Verified: the participant's confidence is not asked; the model builds the chance of the participant's choice from its own confidence (`pVerbal`, `pProcedural`) and mixes them with the gate; the likelihood floor is 0.000001.
  6. Observed: with a participant following a diagonal boundary (first plus second feature at 1 or more), the report gives verbal accuracy 0.667, procedural 0.217, 39 conflicts, 6 rule switches and best system `dual_system`, with likelihoods -47.32, -47.91 and -44.57; the procedural side stays below chance, so 'dual system' here is a mix of one fair and one poor model.
  7. Verified: the automaticity index is `final third share of procedural trials - first third share + 0.5`, limited to 0 to 1; it equals 0.5 when nothing changes (observed 0.5 in all 2 category runs above) so 0.5 means no change, not half automatic.
  8. Verified: the words in the insight come from three fixed English sentences that cite brain areas ('prefrontal', 'striatal'); these are repo claims and unverified, and the app has no brain measurement.
  9. Rule: with fewer than 20 participant choices the report says 'not enough choices to fit a model' and fills no best system, bias or insight.
  10. Rule: the two difference fields are the same pair (verbal minus procedural for both criteria) and a third field for dual against the better single model.
  11. Rule: the insight sentences describe the pattern of answers ('answers follow one feature threshold', 'answers follow the overall closeness to a category center') and do not name brain areas.
  12. Rule: the automaticity index is shown as a change from -0.5 to +0.5 with the sign, so no change reads 0.
  13. Rule: the report states that the model learns from the correct answers, not from the participant's choices.
- **Data:** Proposed stored session `covis_sessions(id, stimulus_count, choices_count, fit_numbers json, created_at)` (migration 091 placeholder); nothing is stored today.
- **API and events:** `calculateArbitrationGate` and `evaluateCovisSession(stimuli, options)` (exist in core).
- **UI:** A session report with the plain pattern sentence, the counts and a not enough choices state.
- **Repo placement:** packages/core/src/categorization/covis-dual-system.ts (exists)
- **Dependencies:** CVD-001, CVD-002
- **Acceptance:**
  - [ ] A stream with no participant choices reports 'not enough choices' and no best system.
  - [ ] A stream of 60 choices reports a best system and the three likelihoods.
  - [ ] Both difference fields use the same pair.
  - [ ] The insight text names no brain area.
  - [ ] No change in automaticity shows as 0.
  - [ ] The report says the model learns from correct answers.
- **Test plan:** Tests (core): `gate_0_65_vs_0_35_gives_0_769_verbal`, `gate_equal_trust_verbal`, `gate_0_1_vs_0_95_procedural`, `trust_updates_0_04_0_08_0_03`, `rule_switch_after_2_failures`, `plain_rule_60_report_values` (the numbers in the second rule), `no_choices_reports_verbal_today` (documents), `no_choices_not_enough_data` (fails today), `zero_trials_not_enough_data` (fails today), `one_trial_not_enough_data` (fails today), `aic_bic_pairs_differ_today` (documents), `aic_bic_same_pair` (fails today), `diagonal_stream_best_dual_today` (documents), `automaticity_0_5_when_unchanged_today` (documents), `automaticity_signed_change_zero_when_unchanged` (fails today), `insight_no_brain_area_names` (fails today), `likelihood_floor_1e_6`.
- **Sources:** `packages/core/src/categorization/covis-dual-system.ts` (588 lines, the logic read in full); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner) on a fixed pseudo random stimulus stream (seed 7 for the sessions, seed 3 for the 200 trial run) of 2 features in 0 to 1 with category A when the first feature is 0.5 or more. The header comments cite brain science claims and a 1998 paper; those are repo text, recorded as unverified claims and not used as sources. Folder 29 has its own entries on the same module (29/06); these entries add observed behavior only.
- **Baseline:** `[x]` the gate, the session loop, trust updates, fit numbers and the report exist (read and run); a minimum data rule, matching difference fields, plain wording, a signed automaticity change and session storage are `[ ]`; observed defects: a report about a participant when there are no participant choices, a procedural learner below chance, mismatched difference fields.
- **Arabic and RTL:** Report text is English; Arabic needs message keys for the pattern sentences; numbers follow the interface digit setting.
