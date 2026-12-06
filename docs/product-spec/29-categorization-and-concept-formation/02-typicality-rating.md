# 29.02 Typicality rating

**Status:** reachable - `packages/core/src/categorization/category-fuzziness.ts` exists and the import graph reaches it; `packages/core/tests/category-fuzziness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in the categorization engine's typicality metric, the correlation helper and the bird set's normative values. The module tree `packages/core/src/categorization/category-fuzziness.ts` is named where an entry rests on it.

### CAT-201 The scale is Rosch's one-to-seven, and one means the best example

- **Parent / sub-features:** area 29. Children CAT-202 (norms), CAT-203 (metric).
- **What it does:** A typicality rating is an integer from one to seven, where one means a very good example of the category and seven means a very poor one.
- **Rules and edge cases:**
  - 1. The direction is the literature's, not the interface's preference: a low number is a typical member. A learner who reads the scale backwards produces an inverted gradient.
  - 2. The value is an integer. A fractional rating is rejected at the schema boundary.
  - 3. Ratings are stored per stimulus id, so two items cannot share one rating slot.
  - 4. The rating is optional per item, and an item can be classified without being rated.
  - 5. The seven buttons each carry a title naming the scale position, which is the only place the direction is explained in the interface.
  - 6. The rating is the learner's judgment, never the model's prediction. The prediction is computed separately and used only when norms are absent.
- **Data:** the submission's rating map.
- **API and events:** the evaluate action.
- **UI:** the seven-button rating group per item.
- **Repo placement:** the submission schema and the ratings panel.
- **Dependencies:** CAT-105.
- **Acceptance:**
  - [ ] A rating of one and a rating of seven are both accepted.
  - [ ] A rating of three and a half is rejected.
  - [ ] Two items hold two independent ratings.
- **Test plan:** schema tests on the bounds and the integer rule.
- **Sources:** repo verified at e248f30: the rating field and the studio's rating control.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the numeric scale renders in reading order; the item labels follow the interface direction.

### CAT-202 Normative values exist only where the literature reports them

- **Parent / sub-features:** CAT-201, CAT-203.
- **What it does:** Some items carry a published typicality norm from Rosch's 1975 study. Items without a reported norm carry none, and the engine says so rather than inventing a value.
- **Rules and edge cases:**
  - 1. The bird set is the one that carries norms, and the values are the published ones: robin and sparrow at 1.18, bluejay at 1.42, eagle at 1.88, duck at 3.6, chicken at 3.95, penguin at 4.53 and ostrich at 5.76.
  - 2. Not every item in the set has a norm. Hawk, dove, kiwi, bat, butterfly and moth carry none.
  - 3. The norm is optional in the item schema, so a set can exist with no norms at all.
  - 4. A norm is a property of the item, not of the learner. It never changes with a session.
  - 5. Items with norms are what make the correlation against published data possible; without them the metric falls back to model predictions.
  - 6. The engine exposes which reference was used, so a report never claims a normative comparison it did not make.
- **Data:** the optional normative field per item.
- **API and events:** returned in each item diagnostic.
- **UI:** the item diagnostics list shows the norm beside the learner's rating.
- **Repo placement:** the content module and the item schema.
- **Dependencies:** CAT-203.
- **Acceptance:**
  - [ ] The bird set's robin carries 1.18 and its ostrich 5.76.
  - [ ] An item without a norm reports none.
  - [ ] A set with no norms still evaluates.
- **Test plan:** content tests pinning the published values.
- **Sources:** repo verified at e248f30: the bird set's item definitions.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-203 The typicality metric is a correlation, times one hundred

- **Parent / sub-features:** CAT-201, CAT-202.
- **What it does:** The typicality sensitivity metric is the Pearson correlation between the learner's ratings and a reference gradient, multiplied by one hundred and rounded, on a zero to one hundred scale.
- **Rules and edge cases:**
  - 1. The correlation is computed only over items that have both a learner rating and a reference value.
  - 2. A negative correlation produces a negative score, which is clamped to the scale's zero floor when the index is composed.
  - 3. A correlation that cannot be computed, such as one with no variance in either series, returns null and is scored as zero with the reference recorded as insufficient.
  - 4. The score is rounded to an integer at the boundary.
  - 5. The metric is a correlation, so it measures whether the ordering and spacing of the learner's judgments track the reference, not whether the learner's absolute numbers match.
  - 6. The value feeds the composite index at thirty-five percent, which makes it the second heaviest of the three components.
- **Data:** computed, not stored separately.
- **API and events:** returned as the typicality score.
- **UI:** the result panel.
- **Repo placement:** the correlation helper and the evaluation function.
- **Dependencies:** CAT-202.
- **Acceptance:**
  - [ ] Identical orderings with different absolute numbers still correlate highly.
  - [ ] A perfectly inverted ordering scores below zero before clamping.
  - [ ] A series with no variance returns the insufficient reference.
- **Test plan:** correlation tests with hand-computed values.
- **Sources:** repo verified at e248f30: the correlation helper and the metric computation.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-204 Without norms the reference is the model's prediction

- **Parent / sub-features:** CAT-203, CAT-205.
- **What it does:** When fewer than three rated items carry a published norm, the engine correlates the learner's ratings against its own predicted typicality instead, and labels the reference as the model.
- **Rules and edge cases:**
  - 1. The predicted gradient comes from family resemblance on binary sets and from similarity averaging on continuous sets.
  - 2. The reference label distinguishes three states: normative, model, and insufficient ratings.
  - 3. A model-based correlation is weaker evidence than a normative one, because the prediction is the engine's own construction rather than published human data.
  - 4. The switch is automatic and needs no learner action, but the report always names which reference was used.
  - 5. A set with no norms can therefore never report a normative reference, however many items are rated.
  - 6. The feedback text names the reference in words, so a learner reading the strength line knows what they were compared against.
- **Data:** none.
- **API and events:** the reference field in the evaluation.
- **UI:** the result panel's strength line.
- **Repo placement:** the evaluation function's reference selection.
- **Dependencies:** CAT-203.
- **Acceptance:**
  - [ ] Two normative ratings fall back to the model reference.
  - [ ] Three normative ratings use the normative reference.
  - [ ] The feedback line names the reference used.
- **Test plan:** evaluation tests at the boundary of two and three normative ratings.
- **Sources:** repo verified at e248f30: the reference selection branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-205 Three ratings is the floor for any gradient

- **Parent / sub-features:** CAT-204.
- **What it does:** Fewer than three usable ratings produces no typicality score at all. The engine reports the metric as insufficient and adds a feedback line telling the learner the floor.
- **Rules and edge cases:**
  - 1. The floor is three rated items, applied separately to the normative attempt and the model fallback.
  - 2. With two ratings the score is zero and the reference is insufficient, not a weak score.
  - 3. The feedback line states the floor in words and asks for ratings on the seven-point scale.
  - 4. The composite index still computes, with a zero in the typicality component, so a learner who only classifies still gets a result.
  - 5. The floor protects the correlation from being computed on two points, where it would always be perfect or inverted.
  - 6. Nothing blocks submission below the floor; the metric is simply reported as unavailable.
- **Data:** none.
- **API and events:** the evaluation.
- **UI:** the feedback list.
- **Repo placement:** the evaluation function's rating branches.
- **Dependencies:** CAT-204.
- **Acceptance:**
  - [ ] Two ratings produce the insufficient reference and a zero score.
  - [ ] Three ratings produce a computed score.
  - [ ] The feedback line mentions the three-item floor.
- **Test plan:** evaluation tests at two and three ratings.
- **Sources:** repo verified at e248f30: the rating count branches.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the feedback string is translated.

### CAT-206 On binary sets the predicted gradient is family resemblance

- **Parent / sub-features:** CAT-204.
- **What it does:** For a set of binary attributes, the predicted typicality of an item is its summed attribute sharing with the other members of its own category, which is the family resemblance measure.
- **Rules and edge cases:**
  - 1. The measure sums shared attributes across the category's exemplars, so a member that shares many attributes with many members scores higher.
  - 2. No single attribute is necessary, which is the point of the measure: a penguin is a bird without flying, and a bat flies without being a bird.
  - 3. The score is computed against the study exemplars of the item's own category, not against the whole set.
  - 4. The raw resemblance is converted onto the seven-point scale for comparison with a rating.
  - 5. The conversion is a scale mapping, not a probability, so the value is only meaningful in comparison with other items.
  - 6. The bird set's framing text states the bat case explicitly, which is what makes the measure visible to the learner.
- **Data:** none.
- **API and events:** the predicted typicality per item.
- **UI:** the diagnostics list.
- **Repo placement:** the family resemblance function and the scale mapping.
- **Dependencies:** CAT-204.
- **Acceptance:**
  - [ ] The robin's predicted typicality is higher than the ostrich's.
  - [ ] The bat is scored against the non-bird category's exemplars.
  - [ ] The predicted value always falls between one and seven.
- **Test plan:** unit tests on the bird set's ordering.
- **Sources:** repo verified at e248f30: the family resemblance function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-207 On continuous sets the predicted gradient is similarity averaging

- **Parent / sub-features:** CAT-204, CAT-206.
- **What it does:** For a set of continuous dimensions, the predicted typicality comes from the item's similarity to its category's prototype, so an item near the category's centre is predicted typical.
- **Rules and edge cases:**
  - 1. The prototype is the feature-wise mean of the category's exemplars.
  - 2. Similarity uses the same exponential gradient as the classification models, with the set's canonical parameters.
  - 3. The conversion onto the seven-point scale is monotone, so the ordering of predicted typicality matches the ordering of distance from the prototype.
  - 4. The measure is blind to exceptions, which is exactly the limitation the exemplar model is there to expose.
  - 5. The distortion set is the case where this measure matters most, because its transfer probes are the never-seen prototypes themselves.
  - 6. The prediction is computed for every test item, rated or not, so the diagnostics list is complete.
- **Data:** none.
- **API and events:** the predicted typicality per item.
- **UI:** the diagnostics list.
- **Repo placement:** the predicted typicality function and the prototype vector.
- **Dependencies:** CAT-401.
- **Acceptance:**
  - [ ] An item at the category mean scores as highly typical.
  - [ ] An item far from the mean scores low.
  - [ ] The predicted value is present for unrated items.
- **Test plan:** unit tests on the distortion set's probes.
- **Sources:** repo verified at e248f30: the predicted typicality function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-208 A strong gradient is a strength, a flat one is a vulnerability

- **Parent / sub-features:** CAT-203.
- **What it does:** A typicality correlation at or above sixty is reported as a strength; anything lower, when a reference exists, is reported as a vulnerability with advice to contrast the most and least typical members.
- **Rules and edge cases:**
  - 1. The sixty threshold is applied to the scaled score, so it corresponds to a correlation of 0.6.
  - 2. The strength line quotes the correlation to two decimals and names the reference, so the learner sees what they were compared against.
  - 3. The vulnerability line names the flat or inverted gradient and points at feature-by-feature comparison of the extremes.
  - 4. No line is produced when the reference is insufficient, so a sparse session is never called flat.
  - 5. The two lines are mutually exclusive for the typicality component.
  - 6. Both lines are generated from fixed templates with the numbers interpolated, so no model text reaches the learner.
- **Data:** none.
- **API and events:** the strengths and vulnerabilities arrays.
- **UI:** the result panel.
- **Repo placement:** the evaluation function's rating branch.
- **Dependencies:** CAT-205.
- **Acceptance:**
  - [ ] A correlation of 0.6 produces the strength line.
  - [ ] A correlation of 0.59 produces the vulnerability line.
  - [ ] An insufficient reference produces neither line.
- **Test plan:** evaluation tests at the threshold.
- **Sources:** repo verified at e248f30: the strength and vulnerability branches.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the lines are translated strings.

### CAT-209 The fuzziness module predicts a rating from probabilities

- **Parent / sub-features:** CAT-203, CAT-405.
- **What it does:** The module tree carries a second route to a typicality score: derive it from a probability distribution over categories, so a distribution with a clear winner predicts a typical member and a flat one predicts a borderline item.
- **Rules and edge cases:**
  - 1. The score is one plus six times the classification margin raised to 0.85, damped by the normalized fuzziness, then clamped between one and seven and rounded to two decimals.
  - 2. The margin is the gap between the top two probabilities, so a distribution with one dominant category scores high.
  - 3. The damping factor means high fuzziness pulls the score toward the middle even when the margin is wide.
  - 4. The direction is inverted relative to Rosch's scale in the sense that the module's own comment labels seven as extremely typical, while the engine's scale labels one as a very good example. A caller must not mix the two conventions.
  - 5. An empirical rating, when supplied, overrides the prediction and is clamped to the same range.
  - 6. This function is exported from the module tree and is not called by the studio's handler today.
- **Data:** none.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** `packages/core/src/categorization/category-fuzziness.ts`.
- **Dependencies:** CAT-405.
- **Acceptance:**
  - [ ] A dominant distribution predicts a score near seven by the module's convention.
  - [ ] A flat distribution predicts a score near one by the module's convention.
  - [ ] The output is clamped to the one-to-seven range.
- **Test plan:** unit tests on the two extreme distributions; a note that the convention differs from the engine's.
- **Sources:** repo verified at e248f30: the prediction function in the fuzziness module.
- **Baseline:** `[x]` implemented: `buildCategorizationDiagnostics` calls the fuzziness prediction and the studio's Model diagnostics panel shows it (the convention difference stays stated).
- **Arabic and RTL:** no direction-specific behaviour.
