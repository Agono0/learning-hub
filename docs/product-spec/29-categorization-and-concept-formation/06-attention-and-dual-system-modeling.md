# 29.06 Attention and dual-system modelling

**Status:** reachable - `packages/core/src/categorization/covis-dual-system.ts` exists and the import graph reaches it; `packages/core/tests/covis-dual-system.test.ts` imports it; not driven in a browser.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/categorization/gcm-attention.ts` and `packages/core/src/categorization/covis-dual-system.ts`, with the engine's distance and similarity functions named where an entry rests on them.

### CAT-601 Attention weights re-weight the distance between an item and an exemplar

- **Parent / sub-features:** area 29. Children CAT-602 (lattice), CAT-603 (metric).
- **What it does:** The exemplar model weights each feature dimension before summing the differences, so a learner who attends to one dimension behaves as if the others were compressed.
- **Rules and edge cases:**
  - 1. The weighted distance raises each weighted absolute difference to the Minkowski exponent, sums them, and takes the exponent's reciprocal root.
  - 2. A weight of zero on a dimension removes it from the distance entirely, which is what makes an attention strategy visible in the fit.
  - 3. Similarity then falls off exponentially with that distance, using the sensitivity parameter.
  - 4. Weights change the classification boundary without adding any stored instance, which is the difference between attention and learning a new exemplar.
  - 5. The weights are normalized to sum one before use, so a lattice point is a distribution over dimensions rather than a set of independent scales.
  - 6. A single-dimension set always gets a weight of one, because there is nothing to distribute.
- **Data:** the weights in the fitted parameters.
- **API and events:** the comparison's parameters.
- **UI:** none directly.
- **Repo placement:** the distance and similarity functions, and the attention module.
- **Dependencies:** CAT-502.
- **Acceptance:**
  - [ ] A zero weight removes that dimension from the distance.
  - [ ] Weights always sum to one after normalization.
  - [ ] A single-dimension set receives the weight one.
- **Test plan:** unit tests on a two-dimension distance with unequal weights.
- **Sources:** repo verified at e248f30: the distance and similarity functions.
- **Baseline:** `[x]` implemented in both trees.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-602 The weight lattice is five factors per dimension, normalized

- **Parent / sub-features:** CAT-601.
- **What it does:** The search enumerates every combination of five factors across the set's dimensions and normalizes each combination to a probability-like vector, which is the candidate set for the attention fit.
- **Rules and edge cases:**
  - 1. The factors are a quarter, a half, one, two and four, so the lattice covers a range of sixteen to one between the least and most attended dimension.
  - 2. The enumeration is a full cartesian product, so a four-dimension set yields six hundred and twenty-five combinations.
  - 3. Each combination is divided by its own sum, so the resulting weights sum to one regardless of the factors chosen.
  - 4. Duplicate normalized vectors can appear, which costs time but changes no result, because the search keeps the first best.
  - 5. The lattice is a default option and can be overridden by a caller of the fitting function, though the studio never overrides it.
  - 6. The number of free parameters when weights are fitted is one for sensitivity, one for the metric choice and one fewer than the dimension count for the weights.
- **Data:** none.
- **API and events:** the comparison's parameters.
- **UI:** none.
- **Repo placement:** the enumeration helper and the default options.
- **Dependencies:** CAT-508.
- **Acceptance:**
  - [ ] A four-dimension set enumerates 625 combinations.
  - [ ] Every combination sums to one.
  - [ ] The free-parameter count follows the stated formula.
- **Test plan:** unit tests on the enumeration size and the sums.
- **Sources:** repo verified at e248f30: the enumeration helper.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-603 Separable dimensions get the city-block metric, integral ones the euclidean

- **Parent / sub-features:** CAT-601, CAT-103.
- **What it does:** The canonical parameters pick the Minkowski exponent from the set's structure kind: one for binary attribute sets, two for continuous dimensional sets.
- **Rules and edge cases:**
  - 1. The natural typicality and binary structure kinds use the city-block metric, because their dimensions are separable attributes.
  - 2. The artificial dimensional and rule boundary kinds use the euclidean metric, because their dimensions are integral coordinates.
  - 3. The canonical sensitivity is three, described in the source as a mid-gradient compromise, and the canonical weights are uniform.
  - 4. The fit still searches both exponents for the exemplar model, so the canonical choice affects the reported probabilities and the divergence ranking rather than the fit.
  - 5. The prototype model always uses euclidean, regardless of the set, because it compares an item with a single point.
  - 6. A set that declares no structure kind cannot be scored, because the kind is required in the set schema.
- **Data:** the canonical parameters.
- **API and events:** the per-item probabilities.
- **UI:** the diagnostics list.
- **Repo placement:** the canonical parameter function.
- **Dependencies:** CAT-502.
- **Acceptance:**
  - [ ] A binary set's canonical exponent is one.
  - [ ] A dimensional set's canonical exponent is two.
  - [ ] The prototype model uses euclidean on every set.
- **Test plan:** parameter tests per structure kind.
- **Sources:** repo verified at e248f30: the canonical parameter function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-604 The attention probe set is two dimensions on purpose

- **Parent / sub-features:** CAT-603, CAT-508.
- **What it does:** The fourth canonical set varies size and brightness only, so attention to one of the two dimensions is the whole difference between a rule-like strategy and a similarity-based one.
- **Rules and edge cases:**
  - 1. Two dimensions keep the weight lattice small enough to search exhaustively, which is why this set is the one where attention can actually be recovered.
  - 2. The set's structure kind is the artificial dimensional one, so its canonical metric is euclidean.
  - 3. Its dimension labels are written as bracketed anchors, such as size from small to large, so the direction of each axis is stated in the content.
  - 4. Because the set has no published norms, its typicality metric is model-predicted.
  - 5. The set is fourth in the canonical order, which places it after the binary structure work.
  - 6. A learner who attends to one dimension only produces a weight vector close to one on that dimension and near zero on the other, which the fit can report because the lattice contains those points.
- **Data:** the set definition.
- **API and events:** read with the set.
- **UI:** the study and classification panels.
- **Repo placement:** the content module's attention set.
- **Dependencies:** CAT-603.
- **Acceptance:**
  - [ ] The set has exactly two dimensions.
  - [ ] The dimension labels state each axis's direction.
  - [ ] The set is fitted with searched weights.
- **Test plan:** content tests on the dimension count and labels.
- **Sources:** repo verified at e248f30: the attention set definition.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-605 The dual-system model splits learning into a verbal and a procedural system

- **Parent / sub-features:** area 29. Children CAT-606 (verbal), CAT-608 (procedural), CAT-609 (arbitration).
- **What it does:** The COVIS module models a learner as two systems in parallel: a verbal system that applies explicit rules, and a procedural system that learns gradually from feedback. A gate decides which system's answer is used on each trial.
- **Rules and edge cases:**
  - 1. Each trial's telemetry records both systems' choices and confidences, whether they conflicted, which one was arbitrated, both trust values and whether the active rule switched.
  - 2. A session evaluation reports each system's accuracy, the overall accuracy, the participant's agreement with each system, the conflict count, a conflict-resolution bias, an automaticity index, the rule-switch count and the best-fitting system.
  - 3. The session evaluation also reports log-likelihoods for the verbal, procedural and dual models plus their AIC and BIC differences, so the three accounts can be compared.
  - 4. A neurocognitive insight string states the finding in words.
  - 5. The participant's choice is optional per trial, so the module can simulate a session without a learner as well as score one.
  - 6. The module is exported from the categorization barrel and is not called by the studio's handler, which is why the studio reports a two-model comparison rather than a dual-system one.
- **Data:** the session evaluation record.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the dual-system module.
- **Dependencies:** CAT-501.
- **Acceptance:**
  - [ ] A session evaluation carries both systems' accuracies.
  - [ ] The conflict count equals the number of trials where the systems disagreed.
  - [ ] The studio does not call this module.
- **Test plan:** unit tests on a scripted session with one conflict.
- **Sources:** repo verified at e248f30: the session evaluation schema and function.
- **Baseline:** `[x]` implemented: the COVIS session evaluation is part of the `evaluate` diagnostics and the studio shows the verbal and procedural accuracy, conflict count and best fit.
- **Arabic and RTL:** the insight string is English; no translation path today.

### CAT-606 The verbal system holds explicit rules of three shapes

- **Parent / sub-features:** CAT-605.
- **What it does:** A verbal hypothesis is a rule of one of three types: a single-dimension threshold, a conjunction of two thresholds, or a disjunction of two thresholds.
- **Rules and edge cases:**
  - 1. Each rule names its dimension, an optional second dimension, a threshold and an optional second threshold, a direction for each, a target category and an alternate category, and a description.
  - 2. Each rule carries a salience weight, a consecutive-success count and a consecutive-failure count, which are what let the system track whether the rule is still working.
  - 3. Evaluation is a comparison of the stimulus's feature on the rule's dimension against the threshold, in the stated direction, with the second dimension applied only for the conjunctive and disjunctive shapes.
  - 4. The rule also reports its distance from the threshold, which is how the module expresses confidence.
  - 5. A rule's description is a generated string naming the dimension index and the threshold, so the wording is mechanical rather than authored.
  - 6. Rules are held in a pool, and one is active at a time.
- **Data:** the rule pool and the active rule.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the dual-system module.
- **Dependencies:** CAT-605.
- **Acceptance:**
  - [ ] A single-dimension rule ignores its second dimension.
  - [ ] A conjunctive rule requires both thresholds.
  - [ ] The description names the dimension and threshold.
- **Test plan:** unit tests on the three rule shapes.
- **Sources:** repo verified at e248f30: the rule schema and the evaluation function.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** generated descriptions use Latin numerals and the interface direction.

### CAT-607 The candidate rule pool is generated from the feature ranges

- **Parent / sub-features:** CAT-606.
- **What it does:** When no rule pool is supplied, the module builds one by stepping through each dimension's range at a fixed granularity and creating a threshold rule for each step in both directions, plus two-dimension conjunctions when at least two dimensions exist.
- **Rules and edge cases:**
  - 1. Each single-dimension rule comes in both directions, so a threshold generates a rule for values at or above it and one for values below it.
  - 2. Thresholds are rounded to two decimals, which keeps the pool's descriptions readable and its comparisons stable.
  - 3. Conjunctive rules use the midpoint of each of the two dimensions, so they are a small fixed family rather than a full cross product.
  - 4. The pool's size therefore grows linearly with the granularity and the dimension count, not exponentially.
  - 5. A caller can pass an initial pool and skip generation entirely, which is how a test pins a known rule set.
  - 6. The pool is not persisted and is rebuilt on each call, so two calls with the same input produce the same pool.
- **Data:** the generated pool.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the dual-system module.
- **Dependencies:** CAT-606.
- **Acceptance:**
  - [ ] Each threshold appears in both directions.
  - [ ] A one-dimension input generates no conjunctions.
  - [ ] Two calls with the same input produce identical pools.
- **Test plan:** unit tests on the pool's composition.
- **Sources:** repo verified at e248f30: the pool generator.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-608 The procedural system keeps a state that is updated on every trial

- **Parent / sub-features:** CAT-605, CAT-609.
- **What it does:** The procedural system holds a state that is initialized once and updated after each trial with feedback, and the session reports its trust value per trial.
- **Rules and edge cases:**
  - 1. The state is initialized from the categories and the dimension count before the first trial.
  - 2. Each trial's telemetry records the procedural choice, its confidence, the procedural trust and the arbitrated system, so the state's evolution is inspectable after the fact.
  - 3. The update takes the trial's feedback and a learning rate, so a learner who is told the answer moves faster than one who is not.
  - 4. The session evaluation reports an automaticity transition index, which is the module's measure of how far the learner has moved from rule application toward procedural fluency.
  - 5. The learning rate is an option with a default, so a caller can slow the system down without changing its logic.
  - 6. The procedural system is not a similarity model: it does not store exemplars and does not compute distances to them.
- **Data:** the procedural state.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the dual-system module.
- **Dependencies:** CAT-609.
- **Acceptance:**
  - [ ] The state is initialized before the first trial.
  - [ ] Each trial records the procedural trust.
  - [ ] The session reports the automaticity index.
- **Test plan:** unit tests on a scripted session.
- **Sources:** repo verified at e248f30: the procedural state functions.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-609 The arbitration gate is logistic, and rules switch after repeated failures

- **Parent / sub-features:** CAT-608.
- **What it does:** The gate compares the two systems' trust values through a logistic function with a fixed slope of four, and the verbal system abandons its active rule after a configurable number of consecutive failures.
- **Rules and edge cases:**
  - 1. The gate's probability that the verbal system wins is one over one plus the exponential of minus four times the trust difference.
  - 2. The verbal system wins whenever that probability reaches one half, which happens exactly when its trust is at least the procedural system's.
  - 3. A slope of four makes the gate sharp: a trust difference of half a unit already yields a probability near nine tenths.
  - 4. The rule-switch threshold defaults to two consecutive failures and is an option, so a caller can require more evidence before switching.
  - 5. Each trial records whether a switch happened, and the session counts them.
  - 6. The gate is a decision rule, not a fitted parameter: the slope is a constant and is not searched.
- **Data:** the gate probability and the winning system per trial.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the dual-system module.
- **Dependencies:** CAT-607.
- **Acceptance:**
  - [ ] Equal trust yields a gate probability of one half.
  - [ ] A higher verbal trust wins the gate.
  - [ ] Two consecutive failures switch the rule at the default threshold.
- **Test plan:** unit tests on the gate at equal and unequal trust, and on the switch count.
- **Sources:** repo verified at e248f30: the gate function and the switch condition.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.
