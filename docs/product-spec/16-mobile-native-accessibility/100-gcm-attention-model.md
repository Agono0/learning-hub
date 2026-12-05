# 16.100 Exemplar model and attention fit

**Status:** reachable - `packages/core/src/categorization/gcm-attention.ts` exists and the import graph reaches it; `packages/core/tests/gcm-attention.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the exemplar category model and its attention weight fit. Outputs were observed by running a copy of the module on constructed data, not the repo test runner. Observed defects: weights are not normalized, a far item or an empty model gives a tie, the fit reports a selective attention shift with zero trials, one trial or all A answers, the search runs to the edge of its range, and the report text states a research result as an observed fact.

### GCM-001 Exemplar model: distance, similarity and class probability

- **Parent / sub-features:** GCM-000 attention fit for category learning. Children GCM-002, GCM-003.
- **What it does:** The pure functions that score how like a stored example a new item is and turn that into a probability for each category. Values below are observed.
- **Rules and edge cases:**
  1. Verified parameter ranges: sensitivity `c` 0.01 to 30 (default 3), distance exponent `r` 1 to 2 (default 1, city block), attention weights each 0 to 1 (default 0.5 and 0.5), category biases 0 to 1, response scaling `gamma` 0.1 to 10 (default 1). Exemplars carry an id, a category, a feature list and a presentation count of at least 1.
  2. Observed distance: `c * (sum of w * |difference|^r)^(1/r)`. For probes (0.1, 0.2) and (0.9, 0.2) with defaults the distance is 1.2 and the similarity `exp(-distance)` is 0.3012; with `r` 2 the distance is 1.6971. With weights (1, 0) a difference of 0.6 on the second feature gives distance 0.
  3. Observed: the weights are not forced to add up to 1. Weights (1, 1) on a difference of (0.5, 0.5) give 3 (twice the scale); weights (0, 0) give 0 for every pair, so every item looks identical to every other. The schema only checks each weight alone.
  4. Observed: when a weight list is shorter than the feature list the extra features are ignored without a message (a 3 feature pair with 2 weights and a difference only on feature 3 gives distance 0).
  5. Observed class probability: summed similarity of each category's exemplars (times presentation count), then `bias * evidence^gamma`, then normalized to 4 decimals. For four exemplars A (0.1, 0.2), A (0.15, 0.8), B (0.9, 0.2), B (0.85, 0.8) a probe at (0.2, 0.5) gives A 0.7109 and B 0.2891; a probe at the midpoint (0.5, 0.5) gives 0.5 and 0.5 and the predicted category is A (the first listed wins a tie); with biases 0.8 and 0.2 the midpoint gives 0.8 and 0.2.
  6. Observed defect: with no exemplars the result is 0.5 and 0.5 and a predicted category A, as if the model knew something; a probe 50 units away with `c` 30 also gives 0.5 and 0.5 because every similarity underflows to 0, so a very far item is called a tie and never the nearest category.
  7. Observed defect: an exemplar whose category is not in the category list (`C` here) is counted in the evidence record (keys A, B, C) but left out of the probabilities, so its evidence is silently dropped (a 3 times presented exemplar at the probe itself changed nothing).
  8. Verified: this is a model of classification from stored examples; it does not read the learner's real answers by itself and no screen uses it today.
  9. Rule: weights are normalized to a sum of 1 on input (a list that sums to 0 is refused with a message), and a list shorter or longer than the feature list is refused.
  10. Rule: the evidence calculation works in logs (log sum exp) so a far probe still has a nearest category; a probability is shown to 2 decimals.
  11. Rule: an exemplar of an unlisted category is refused when the model is built, not dropped later.
  12. Rule: with no exemplars the function returns no prediction (null) and probabilities of null, not a tie.
  13. Rule: a tie within 0.005 is reported as 'no clear category' and not as the first listed category.
- **Data:** No stored data in the functions. Proposed stored model fields (migration 089 placeholder): `model_id`, `user_id`, `domain_id`, `c`, `r`, `weights` (JSON), `biases` (JSON), `gamma`, `updated_at`.
- **API and events:** `calculateGcmDistance`, `calculateGcmSimilarity`, `classifyWithGcm` (exist).
- **UI:** No screen today. A proposed 'how alike' panel lists the nearest 5 exemplars with their similarity and the category probabilities.
- **Repo placement:** packages/core/src/categorization/gcm-attention.ts (exists)
- **Dependencies:** GCM-002, GCM-003
- **Acceptance:**
  - [ ] Defaults give 0.3012 for the two stated probes.
  - [ ] Weights (1, 1) are rescaled to (0.5, 0.5) before use.
  - [ ] A 3 feature probe with 2 weights is refused.
  - [ ] The far probe case names its nearest category.
  - [ ] An exemplar of category C with categories A and B is refused.
  - [ ] No exemplars gives a null prediction.
- **Test plan:** Tests (core; the existing file has 5 cases covering the city block distance, the exponential decay, the classification, an attention fit and the log likelihood; new named cases): `dist_default_1_2`, `sim_default_0_3012`, `dist_r2_1_6971`, `dist_weights_1_0_ignores_dim2`, `weights_not_normalized_today` (documents 3 for weights 1 and 1), `weights_normalized_on_input` (fails today), `weights_all_zero_refused` (fails today), `weights_shorter_than_features_ignored_today` (documents), `weights_length_mismatch_refused` (fails today), `classify_probe_0_2_0_5_a_0_7109`, `classify_midpoint_tie_picks_first_today` (documents), `classify_midpoint_no_clear_category` (fails today), `classify_bias_0_8_midpoint`, `classify_no_exemplars_tie_today` (documents), `classify_far_probe_underflow_tie_today` (documents), `classify_far_probe_nearest` (fails today), `classify_unlisted_category_dropped_today` (documents).
- **Sources:** `packages/core/src/categorization/gcm-attention.ts` (all 312 lines) and the case names and one fixture in `packages/core/tests/gcm-attention.test.ts` (5 cases); a search of `apps` and `packages` found no other user of the module, so there is no screen for it; the quoted outputs come from running a copy of the module here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs. The research citations in the code header (Nosofsky 1986, 1987, 2011, Shepard 1987) are repo text and unverified here.
- **Baseline:** `[x]` the functions and five core cases exist (read and run); weight normalization, length checks, log space evidence, unlisted category refusal and the null result are `[ ]`; no screen uses the module.
- **Arabic and RTL:** The functions take numbers only; feature names and any report text need Arabic labels.

### GCM-002 Fitting the attention weights: grid search and its limits

- **Parent / sub-features:** GCM-001, GCM-003.
- **What it does:** How the module estimates which feature a learner attends to from their choices, and the results on constructed data.
- **Rules and edge cases:**
  1. Verified procedure for 2 features: for each sensitivity in the grid (0.5, 1, 2, 3.5, 5, 8, 12) and each first weight from 0 to 1 in 20 steps of 0.05 (the second weight is 1 minus it), compute the log likelihood of the learner's choices and keep the best: 7 times 21 = 147 candidates. Category biases are fixed at 0.5 and 0.5 and `gamma` at 1 (not fitted).
  2. Verified procedure for 3 or more features: only 1 + 2 times the feature count weight vectors are tried (equal weights, one feature at 0.7 with the rest sharing 0.3, and one feature at 1): 7 vectors for 3 features, times the 7 sensitivity values. Mixed weights such as (0.5, 0.5, 0) are never tried.
  3. Verified: the log likelihood floors each choice probability at 0.000001; AIC is `2k - 2 LL` and BIC is `k ln(n) - 2 LL` with k equal to the feature count (weights minus 1 plus the sensitivity), both rounded to 2 decimals.
  4. Observed on constructed data (a 5 by 5 grid of probes, choices made by the model itself with weights (0.9, 0.1) and `c` 5, four exemplars as in GCM-001): the fit returns weights (1, 0) and `c` 12, the top of the grid, log likelihood -3.49, AIC 10.98, BIC 13.42, shift detected, attended dimension 0. The true weights (0.9, 0.1) are not recovered; the fit runs to the edge of both searches.
  5. Observed: choices made with the opposite weights (0.1, 0.9) are also fitted as (1, 0) with `c` 12 and the same log likelihood. On this stimulus set the categories differ only on the first feature, so the data cannot tell the two learners apart; the fit does not say so.
  6. Observed defect: choices that are all `A` give weights (0, 1), `c` 0.5, log likelihood -17.33 and shift detected true; with zero trials the fit gives weights (0, 1), `c` 0.5, log likelihood 0, BIC 0 and shift detected true, and one trial gives weights (1, 0) and shift true. A 'selective attention shift' is reported with no data, with one answer, and for a learner who always says A.
  7. Verified: the shift flag is set when the top weight is above 0.65. Because the search includes the extreme weights 0 and 1, any data on which an extreme wins reports a shift.
  8. Observed 3 feature case (choices that follow feature 1 only): weights (1, 0, 0), `c` 12, ranking 0, 1, 2; the ties between features 2 and 3 are listed in index order as if ranked.
  9. Verified: the existing test uses a grid of 3 sensitivities and 10 steps and six trials, and checks that the first weight is larger, that a shift is detected for dimension 0 and that the text contains 'stretched'.
  10. Rule: the fit refuses fewer than 20 trials ('not enough answers to estimate attention') and a data set with only one category chosen; below 40 trials the result is labeled 'rough'.
  11. Rule: the search uses a finer sensitivity grid up to 30 (the schema maximum) or a bounded optimizer, and reports 'at the edge of the search range' when the best value is on the grid boundary.
  12. Rule: the weights get a profile interval (all weight values within 2 log likelihood units of the best); when the interval covers 0.35 to 0.65 or wider the report says 'attention is not identified by these answers' and the shift flag is false.
  13. Rule: a shift is reported only when the best fit beats the equal weights fit by at least 3 BIC units; the comparison is shown.
  14. Rule: for 3 or more features the search tries every weight vector on a grid of 0.1 (66 vectors for 3 features), and a tie is shown as a tie.
- **Data:** Proposed stored fit fields (migration 090 placeholder): `fit_id`, `model_id`, `trial_count`, `weights`, `c`, `log_likelihood`, `bic`, `edge_of_range` (boolean), `interval_low`, `interval_high`, `created_at`.
- **API and events:** `evaluateGcmLogLikelihood`, `fitGcmAttentionWeights` (exist).
- **UI:** No screen today. A proposed report shows the weights with intervals, the trial count, a rough or edge notice and the comparison with equal weights.
- **Repo placement:** packages/core/src/categorization/gcm-attention.ts (exists)
- **Dependencies:** GCM-001, GCM-003
- **Acceptance:**
  - [ ] Zero trials is refused, not reported as a shift.
  - [ ] 19 trials is refused and 20 is accepted.
  - [ ] All A choices is refused.
  - [ ] The constructed weights (0.9, 0.1) case reports the interval and 'edge of range' where it applies.
  - [ ] Two learners that the stimuli cannot separate give 'not identified'.
  - [ ] Three features use a 66 vector grid.
- **Test plan:** Tests (core; the existing case covers one clear shift): `fit_2d_grid_147_candidates`, `fit_3d_only_7_vectors_today` (documents), `fit_3d_grid_66_vectors` (fails today), `fit_constructed_0_9_0_1_hits_edge_today` (documents weights 1 and 0, `c` 12, ll -3.49, aic 10.98, bic 13.42), `fit_opposite_weights_same_result_today` (documents), `fit_reports_not_identified` (fails today), `fit_zero_trials_reports_shift_today` (documents), `fit_zero_trials_refused` (fails today), `fit_one_trial_shift_today` (documents), `fit_all_A_choices_shift_today` (documents ll -17.33), `fit_all_A_refused` (fails today), `fit_under_20_trials_refused`, `fit_edge_flag_when_c_12`, `aic_bic_formulas_k_equals_dims`, `shift_requires_bic_gain_3`, `shift_threshold_0_65_boundary`.
- **Sources:** `packages/core/src/categorization/gcm-attention.ts` (all 312 lines) and the case names and one fixture in `packages/core/tests/gcm-attention.test.ts` (5 cases); a search of `apps` and `packages` found no other user of the module, so there is no screen for it; the quoted outputs come from running a copy of the module here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs. The research citations in the code header (Nosofsky 1986, 1987, 2011, Shepard 1987) are repo text and unverified here.
- **Baseline:** `[x]` the search, the fit measures and one test exist (read and run); minimum data, edge and identification reporting, the finer grid, the BIC gain rule and the full 3 feature grid are `[ ]`; the shift flag is observed to fire with no data.
- **Arabic and RTL:** Feature names in reports come from the item's feature labels and need Arabic labels.

### GCM-003 What the report says and what it can claim

- **Parent / sub-features:** GCM-001, GCM-002.
- **What it does:** The text the fit returns for the learner and the limits of what it can honestly say.
- **Rules and edge cases:**
  1. Verified: the shift text reads that attention is heavily concentrated on a named dimension number with its percentage, and that 'psychological space is stretched along this dimension and collapsed along others' with a citation to a 1986 paper. The other text says attention is spread across dimensions and 'integral multi-feature processing observed'.
  2. Verified: both sentences state a result of cognitive science as an observed fact about the learner. The fit only found the weights that gave the best fit of one simple model to the answers (observed in GCM-002 to run to the edge, to report a shift with no data and not to tell two learners apart). The citation is repo text and was not checked here.
  3. Verified: the dimension is numbered from 1 in the text and from 0 in the data fields (`attendedDimension` is 0 for the first); a report that shows both would disagree.
  4. Verified: the relative importance is `weight * dimension count`, so equal weights give 1.0 for each; the text does not say that.
  5. Rule: the text is built from the fit result and states only what it measured: 'Your answers fit best when most weight is on Shape (about 80 percent). This is an estimate from 24 answers and may change with more.' The feature name replaces the number.
  6. Rule: a claim about 'psychological space' or 'integral processing' is not made; a link 'About this model' explains it as a model and names its limits, and any literature note is labeled 'from the code, not checked'.
  7. Rule: the report is shown only for fits that pass the data rules of GCM-002; otherwise it says what was missing ('needs 20 answers, you have 11').
  8. Rule: the report gives one suggestion that follows from the weights, for example 'practice items where Color decides the category', and it is a suggestion, not a diagnosis; the learner can hide the report.
  9. Rule: the data is the learner's own, stays on the device with the rest of the study data and is never used to rank or compare people.
  10. Rule: the dimension number in text and data use the same base (the data stays 0 based; the text shows the feature name).
- **Data:** No stored data in the text builder. Proposed stored field `report_text_version` so a text change does not rewrite old reports.
- **API and events:** `fitGcmAttentionWeights` returns `distortionDescription` (exists; to be replaced by a builder that takes labels).
- **UI:** A short report card with the feature name, the percentage, the number of answers, a caution line and an about link.
- **Repo placement:** packages/core/src/categorization/gcm-attention.ts (exists)
- **Dependencies:** GCM-001, GCM-002
- **Acceptance:**
  - [ ] The report names a feature, not a number.
  - [ ] The report states the answer count and says it is an estimate.
  - [ ] No sentence says 'observed' about psychological space.
  - [ ] A fit from 11 answers shows the missing data note and no weights.
  - [ ] The report can be hidden.
  - [ ] Text and data agree on which dimension is meant.
- **Test plan:** Tests (core; the existing case checks that the text contains 'stretched'; that check is replaced): `description_contains_stretched_today` (documents the old claim), `report_names_feature_label`, `report_states_answer_count`, `report_no_observed_claim`, `report_refused_under_20_answers`, `relative_importance_equal_weights_1_0`, `dimension_base_consistent`, `report_hidden_by_learner`; web (when a screen exists): `report_card_text_matches_fit`, `about_link_lists_limits`.
- **Sources:** `packages/core/src/categorization/gcm-attention.ts` (all 312 lines) and the case names and one fixture in `packages/core/tests/gcm-attention.test.ts` (5 cases); a search of `apps` and `packages` found no other user of the module, so there is no screen for it; the quoted outputs come from running a copy of the module here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs. The research citations in the code header (Nosofsky 1986, 1987, 2011, Shepard 1987) are repo text and unverified here.
- **Baseline:** `[x]` a result text exists with an overclaim (read); the labeled report, data rules, hide control and about link are `[ ]`; no screen uses the module; the cited paper was not checked.
- **Arabic and RTL:** The report sentence needs an Arabic template with the feature name and the percentage in the user's digit set; the card mirrors in right to left.
