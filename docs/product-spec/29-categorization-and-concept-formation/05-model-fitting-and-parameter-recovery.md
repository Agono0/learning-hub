# 29.05 Model fitting and parameter recovery

**Status:** reachable - `packages/core/src/categorization/prototype-distance.ts` exists and the import graph reaches it; `packages/core/tests/prototype-distance.test.ts` imports it; not driven in a browser.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in the engine's fitting functions, its statistics helper and the model comparison schema, with the module tree's comparison helper named where an entry rests on it.

### CAT-501 Both representation models are fit to the learner's own choices

- **Parent / sub-features:** area 29. Children CAT-502 (exemplar fit), CAT-503 (prototype fit).
- **What it does:** After a session, the engine fits a prototype model and an exemplar model to the choices the learner actually made, then reports which one reproduces them better.
- **Rules and edge cases:**
  - 1. Only classified items are used as trials, so an unanswered item contributes nothing to either fit.
  - 2. Each trial is a feature vector plus the category the learner chose, not the correct category.
  - 3. The two fits share the same trial set, so the comparison is like for like.
  - 4. Both fits use the set's own exemplars, so the models differ in representation and not in data.
  - 5. The comparison reports each model's parameters, log-likelihood, AIC, BIC and agreement share.
  - 6. With no classified items both fits return a neutral result rather than an error, and the comparison reports a tie.
- **Data:** none stored beyond the evaluation.
- **API and events:** the evaluation.
- **UI:** the result panel.
- **Repo placement:** the fitting functions and the comparison block.
- **Dependencies:** CAT-305.
- **Acceptance:**
  - [ ] Unanswered items appear in neither fit.
  - [ ] Both fits use the same trials.
  - [ ] No classified items produce a tie and no error.
- **Test plan:** evaluation tests with a partially answered submission.
- **Sources:** repo verified at e248f30: the fitting functions and the comparison block.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-502 The exemplar fit searches sensitivity, metric and attention weights

- **Parent / sub-features:** CAT-501.
- **What it does:** The exemplar fit is a bounded grid search over the similarity sensitivity, the Minkowski exponent and, when dimensions allow, the attention weights, keeping the combination with the highest log-likelihood.
- **Rules and edge cases:**
  - 1. Sensitivity is searched over ten values from 0.5 to 8.
  - 2. The Minkowski exponent is searched over the two values one and two, city-block and euclidean.
  - 3. Attention weights are searched over a five-value factor lattice per dimension, normalized to sum one.
  - 4. The response-scaling exponent is held at one for the exemplar fit, because the plain similarity ratio is the model being compared.
  - 5. The free-parameter count is two when weights are not fitted and rises with the dimension count when they are.
  - 6. The best fit is chosen by log-likelihood alone; AIC and BIC are reported but do not select the parameters.
- **Data:** the fitted parameters.
- **API and events:** the model comparison.
- **UI:** the result panel.
- **Repo placement:** the exemplar fitting function.
- **Dependencies:** CAT-602.
- **Acceptance:**
  - [ ] The returned sensitivity is one of the ten grid values.
  - [ ] The returned exponent is one or two.
  - [ ] The returned weights sum to one.
- **Test plan:** unit tests on the grid bounds and the weight sum.
- **Sources:** repo verified at e248f30: the exemplar fitting function and its default options.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-503 The prototype fit searches sensitivity and response scaling only

- **Parent / sub-features:** CAT-501, CAT-502.
- **What it does:** The prototype fit searches sensitivity and a response-scaling exponent, with the euclidean metric and uniform weights fixed.
- **Rules and edge cases:**
  - 1. Weights are fixed because a summary representation has no selective attention over instances, so fitting them would make the two models the same model.
  - 2. The metric is fixed at euclidean for the same reason: the prototype model compares an item to one point, not to a cloud.
  - 3. Response scaling is searched over the three values one, two and three, which lets the prototype's similarity be sharpened without changing its geometry.
  - 4. The free-parameter count is fixed at two, which keeps the comparison's penalty fair against the exemplar fit.
  - 5. The prototype vectors are computed from the same exemplars the exemplar fit uses.
  - 6. With no trials the fit returns neutral parameters and a zero agreement.
- **Data:** the fitted parameters.
- **API and events:** the model comparison.
- **UI:** the result panel.
- **Repo placement:** the prototype fitting function.
- **Dependencies:** CAT-502.
- **Acceptance:**
  - [ ] The returned metric is euclidean.
  - [ ] The returned weights are uniform.
  - [ ] The returned scaling is one of the three grid values.
- **Test plan:** unit tests on the fixed parameters and the grid.
- **Sources:** repo verified at e248f30: the prototype fitting function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-504 A probability is floored before its logarithm is taken

- **Parent / sub-features:** CAT-502, CAT-505.
- **What it does:** The likelihood of each choice is clamped between one billionth and one minus one billionth before the logarithm is taken, so a probability of exactly zero cannot produce an infinite log-likelihood.
- **Rules and edge cases:**
  - 1. The floor and the ceiling are the same value, one times ten to the minus nine.
  - 2. The clamp applies to the probability of the chosen category, whether that is category A or the complement.
  - 3. Without the floor, a single impossible prediction would make a model's log-likelihood negative infinity and dominate every comparison.
  - 4. With the floor, a strongly wrong prediction costs about twenty nats, which is large but finite.
  - 5. The agreement share is computed separately by rounding each prediction to its more likely category, so it is not affected by the floor.
  - 6. Both models use the same floor, so the comparison stays fair.
- **Data:** none.
- **API and events:** the model comparison.
- **UI:** none directly.
- **Repo placement:** the statistics helper.
- **Dependencies:** CAT-505.
- **Acceptance:**
  - [ ] A prediction of zero yields a finite log-likelihood.
  - [ ] The agreement share is unaffected by the floor.
  - [ ] Both models use the same floor.
- **Test plan:** unit tests with a degenerate parameter set.
- **Sources:** repo verified at e248f30: the statistics helper.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-505 AIC and BIC are reported, and the penalty counts differ

- **Parent / sub-features:** CAT-504, CAT-506.
- **What it does:** Each fit reports the Akaike and Bayesian information criteria beside its log-likelihood, so a reader can see how much the extra exemplar parameters cost.
- **Rules and edge cases:**
  - 1. AIC is two times the parameter count minus twice the log-likelihood.
  - 2. BIC is the parameter count times the natural logarithm of the trial count minus twice the log-likelihood.
  - 3. The exemplar fit's parameter count includes the attention weights when they are fitted, which is what makes its AIC and BIC higher than the prototype fit's on the same data.
  - 4. BIC penalizes extra parameters more heavily than AIC once the trial count exceeds about seven, so the two criteria can disagree on a small session.
  - 5. The reported values are rounded to four decimals.
  - 6. Neither criterion selects the reported winner: the comparison uses the log-likelihood gap, and the criteria are there for a reader who wants a penalized view.
- **Data:** none.
- **API and events:** the model comparison.
- **UI:** the result panel.
- **Repo placement:** the statistics helper.
- **Dependencies:** CAT-506.
- **Acceptance:**
  - [ ] AIC equals twice k minus twice the log-likelihood.
  - [ ] BIC uses the trial count in its penalty.
  - [ ] The reported winner follows the log-likelihood gap, not the criteria.
- **Test plan:** unit tests with hand-computed values.
- **Sources:** repo verified at e248f30: the statistics helper.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-506 A gap under a quarter of a log unit is called a tie

- **Parent / sub-features:** CAT-501, CAT-505.
- **What it does:** The comparison names a winner only when the log-likelihood gap between the exemplar and prototype fits is at least 0.25 in absolute value. Below that it reports a tie and says the learner's pattern does not discriminate.
- **Rules and edge cases:**
  - 1. The gap is the exemplar log-likelihood minus the prototype's, so a positive gap favours the exemplar account.
  - 2. The tie band is symmetric around zero, from minus 0.25 to plus 0.25 exclusive.
  - 3. A tie is not a failure: it is the honest report that the session's trials did not separate the two accounts.
  - 4. The tie case still produces a consistency figure, taken from whichever fit agrees more with the learner's choices.
  - 5. The interpretation line for a tie says the response pattern does not yet discriminate, and the maturity feedback points at the divergent items.
  - 6. The threshold is fixed in code and is not exposed as an option.
- **Data:** none.
- **API and events:** the comparison's winner and gap fields.
- **UI:** the result panel.
- **Repo placement:** the comparison block.
- **Dependencies:** CAT-502.
- **Acceptance:**
  - [ ] A gap of 0.24 reports a tie.
  - [ ] A gap of 0.26 favours the exemplar account.
  - [ ] A gap of minus 0.26 favours the prototype account.
- **Test plan:** unit tests at the three gaps.
- **Sources:** repo verified at e248f30: the comparison block.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the tie line is a translated string.

### CAT-507 The search is exhaustive and bounded, so the fit is reproducible

- **Parent / sub-features:** CAT-502, CAT-503.
- **What it does:** Both fits enumerate a fixed grid and keep the best point. There is no random start, no early stop and no clock, so the same trials always produce the same parameters.
- **Rules and edge cases:**
  - 1. The engine states purity as a property: no input or output, no clocks, no randomness.
  - 2. The exemplar grid is at most two exponents times ten sensitivities times the weight lattice, which is a few hundred evaluations on a four-dimension set.
  - 3. The prototype grid is ten sensitivities times three scalings, thirty evaluations.
  - 4. Ties in log-likelihood keep the first candidate encountered, which is deterministic because the loop order is fixed.
  - 5. Reproducibility is what lets the stored metrics be re-derived later and what makes the host-parity tests byte-comparable.
  - 6. The bound is also the limit: a parameter outside the grid is unreachable, so a learner whose true sensitivity is nine is fitted at eight.
- **Data:** none.
- **API and events:** the comparison.
- **UI:** none.
- **Repo placement:** both fitting functions.
- **Dependencies:** CAT-502.
- **Acceptance:**
  - [ ] Two runs on the same trials return identical parameters.
  - [ ] No fit reads a clock or a random source.
  - [ ] A sensitivity above the grid's maximum is fitted at the maximum.
- **Test plan:** repeat-run equality tests; a static check for clock and random imports.
- **Sources:** repo verified at e248f30: the fitting loops and the purity note.
- **Baseline:** `[x]` implemented; the grid bound is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-508 Attention weights are fitted only up to four dimensions

- **Parent / sub-features:** CAT-507, CAT-601.
- **What it does:** The exemplar fit searches attention weights only when the set has four or fewer dimensions. Above that it uses uniform weights and fits the other parameters only.
- **Rules and edge cases:**
  - 1. The cutoff keeps the lattice from growing combinatorially: each extra dimension multiplies the candidate count by five.
  - 2. Above the cutoff the free-parameter count drops, which also lowers the AIC and BIC penalty for that fit.
  - 3. The bird set has ten dimensions, so it is always fitted with uniform weights; the two-dimensional attention probe set is fitted with weights.
  - 4. A uniform-weight fit cannot show that a learner attended to one dimension, so on a ten-dimension set the comparison is between representations and not between attention strategies.
  - 5. The cutoff is applied inside the exemplar fit and is not configurable from the handler.
  - 6. The number of dimensions is taken as the longest feature vector in the set, so a malformed short item cannot lower it.
- **Data:** none.
- **API and events:** the comparison's parameters.
- **UI:** none.
- **Repo placement:** the exemplar fitting function.
- **Dependencies:** CAT-602.
- **Acceptance:**
  - [ ] A ten-dimension set is fitted with uniform weights.
  - [ ] A two-dimension set is fitted with searched weights.
  - [ ] The dimension count comes from the longest feature vector.
- **Test plan:** unit tests on both set kinds.
- **Sources:** repo verified at e248f30: the weight-fitting condition.
- **Baseline:** `[x]` implemented; the cutoff is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-509 On a rule set the explicit rule is fitted with no free parameters

- **Parent / sub-features:** CAT-501, CAT-303.
- **What it does:** When a set declares a decision rule, the evaluation also reports how often the learner's choices match that rule, scored as a fit with zero free parameters.
- **Rules and edge cases:**
  - 1. The rule fit uses the rule's own probability function, so it reports the rule's agreement and log-likelihood without any search.
  - 2. A free-parameter count of zero means the rule's AIC equals minus twice its log-likelihood, which makes it directly comparable with the searched models.
  - 3. The agreement is reported as a percentage in the consistency note, naming the rule's own description.
  - 4. The rule fit appears only for a set with a decision rule, so four of the five canonical sets never show it.
  - 5. The divergence ranking uses the rule's prediction as a third account when one exists, which can push a different item to the top.
  - 6. A rule set's rule is a stated threshold on one dimension, so a learner who learns it exactly scores a perfect rule fit.
- **Data:** the rule fit.
- **API and events:** the comparison's rule fit.
- **UI:** the result panel.
- **Repo placement:** the rule probability function and the comparison block.
- **Dependencies:** CAT-604.
- **Acceptance:**
  - [ ] A rule set reports a rule fit.
  - [ ] A set without a rule reports none.
  - [ ] The rule fit's parameter count is zero.
- **Test plan:** evaluation tests on the rule boundary set.
- **Sources:** repo verified at e248f30: the rule fit block.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the rule description is English content.

### CAT-510 The module tree compares the models with an evidence ratio

- **Parent / sub-features:** CAT-505, CAT-508.
- **What it does:** The prototype distance module offers a second comparison: it reports both log-likelihoods, both AIC values, the AIC and BIC differences, and an evidence ratio computed as the exponential of half the absolute AIC difference.
- **Rules and edge cases:**
  - 1. The preferred model is one of prototype, exemplar or undifferentiated, which is the module's version of the tie label.
  - 2. The AIC difference is signed as prototype minus exemplar, so a negative value favours the prototype account.
  - 3. The evidence ratio converts the difference into a relative likelihood, which is easier to read than a raw criterion value.
  - 4. The module also produces a summary string naming the subsystem the learner appears to use.
  - 5. This comparison is exported and is not called by the studio's handler, so the studio's own report comes from the engine's gap rule instead.
  - 6. The two comparisons can disagree, because one uses the gap and the other uses a penalized difference. A consumer must not present both as the same finding.
- **Data:** the comparison record.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** `packages/core/src/categorization/prototype-distance.ts`.
- **Dependencies:** CAT-506.
- **Acceptance:**
  - [ ] The evidence ratio equals the exponential of half the absolute AIC difference.
  - [ ] The AIC difference is signed prototype minus exemplar.
  - [ ] The studio does not call this comparison.
- **Test plan:** unit tests on the ratio and the sign.
- **Sources:** repo verified at e248f30: the module's comparison function.
- **Baseline:** `[x]` implemented: the evidence ratio and the signed AIC difference reach the studio through the diagnostics on `evaluate`; the studio's own report still comes from the engine's gap rule, and the two are labelled as different findings.
- **Arabic and RTL:** no direction-specific behaviour.
