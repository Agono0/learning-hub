# 16.103 Ontological shift engine

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the attribute gap, the readiness and tier numbers and the shift cards of the conceptual change engine. Outputs were observed by running copies of the engine and its content, not the repo test runner. Observed defects: repeated picks move the gap, an unknown attribute throws, NaN passes the clamp, self ratings can lift an all direct answer into a middle tier, and every card repeats one refutation.

### ONS-001 Misconception diagnosis: the gap from the attributes a learner picks

- **Parent / sub-features:** ONS-000 conceptual change diagnosis. Children ONS-002, ONS-003.
- **What it does:** How the learner's picked process attributes become a gap number, observed on the shipped scenarios.
- **Rules and edge cases:**
  1. Verified: the shipped catalog has 12 attributes, 6 direct process ones (distinct agent, intentional purpose, centralized control, sequential stages, unequal status, proportional effect) and 6 emergent ones (disjoint components, random interactions, decentralized control, simultaneous execution, uniform status, aggregate pattern), in 6 categories of 2 (agency, intentionality, control, temporality, hierarchy, causation).
  2. Verified: the 5 shipped scenarios (natural selection, heat conduction, DC circuits, diffusion, market price) all have target branch `emergent_process`, 6 attribute contrasts and 3 refuting anomalies each; the naive branch is `direct_process` for selection, diffusion and market price and `matter_entity` for heat and circuits.
  3. Verified: the gap is the number of direct attributes picked divided by the number picked, to 3 places; the `scenario` argument is passed in and never read. Observed: nothing picked gives 0.5; two direct picks give 1; one emergent pick gives 0; one direct and two emergent give 0.333.
  4. Observed defect: picks are not de-duplicated: `distinct_agent` three times plus one emergent attribute gives 0.75, where the set of distinct picks gives 0.5; repeating a pick moves the gap.
  5. Observed defect: an attribute name that is not in the catalog (`bogus`) throws a TypeError ('Cannot read properties of undefined (reading branch)'); the function trusts its input and the schema in the file is not run on it.
  6. Verified: the catalog has no `matter_entity` attributes, so for the two scenarios whose naive branch is `matter_entity` (heat conduction and DC circuits) the diagnosis still measures only direct against emergent; the learner's real wrong category is never named in the result by this function.
  7. Verified: the naive branch field of a scenario is not read by any function in the file (search of the file), and the dominant primitive is read only by the card text.
  8. Verified: the result schema asks for the learner's branch, a mismatch flag, a detected primitive and a model stage; no function in the file builds them, so those four fields have no producer in this module.
  9. Rule: picks are de-duplicated before counting; an unknown attribute is rejected with its name; the picker shows the attributes in a shuffled order and mixes 6 direct and 6 emergent.
  10. Rule: the gap with fewer than 3 distinct picks is shown as 'not enough picks', not as 0.5 or 1.
  11. Rule: the scenario's naive branch is shown to the learner only after the attempt; matter based scenarios add 3 attribute items about substance (for example can be poured or used up; wording to be written by a subject expert) written by a subject expert (not in the repo, proposal).
  12. Rule: the learner's branch is the branch of the majority of distinct picks (ties give 'mixed'), and the mismatch flag is true when it differs from the target branch.
- **Data:** Proposed table `ontology_attempts(id, scenario_id, picked_attributes json, gap, created_at)` (migration 091 placeholder); nothing is stored today.
- **API and events:** `calculateOntologicalDiscrepancyGap({selectedAttributes, scenario})` (exists in core).
- **UI:** An attribute picker with 12 shuffled items and a result showing picks, gap and the naive and target branch.
- **Repo placement:** packages/core/src/conceptual-change/ontological-shift-engine.ts (exists)
- **Dependencies:** ONS-002, ONS-003
- **Acceptance:**
  - [ ] Two direct picks give 1 and one emergent pick gives 0.
  - [ ] `distinct_agent` three times plus `aggregate_pattern` gives 0.5, not 0.75.
  - [ ] `bogus` is rejected with its name, with no exception.
  - [ ] Fewer than 3 distinct picks shows 'not enough picks'.
  - [ ] The learner's branch and the mismatch flag are produced.
  - [ ] The picker order differs between attempts.
- **Test plan:** Tests (core; the repo test file was not read): `empty_picks_gap_0_5`, `two_direct_gap_1`, `one_emergent_gap_0`, `one_direct_two_emergent_0_333`, `duplicate_picks_inflate_gap_today` (documents 0.75), `duplicate_picks_deduplicated_0_5` (fails today), `unknown_attribute_throws_today` (documents), `unknown_attribute_rejected_with_name` (fails today), `scenario_argument_unused_today` (documents), `fewer_than_3_picks_not_enough` (fails today), `catalog_12_attributes_6_6`, `every_scenario_target_emergent`, `matter_entity_scenarios_are_heat_and_circuits`, `learner_branch_majority_and_mixed_tie` (fails today).
- **Sources:** `packages/core/src/conceptual-change/ontological-shift-engine.ts` (all 322 lines) and `packages/core/src/conceptual-change/content.ts` (12 process attributes, the primitive catalog and 5 shipped misconception scenarios); every output quoted was observed by running copies of both files here (Node 22 with type stripping, not the repo test runner). Header comments cite conceptual change research (a 2013 paper, a 1993 paper, the Posner conditions); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the catalog, 5 scenarios and the gap function exist (read and run); de-duplication, input checks, substance attributes, a learner branch and the attempt table are `[ ]`; observed defects: repeated picks move the gap, an unknown name throws.
- **Arabic and RTL:** The catalog and scenarios are English only; an Arabic set needs translation by a subject expert, and the attribute picker mirrors in right to left.

### ONS-002 Readiness, hybrid risk and the four tiers

- **Parent / sub-features:** ONS-001, ONS-003.
- **What it does:** How four self rated conditions and the gap become an accommodation index, a hybrid risk, a readiness number and a tier.
- **Rules and edge cases:**
  1. Verified: the accommodation index is `0.35 * dissatisfaction + 0.25 * intelligibility + 0.25 * plausibility + 0.15 * fruitfulness`, limited to 0 to 1; the four inputs are numbers between 0 and 1 by the file's schema, which the function does not run. Observed: all 1 gives 1; dissatisfaction alone gives 0.35; fruitfulness alone gives 0.15; 5 for all four is silently limited to 1.
  2. Observed defect: a NaN input gives NaN (stored as null in JSON); the clamp does not catch NaN.
  3. Verified: the hybrid risk is `0.6 * intelligibility * (1 - dissatisfaction) + 0.4 * gap`. Observed: gap 1 with dissatisfaction 0 and intelligibility 1 gives 1; gap 0 with all conditions 1 gives 0; gap 0.5 with all conditions 0 gives 0.2.
  4. Verified: readiness is `0.5 * index + 0.3 * (1 - gap) + 0.2 * (1 - risk)`; tiers: 0.8 and over emergent ontologist, 0.6 and over transitional accommodator, 0.4 and over synthetic hybridizer, below naive direct realist. Observed edges: 0.39 is naive, 0.4 hybridizer, 0.6 transitional, 0.8 and 1 emergent.
  5. Observed: all direct picks (gap 1) with all four conditions at 1 give readiness 0.62 and the tier `transitional_accommodator`, although the learner picked only direct attributes; all emergent picks (gap 0) with all four conditions at 0 give 0.5 and the tier `synthetic_hybridizer`; all emergent picks with all conditions at 1 give 1; zero engagement and all direct gives 0.12.
  6. Observed: the readiness number mixes two kinds of data, what the learner picked (a performance) and how they rate four statements about themselves (an opinion), with the opinion carrying 0.5 plus 0.2 through the risk; a confident self rating can lift a wrong view into the middle tiers.
  7. Verified: the names of the tiers say things about the person ('naive direct realist', 'emergent ontologist', 'zero teleological bias' in the comment); the thresholds 0.4, 0.6 and 0.8 and every weight are unexplained constants in the file (unverified, proposals).
  8. Verified: the four conditions have no input screen, no stored value and no scale in this module; where the numbers come from is not defined.
  9. Rule: the tier is computed from the picks only (gap and the distinct pick count); the four self ratings are shown beside it, never mixed into it, and a learner whose picks are all direct is never shown a tier above 'synthetic hybridizer'.
  10. Rule: the tier names shown to learners are descriptions of the answer ('mostly agent based answers', 'mixed answers', 'mostly emergent answers'), with the numbers under a details control.
  11. Rule: ratings are collected on a 5 step scale and mapped to 0, 0.25, 0.5, 0.75, 1, so NaN and out of range values cannot occur; an out of range value from a caller is rejected.
  12. Rule: the weights and thresholds are labeled proposals in the interface until fixtures from real answers exist.
- **Data:** Proposed `ontology_attempts` columns (ONS-001): `dissatisfaction`, `intelligibility`, `plausibility`, `fruitfulness` (5 step values), `readiness`, `tier` (migration 091 placeholder).
- **API and events:** `evaluatePosnerAccommodationIndex`, `detectSyntheticCompromiseRisk`, `calculateConceptualChangeReadiness`, `evaluateOntologicalMaturityTier` (exist in core).
- **UI:** Four rating sliders with 5 steps, a result with the picks based description and the self ratings beside it.
- **Repo placement:** packages/core/src/conceptual-change/ontological-shift-engine.ts (exists)
- **Dependencies:** ONS-001, ONS-003
- **Acceptance:**
  - [ ] The index for all 1 is 1, for dissatisfaction alone 0.35.
  - [ ] A NaN input is rejected.
  - [ ] A learner with all direct picks and all ratings at 1 is shown 'mostly agent based answers'.
  - [ ] Ratings are collected on 5 steps.
  - [ ] The details control shows the 0.62 or other computed value.
  - [ ] Weights are labeled proposals.
- **Test plan:** Tests (core): `posner_all_1`, `posner_d1_only_0_35`, `posner_f1_only_0_15`, `posner_5_clamped_1_today` (documents), `posner_out_of_range_rejected` (fails today), `posner_nan_gives_nan_today` (documents), `posner_nan_rejected` (fails today), `risk_hybrid_1`, `risk_resolved_0`, `risk_none_0_2`, `readiness_all_direct_all_ratings_1_is_0_62_transitional_today` (documents), `tier_from_picks_only_all_direct_max_hybridizer` (fails today), `readiness_all_emergent_no_ratings_0_5`, `readiness_zero_all_direct_0_12`, `tier_edges_0_39_0_4_0_6_0_8`, `five_step_ratings_map_0_to_1`.
- **Sources:** `packages/core/src/conceptual-change/ontological-shift-engine.ts` (all 322 lines) and `packages/core/src/conceptual-change/content.ts` (12 process attributes, the primitive catalog and 5 shipped misconception scenarios); every output quoted was observed by running copies of both files here (Node 22 with type stripping, not the repo test runner). Header comments cite conceptual change research (a 2013 paper, a 1993 paper, the Posner conditions); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the index, risk, readiness and tiers exist (read and run); picks only tiers, a 5 step rating input, input checks and plain tier words are `[ ]`; observed defects: NaN passes the clamp, all direct picks can reach a middle tier through self ratings.
- **Arabic and RTL:** Tier descriptions and rating labels need Arabic text; sliders mirror in right to left.

### ONS-003 Shift cards: six per scenario, one refutation for all

- **Parent / sub-features:** ONS-001, ONS-002.
- **What it does:** The review cards generated from a scenario's six contrasts.
- **Rules and edge cases:**
  1. Verified: the generator returns one card per attribute contrast, 6 for each shipped scenario, with fields `id`, `scenarioDomain`, `attributeDimension`, `prompt`, `naiveTrap`, `answer`, `ontologicalShiftRule`, `posnerMechanism`; there are no scheduler fields (no stability or difficulty), so the name of the function has nothing scheduling behind it in this module.
  2. Verified: the diagnosis argument is named with a leading underscore and is never read, so the cards are identical for every learner of one scenario; a learner who already picked the emergent attributes gets the same 6 cards as one who picked none.
  3. Observed: card 1 of the natural selection scenario asks 'In terms of AGENCY, why is this phenomenon NOT a Distinct Master Agent?' with the naive trap 'Individual organism acts as the goal-directed adapting agent' and an answer naming Disjoint Autonomous Components; the prompt wording is fixed ('NOT a <direct label>') and the dimension name is shown in capitals.
  4. Observed defect: every card of a scenario ends with the same refutation text, the first of the 3 anomalies (for selection, the Luria and Delbruck fluctuation test, 1943, as written in the repo; a repo claim, unverified here); the other two anomalies are never used, and a refutation about one dimension is attached to the other five.
  5. Observed defect: when a scenario has no anomalies the answer ends with the word `undefined` (observed with an empty list).
  6. Verified: card ids are `<scenarioId>_shift_card_<n>`, fixed per scenario, so regenerating or a second learner attempt reuses the ids.
  7. Verified: for the two scenarios with a substance as naive view (heat, circuits) the prompt still says 'NOT a <direct process attribute>', so the card denies a belief the learner may not hold (by reading, the naive branch is not read).
  8. Rule: each card uses the anomaly that matches its dimension where the content has one (a field on each contrast) and the first anomaly only as a fallback, never a missing value; a scenario with no anomaly shows the answer without a refutation section.
  9. Rule: cards are chosen by the diagnosis: contrasts whose direct attribute the learner picked are included first, up to 6; a learner with no direct pick gets 2 review cards, not 6.
  10. Rule: the prompt wording varies by naive branch (direct or substance), and the dimension is shown as a word in the interface language, not in capitals.
  11. Rule: the card carries `attempt_id` in its id so a second attempt does not collide.
  12. Rule: the starting review settings come from the scheduler's own defaults for new cards, not from this module.
- **Data:** Card fields as in the file. Proposed `attempt_id` (migration 091 placeholder).
- **API and events:** `generateFSRSConceptualShiftCards(scenario, diagnosis)` (exists in core).
- **UI:** A result step listing the cards with the dimension word, an add button and a count.
- **Repo placement:** packages/core/src/conceptual-change/ontological-shift-engine.ts (exists)
- **Dependencies:** ONS-001, ONS-002
- **Acceptance:**
  - [ ] A scenario with 6 contrasts gives 6 cards for a learner with all direct picks.
  - [ ] A learner with no direct picks gets 2 cards.
  - [ ] No answer text contains the word undefined.
  - [ ] Each card shows the refutation matching its dimension where one exists.
  - [ ] Two attempts do not produce colliding ids.
  - [ ] Heat and circuit prompts do not say 'NOT a' a direct process attribute.
- **Test plan:** Tests (core): `six_cards_per_shipped_scenario`, `card_1_selection_prompt_text`, `card_fields_have_no_scheduler_state` (documents), `diagnosis_argument_unused_today` (documents), `diagnosis_chooses_cards` (fails today), `all_cards_share_first_anomaly_today` (documents), `card_uses_dimension_matching_anomaly` (fails today), `empty_anomalies_answer_says_undefined_today` (documents), `empty_anomalies_no_undefined` (fails today), `ids_fixed_per_scenario_today` (documents), `ids_include_attempt` (fails today), `substance_scenario_prompt_not_direct_denial` (fails today), `dimension_word_localized`.
- **Sources:** `packages/core/src/conceptual-change/ontological-shift-engine.ts` (all 322 lines) and `packages/core/src/conceptual-change/content.ts` (12 process attributes, the primitive catalog and 5 shipped misconception scenarios); every output quoted was observed by running copies of both files here (Node 22 with type stripping, not the repo test runner). Header comments cite conceptual change research (a 2013 paper, a 1993 paper, the Posner conditions); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the 6 card generator exists (read and run); diagnosis based choice, matching refutations, undefined guard, attempt ids and substance wording are `[ ]`; observed defects: one refutation on all cards, the word undefined for empty anomalies.
- **Arabic and RTL:** Card text is English from the content file; Arabic cards need translated content and the dimension word needs Arabic.
