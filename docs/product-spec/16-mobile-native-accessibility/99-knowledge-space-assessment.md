# 16.99 Knowledge space assessment

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the knowledge space assessment engine and its card generator. Outputs were observed by running copies on the shipped algebra and graph algorithm spaces, not the repo test runner. Observed defects: an assessment of 6 items can end open with no next item, a learner who matches a state exactly is never certified above 0.71, the step limit cannot be reached in small domains, and the card cap cuts the new learning cards first.

### KSA-001 Knowledge state belief: prior, update and stopping rule

- **Parent / sub-features:** KSA-000 knowledge space assessment. Children KSA-002, KSA-003.
- **What it does:** How the engine keeps a probability over the possible knowledge states and updates it after each answer, with numbers observed on the shipped spaces.
- **Rules and edge cases:**
  1. Verified: a state is a set of mastered items; the space lists every allowed state. Observed sizes: Elementary Algebra 6 items and 19 states, Graph Algorithms 6 items and 13 states.
  2. Observed prior: the uniform prior over 19 states has entropy 4.248 bits (equal to log2 of 19) and a top state probability of 0.053. The difficulty weighted prior (a bell curve of width 2 around half the item count, by state size) has entropy 4.189 and a top state of 0.066, and its most likely state is the 3 item state of linear equations, inequalities and slope intercept.
  3. Verified update: for each state, the likelihood of a correct answer is `1 - slip` when the state holds the item and `guess` when it does not; for a wrong answer it is `slip` and `1 - guess`; the posterior is the prior times the likelihood, normalized. Item values in the algebra space: slip 0.08 to 0.16 and guess 0.10 to 0.15 (stated as authored values; they are not fitted to data, unverified).
  4. Observed run, algebra, all answers correct: the engine asks inequalities, slope intercept, systems, factoring, quadratic formula, linear equations. The top state probability goes 0.09, 0.13, 0.25, 0.36, 0.66, 0.66 and the entropy 3.83, 3.52, 2.79, 2.45, 1.78, 1.78. The full six item state ends at 0.664, below the 0.85 line, so the assessment never stops on confidence.
  5. Observed run, all answers wrong: after 5 answers the top state is the empty state at 0.863 (the 0.85 line is crossed on the fifth), reason `confidence_threshold`.
  6. Observed run, a learner who knows exactly {linear equations, factoring, quadratic formula}: the answers are 2 wrong, 2 right, 1 wrong, 1 right in order; the final top state is the true state at only 0.680 after all 6 items. For the Graph Algorithms space and the true state {arrays, binary search, graph representations}: 0.706 after 6 items. So a perfectly consistent learner is not certified, because a slip and guess rate of around 10 percent leaves the posterior spread over neighbor states.
  7. Verified stopping rules in order: top state at 0.85 or more (`confidence_threshold`); entropy at 0.45 or less after at least 3 answers (`entropy_threshold`); answers reached `min(items + 2, 15)` (`max_steps`). Observed: one answer never terminates (top state 0.093 after the first correct answer).
  8. Verified: with 6 items the step limit is 8, which can never be reached because only 6 answers exist; so the third rule is dead for small domains (see KSA-002 for the stall this causes).
  9. Verified: ties for the top state go to the first state in the list; when the learner's answers all fit several states equally the reported state is list order, not a judgment.
  10. Verified: an answer for an item id not in the domain throws `Item with id 'nope' not found in domain items.`; a session that is already terminated is returned unchanged.
  11. Rule: the stopping lines (0.85, 0.45 bits, 3 answers) are named constants in one config object and shown in the report as 'stops at 85 percent confidence' (proposal values, not fitted).
  12. Rule: the report says 'most likely state (68 percent)' with the state's items and the next two most likely states, so a spread posterior is shown as it is.
  13. Rule: when every item is answered and the top state is below 0.85 the assessment ends with reason `all_items_asked` and the report says the result is the best estimate, not a certain one.
  14. Rule: slip and guess values are per item authored fields; a learner or an author editing them is flagged 'not calibrated' until at least 30 answers per item exist (proposal).
- **Data:** No stored data in the engine. Proposed stored session fields (migration 089 placeholder): `session_id`, `domain_id`, `user_id`, `step`, `state_probabilities` (JSON), `terminated`, `termination_reason`, `updated_at`.
- **API and events:** `initializeMarkovianSession`, `updateBeliefPosterior`, `calculateShannonEntropy`, `calculateItemMasteryProbabilities` (exist).
- **UI:** A progress line with the count of items asked, the top state probability and the entropy; a final report.
- **Repo placement:** packages/core/src/knowledge-space/markov-engine.ts (exists)
- **Dependencies:** KSA-002, KSA-003
- **Acceptance:**
  - [ ] The uniform prior over 19 states has entropy 4.25 (to 2 places).
  - [ ] All wrong ends after 5 answers on the empty state.
  - [ ] All 6 answered with the top state at 0.664 ends with reason `all_items_asked`.
  - [ ] The report shows the top state probability and the next two states.
  - [ ] Entropy at the stop is shown in bits.
  - [ ] The stopping constants are in one object.
- **Test plan:** Tests (core; the existing 7 cases cover uniform prior, difficulty prior, one update, convergence up and down, half split choice and the diagnosis; new named cases on the shipped spaces): `alg_uniform_entropy_4_248`, `alg_diffweighted_entropy_4_189`, `alg_all_correct_top_0_664_not_terminated_today` (documents), `alg_all_correct_ends_all_items_asked` (fails today), `alg_all_wrong_stops_step_5_confidence`, `alg_exact_learner_top_0_680_today` (documents), `dsa_exact_learner_top_0_706_today` (documents), `one_answer_never_terminates`, `max_steps_dead_for_6_items` (documents), `tie_goes_to_first_state`, `unknown_item_throws`, `terminated_session_unchanged`, `entropy_zero_for_point_mass`.
- **Sources:** `packages/core/src/knowledge-space/markov-engine.ts` (all 418 lines), `fsrs-integration.ts` (all 179 lines), `structure.ts` (`computeFringes`, lines 120 to 160), `canonical-spaces.ts` (items and the builder call, lines 21 to 134 and 368 to 384), `apps/web/src/server/handlers/knowledge-space/route.ts` (lines 1 to 135 and greps over 190 lines) and the case names in `packages/core/tests/knowledge-space-markov.test.ts` (7 cases) and `knowledge-space-fsrs.test.ts` (5 cases); the quoted outputs come from running copies of those modules here (Node 22, type stripping, on the shipped Elementary Algebra space of 6 items and 19 states and the Graph Algorithms space of 6 items and 13 states, not the repo test runner), so they are observed results on the stated inputs. Research claims in the code headers (Doignon and Falmagne, FSRS-6) are repo text and unverified here.
- **Baseline:** `[x]` the prior, the update, entropy and the stopping rules exist with 7 core cases (read and run); the all items asked ending, constants object and calibration flag are `[ ]`; the item slip and guess values are authored, not fitted.
- **Arabic and RTL:** Item titles and prompts in the shipped spaces are English; the report and the progress line need Arabic text and the user's digit set.

### KSA-002 Choosing the next question and a stall at the end

- **Parent / sub-features:** KSA-001, KSA-003.
- **What it does:** How the next item is picked and what happens when items run out. One defect is a stall that ends in an error.
- **Rules and edge cases:**
  1. Verified: the default strategy is half split: among the items not yet asked, take the one whose mastery probability is closest to 0.5 (the first one in list order on a tie). The other strategy, max entropy, picks the item with the largest expected drop in entropy.
  2. Observed at the uniform prior on algebra: half split picks linear inequalities, max entropy picks slope intercept. Expected entropy gain per item at uniform: linear equations 0.118, inequalities 0.428, slope intercept 0.435, systems 0.419, factoring 0.426, quadratic formula 0.397. The two strategies differ by 0.007 bits on the first question.
  3. Observed: the very first item, linear equations (every other item depends on it), has the smallest gain (0.118) and is asked last in the all correct run; the order it chose was inequalities first, which is a skill that needs linear equations first. A learner is asked a question about an item before the item it depends on, which is allowed by the model (it infers) but may feel odd.
  4. Observed defect: when all 6 items are answered and no stop rule has fired, `nextSuggestedItemId` is null and `isTerminated` is false. The all correct run ended at step 6 in that state ('in progress', top state 0.664). A caller that follows the usual loop and submits the null id gets the not found error for item id 'null'. In the route, the client holds the session, so the page would show an unfinished assessment with no next question.
  5. Verified: the route runs the same functions and is stateless: each call carries the whole session from the client and the server trusts its probabilities after schema validation; a client can send a made up session with any state probabilities and get a diagnosis for them (a trust issue only for the user's own data; flagged because a stored result must come from a server held session).
  6. Verified: only the `half_split` strategy is reachable from the route (the strategy argument is not exposed; by reading the route lines read, unverified for the rest of the file).
  7. Rule: when there is no candidate item the engine ends the session with reason `all_items_asked` (KSA-001), never leaving it open.
  8. Rule: the next item is chosen by expected entropy gain by default (`max_entropy`), with half split kept as the cheap choice for domains over 40 items (cost: gain needs one pass over all states per item).
  9. Rule: among items whose gains differ by less than 0.02 bits the one with the fewest unmet prerequisites in the current most likely state is chosen first, so questions come in a teachable order (proposal).
  10. Rule: the learner can skip an item ('I haven't seen this'); a skip counts as a wrong answer with guess 0 (a proposal), and the engine never asks a skipped item again in the session.
  11. Rule: a stored session on the server is the source of truth; the client sends only the item id and the answer, and the server computes the update.
- **Data:** Proposed stored answer rows: `session_id`, `step`, `item_id`, `is_correct`, `skipped`, `response_ms`, `prior_entropy`, `posterior_entropy`.
- **API and events:** `selectOptimalNextItem`, `calculateExpectedInformationGain` (exist); route actions `start_session`, `submit_response`, `diagnose` (exist, stateless).
- **UI:** A question card with the prompt, answer controls, a skip control, and an end summary; a notice when the assessment ends with all items asked.
- **Repo placement:** packages/core/src/knowledge-space/markov-engine.ts, apps/web/src/server/handlers/knowledge-space/route.ts (exist)
- **Dependencies:** KSA-001, KSA-003
- **Acceptance:**
  - [ ] After the 6th answer with no stop, the session is terminated with `all_items_asked`.
  - [ ] The next item id is never null while the session is open.
  - [ ] A made up client session is refused or ignored by a stored session.
  - [ ] Max entropy picks slope intercept first on the algebra space.
  - [ ] A skipped item is not asked again.
  - [ ] The questions come in prerequisite order when gains are within 0.02.
- **Test plan:** Tests (core and route; existing cases cover the half split choice): `half_split_first_item_inequalities`, `max_entropy_first_item_slope_intercept`, `gain_table_uniform_six_items` (the six values above to 3 places), `gain_lowest_for_root_item`, `stall_after_six_answers_today` (documents null next item and open session), `no_open_session_without_next_item` (fails today), `submit_null_id_throws_today` (documents), `skip_never_asked_again` (fails today), `tie_break_fewest_unmet_prereqs`, `route_trusts_client_session_today` (documents), `route_stored_session_only` (fails today).
- **Sources:** `packages/core/src/knowledge-space/markov-engine.ts` (all 418 lines), `fsrs-integration.ts` (all 179 lines), `structure.ts` (`computeFringes`, lines 120 to 160), `canonical-spaces.ts` (items and the builder call, lines 21 to 134 and 368 to 384), `apps/web/src/server/handlers/knowledge-space/route.ts` (lines 1 to 135 and greps over 190 lines) and the case names in `packages/core/tests/knowledge-space-markov.test.ts` (7 cases) and `knowledge-space-fsrs.test.ts` (5 cases); the quoted outputs come from running copies of those modules here (Node 22, type stripping, on the shipped Elementary Algebra space of 6 items and 19 states and the Graph Algorithms space of 6 items and 13 states, not the repo test runner), so they are observed results on the stated inputs. Research claims in the code headers (Doignon and Falmagne, FSRS-6) are repo text and unverified here.
- **Baseline:** `[x]` both strategies and the route exist (read and run); the stall fix, entropy default, skip, tie break and server held session are `[ ]`; the stall and the trusting route are verified by reading and running.
- **Arabic and RTL:** Prompts are authored English; Arabic items need their own prompts; the skip control label needs Arabic.

### KSA-003 Cards from a knowledge state: types, numbers and a size cap

- **Parent / sub-features:** KSA-001, KSA-002.
- **What it does:** How `generateKSTCalibratedDeck` turns a diagnosed state into review cards, with observed counts.
- **Rules and edge cases:**
  1. Verified: four card types in this order: inner fringe retention (items at the top edge of what is known), outer fringe acquisition (items ready to learn), surmise invariant (why an item needs its prerequisite) and slip diagnostic (items with slip 0.12 or more that are known). The cap is `maxCards` 20 and a slice at the end keeps the first N in that order.
  2. Observed on the 3 item algebra state {linear equations, inequalities, slope intercept}: inner fringe = inequalities and slope intercept; outer fringe = systems and factoring; the deck has 7 cards: 2 inner (stability 3.8, difficulty 4.3 and 4.5), 2 outer (stability 1.0, difficulty 7.7 and 8.1), 2 surmise (4.5 and 3.8), 1 slip (2.2 and 5.5).
  3. Observed on the 5 item state: 12 cards: 3 inner, 1 outer, 5 surmise, 3 slip. With `maxCards` 3 the result is only the three inner cards; the outer, surmise and slip cards are cut. With `maxCards` 0 the deck is empty. With the full Graph Algorithms state (6 items, nothing left to learn) the deck has 10 cards (2 inner, 6 surmise, 2 slip) and 10 distinct ids, so the learner has no acquisition card because no item is left.
  4. Observed: from the empty state the deck is one outer fringe card for linear equations only; a learner who knows nothing gets one card.
  5. Verified numbers: inner stability `3.2 * (1 + 0.25 * prerequisites) * (1 - 0.4 * slip)` (3.8 for one prerequisite and slip 0.12); inner difficulty `3.0 + 3.8 * item difficulty`; outer stability `1.0 * (1 - 0.3 * slip)`; outer difficulty `5.8 + 3.5 * difficulty`; surmise cards 4.5 and 3.8 flat; slip cards 2.2 and 5.5 flat. Difficulties reach 8.4 at most (item difficulty 0.75), above the middle of a 1 to 10 scale; whether FSRS-6 reads these as stated is unverified.
  6. Verified defect by reading: a surmise invariant card is made for every prerequisite link of every known item, including items whose prerequisite is a root skill. With the cap of 20 and a larger domain (40 items, one prerequisite each) a known state of 30 items makes 30 surmise cards plus inner and slip cards, and the cap cuts the outer cards, which are the new learning.
  7. Verified: card ids are stable (`kst-card-inner-<id>`, `kst-card-outer-<id>`, `kst-card-invariant-<id>-<prereq>`, `kst-card-slip-<id>`), so re-generating does not duplicate cards when the id is the key (the deck import path was not read, unverified).
  8. Verified: the card front for an outer card names the prerequisites by title; the back says 'Mastery Criterion: Successfully apply with zero hints'.
  9. Rule: the cap is applied by priority, not by creation order: outer fringe first (up to 40 percent), then inner fringe (up to 30 percent), then slip (up to 20 percent), then surmise (the rest); a type that has no cards gives its share to the next.
  10. Rule: a surmise card is made only when the prerequisite is also on the inner fringe or the item is on the inner fringe (the frontier), not for the whole known state.
  11. Rule: the report states how many cards were cut by the cap ('7 of 12 cards shown').
  12. Rule: the initial stability and difficulty are hints; the scheduler may ignore them, and the UI never shows them as a prediction.
- **Data:** Card fields in code: `id`, `cardType`, `targetItemId`, `prerequisiteItemIds`, `front`, `back`, `stability`, `difficulty`, `tags` (`kst` plus a type tag plus the domain). Proposed stored field `source_session_id`.
- **API and events:** `generateKSTCalibratedDeck(structure, sessionOrState, config)` (exists); route action for the deck (by greps, the exact name was not read).
- **UI:** A deck preview with the card types, counts and the cut notice, and an add to deck button.
- **Repo placement:** packages/core/src/knowledge-space/fsrs-integration.ts (exists)
- **Dependencies:** KSA-001, KSA-002
- **Acceptance:**
  - [ ] The 3 item state gives 7 cards as listed.
  - [ ] With maxCards 3 the result holds an outer card, not only inner cards.
  - [ ] A 30 item known state does not fill the cap with surmise cards.
  - [ ] The preview says how many cards were cut.
  - [ ] Re-running the generator gives the same ids.
  - [ ] An empty state gives the one root acquisition card.
- **Test plan:** Tests (core; the existing 5 cases cover each card type and the deck from a session): `deck_3_item_state_7_cards`, `deck_inner_stability_3_8_difficulty_4_3`, `deck_outer_stability_1_0_difficulty_7_7`, `deck_5_item_state_12_cards_3_1_5_3`, `deck_max3_only_inner_today` (documents), `deck_max3_priority_has_outer` (fails today), `deck_max0_empty`, `deck_full_dsa_state_10_cards_no_outer`, `deck_empty_state_one_outer_card`, `deck_ids_stable_across_runs`, `deck_surmise_only_for_frontier` (fails today), `deck_cut_notice_count`, `deck_slip_threshold_0_12_inclusive`.
- **Sources:** `packages/core/src/knowledge-space/markov-engine.ts` (all 418 lines), `fsrs-integration.ts` (all 179 lines), `structure.ts` (`computeFringes`, lines 120 to 160), `canonical-spaces.ts` (items and the builder call, lines 21 to 134 and 368 to 384), `apps/web/src/server/handlers/knowledge-space/route.ts` (lines 1 to 135 and greps over 190 lines) and the case names in `packages/core/tests/knowledge-space-markov.test.ts` (7 cases) and `knowledge-space-fsrs.test.ts` (5 cases); the quoted outputs come from running copies of those modules here (Node 22, type stripping, on the shipped Elementary Algebra space of 6 items and 19 states and the Graph Algorithms space of 6 items and 13 states, not the repo test runner), so they are observed results on the stated inputs. Research claims in the code headers (Doignon and Falmagne, FSRS-6) are repo text and unverified here.
- **Baseline:** `[x]` the generator and 5 core cases exist (read and run); priority cap, frontier only surmise cards, the cut notice and stored source ids are `[ ]`; whether FSRS-6 reads the stability and difficulty hints as stated was not verified, and the deck import path was not read.
- **Arabic and RTL:** Card text is built in English around the item's prompt, title and solution; the frame lines (such as `Ready-to-Learn`) need Arabic variants, and the card tags stay Latin.
