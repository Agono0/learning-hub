# 16.105 Similarity map (multidimensional scaling)

**Status:** reachable - `packages/core/src/categorization/multidimensional-scaling.ts` exists and the import graph reaches it; `packages/core/tests/multidimensional-scaling.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the scaling run, its configuration and input checks, and the conversion from confusion tables to distances. Outputs were observed by running a copy of the module, not the repo test runner. Observed defects: NaN positions on exact and noisy small inputs, three configuration fields with no effect, asymmetric and NaN tables accepted, ragged confusion tables silently filled, and a 3.5 second run at 200 items.

### MSX-001 Placing items on a map: the refinement step returns NaN on good fits

- **Parent / sub-features:** MSX-000 similarity map (multidimensional scaling). Children MSX-002, MSX-003.
- **What it does:** The full scaling function that turns a table of dissimilarities into 2D positions, and what it does on small clean inputs.
- **Rules and edge cases:**
  1. Verified: the function first places items by a classical method (centered squared distances and the top eigenvectors, found by repeated multiplication), then refines the positions for up to 300 rounds by a gradient step on the stress, stopping when the stress changes by less than 0.00001; the result holds positions, the stress, its class (perfect under 0.025, excellent under 0.05, good under 0.1, fair under 0.2, otherwise poor), the iterations used and whether it converged.
  2. Observed defect: on a perfectly embeddable input the result is NaN. The four corners of a unit square (distances 1, 1.414) give classical variance explained of 0.5 and 0.5 (correct), then the refinement runs, finds a stress of exactly 0, divides by zero in its step size, and returns NaN for every coordinate and for the stress (stored as null in JSON), class `poor`, 300 iterations, not converged. Four points on a line in 1D give NaN as well, and a two item table `[[0,2],[2,0]]` gives NaN coordinates.
  3. Observed defect: a slightly noisy square (corners moved by 0.02 to 0.03) also returns NaN coordinates and 300 iterations, and so does a noisy line in 1D; so NaN is not limited to exact fits, and only two of the inputs tried kept finite numbers: a 30 point set embedded in 3D then mapped to 2D (stress 0.053, class good, 51 iterations, converged, 36 ms) and 50, 100 and 200 point sets of the same kind (stress 0.081, 0.086 and 0.084; 103, 147 and 164 iterations; all converged).
  4. Observed: run time grows steeply: 50 points 108 ms, 100 points 281 ms, 200 points 3547 ms on this machine (12.6 times for double the points); on a main thread a 200 point table freezes the page for about 3.5 seconds here (machine dependent, not a device figure).
  5. Verified: the stress is the standard form `sqrt(sum (d - dHat)^2 / sum d^2)` against a monotone fit by pool adjacent violators; the classes use the cut points 0.025, 0.05, 0.1 and 0.2 (repo comment attributes them to a 1960s paper, unverified).
  6. Observed: a table of all zeros gives stress 0, class `perfect` and all positions at 0: a result with no information is called perfect; `n = 1` returns one position at 0 with a variance list of `[1, 1]` (sums to 2) while the total is 1; `n = 0` returns an empty list.
  7. Rule: the refinement step is guarded: when the stress is below 1e-9 it stops at once and returns the classical positions as converged; any NaN in positions or stress is an internal error that falls back to the classical positions and reports `refinement_failed`, never NaN.
  8. Rule: the output is checked before it is returned: all coordinates finite, stress between 0 and 1.
  9. Rule: the all zero table and a table with fewer than 3 items return status `not_enough_structure` and no class; the variance list for 1 item is empty.
  10. Rule: tables over 100 items are run in a worker or refused with a message (proposal: limit 150 items per run, from the 3.5 s figure at 200); the screen shows a progress line and a cancel.
  11. Rule: the refinement result is compared with the classical result and the lower stress is returned, so the refinement can never make the map worse.
- **Data:** Proposed stored map `similarity_maps(id, labels json, coordinates json, stress, status, created_at)` (migration 091 placeholder); nothing is stored today.
- **API and events:** `performMultidimensionalScaling(matrix, config)` (exists in core; the config is parsed by a schema that rejects `maxIterations` under 10 with a raw list of schema issues as the message).
- **UI:** A map with labeled points, a stress badge with the class word, a status line for refused or failed runs, and a progress line for large tables.
- **Repo placement:** packages/core/src/categorization/multidimensional-scaling.ts (exists)
- **Dependencies:** MSX-002, MSX-003
- **Acceptance:**
  - [ ] The four corners of a unit square give finite positions with stress under 0.025.
  - [ ] A noisy square gives finite positions.
  - [ ] No result contains NaN.
  - [ ] A table of zeros returns `not_enough_structure`.
  - [ ] A 200 item table is refused or runs off the main thread.
  - [ ] The returned stress is never higher than the classical stress.
- **Test plan:** Tests (core; the repo test file was not read): `square_corners_returns_nan_today` (documents), `square_corners_finite_stress_under_0_025` (fails today), `line_4_points_1d_nan_today` (documents), `line_4_points_1d_finite` (fails today), `two_items_nan_today` (documents), `two_items_finite` (fails today), `noisy_square_nan_today` (documents), `noisy_line_nan_today` (documents), `thirty_points_3d_to_2d_stress_0_053_converged`, `n_50_100_200_stress_and_iterations`, `zero_table_perfect_today` (documents), `zero_table_not_enough_structure` (fails today), `n1_variance_list_1_1_today` (documents), `result_has_no_nan` (fails today), `refinement_never_worse_than_classical` (fails today), `max_iterations_5_raw_schema_message_today` (documents), `n_200_refused_or_async`, `stress_class_edges_0_025_0_05_0_1_0_2`.
- **Sources:** `packages/core/src/categorization/multidimensional-scaling.ts` (552 lines, all logic read); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner). Folder 29 has entries on the same module; these entries add observed behavior only. The header comments cite 1950s and 60s statistics papers; those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the classical start, the refinement loop, stress and class exist (read and run); finite output guard, fallback, the no structure state, size limit and a readable config error are `[ ]`; observed defects: NaN positions and stress on exact, noisy and tiny inputs, an empty table called perfect.
- **Arabic and RTL:** Labels in Arabic are carried by the caller; the map screen mirrors axes labels in right to left and keeps point positions unmirrored (positions are data, not layout).

### MSX-002 Settings that do nothing and inputs that are accepted wrongly

- **Parent / sub-features:** MSX-001, MSX-003.
- **What it does:** What the configuration fields and the input checks actually do.
- **Rules and edge cases:**
  1. Verified: the config accepts `metric` (euclidean, manhattan, minkowski), `minkowskiP` (1 to 5), `randomSeed` (integer), `learningRate` (0.001 to 1, default 0.15), `targetDimensions` (1 to 10, default 2), `maxIterations` (10 to 2000, default 300) and `stressTolerance` (1e-7 to 0.1); the distance used in the refinement is always the Euclidean distance (`vectorDistance` has no metric argument).
  2. Observed: `metric: manhattan` returns exactly the same positions as the default (byte for byte); two runs with `randomSeed` 1 and 99 return the same positions (the initial vectors come from a fixed sine formula, so there is no randomness and no seed use). Three config fields therefore have no effect and promise one.
  3. Observed: the input is not checked for shape or symmetry. An asymmetric table `[[0,1,2],[3,0,1],[2,5,0]]` is accepted and only the upper triangle is read (the pairs used are 0-1 = 1, 0-2 = 2 and 1-2 = 1); the lower values 3, 2 and 5 are silently ignored. A table with `NaN` returns NaN positions. A table that breaks the triangle inequality (`[[0,1,10],[1,0,1],[10,1,0]]`) is accepted and returns NaN positions as well.
  4. Observed: `targetDimensions: 6` on 4 points returns 6 columns of coordinates but a variance list of 4 entries `[0.5, 0.5, 0, 0]`; the columns beyond the number of points are all zero and the list lengths disagree with the stated dimension count.
  5. Verified: the feature helper `featureVectorsToDissimilarity` takes optional weights and uses the weighted Euclidean distance with missing features read as 0; weights are not normalized or checked (a negative weight can give a square root of a negative number and NaN); the number of weights may differ from the number of features without a message.
  6. Verified: the eigenvalue step (repeated multiplication, 500 rounds at most, stops when the vector change is under 1e-9) drops negative eigenvalues to 0 and removes each found component before the next; observed on `diag(1, -3)`: eigenvalues `[0, 1]`, so a dominant negative direction is lost without any note. This is correct for the classical method but the lost share is not reported.
  7. Rule: a config field with no effect is removed or implemented; until then the function rejects `metric` other than euclidean and `randomSeed` with a message saying it is not supported (so no caller expects them to work).
  8. Rule: the table is checked: square, finite, non negative, zero diagonal and symmetric within 1e-6; an asymmetric table is rejected with the first offending pair, or symmetrized by the average when the caller says so.
  9. Rule: `targetDimensions` above the number of items minus 1 is reduced with a note; the variance list always has as many entries as the returned dimensions.
  10. Rule: weights are checked non negative and equal in number to the features.
  11. Rule: the share of variance lost by dropping negative eigenvalues is reported as `negativeShare`; above 0.2 the screen says the input is not well suited to a map.
- **Data:** No stored fields. Config fields as in the file, with unsupported ones removed.
- **API and events:** `performMultidimensionalScaling(matrix, config)` and `featureVectorsToDissimilarity(vectors, weights)` (exist in core).
- **UI:** A settings panel with only supported options and an input error line naming the offending pair.
- **Repo placement:** packages/core/src/categorization/multidimensional-scaling.ts (exists)
- **Dependencies:** MSX-001, MSX-003
- **Acceptance:**
  - [ ] `metric: manhattan` is refused with a message until it is implemented.
  - [ ] `randomSeed` is refused or removed.
  - [ ] An asymmetric table is rejected naming the pair (0,1).
  - [ ] A NaN entry is rejected with its position.
  - [ ] `targetDimensions: 6` on 4 points returns 3 dimensions with a note.
  - [ ] A negative weight is rejected.
- **Test plan:** Tests (core): `manhattan_same_positions_today` (documents), `manhattan_refused` (fails today), `seed_1_and_99_same_positions_today` (documents), `seed_refused_or_removed` (fails today), `asymmetric_accepted_upper_triangle_today` (documents), `asymmetric_rejected_with_pair` (fails today), `nan_entry_rejected` (fails today), `triangle_violation_accepted_today` (documents), `dims_6_on_4_points_lists_disagree_today` (documents), `dims_reduced_with_note` (fails today), `negative_weight_rejected` (fails today), `weights_count_mismatch_rejected` (fails today), `eigen_diag_2_1`, `eigen_negative_dominant_dropped_today` (documents), `negative_share_reported` (fails today), `weighted_distance_example` (weights 2 and 1 on features 0.5 and 1 give sqrt(2*0.25+1*1)).
- **Sources:** `packages/core/src/categorization/multidimensional-scaling.ts` (552 lines, all logic read); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner). Folder 29 has entries on the same module; these entries add observed behavior only. The header comments cite 1950s and 60s statistics papers; those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the config schema, feature helper and eigen step exist (read and run); honest config, table checks, a dimension cap, weight checks and the negative share are `[ ]`; observed defects: three config fields have no effect, asymmetric and NaN tables are accepted.
- **Arabic and RTL:** No direction dependent behavior.

### MSX-003 From confusions to distances: what the conversion does with real tables

- **Parent / sub-features:** MSX-001, MSX-002.
- **What it does:** The conversion of a confusion table (how often item i was called j) into dissimilarities, observed on small tables.
- **Rules and edge cases:**
  1. Verified: for each pair the similarity is `min(1, sqrt(p_ij * p_ji / (p_ii * p_jj)))` with every probability floored at 0.000001, and the distance is `-ln(similarity)` (so a similarity of 1 is a distance of 0); the diagonal is 0 and the table is made symmetric.
  2. Observed on 3 items (rows a: 0.9, 0.05, 0.05; b: 0.1, 0.8, 0.1; c: 0.02, 0.03, 0.95): distances a-b 2.485, a-c 3.376, b-c 2.767; so the pair confused least (a and c, 0.05 and 0.02) is the farthest, as expected.
  3. Observed: two items that always get each other's answer (`[[0.1, 0.9], [0.9, 0.1]]`) get distance 0 and so do two items with identical rows (`[[0.5, 0.5], [0.5, 0.5]]`); the first pair is perfectly discriminable (always the other label, so a learner who swaps them knows the difference) yet it is treated as the same item, because the formula compares confusion to correct rate, and a systematic swap reads as high confusion.
  4. Observed defect: a ragged table, where a row is missing, is filled with defaults without a message: `[[1]]` with 3 labels gives distances of 8.864, 8.864 and 8.517 (a missing diagonal defaults to 0.5, a missing confusion to 0.0001), so a half empty table produces a map that looks valid.
  5. Verified: the schema asks for at least 2 labels and probabilities in 0 to 1, but the conversion does not run it; rows are not checked to sum to 1 (rows of counts, not shares, give wrong distances), and the label count and the matrix size are not compared.
  6. Verified: the similarity clips at 1, so pairs with more confusion than correct answers all get distance 0 and cannot be told apart.
  7. Rule: the conversion validates the table with the schema, requires a square table whose size equals the label count, and requires each row to sum to 1 within 0.05 (counts are converted by the caller, never guessed).
  8. Rule: a missing cell is an error naming the row and column; no default fills an absent value.
  9. Rule: a systematic swap (p_ij and p_ji both above 0.5 while p_ii and p_jj are below 0.2) is flagged as 'these two are swapped, not confused' and gets distance by the swap rule: the average of the two is not used.
  10. Rule: the screen shows the lowest similarity pair and the highest one by label, so a learner can check the map against the table; the number of trials behind each row is shown, and rows with under 20 trials are marked 'few trials'.
  11. Rule: the sample size per row is required input; a row with under 5 trials is excluded from the map with a note.
- **Data:** Proposed `confusion_tables(id, labels json, counts json, created_at)` with counts, from which shares are computed (migration 091 placeholder); the repo has no such table.
- **API and events:** `confusionMatrixToDissimilarity(confusion)` and `featureVectorsToDissimilarity` (exist in core).
- **UI:** A table editor with trial counts, flags for few trials and swaps, and the map beside it.
- **Repo placement:** packages/core/src/categorization/multidimensional-scaling.ts (exists)
- **Dependencies:** MSX-001, MSX-002
- **Acceptance:**
  - [ ] The 3 item example gives distances 2.485, 3.376 and 2.767.
  - [ ] A table with a missing row is rejected naming the row.
  - [ ] Rows of counts are rejected with a message about sums.
  - [ ] A swapped pair is flagged and is not shown as identical.
  - [ ] A row with 4 trials is excluded with a note.
  - [ ] The lowest and highest similarity pairs are named.
- **Test plan:** Tests (core): `three_item_example_distances_2_485_3_376_2_767`, `identical_rows_distance_0`, `swapped_pair_distance_0_today` (documents), `swapped_pair_flagged` (fails today), `ragged_table_filled_with_defaults_today` (documents 8.864, 8.864, 8.517), `ragged_table_rejected_with_row` (fails today), `counts_not_rows_of_1_accepted_today` (documents), `row_sum_check_rejects_counts` (fails today), `label_count_mismatch_rejected` (fails today), `similarity_clipped_at_1`, `probability_floor_1e_6`, `under_5_trials_row_excluded` (fails today), `few_trials_marker_under_20` (fails today).
- **Sources:** `packages/core/src/categorization/multidimensional-scaling.ts` (552 lines, all logic read); every output quoted was observed by running a copy of the file here (Node 22 with type stripping, not the repo test runner). Folder 29 has entries on the same module; these entries add observed behavior only. The header comments cite 1950s and 60s statistics papers; those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the conversion exists (read and run); validation, no default fills, swap handling, trial counts and the confusion table are `[ ]`; observed defects: ragged tables are silently filled, systematic swaps read as identical items.
- **Arabic and RTL:** Labels in Arabic are used as given; the table editor mirrors in right to left with the diagonal kept on the leading corner.
