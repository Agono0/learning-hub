# 29.03 Classification probes and transfer

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in the engine's classification metrics, the item schema's transfer flag and the five canonical sets' test lists.

### CAT-301 Old items and never-seen items share one test list

- **Parent / sub-features:** area 29. Children CAT-302 (transfer flag), CAT-303 (transfer score).
- **What it does:** A set's test list mixes items the learner studied, labelled as old, with items that were never shown, flagged as transfer. Both are classified in the same pass.
- **Rules and edge cases:**
  - 1. The bird set's test list holds four old items and five transfer items, so transfer is the majority of the trials.
  - 2. An old item repeats a study item's features and adds an old label, which is how the interface distinguishes a repeat from a novel item.
  - 3. A transfer item never appears in the study list.
  - 4. The flag is a property of the item in the content, not of the learner's answer, so the same item is always a transfer item in every session.
  - 5. Both kinds count toward overall accuracy; only the flagged ones count toward transfer accuracy.
  - 6. The list order is the content order, so the studio's trial order is stable across sessions.
- **Data:** the test list and its flags.
- **API and events:** returned with the set.
- **UI:** the classification panel lists old and transfer trials together.
- **Repo placement:** the content module.
- **Dependencies:** CAT-102.
- **Acceptance:**
  - [ ] The bird set's test list holds four old and five transfer items.
  - [ ] No transfer item appears in a study list.
  - [ ] Old items carry an old label.
- **Test plan:** content tests pinning the counts.
- **Sources:** repo verified at e248f30: the bird set's two lists.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels are English content.

### CAT-302 The transfer flag is what makes generalization measurable

- **Parent / sub-features:** CAT-301, CAT-303.
- **What it does:** The transfer flag marks an item as never studied, which is the only thing that separates recognition from generalization in the metrics.
- **Rules and edge cases:**
  - 1. The flag defaults to false, so an item is treated as studied unless the content says otherwise.
  - 2. The flag is exposed in every item diagnostic, so a report can separate the two trial kinds.
  - 3. Accuracy on flagged items answers a different question from accuracy on repeats: a learner can score perfectly on repeats by memory and fail every transfer probe.
  - 4. The flag is not a difficulty label. A transfer item can be an easy prototype and an old item can be an atypical member.
  - 5. The engine counts flagged items among the classified trials before computing the transfer score.
  - 6. A set with no flagged items cannot produce a transfer score, and the score falls back rather than reporting zero.
- **Data:** the flag per item.
- **API and events:** the item diagnostics.
- **UI:** the diagnostics list.
- **Repo placement:** the item schema and the evaluation function.
- **Dependencies:** CAT-303.
- **Acceptance:**
  - [ ] An item without the flag counts as studied.
  - [ ] The diagnostics expose the flag per item.
  - [ ] A set with no flagged items falls back rather than scoring zero.
- **Test plan:** evaluation tests with and without flagged items.
- **Sources:** repo verified at e248f30: the flag default and its use.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-303 The transfer score falls back to overall accuracy

- **Parent / sub-features:** CAT-302.
- **What it does:** Transfer accuracy is the share of correctly classified never-seen items. When the learner classified no transfer item, the metric reports overall accuracy instead of zero.
- **Rules and edge cases:**
  - 1. The fallback exists so that a session with only old items is not scored as a total transfer failure.
  - 2. The fallback is silent in the metric itself; the report does not label which value was used.
  - 3. Transfer accuracy is also copied into the evaluation as a separate field, so the stored record carries both the score and the component.
  - 4. The value is a rounded percentage over the classified transfer trials only, so an unanswered transfer item is excluded rather than counted wrong.
  - 5. A high transfer score with a low overall score is possible, and it is a real signal about where the learner's errors sit.
  - 6. The composite index takes the transfer score at forty percent, the heaviest of the three components.
- **Data:** none stored beyond the evaluation.
- **API and events:** the evaluation.
- **UI:** the result panel.
- **Repo placement:** the evaluation function's accuracy branches.
- **Dependencies:** CAT-305.
- **Acceptance:**
  - [ ] Classifying no transfer items reports overall accuracy.
  - [ ] An unanswered transfer item is excluded, not counted wrong.
  - [ ] The stored record carries both the transfer score and the component.
- **Test plan:** evaluation tests for the fallback and the exclusion.
- **Sources:** repo verified at e248f30: the transfer branch.
- **Baseline:** `[x]` implemented; the silent fallback is a stated limit.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-304 The distortion set's probes are the prototypes themselves

- **Parent / sub-features:** CAT-301, CAT-401.
- **What it does:** In the prototype abstraction set, the study items are distortions around two category centres, and the transfer probes are the never-seen centres.
- **Rules and edge cases:**
  - 1. Accepting a centre that was never shown as a member of its category is the abstraction signature the set is built to detect.
  - 2. The exemplar model can explain that acceptance only through summed similarity to the stored distortions, which is why the set discriminates between the two accounts.
  - 3. The set's structure kind is the artificial dimensional one, so it scores with the euclidean metric.
  - 4. The centres carry no published norms, so their typicality is predicted rather than compared with literature.
  - 5. The set is second in the canonical order, which places it after the natural category work and before the binary structures.
  - 6. A learner who classifies every distortion correctly and every centre wrongly has learned the instances and not the category, and the transfer score says so.
- **Data:** the set's two item lists.
- **API and events:** read with the set.
- **UI:** the study and classification panels.
- **Repo placement:** the content module's distortion set.
- **Dependencies:** CAT-401.
- **Acceptance:**
  - [ ] The transfer probes are the category centres and appear in no study list.
  - [ ] The set scores with the euclidean metric.
  - [ ] The centres carry no normative typicality.
- **Test plan:** content tests on the set's lists.
- **Sources:** repo verified at e248f30: the distortion set definition.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-305 Only classified items count, so skipping is not failing

- **Parent / sub-features:** CAT-303.
- **What it does:** Overall accuracy is computed over the items the learner actually classified. An item left blank is excluded from the denominator.
- **Rules and edge cases:**
  - 1. The classification map is sparse by design: an item with no entry has no recorded choice.
  - 2. Accuracy is the count of correct choices over the count of choices made, rounded to a percentage.
  - 3. A session with no classifications reports zero accuracy with an empty denominator, which is reported honestly rather than as a perfect score.
  - 4. Skipping cannot improve the score, because the denominator shrinks with the numerator.
  - 5. The per-item diagnostic distinguishes an unanswered item from a wrong one: the correctness field is absent rather than false.
  - 6. The interface shows the unanswered state separately, so a learner can see what they left blank.
- **Data:** none.
- **API and events:** the evaluation.
- **UI:** the diagnostics list and the result panel.
- **Repo placement:** the evaluation function's classification branch.
- **Dependencies:** CAT-306.
- **Acceptance:**
  - [ ] Two correct of two answered items reports one hundred percent.
  - [ ] An unanswered item carries no correctness value.
  - [ ] No classifications reports zero with an empty denominator.
- **Test plan:** evaluation tests on sparse submissions.
- **Sources:** repo verified at e248f30: the accuracy computation.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-306 A classification is correct only when it matches the item's category exactly

- **Parent / sub-features:** CAT-305.
- **What it does:** Correctness is an exact match between the learner's chosen category and the item's declared category. There is no partial credit and no distance-based credit.
- **Rules and edge cases:**
  - 1. The categories are the two labels A and B, so there is no third option and no abstention value in the schema.
  - 2. A choice that is not one of the two labels is rejected at the schema boundary.
  - 3. The item's true category comes from the content and is never inferred from its features.
  - 4. Exact matching means a borderline item is scored as hard right or hard wrong, even though the models themselves report a graded probability for it.
  - 5. The models' probabilities are reported per item beside the correctness, which is how the diagnostics show that a wrong answer was a close call.
  - 6. Nothing in the scoring rewards confidence, speed or a written justification, because none is collected.
- **Data:** the chosen and true categories per item.
- **API and events:** the item diagnostics.
- **UI:** the diagnostics list.
- **Repo placement:** the evaluation function's correctness comparison.
- **Dependencies:** CAT-301.
- **Acceptance:**
  - [ ] A choice matching the true category is correct.
  - [ ] A choice of a third label is rejected.
  - [ ] The item's probability is reported beside its correctness.
- **Test plan:** evaluation tests on exact matching and a schema test on the label.
- **Sources:** repo verified at e248f30: the correctness comparison.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-307 A transfer score of seventy-five or more is called out

- **Parent / sub-features:** CAT-303, CAT-308.
- **What it does:** When the learner classified at least one transfer item and scored seventy-five or more on them, the report adds a generalization strength. Below that, it adds a vulnerability about transfer errors.
- **Rules and edge cases:**
  - 1. The threshold applies only when transfer trials exist, so a session with none produces neither line.
  - 2. The strength line quotes the percentage and credits generalization beyond the studied exemplars.
  - 3. The vulnerability line points at the dimension structure of the errors and asks whether they cluster near the boundary.
  - 4. The two lines are mutually exclusive for the transfer component.
  - 5. Both are fixed templates with the number interpolated, so no generated text reaches the learner.
  - 6. The threshold is stricter than the typicality one, which reflects that transfer is the harder claim.
- **Data:** none.
- **API and events:** the strengths and vulnerabilities arrays.
- **UI:** the result panel.
- **Repo placement:** the evaluation function's transfer branch.
- **Dependencies:** CAT-303.
- **Acceptance:**
  - [ ] A transfer score of 75 produces the strength line.
  - [ ] A transfer score of 74 produces the vulnerability line.
  - [ ] No transfer trials produce neither line.
- **Test plan:** evaluation tests at the threshold.
- **Sources:** repo verified at e248f30: the transfer strength branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the lines are translated strings.

### CAT-308 Divergent items are where the two models disagree

- **Parent / sub-features:** CAT-501, CAT-303.
- **What it does:** The evaluation lists the items where the prototype and exemplar predictions differ most, which are the trials that can tell which representation the learner uses.
- **Rules and edge cases:**
  - 1. Divergence is the absolute difference between the prototype model's probability of category A and the exemplar model's, both computed with canonical parameters.
  - 2. On a set that declares a decision rule, divergence takes the larger of the prototype-versus-exemplar gap and the rule-versus-exemplar gap.
  - 3. The list is sorted by divergence descending and ties break by stimulus id, so the order is deterministic.
  - 4. At most four items are kept, and any item below a divergence of 0.15 is dropped, so the list can be empty.
  - 5. An empty list is a real finding: it means the set has no item that discriminates the accounts.
  - 6. The same divergence ranking drives the discriminating trial planner and the deck, so the three surfaces agree on which items matter.
- **Data:** computed per evaluation.
- **API and events:** the divergent items array.
- **UI:** the diagnostics panel and the planner.
- **Repo placement:** the evaluation function and the planner.
- **Dependencies:** CAT-501.
- **Acceptance:**
  - [ ] The list is capped at four items.
  - [ ] An item with divergence below 0.15 is excluded.
  - [ ] The planner's top item equals the evaluation's top divergent item.
- **Test plan:** evaluation and planner tests on the same set.
- **Sources:** repo verified at e248f30: the divergence computation.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-309 The five-four structure exists to make the two accounts split

- **Parent / sub-features:** CAT-308, CAT-102.
- **What it does:** The third canonical set reproduces the five-four binary structure, where five items belong to one category and four to the other, arranged so that a category average and stored instances predict differently.
- **Rules and edge cases:**
  - 1. The asymmetry between the two categories is the point: the smaller category's exceptions are what a prototype summary cannot represent.
  - 2. The set's structure kind is the binary structure one, so it scores with the city-block metric.
  - 3. The set carries no published typicality norms, so its typicality metric uses model predictions.
  - 4. Its divergent items are the trials where the exemplar account beats the average, which is why the set is placed after the distortion set.
  - 5. The set's items are binary attribute vectors, so every feature is zero or one.
  - 6. The set is the only binary-structure case in the corpus, so a learner who wants a second example has none.
- **Data:** the set definition.
- **API and events:** read with the set.
- **UI:** the study and classification panels.
- **Repo placement:** the content module's five-four set.
- **Dependencies:** CAT-308.
- **Acceptance:**
  - [ ] The set holds two categories with five and four members.
  - [ ] Every feature value is zero or one.
  - [ ] The set carries no normative typicality.
- **Test plan:** content tests on the structure.
- **Sources:** repo verified at e248f30: the five-four set definition.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-310 The studio never asks the learner to predict which model fits

- **Parent / sub-features:** CAT-308, CAT-504.
- **What it does:** The interface reports which model fits the learner better but never asks the learner to guess it. The claim is measured, not tested as a question.
- **Rules and edge cases:**
  - 1. The comparison is computed from the learner's own choices, so the answer is derived and not elicited.
  - 2. The maturity feedback for the top band does ask the learner to predict which items the accounts disagree about, but that is a study instruction, not a scored trial.
  - 3. Nothing records whether the learner accepted or rejected the reported fit.
  - 4. The interpretation line explains the fit in words, including the tie case where the learner's pattern does not discriminate.
  - 5. A learner can therefore disagree with the report and still be scored, because the report is a description of their choices rather than a grade.
  - 6. This keeps the studio from turning a model comparison into a quiz with one right answer.
- **Data:** none.
- **API and events:** the model comparison.
- **UI:** the result panel.
- **Repo placement:** the evaluation function's comparison block.
- **Dependencies:** CAT-506.
- **Acceptance:**
  - [ ] No control asks the learner which model fits.
  - [ ] The comparison is present in every evaluation with classified items.
  - [ ] The tie case produces its own interpretation line.
- **Test plan:** component test for the absence of a prediction control; evaluation test for the tie.
- **Sources:** repo verified at e248f30: the comparison block and the studio's panels.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the interpretation line is a translated string.
