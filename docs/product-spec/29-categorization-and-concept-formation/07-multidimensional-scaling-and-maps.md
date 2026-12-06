# 29.07 Multidimensional scaling and category maps

**Status:** reachable - `packages/core/src/categorization/multidimensional-scaling.ts` exists and the import graph reaches it; `packages/core/tests/multidimensional-scaling.test.ts` imports it; not driven in a browser.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/categorization/multidimensional-scaling.ts` and the categorization barrel that exports it.

### CAT-701 Classical scaling starts from a double-centred distance matrix

- **Parent / sub-features:** area 29. Children CAT-702 (refinement), CAT-703 (stress).
- **What it does:** The module turns a matrix of dissimilarities into coordinates by squaring the distances, double-centring them, decomposing the result and scaling the leading components into a configuration.
- **Rules and edge cases:**
  - 1. Double centring subtracts row means, column means and adds back the grand mean, which is what makes the matrix comparable to a covariance-like object.
  - 2. The decomposition is a symmetric eigen decomposition, implemented in the module rather than imported from a numeric library.
  - 3. The configuration keeps the requested number of dimensions and discards the rest.
  - 4. A single stimulus returns a trivial configuration rather than an error, because there is nothing to scale.
  - 5. The classical result is the starting point for the non-metric refinement, not the final answer, when the input is ordinal.
  - 6. Negative eigenvalues are possible with a non-euclidean dissimilarity, and the module's output is a best-fit configuration rather than an exact embedding in that case.
- **Data:** the configuration and its eigenvalues.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the scaling module.
- **Dependencies:** CAT-705.
- **Acceptance:**
  - [ ] A one-stimulus input returns a trivial configuration.
  - [ ] The configuration has the requested number of dimensions.
  - [ ] The eigen decomposition is implemented in the module, not imported.
- **Test plan:** unit tests on a three-stimulus matrix with known coordinates.
- **Sources:** repo verified at e248f30: the centring and decomposition functions.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-702 Non-metric refinement fits disparities with isotonic regression

- **Parent / sub-features:** CAT-701, CAT-703.
- **What it does:** For ordinal input, the module iteratively refines the configuration by fitting monotonically ordered disparities to the current distances with an isotonic regression, then moving the points to reduce the stress.
- **Rules and edge cases:**
  - 1. The isotonic step is a pool-adjacent-violators pass, which merges adjacent out-of-order values until the sequence is monotone.
  - 2. The refinement alternates between fitting disparities and moving points, and stops when the stress stops improving.
  - 3. Monotone fitting is what makes the method non-metric: only the order of the dissimilarities is trusted, not their magnitudes.
  - 4. The iteration is bounded, so a degenerate input terminates rather than looping.
  - 5. The final configuration is reported with its stress and its stress band.
  - 6. The module reports both the distances and the disparities it fitted, which is what makes the stress computable by a caller.
- **Data:** the refined configuration.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the scaling module.
- **Dependencies:** CAT-703.
- **Acceptance:**
  - [ ] The fitted disparities are monotone in the input order.
  - [ ] The refinement terminates on a degenerate input.
  - [ ] The result carries both distances and disparities.
- **Test plan:** unit tests on a known violation of monotonicity.
- **Sources:** repo verified at e248f30: the isotonic regression and the refinement loop.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-703 Stress is reported in five named bands

- **Parent / sub-features:** CAT-702.
- **What it does:** The module computes Kruskal's stress as the square root of the ratio of the squared distance-versus-disparity residuals to the squared distances, then classifies it into one of five bands.
- **Rules and edge cases:**
  - 1. Stress below 0.025 is perfect, below 0.05 excellent, below 0.1 good, below 0.2 fair, and anything higher is poor.
  - 2. The bands are half-open, so a stress of exactly 0.1 is fair rather than good.
  - 3. A zero denominator, which happens when every distance is zero, returns a stress of zero rather than dividing by it.
  - 4. The value is a dimensionless goodness-of-fit figure, so it is comparable across matrices of different sizes but not across different dimensionalities.
  - 5. The band is what a report should quote, because a raw stress figure is unreadable without the convention.
  - 6. The bands are Kruskal's published convention, not the product's own invention.
- **Data:** the stress value and band.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the scaling module.
- **Dependencies:** CAT-701.
- **Acceptance:**
  - [ ] A stress of 0.09 is good and 0.1 is fair.
  - [ ] All-zero distances return zero stress.
  - [ ] The result carries a band, not only a number.
- **Test plan:** unit tests at each boundary.
- **Sources:** repo verified at e248f30: the stress function and the band function.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** band names are internal identifiers.

### CAT-704 Three distance metrics are available for the configuration

- **Parent / sub-features:** CAT-701.
- **What it does:** The module accepts euclidean, manhattan or minkowski as the metric used when computing distances in the configuration.
- **Rules and edge cases:**
  - 1. The metric is a configuration option with a closed set of three values, so an unknown value is rejected.
  - 2. Manhattan is the city-block case, which suits separable dimensions; euclidean suits integral ones.
  - 3. Minkowski is available for a caller that wants an exponent between the two.
  - 4. The metric affects the stress of a given configuration, so changing it changes the reported fit even when the coordinates do not move.
  - 5. The vector distance helper is exported separately, so a caller can compute distances without running the full scaling.
  - 6. The studio never calls the scaling module, so no metric choice is exposed to a learner today.
- **Data:** the metric option.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the scaling module.
- **Dependencies:** CAT-703.
- **Acceptance:**
  - [ ] An unknown metric is rejected.
  - [ ] Manhattan and euclidean give different stress on the same configuration.
  - [ ] The vector distance helper is exported on its own.
- **Test plan:** unit tests on the three metrics.
- **Sources:** repo verified at e248f30: the metric enum and the distance helper.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-705 A matrix can come from confusions or from feature vectors

- **Parent / sub-features:** CAT-701.
- **What it does:** The module offers two ways to build a dissimilarity matrix: from a stimulus confusion matrix, or from the stimulus feature vectors with optional weights.
- **Rules and edge cases:**
  - 1. The confusion route converts counts of mistaken identification into dissimilarities, so stimuli that are often confused sit close together.
  - 2. The feature route computes pairwise distances directly from the feature vectors, so the map reflects the content's geometry rather than a learner's behaviour.
  - 3. The feature route accepts attention weights, which lets the map reflect a fitted attention strategy.
  - 4. Both routes produce a square matrix suitable for the scaling functions, so the rest of the pipeline is shared.
  - 5. The confusion route is the one that would make the map learner-specific, because the counts come from a learner's trials.
  - 6. Neither route is wired to the session ledger today, so a learner-specific map cannot be produced from stored sessions without new code.
- **Data:** the dissimilarity matrix.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the scaling module.
- **Dependencies:** CAT-704.
- **Acceptance:**
  - [ ] A confusion matrix yields a square dissimilarity matrix.
  - [ ] Feature vectors with weights yield a different matrix from unweighted ones.
  - [ ] Both routes feed the same scaling function.
- **Test plan:** unit tests on both routes.
- **Sources:** repo verified at e248f30: the two conversion functions.
- **Baseline:** `[x]` implemented in the module tree; not wired to stored sessions.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-706 A map shows relative positions and claims nothing about axes

- **Parent / sub-features:** CAT-705.
- **What it does:** The output is a configuration of points in a small number of dimensions, and its meaning is relative: near points are similar, far points are dissimilar, and the axes have no intrinsic labels.
- **Rules and edge cases:**
  - 1. The axes are derived, not given, so labelling them with feature names would be an interpretation rather than a measurement.
  - 2. Rotation, reflection and translation of the whole configuration leave the distances unchanged, so a map is only meaningful up to those transformations.
  - 3. A low stress says the configuration reproduces the order of the dissimilarities; it says nothing about whether the dissimilarities were measured well.
  - 4. The number of dimensions is a choice, and a two-dimensional map of a high-dimensional structure can be a poor fit even at low stress.
  - 5. Cluster structure in a map is a description of the input, not a discovery about categories.
  - 6. Any label placed on a map must therefore come from the content or the learner's data, never from the axis positions.
- **Data:** none.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** the scaling module's result schema.
- **Dependencies:** CAT-703.
- **Acceptance:**
  - [ ] Rotating a configuration leaves the stress unchanged.
  - [ ] The result schema carries no axis labels.
  - [ ] The stress band is reported beside the coordinates.
- **Test plan:** unit test on a rotated configuration.
- **Sources:** repo verified at e248f30: the result schema.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-707 The studio does not draw a map today

- **Parent / sub-features:** CAT-706, CAT-101.
- **What it does:** The scaling module exists and is exported, but the studio's panels do not include a map, and no handler action returns a configuration.
- **Rules and edge cases:**
  - 1. The handler's five actions are evaluate, plan, deck, saveSession and listSessions. None of them returns coordinates.
  - 2. The studio's panels are the study panel, the ratings panel, the classification panel, the planner, the schedule, the deck and the history. None of them renders a map.
  - 3. The module is reachable only from code that imports the categorization barrel directly.
  - 4. A map would need a dissimilarity source, which the studio does not collect: there is no identification task, only a two-way classification.
  - 5. This is recorded as a gap rather than as a plan, and nothing in the repo schedules it.
  - 6. A reader should not describe the studio as showing a category map, because it does not.
- **Data:** none.
- **API and events:** the absence list.
- **UI:** no map panel.
- **Repo placement:** the handler and the studio component.
- **Dependencies:** CAT-107.
- **Acceptance:**
  - [ ] No handler action returns a configuration.
  - [ ] No studio panel renders a map.
  - [ ] The gap is recorded in this spec.
- **Test plan:** static check of the action union and the panel list.
- **Sources:** repo verified at e248f30: the handler's actions and the studio's panels.
- **Baseline:** `[x]` implemented since this entry was written: the handler has a `map` action and the studio has a Category map panel. The rules above describe the state before that change.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-708 Scaling is deterministic and refuses a single stimulus

- **Parent / sub-features:** CAT-701, CAT-707.
- **What it does:** The scaling functions are pure and deterministic, and they guard the degenerate cases of one stimulus or a zero denominator instead of producing nonsense.
- **Rules and edge cases:**
  - 1. A single stimulus returns a trivial configuration with a perfect stress band.
  - 2. A zero denominator in the stress calculation returns zero rather than an infinite value.
  - 3. The refinement loop is bounded, so a non-converging input terminates.
  - 4. No function in the module reads a clock, a random source or a database.
  - 5. Determinism means two calls on the same matrix produce the same coordinates, which is what a test can pin.
  - 6. The module's numeric work is hand-written rather than delegated to a matrix library, so its behaviour is fixed by this repository alone.
- **Data:** none.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** the scaling module.
- **Dependencies:** CAT-701.
- **Acceptance:**
  - [ ] Two runs on the same matrix return identical coordinates.
  - [ ] A single stimulus returns a configuration rather than an error.
  - [ ] The module imports no random or clock source.
- **Test plan:** repeat-run equality and a static import check.
- **Sources:** repo verified at e248f30: the guards and the module's imports.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.
