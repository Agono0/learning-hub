# 16.102 Contrasting cases engine

**Status:** reachable - `packages/core/src/contrasting/content.ts` exists and the import graph reaches it; `packages/core/tests/contrasting-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the dimension score, the invented rule score and the review cards of the contrasting cases engine. Outputs were observed by running copies of the engine and its five content sets, not the repo test runner. Observed defects: repeated picks inflate the score, filler text earns full formula credit, an empty submission scores 15 with readiness 50, the ranking direction is hidden, the correct transfer option is first in every set, and card ids repeat per set.

### CTR-001 Contrasting cases: how the feature score treats picked dimensions

- **Parent / sub-features:** CTR-000 invent a rule from contrasting cases. Children CTR-002, CTR-003.
- **What it does:** How the learner's chosen dimensions become the feature discrimination score, observed on the shipped density set.
- **Rules and edge cases:**
  1. Verified: every shipped set has 4 to 6 variants and 4 to 5 dimensions, of which 2 are marked deep and the rest are distractors (density set: deep `dim-mass-vol-ratio` and `dim-displacement-equilibrium`; distractors absolute weight, geometric shape, material purity). The learner picks dimension ids; the score is `deep picked / deep total * 100` minus 25 per distractor picked, limited to 0 to 100.
  2. Observed: picking both deep dimensions and no distractor gives 100; picking both deep and all three distractors gives 25 (100 minus 75); picking only the three distractors gives 0; picking nothing gives 0; an unknown id such as `zzz` adds no credit and no penalty (it is neither deep nor distractor).
  3. Observed defect: picks are not de-duplicated. Picking the same deep dimension three times (`[d0, d0, d0]`) counts 3 of 2 deep dimensions (150 percent, limited to 100) and scores 100 with only one of the two found; the missed list still shows the second dimension, but the score is full.
  4. Verified: the penalty of 25 per distractor is a fixed constant; the density set has 3 distractors (maximum penalty 75) and the other four sets have 2 (maximum penalty 50); no weighting by how plausible a distractor is.
  5. Verified: the function returns names, not ids, in the missed and the distractor lists (`d.name`), and ids for the identified list; a caller has to handle both.
  6. Verified: nothing in the submission records how long the learner looked or in what order the dimensions were picked; the dimension list is ordered by the content file with deep dimensions first in all five sets (observed in the dimension id order printed), so a picker that shows the list in stored order puts the correct answers on top.
  7. Rule: the pick list is de-duplicated before scoring, and the dimensions are shown in a fixed shuffled order per attempt (seeded by the attempt id), not in content order.
  8. Rule: an id that does not belong to the set is rejected with an error naming it, rather than ignored.
  9. Rule: the feedback names each missed deep dimension and each distractor chosen by name and shows its explanation text from the content only after the attempt is submitted.
  10. Rule: the score and its two parts (found, wrongly picked) are all shown, so a 25 is understood as '2 of 2 found, 3 wrong picks'.
- **Data:** No stored fields in the engine. Proposed table `contrasting_attempts(id, set_id, selected_dimension_ids json, variant_rankings json, formula_text, reflection_text, impasse bool, fdrs, imi, pfri, cdts, band, created_at)` (migration 091 placeholder); the engine's result type is not stored today.
- **API and events:** `evaluateContrastingAttempt(caseSet, submission)` (exists in core); no route read for attempts (the deck input schema at the end of the file is the only route level schema).
- **UI:** A dimension picker with a fixed shuffled order, a submit step, and a result with found and wrong counts.
- **Repo placement:** packages/core/src/contrasting/contrasting-engine.ts (exists)
- **Dependencies:** CTR-002, CTR-003
- **Acceptance:**
  - [ ] Both deep dimensions and no distractors score 100.
  - [ ] Both deep and all three distractors score 25.
  - [ ] Only distractors score 0.
  - [ ] `[d0, d0, d0]` scores 50 (one of two found), not 100.
  - [ ] An id outside the set is rejected with its name.
  - [ ] The dimension order differs between two attempts with different ids.
- **Test plan:** Tests (core; the repo test file was not read): `density_both_deep_no_distractor_100`, `density_both_deep_three_distractors_25`, `density_only_distractors_0`, `empty_pick_0`, `unknown_id_no_credit_no_penalty_today` (documents), `unknown_id_rejected` (fails today), `duplicate_picks_score_100_today` (documents), `duplicate_picks_deduplicated_score_50` (fails today), `missed_list_uses_names`, `identified_list_uses_ids`, `penalty_max_75_density_50_others`, `picker_order_seeded_by_attempt_id`, `every_set_has_two_deep_dimensions` (content check), `every_set_lists_deep_first_today` (documents).
- **Sources:** `packages/core/src/contrasting/contrasting-engine.ts` (all 381 lines) and `packages/core/src/contrasting/content.ts` (the 5 shipped case sets: density and buoyancy, variability, classifier performance, thermal conduction, cache coherence); every output quoted was observed by running copies of both files here (Node 22 with type stripping, not the repo test runner). The engine's comments cite learning research (a 1998 and a 2004 paper); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the dimension score and 5 case sets exist (read and run); de-duplication, unknown id checks, shuffled order and the attempt table are `[ ]`; one observed defect: repeated picks inflate the score.
- **Arabic and RTL:** The content is English only (names, descriptions and explanations); an Arabic version needs a translated content set, written by a person who can check the physics and statistics.

### CTR-002 Invented rule: ranking, formula text, reflection and the combined score

- **Parent / sub-features:** CTR-001, CTR-003.
- **What it does:** How the ranking, the written formula and the reflection become scores and a maturity band, with inputs that show what the score cannot see.
- **Rules and edge cases:**
  1. Verified: the ranking score compares the learner's ordered list of variant ids with the order of the variants by outcome value, lowest first (density set: balsa disc 0.16, hollow steel 0.4, oak 0.75, gel 1, aluminum 2.7, lead 11.3), position by position, divided by the number of variants. The direction (low to high) is not stored in the submission and no text in the engine says it; a learner who ranks high to low gets 0 (observed: reversed list scores 0).
  2. Verified: no set has tied outcome values (observed: all five sets have distinct values), so the order is always defined; the density set has 6 variants and the classifier, variability and cache sets 4, the thermal set 5.
  3. Verified: the formula part gives 30 points at 15 words or more, and `words/15*30` below that; the words are counted by splitting on white space and the text itself is not read. Observed: a formula of 15 times the letter w scores the same full 30 points as a real formula, so the formula part measures length only.
  4. Verified: the combined invented rule score is `ranking accuracy * 0.7 + formula points`, rounded: a perfect ranking with an empty formula gives 70, a perfect ranking with 15 filler words gives 100, a reversed ranking with 15 filler words gives 30 (observed).
  5. Verified: the reflection part counts as productive when the learner ticked `impasseEncountered` (a self reported flag, default true) and the reflection text is 30 characters or longer; observed: 30 times the letter x is productive. The readiness part is 50 at the start, plus 35 for a productive impasse, plus 15 when the feature score is 60 or more, so an empty submission already scores 50.
  6. Verified: combined score = `0.35 * features + 0.35 * invented rule + 0.30 * readiness`, bands: 85 and over canonical synthesizer, 70 and over differentiating theorist, 50 and over proto inventor, below that superficial observer.
  7. Observed: a submission with nothing in it (no picks, no ranking, no text, impasse unticked) scores features 0, rule 0, readiness 50, combined 15, superficial observer; a reversed ranking with both deep dimensions found scores combined 76, differentiating theorist; a perfect ranking with an empty formula scores combined 90, canonical synthesizer; a perfect everything scores 100; the same perfect submission with the impasse unticked scores 90, still canonical synthesizer. So the band can call someone a canonical synthesizer with no formula and no reflection.
  8. Observed: the ranking can repeat one id; ranking the same variant 6 times scores 17 (the one position that matches), and a ranking longer than the variant list is not penalized (the extra entries are ignored: 12 entries with the right first 6 scores 100).
  9. Rule: the learner is told the direction of the ranking ('lowest to highest') in the task, and the ranking is rejected unless it lists each variant id exactly once.
  10. Rule: the formula part is only credit for effort, shown as such; a formula check (at least one of the deep dimension names or its words in the text, and at least one operator or a word like ratio, per, divided) is a proposal with fixtures; failing it caps the formula part at 15.
  11. Rule: the reflection must be 30 characters or more and contain 5 or more distinct words; the impasse flag is set by the app (the learner opened the set and submitted a ranking that differs from the one the engine would rank by surface size), never by a checkbox.
  12. Rule: the combined score always lists the three parts and their weights, and the band is shown with the parts, so 'canonical synthesizer' with no formula text is visible as 90 of which 70 came from the ranking.
- **Data:** Parts stored with the attempt (CTR-001's proposed table): `imi`, `pfri`, `cdts`, `band`.
- **API and events:** `evaluateContrastingAttempt` (exists).
- **UI:** A ranking list with a stated direction, a formula box with a word count, a reflection box, and a result showing three parts, their weights and the band.
- **Repo placement:** packages/core/src/contrasting/contrasting-engine.ts (exists)
- **Dependencies:** CTR-001, CTR-003
- **Acceptance:**
  - [ ] A reversed ranking scores 0 on ranking and the task text states the direction.
  - [ ] A ranking that repeats an id is rejected.
  - [ ] 15 filler words score at most 15 of the 30 formula points under the proposed check.
  - [ ] An empty submission scores combined 15 and superficial observer.
  - [ ] A perfect ranking with an empty formula scores 90 today and is labeled with its parts.
  - [ ] The impasse is not a checkbox.
- **Test plan:** Tests (core): `reversed_ranking_scores_0`, `ranking_one_id_repeated_6_times_scores_17_today` (documents), `ranking_repeats_rejected` (fails today), `longer_ranking_ignored_extra_today` (documents), `formula_15_filler_words_30_points_today` (documents), `formula_filler_capped_15` (fails today), `formula_empty_zero_points`, `perfect_rank_empty_formula_imi_70`, `empty_submission_cdts_15_superficial`, `reversed_rank_both_deep_cdts_76_theorist`, `perfect_rank_empty_formula_cdts_90_synthesizer_today` (documents), `perfect_all_100`, `no_impasse_flag_perfect_still_90`, `impasse_flag_is_app_set` (fails today), `band_edges_50_70_85`, `no_ties_in_shipped_sets` (content check).
- **Sources:** `packages/core/src/contrasting/contrasting-engine.ts` (all 381 lines) and `packages/core/src/contrasting/content.ts` (the 5 shipped case sets: density and buoyancy, variability, classifier performance, thermal conduction, cache coherence); every output quoted was observed by running copies of both files here (Node 22 with type stripping, not the repo test runner). The engine's comments cite learning research (a 1998 and a 2004 paper); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the ranking, formula, reflection and combined score exist (read and run); direction in the task, rank validation, a formula check, an app-set impasse and parts display are `[ ]`; observed defects: filler text scores full formula credit, an empty submission scores readiness 50, the band can reach 'canonical synthesizer' with no formula or reflection, ranking direction is hidden.
- **Arabic and RTL:** Word counting splits on white space, which works for Arabic text; the 15 word and 30 character limits are English based proposals and need fixtures for Arabic (unverified).

### CTR-003 Review cards built from a contrasting set, and the fixed transfer answer

- **Parent / sub-features:** CTR-001, CTR-002.
- **What it does:** The four review cards generated after an attempt and the settings placed on them.
- **Rules and edge cases:**
  1. Verified: the deck has 4 cards: perceptual differentiation, invariant ratio, canonical telling and far transfer. Starting stability is `3.5 + cdts/100 * 4.0` days (3.5 to 7.5) and difficulty is `6.5 - cdts/100 * 2.5` (6.5 down to 4.0); card 2 has stability times 1.15, card 3 has difficulty minus 0.5 (at least 2.5), card 4 has stability times 1.3 and difficulty minus 1.0 (at least 2.0).
  2. Observed for a perfect attempt (combined 100): stability 7.5, 8.6, 7.5 and 9.8 days; difficulty 4, 4, 3.5 and 3. For an empty attempt (combined 15): stability 4.1, 4.7, 4.1 and 5.3; difficulty 6.1, 6.1, 5.6 and 5.1. So the transfer card is given the longest interval for everyone and a learner who scored 15 gets a transfer card that first returns in about 5.3 days.
  3. Verified: the stability and difficulty values are written onto the card as given parameters; whether the scheduler accepts them as starting state was not read here (unverified), and the constants have no source in the repo beyond the comment (unverified, proposals).
  4. Observed defect: in all 5 sets the transfer challenge has 4 options and `correctOptionIndex` is 0, so the right answer is always the first option; a quiz that shows options in stored order makes the answer always 'A'. The card back shows the correct option text, so card use is not affected, but a quiz view is.
  5. Verified: card text embeds the set title and the content's own explanations; the back of card 1 lists the deep dimensions by name and description and the distractors by name and explanation, in English only; there is no learner specific card (the learner's own wrong picks are not used to choose card text).
  6. Verified: card ids are `contrasting-card-<setId>-1` to `-4`, fixed per set, so generating the deck twice for the same set yields the same ids and a second attempt would overwrite or collide, depending on the caller (the caller was not read).
  7. Rule: card ids include the attempt id (`contrasting-card-<setId>-<attemptId>-<n>`) or the deck is created once per set and later attempts only adjust the scheduling state of the existing cards.
  8. Rule: the transfer options are shuffled with a seed per attempt and the card stores the correct text, not an index.
  9. Rule: when the learner picked a distractor, card 1 is preceded by one extra card naming that distractor and why it fails (from the content's explanation); at most 2 extra cards per attempt.
  10. Rule: the starting parameters are shown to the learner as 'first review in about 8 days', not as stability numbers, and are labeled a starting guess.
  11. Rule: a content set without a transfer challenge produces 3 cards, not an error.
- **Data:** Card fields written by the generator: `id`, `cardType`, `front`, `back`, `targetConcept`, `fsrsParameters` (`stability`, `difficulty`). Proposed `attempt_id` link on the card (migration 091 placeholder).
- **API and events:** `generateContrastingFSRSDeck(caseSet, evaluation)` (exists in core); `contrastingDeckInputSchema` accepts `setId` and an optional `cdtsBaseline` from 0 to 100 (a route using it was not read).
- **UI:** A result step with the four cards listed, a button to add them, and the first review time in days.
- **Repo placement:** packages/core/src/contrasting/contrasting-engine.ts (exists)
- **Dependencies:** CTR-001, CTR-002
- **Acceptance:**
  - [ ] A perfect attempt gives stabilities 7.5, 8.6, 7.5 and 9.8 and difficulties 4, 4, 3.5 and 3.
  - [ ] An empty attempt gives stabilities 4.1, 4.7, 4.1 and 5.3.
  - [ ] The transfer options are not always in the same position.
  - [ ] Two attempts on one set do not produce colliding card ids.
  - [ ] A learner who picked a distractor gets an extra card naming it.
  - [ ] A set with no transfer challenge gives 3 cards.
- **Test plan:** Tests (core): `deck_has_four_cards`, `perfect_attempt_stability_7_5_8_6_7_5_9_8`, `perfect_attempt_difficulty_4_4_3_5_3`, `empty_attempt_stability_4_1_4_7_4_1_5_3`, `empty_attempt_difficulty_6_1_6_1_5_6_5_1`, `difficulty_floors_2_5_and_2_0`, `all_shipped_sets_correct_index_0_today` (documents), `transfer_options_shuffled_seeded` (fails today), `card_ids_fixed_per_set_today` (documents), `card_ids_include_attempt` (fails today), `distractor_pick_adds_card` (fails today), `three_cards_without_transfer` (fails today), `card_back_shows_correct_option_text`, `baseline_input_range_0_100` (schema).
- **Sources:** `packages/core/src/contrasting/contrasting-engine.ts` (all 381 lines) and `packages/core/src/contrasting/content.ts` (the 5 shipped case sets: density and buoyancy, variability, classifier performance, thermal conduction, cache coherence); every output quoted was observed by running copies of both files here (Node 22 with type stripping, not the repo test runner). The engine's comments cite learning research (a 1998 and a 2004 paper); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the 4 card generator and its parameters exist (read and run); attempt scoped ids, shuffled options, extra cards for distractors, and a check that the scheduler accepts the parameters are `[ ]`; observed defect: the correct transfer option is first in all 5 sets.
- **Arabic and RTL:** Card text is generated from English content; Arabic cards need translated content and the card fronts use the set title as written.
