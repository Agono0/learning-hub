# 29.04 Prototype distance and category fuzziness

**Status:** reachable - `packages/core/src/categorization/category-fuzziness.ts` exists and the import graph reaches it; `packages/core/tests/category-fuzziness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/categorization/prototype-distance.ts` and `packages/core/src/categorization/category-fuzziness.ts`, with the engine's own prototype vector and probability functions named where an entry rests on them.

### CAT-401 A category prototype is the mean of its exemplars

- **Parent / sub-features:** area 29. Children CAT-402 (distance), CAT-405 (fuzziness).
- **What it does:** The prototype of a category is computed as the feature-wise mean of that category's exemplars, together with the variance of each feature and the exemplar count.
- **Rules and edge cases:**
  - 1. The centroid carries the feature means, the feature variances and the number of exemplars it was built from, so a consumer can judge how well defined the centre is.
  - 2. The mean is taken over the category's own exemplars only, so the two categories of a set have separate prototypes.
  - 3. A wide variance means the category has no tight centre, which is information the mean alone hides.
  - 4. The exemplar count is required to be at least one, so an empty category cannot produce a prototype.
  - 5. The engine uses the same computation internally for its prototype model, so the module tree's centroid and the engine's prototype vector agree by construction.
  - 6. The prototype is a summary, not a stored item: nothing in the product ever shows a prototype as an exemplar.
- **Data:** the centroid per category.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the prototype distance module and the engine's prototype vector.
- **Dependencies:** CAT-102.
- **Acceptance:**
  - [ ] The centroid's means equal the feature-wise means of the category's exemplars.
  - [ ] The variances are reported beside the means.
  - [ ] A category with no exemplars is rejected.
- **Test plan:** unit tests on a hand-computed two-item category.
- **Sources:** repo verified at e248f30: the prototype centroid function.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-402 Distance to the prototype is the euclidean distance, not a rank

- **Parent / sub-features:** CAT-401.
- **What it does:** An item's distance to a prototype is the euclidean distance between its feature vector and the category's centroid, and the closest prototype decides the prototype model's classification.
- **Rules and edge cases:**
  - 1. The distance is euclidean over the raw feature values, with no attention weighting, because a summary representation has no selective attention over instances.
  - 2. Distance is a continuous quantity, so two items can be equally distant from a prototype and be treated as equally good members by this measure.
  - 3. The classification converts distances into probabilities across the categories rather than simply picking the nearest, so a tie produces two equal probabilities rather than a crash.
  - 4. The module reports the distances to every prototype, not only the nearest, which is what lets a reader see how close the runner-up was.
  - 5. The engine's prototype model uses a similarity gradient over these distances, so the module's raw distance and the engine's probability are two views of the same geometry.
  - 6. Distance is computed on the normalized zero-to-one feature scale, so dimensions with different ranges are comparable only because the content normalizes them.
- **Data:** the distance map per item.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the prototype distance module.
- **Dependencies:** CAT-401.
- **Acceptance:**
  - [ ] An item at the centroid has distance zero.
  - [ ] Distances to both prototypes are reported.
  - [ ] A tie produces two equal probabilities rather than an error.
- **Test plan:** unit tests on an item at the centre and an item equidistant from both.
- **Sources:** repo verified at e248f30: the distance and classification functions.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-403 A prototype core needs a high typicality and a short distance

- **Parent / sub-features:** CAT-402.
- **What it does:** An item is flagged as a prototype core only when its typicality score is at least 5.8 and its distance to its own category's prototype is below 0.25.
- **Rules and edge cases:**
  - 1. Both conditions must hold. A very typical item that sits far from the centroid is not a core.
  - 2. The distance bound of 0.25 is on the normalized feature scale, so it is a quarter of a dimension's full range.
  - 3. The flag is a convenience for reporting, not a scoring input: it changes no metric.
  - 4. The thresholds are hard-coded in the module rather than configurable, so they cannot be tuned per set today.
  - 5. The module's typicality score follows the same convention as the fuzziness module, which is the inverse of the engine's published-norm convention. A caller must check which convention it is holding.
  - 6. Nothing in the studio displays the flag.
- **Data:** the flag per item.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the prototype distance module.
- **Dependencies:** CAT-402.
- **Acceptance:**
  - [ ] An item with typicality 5.9 and distance 0.2 is a core.
  - [ ] An item with typicality 5.9 and distance 0.3 is not a core.
  - [ ] The flag changes no metric.
- **Test plan:** unit tests at both boundaries.
- **Sources:** repo verified at e248f30: the core flag condition.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-404 Family resemblance is summed attribute sharing with the category

- **Parent / sub-features:** CAT-401.
- **What it does:** The module computes a family resemblance score for an item as its summed attribute sharing with the other members of its category, and the engine uses the same idea to predict typicality on binary sets.
- **Rules and edge cases:**
  - 1. No attribute is necessary, so a member can lack a common attribute and still score well.
  - 2. The score rises with the number of members that share the item's attributes, which is why a category's most connected member is its most typical.
  - 3. The measure is computed against the item's own category, so a bat's resemblance to birds does not make it a bird.
  - 4. On a binary set the measure is exact attribute counting; on a continuous set the engine substitutes similarity averaging instead.
  - 5. The score is a raw count-like quantity, not a percentage, and it is only meaningful relative to other items in the same set.
  - 6. The engine's predicted typicality on binary sets is a scale mapping of this score, so the two cannot disagree about ordering.
- **Data:** the resemblance score per item.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the prototype distance module and the engine.
- **Dependencies:** CAT-206.
- **Acceptance:**
  - [ ] The most connected member of a category scores highest.
  - [ ] The score is computed against the item's own category only.
  - [ ] Ordering matches the engine's predicted typicality on the same set.
- **Test plan:** unit tests on a three-member binary category.
- **Sources:** repo verified at e248f30: the family resemblance function.
- **Baseline:** `[x]` implemented in both trees.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-405 Fuzziness starts from Shannon entropy over category probabilities

- **Parent / sub-features:** area 29. Children CAT-406 (bands), CAT-407 (borderline).
- **What it does:** The fuzziness module measures how ambiguous an item's category membership is, starting from the Shannon entropy of its probability distribution over categories.
- **Rules and edge cases:**
  - 1. Entropy is computed as minus the sum of each probability times its base-two logarithm, so a single certain category gives zero.
  - 2. Entropy grows with the number of categories that share probability, so a two-way split scores lower than a three-way split at the same spread.
  - 3. The module normalizes entropy by the maximum possible entropy for the number of categories, which is what makes the value comparable across different category counts.
  - 4. A distribution with one category returns zero fuzziness by definition, since there is nothing to be ambiguous between.
  - 5. Values are rounded to four decimals, so equality comparisons in reports are stable.
  - 6. The measure describes the model's distribution over categories, not the learner's confidence, which the studio never collects.
- **Data:** the entropy and normalized fuzziness per item.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the fuzziness module.
- **Dependencies:** CAT-401.
- **Acceptance:**
  - [ ] A certain distribution gives zero entropy.
  - [ ] An even two-way split gives a normalized fuzziness of one.
  - [ ] A one-category distribution gives zero fuzziness.
- **Test plan:** unit tests on the three distributions.
- **Sources:** repo verified at e248f30: the entropy and normalization functions.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-406 Fuzziness is reported in five named bands

- **Parent / sub-features:** CAT-405.
- **What it does:** A normalized fuzziness value is classified into one of five bands: crisp below 0.2, low below 0.4, moderate below 0.65, high below 0.85, and maximally ambiguous at or above 0.85.
- **Rules and edge cases:**
  - 1. The bands are half-open intervals on the normalized value, so a value of exactly 0.2 is low fuzziness rather than crisp.
  - 2. The names are the report's vocabulary, so a summary can say "crisp core" without quoting a number.
  - 3. The band is derived from the normalized value, never from raw entropy, so it is comparable across sets with different category counts.
  - 4. A set-level analysis uses the bands to separate borderline items from crisp core items.
  - 5. The thresholds are fixed in code and are not configurable per set.
  - 6. The band appears in every membership record, so a consumer never has to re-derive it.
- **Data:** the band per item.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the fuzziness module.
- **Dependencies:** CAT-405.
- **Acceptance:**
  - [ ] 0.19 is crisp and 0.2 is low.
  - [ ] 0.85 is maximally ambiguous.
  - [ ] The band is derived from the normalized value.
- **Test plan:** unit tests at each boundary.
- **Sources:** repo verified at e248f30: the band function.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** band names are internal identifiers, translated at display time when displayed.

### CAT-407 Borderline means fuzzy or close, whichever comes first

- **Parent / sub-features:** CAT-406.
- **What it does:** An item is marked borderline when its normalized fuzziness reaches 0.6 or its classification margin is below 0.25. Either condition is enough.
- **Rules and edge cases:**
  - 1. The margin is the gap between the top two category probabilities, so a 60/40 split has a margin of 0.2 and is borderline on that ground alone.
  - 2. The fuzziness threshold can be overridden per call, which the module allows but the studio never does.
  - 3. The two conditions catch different cases: a flat distribution across many categories, and a near tie between two.
  - 4. The flag feeds the set-level summary's borderline list, which is how a report names the items that sit on the boundary.
  - 5. The flag changes no score; it is a description of the item's position.
  - 6. Because the flag depends on model probabilities, the same item is borderline in one set's model and not in another's.
- **Data:** the flag per item.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the fuzziness module.
- **Dependencies:** CAT-406.
- **Acceptance:**
  - [ ] A margin of 0.2 marks the item borderline.
  - [ ] A fuzziness of 0.6 marks the item borderline.
  - [ ] A margin of 0.3 with fuzziness 0.5 does not.
- **Test plan:** unit tests for each condition.
- **Sources:** repo verified at e248f30: the borderline condition.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-408 Overlap and boundary sharpness describe a whole set

- **Parent / sub-features:** CAT-407.
- **What it does:** The module summarises a set with an overall fuzziness index, the mean boundary entropy, per-pair category overlap with the stimuli that sit on the shared boundary, and a boundary sharpness estimate in one of four tiers.
- **Rules and edge cases:**
  - 1. Overlap is reported per category pair with an overlap coefficient between zero and one and the ids of the stimuli that both categories claim.
  - 2. Boundary sharpness reports a slope, an inflection point, a goodness-of-fit figure and a tier: cliff-like, steep, gradual or diffuse.
  - 3. The sharpness estimate needs at least three boundary data points, so a small set reports no sharpness rather than a guess.
  - 4. The set summary also lists borderline stimuli and crisp core stimuli, which is the pair of lists a report needs to talk about the set's structure.
  - 5. A crisp core member needs a crisp band and a typicality score of at least 5.5 by the module's convention.
  - 6. The summary carries a diagnostic string that states the finding in words.
- **Data:** the set summary.
- **API and events:** none from the studio.
- **UI:** none today.
- **Repo placement:** the fuzziness module.
- **Dependencies:** CAT-407.
- **Acceptance:**
  - [ ] Overlap is reported per category pair.
  - [ ] A set with fewer than three boundary points reports no sharpness.
  - [ ] The summary lists both borderline and crisp core stimuli.
- **Test plan:** unit tests on a set with a clean boundary and one with a shared boundary.
- **Sources:** repo verified at e248f30: the set analysis function.
- **Baseline:** `[x]` implemented in the module tree.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-409 Members are graded, not equal, and the studio enforces that in three places

- **Parent / sub-features:** CAT-402, CAT-405, CAT-203.
- **What it does:** The studio's central claim is that category members differ in how good an example they are. Three separate mechanisms carry that claim: the typicality metric, the predicted gradient, and the per-item probabilities.
- **Rules and edge cases:**
  - 1. The typicality metric tests whether the learner's judgments are graded at all, by correlating them with a reference gradient.
  - 2. The predicted gradient supplies the reference when published norms are absent, so a set with no norms can still test grading.
  - 3. The per-item probabilities show the graded structure the models infer, which is where a borderline item's near-tie becomes visible.
  - 4. None of the three marks a member as equal to another; every one produces a continuous or ordered value.
  - 5. Classification, by contrast, is hard right or wrong, which is why the grading claim rests on the rating and probability surfaces rather than on accuracy.
  - 6. The module tree adds a fourth view, the fuzziness band, which names how graded an item's membership is rather than how typical it is.
- **Data:** none.
- **API and events:** the evaluation.
- **UI:** the ratings panel, the diagnostics list and the result panel.
- **Repo placement:** the engine and the module tree.
- **Dependencies:** CAT-203, CAT-406.
- **Acceptance:**
  - [ ] Every evaluated item carries a predicted typicality.
  - [ ] Every evaluated item carries two model probabilities.
  - [ ] No surface reports two items as equally typical unless their values are equal.
- **Test plan:** evaluation tests asserting the presence of the three values per item.
- **Sources:** repo verified at e248f30: the item diagnostic schema and the module tree.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.
