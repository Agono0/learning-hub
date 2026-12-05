# 16.101 Category fuzziness diagnostics

**Status:** reachable - `packages/core/src/categorization/category-fuzziness.ts` exists and the import graph reaches it; `packages/core/tests/category-fuzziness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the fuzziness score of one item, the overlap and summary of a set, and the boundary sharpness fit. Outputs were observed by running a copy of the module, not the repo test runner. Observed defects: probabilities that do not sum to 1 are accepted, an empty map or set is called crisp, a 70/30 item is called maximally ambiguous, a falling curve is called diffuse, and the fit statistic uses a fixed 0.5 baseline.

### FZY-001 Fuzziness of one item: entropy, bands and the number of categories

- **Parent / sub-features:** FZY-000 category fuzziness diagnostics. Children FZY-002, FZY-003.
- **What it does:** What the entropy based fuzziness score does with real inputs, and where its bands mislead a learner.
- **Rules and edge cases:**
  1. Verified: fuzziness is Shannon entropy in bits divided by log2 of the number of listed categories, bands at 0.2, 0.4, 0.65 and 0.85 (crisp, low, moderate, high, maximally ambiguous); an item is borderline when fuzziness is 0.6 or more or the gap between the top two probabilities is under 0.25.
  2. Observed on two categories: 1.0 and 0.0 gives fuzziness 0, crisp, typicality 7; 0.5 and 0.5 gives 1.0, maximally ambiguous, typicality 1, borderline; 0.7 and 0.3 gives 0.8813, band maximally ambiguous, typicality 2.05, borderline; the learner sees a 70 percent vs 30 percent item called 'maximally ambiguous'.
  3. Arithmetic check (not run): with two categories a band of crisp (under 0.2) needs a top probability of about 0.968 or more (entropy of 0.97 and 0.03 is 0.194; 0.96 and 0.04 is 0.242), and low fuzziness (under 0.4) needs about 0.92; so a 95 percent item is only 'low fuzziness' and is never a crisp core item.
  4. Observed: the same 90, 5 and 5 split over three categories gives fuzziness 0.359, low, typicality 4.91; the same two way 0.5 and 0.5 listed with 3 categories gives 0.631 when the count is forced to 3. The score depends on how many categories are listed, so an item cannot be compared between sets of 2 and 3 categories.
  5. Observed defect: probabilities are not checked to sum to 1: `A 0.9, B 0.9` is accepted and gives entropy 0.2736, fuzziness 0.2736, margin 0 and borderline true; the result is neither crisp nor right. Negative values are not rejected: `A 5, B -1` gives fuzziness 0 (negatives are skipped by the entropy loop).
  6. Observed: the schema in the file limits each probability to 0 to 1 but the evaluator function does not run it on its input; only output shape is described by the schema.
  7. Observed: an empty probability map returns category `unknown`, typicality 1, crisp (an item with no data is called crisp).
  8. Observed: a supplied empirical typicality of 9 is clamped to 7 without a note, and a margin of 0.4 with fuzziness 0.8813 predicts typicality 2.05 by the formula `1 + 6 * margin^0.85 * (1 - 0.7 * fuzziness)`; the 0.7 factor and the 0.85 exponent are unexplained constants in the file (unverified).
  9. Rule: the evaluator refuses a map whose values are outside 0 to 1 or whose sum differs from 1 by more than 0.01, with a message naming the sum; a map with fewer than 2 categories is refused rather than reported as crisp.
  10. Rule: the band names shown to learners are plain words ('clear', 'mostly clear', 'mixed', 'unclear', 'could be either'), with the numbers under a details control; the thresholds are labeled proposals until fixtures from real learner data exist.
  11. Rule: when a set has a different category count, the score shown carries the count ('of 3 categories') and no cross set comparison chart is drawn.
  12. Rule: an item with no data is shown as 'no data', not as crisp.
- **Data:** No stored fields. Result type `CategoryMembership` (9 fields) as in the file; proposed `status` (`ok`, `no_data`, `invalid`).
- **API and events:** `evaluateStimulusMembership(id, probabilities, options)` and `calculateNormalizedFuzziness(p, k)` (exist in core).
- **UI:** A per item row with a plain band word, a probability bar for each category and a details control with entropy, margin and typicality.
- **Repo placement:** packages/core/src/categorization/category-fuzziness.ts (exists)
- **Dependencies:** FZY-002, FZY-003
- **Acceptance:**
  - [ ] 0.7 and 0.3 is shown as 'mixed' or 'unclear' with its numbers under details, not as maximally ambiguous.
  - [ ] A map that sums to 1.8 is refused with the sum named.
  - [ ] An empty map is shown as no data.
  - [ ] A supplied typicality of 9 shows a note that it was limited to 7.
  - [ ] A 95 percent item is not called a crisp core item.
  - [ ] Items from sets of different category counts carry their count.
- **Test plan:** Tests (core; the repo file has a test file whose cases were not read): `two_way_1_0_crisp_typ_7`, `two_way_50_50_ambiguous_typ_1`, `two_way_70_30_fuzz_0_8813_typ_2_05`, `three_way_90_5_5_fuzz_0_359_typ_4_91`, `two_way_listed_as_3_fuzz_0_631`, `sum_1_8_accepted_today_entropy_0_2736` (documents), `sum_1_8_refused` (fails today), `negative_probability_ignored_today` (documents), `negative_refused` (fails today), `empty_map_crisp_today` (documents), `empty_map_no_data` (fails today), `typicality_9_clamped_7`, `crisp_threshold_two_way_0_968_boundary` (0.97 crisp, 0.96 low), `band_edges_0_2_0_4_0_65_0_85`.
- **Sources:** `packages/core/src/categorization/category-fuzziness.ts` (all 400 lines); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner), on the inputs stated. The header comments cite psychology papers; those are repo text, recorded as unverified claims and not used as sources. The module is exported by `packages/core/src/categorization/index.ts` and has a test file; nothing in `apps` calls it (by search of imports).
- **Baseline:** `[x]` the entropy, bands, margin and typicality formula exist (read and run); input checks, the count note, learner words and the no data state are `[ ]`; observed defects: unnormalized input accepted, empty map called crisp, a 70/30 item called maximally ambiguous.
- **Arabic and RTL:** Band words and details need Arabic text; the probability bars mirror in right to left; item labels in Arabic are shown as stored.

### FZY-002 Overlap between two categories and the set summary

- **Parent / sub-features:** FZY-001, FZY-003.
- **What it does:** The overlap coefficient, the shared boundary list and the written summary of a whole set, observed on small sets.
- **Rules and edge cases:**
  1. Verified: overlap of A and B is the sum over items of the smaller of the two probabilities divided by the sum of the larger ones; an item joins the shared boundary list when both probabilities are above 0.2.
  2. Observed on three items (0.95/0.05, 0.55/0.45, 0.10/0.90): overlap 0.25, shared boundary list only the second item; set fuzziness index 0.5827, one borderline item, no crisp core item.
  3. Observed: two items `0.5/0.5` and `0.21/0.21` give overlap 1 and both on the shared list; the coefficient is 1 for any pair of categories with equal probabilities on every item, even when the items are barely about either category (0.21 each); it measures likeness of the profile of the two, not how much of the set sits on the boundary.
  4. Observed: a category name that does not occur gives overlap 0 and an empty list, with no error, so a misspelled name looks like perfectly disjoint categories.
  5. Observed: with n categories the module builds all n(n-1)/2 pairs and returns every pair; 10 categories gives 45 rows with nothing ordered.
  6. Observed: the set summary for the three item set reads '1 borderline items' (no singular form), and the summary says 'exemplar-based memory or multidimensional scaling recommended' for an index at 0.5 or more; for 0.2 to under 0.5 it says contrasting training is needed; under 0.2 it says the structure is crisp.
  7. Observed defect: an empty set returns the 'well-defined, crisp conceptual structure (mean fuzziness 0%)' summary with 0 core exemplars, which is wrong for a set with no items.
  8. Observed: a crisp core item needs a crisp band and typicality 5.5 or more; since crisp needs about 0.968 on two categories (FZY-001), most real items are never core; in the 3 item sample, none was.
  9. Verified: the summary is text in English written by the module; the thresholds 0.2 and 0.5 for the summary differ from the item band edges (0.2, 0.4, 0.65, 0.85), so the set can be called 'moderate' while its items are mostly 'high' or 'maximally ambiguous'.
  10. Rule: an empty set returns `no_data` with no summary; a set of fewer than 5 items shows 'too few items to judge' and no verdict.
  11. Rule: the overlap table lists only pairs with a coefficient over 0.1 or with a shared item, sorted from highest, with the 10 highest shown and a count of the rest; a category name that does not occur in the set is refused.
  12. Rule: the summary is built from message keys (a count with plural forms, a band name), never from concatenated English strings, so Arabic and singular or plural forms work.
  13. Rule: the overlap table names the shared boundary items so the learner can open them and study contrasts.
- **Data:** No stored fields. Result types `CategoryOverlapPair` and `CategorySetFuzziness` as in the file.
- **API and events:** `calculateCategoryOverlap(a, b, memberships)` and `analyzeCategorySetFuzziness(setId, stimuli, distances)` (exist in core).
- **UI:** A set summary card with the verdict word and counts, an overlap table and a list of boundary items with links.
- **Repo placement:** packages/core/src/categorization/category-fuzziness.ts (exists)
- **Dependencies:** FZY-001, FZY-003
- **Acceptance:**
  - [ ] The three item sample reports overlap 0.25 with item 2 on the boundary list.
  - [ ] An empty set shows no verdict.
  - [ ] A set of 4 items shows 'too few items to judge'.
  - [ ] A misspelled category name is refused, not reported as 0 overlap.
  - [ ] The summary shows one borderline item as singular in English and in Arabic.
  - [ ] The overlap table shows at most 10 pairs and a count of the rest.
- **Test plan:** Tests (core): `three_item_sample_overlap_0_25_boundary_item_2`, `three_item_sample_index_0_5827_one_borderline`, `equal_profiles_overlap_1_even_at_0_21` (documents), `unknown_category_overlap_0_today` (documents), `unknown_category_refused` (fails today), `ten_categories_45_pairs_today` (documents), `overlap_table_top_10_with_rest_count` (fails today), `empty_set_crisp_summary_today` (documents), `empty_set_no_data` (fails today), `under_5_items_too_few` (fails today), `summary_singular_one_borderline_item` (fails today), `summary_index_0_2_and_0_5_edges`, `crisp_core_needs_typ_5_5`.
- **Sources:** `packages/core/src/categorization/category-fuzziness.ts` (all 400 lines); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner), on the inputs stated. The header comments cite psychology papers; those are repo text, recorded as unverified claims and not used as sources. The module is exported by `packages/core/src/categorization/index.ts` and has a test file; nothing in `apps` calls it (by search of imports).
- **Baseline:** `[x]` pairwise overlap, the set index and the written summary exist (read and run); the empty and small set states, the pair table limit, name checks and message keys are `[ ]`; observed defects: empty set called crisp, misspelled name reads as disjoint, wrong plural.
- **Arabic and RTL:** The summary needs Arabic message keys with plural forms; shared boundary items show their own direction.

### FZY-003 Boundary sharpness: the logistic fit and its tiers

- **Parent / sub-features:** FZY-001, FZY-002.
- **What it does:** The estimate of how sharply membership changes with distance to a boundary, run on constructed curves.
- **Rules and edge cases:**
  1. Verified: the fit takes the logit of each probability (clamped to 0.001 to 0.999), does a least squares line against distance, uses the slope (at least 0.1) and the inflection point where the line crosses 0; tiers: over 8 cliff like, over 4 steep, over 1.5 gradual, otherwise diffuse; fewer than 3 points returns a fixed slope 1, inflection 0, R squared 1, gradual.
  2. Observed on a rising curve (distances -2 to 2, probabilities 0.01, 0.10, 0.50, 0.90, 0.99): slope 2.28, inflection 0, R squared 1, tier gradual; the curve looks sharp (0.01 to 0.99 within 4 units) and is called gradual.
  3. Observed defect: a falling curve (probabilities 0.99, 0.90, 0.50, 0.10, 0.01) gives slope 0.1, inflection 0, R squared 0 and tier diffuse; the slope is floored at 0.1 so the direction is lost, and a perfect decreasing curve is called diffuse with a fit of 0. The caller must supply distance with the sign that makes membership rise; nothing says so.
  4. Observed defect: three points at the same distance (all distance 1) give slope 1, inflection 1, R squared 0, diffuse; a flat distance range is not reported as impossible.
  5. Observed: a noisy middle (0, 0.5, 0.5, 0.5, 1) gives slope 2.76, R squared 0.223, gradual; the tier is reported even when the fit is poor (the low R squared is shown but does not change the tier).
  6. Observed: probabilities of exactly 0 and 1 are clamped for the line but used as given for R squared, so the fit figure is based on mixed data; the R squared definition compares errors with a constant 0.5 rather than with the mean, so it is not the usual R squared (by reading the code: ssTot uses `p - 0.5`).
  7. Observed: the set analyzer takes the fit only when 3 or more distance points are supplied; `analyzeCategorySetFuzziness` with fewer points returns no sharpness (undefined), and the constant fallback in the fit itself is never used from there.
  8. Rule: the fit returns `status: not_enough_points` below 5 points, `no_spread` when all distances are equal, and `poor_fit` when R squared is under 0.5, and the tier is shown only for `ok`.
  9. Rule: the function takes the points sorted so that membership of the primary category rises with distance, or it detects a falling trend and flips the distance sign and says so.
  10. Rule: R squared is the standard form against the mean of the probabilities; the tier edges 1.5, 4 and 8 are proposals for the unit of distance used, and the unit is shown with the result.
  11. Rule: the learner sees a plain sentence ('the change is sudden', 'it changes slowly') only with a good fit and 5 or more points; otherwise 'not enough data to say'.
- **Data:** No stored fields. Result type `BoundarySharpness` as in the file; proposed `status` field.
- **API and events:** `estimateBoundarySharpness(distances, probabilities)` (exists in core).
- **UI:** A small curve chart of the points with the fitted line and a plain sentence; a hidden-by-default details panel with the numbers.
- **Repo placement:** packages/core/src/categorization/category-fuzziness.ts (exists)
- **Dependencies:** FZY-001, FZY-002
- **Acceptance:**
  - [ ] The rising curve is reported with slope 2.28 and a good fit.
  - [ ] A falling curve is flipped and gives the same slope 2.28 with a note.
  - [ ] Points at one distance give `no_spread`.
  - [ ] The noisy middle curve (R squared 0.223) shows no tier.
  - [ ] Fewer than 5 points shows 'not enough data'.
  - [ ] R squared uses the mean as the baseline.
- **Test plan:** Tests (core): `rising_curve_slope_2_28_gradual`, `falling_curve_slope_0_1_diffuse_today` (documents), `falling_curve_flipped_slope_2_28` (fails today), `equal_distances_diffuse_today` (documents), `equal_distances_no_spread` (fails today), `noisy_curve_slope_2_76_r2_0_223`, `noisy_curve_no_tier` (fails today), `two_points_fixed_constants`, `four_points_not_enough` (fails today), `r_squared_against_mean` (fails today), `clamp_0_and_1_probabilities`, `tier_edges_1_5_4_8`, `set_analyzer_skips_fit_under_3_points`.
- **Sources:** `packages/core/src/categorization/category-fuzziness.ts` (all 400 lines); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner), on the inputs stated. The header comments cite psychology papers; those are repo text, recorded as unverified claims and not used as sources. The module is exported by `packages/core/src/categorization/index.ts` and has a test file; nothing in `apps` calls it (by search of imports).
- **Baseline:** `[x]` the logit fit and tiers exist (read and run); the fit status, direction handling, standard R squared, unit and plain sentence are `[ ]`; observed defects: falling curve called diffuse with fit 0, equal distances not flagged, R squared uses 0.5 as baseline (by reading).
- **Arabic and RTL:** The sentence and the chart axis labels need Arabic; the chart mirrors in right to left except for the number axis.
