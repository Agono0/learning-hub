# 16.108 Card games: matching and category sorting

**Status:** reachable - `apps/web/app/games/page.tsx` exists and the import graph reaches it; `packages/core/tests/games.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover building games from cards, the category sorting builder, and scoring and scheduling. Core outputs were observed by running a copy of the module with a seeded random source, not the repo test runner; the route and page were read. Observed defects: repeated cloze numbers, negative pair counts, a category game that no screen uses, a client set accuracy, and one grade applied to every card.

### GMX-001 Building a matching game from cards: what each card type gives and what breaks

- **Parent / sub-features:** GMX-000 card games. Children GMX-002, GMX-003.
- **What it does:** How cards become left and right sides, how a game's pairs are chosen and shuffled, and what the game route adds.
- **Rules and edge cases:**
  1. Verified: `cardSides` gives a left and right side for seven card kinds: basic (front and back), choice cards (the question and the correct option; null when the correct index is out of range), type in cards (the question and the first accepted answer; null with none), cloze (the text with every marker replaced by `___`, and the answers joined with a comma and a space), grammar (the sentence and the target), proof steps (`theorem - step N` with N from 1, and the justification) and matching cards (the first pair only); anything else gives null and is skipped.
  2. Observed: a cloze with the same number used twice (`The {{c1::cat}} sat on {{c2::mat}} {{c1::again}}`) gives left `The ___ sat on ___ ___` and right `cat, mat`: three blanks and two answers, so the right side does not fit the left; a cloze hint form (`{{c1::Paris::capital}}`) gives `___ is big` and `Paris` (the hint is dropped).
  3. Observed: sides are raw stored text: a front with markup (`<b>x</b><img src=a.png>`) is returned with the markup, so a game tile can show tags or an image address unless the screen cleans it (the games screen was not checked for this); a matching card contributes only its first pair, so its other pairs never appear.
  4. Verified: a card with a blank or white space only side (`'  '`) is not playable and is skipped; the rest are shuffled (Fisher-Yates with the supplied random source) and cut to `maxPairs` (default 8); the right column is a second shuffle of the same pairs, so the right order can equal the left order by chance (nothing forces a difference).
  5. Observed defect: a negative `maxPairs` is not rejected: `-2` returns 7 of 9 playable pairs (the cut becomes `slice(0, -2)`), and `0` returns none; the route guards it (the query allows 2 to 12) but the function does not.
  6. Observed: two cards with the same answer text (`same` for two different fronts) both stay in the game, so the right column has two identical tiles; two cards with the same front are also kept.
  7. Verified (route): the game is built from the deck's non suspended cards, at most 60 rows read in database order with no random order, so a deck over 60 cards is sampled from its first 60 only (which 60 depends on the database's order, unverified), and then 8 are chosen.
  8. Verified (page): a drop counts as a match when the dragged card's id equals the target slot's id, so two tiles with identical text are not interchangeable: dropping on the 'right looking' tile of another card counts as a miss.
  9. Rule: each side is cleaned before display (markup removed, images replaced by a short text such as 'picture', length cut at 80 characters with an ellipsis), and a card whose side is empty after cleaning is skipped.
  10. Rule: a cloze with repeated numbers shows one blank per number and the right side lists one answer per number; a card whose blanks and answers differ in count is skipped.
  11. Rule: duplicate right sides are removed from the game (the first card is kept) so every right tile is unique, and the page may accept either tile of identical text as a match.
  12. Rule: `maxPairs` is clamped to 2 to 12 inside the function; the right column is reshuffled until its order differs from the left when there are 3 or more pairs (at most 5 tries).
  13. Rule: the route reads a random 60 cards (an order by random in the query) so deck size does not decide what is playable.
- **Data:** No stored field. Constants: default pairs 8, range 2 to 12, text cut 80.
- **API and events:** `cardSides(content)`, `generateMatchingPairs(cards, { maxPairs, rng })` (exist in core); `GET /api/games?deckId=&maxPairs=` (exists, answers 400 without a deck).
- **UI:** Two columns of tiles; a tile shows cleaned text; a deck with fewer than 2 playable cards shows 'Not enough cards for this game'.
- **Repo placement:** packages/core/src/games.ts and apps/web/src/server/handlers/games/route.ts (exist)
- **Dependencies:** GMX-002, GMX-003
- **Acceptance:**
  - [ ] A cloze with a repeated number shows two blanks and two answers.
  - [ ] A front with markup shows plain text.
  - [ ] `maxPairs: -2` returns 2 pairs.
  - [ ] Two cards with the answer `same` give one right tile.
  - [ ] A deck of 200 cards can produce a pair from card 150.
  - [ ] The right column differs in order from the left for 8 pairs.
- **Test plan:** Tests (core and web; the repo test file was not read): `sides_basic_mcq_typein_cloze_grammar_proof_matching`, `mcq_bad_index_null`, `typein_without_answers_null`, `cloze_repeated_number_three_blanks_two_answers_today` (documents), `cloze_repeated_number_fits` (fails today), `markup_kept_in_side_today` (documents), `markup_removed` (fails today), `matching_card_first_pair_only`, `blank_side_skipped`, `max_pairs_negative_returns_seven_today` (documents), `max_pairs_clamped_2_to_12` (fails today), `duplicate_answers_kept_today` (documents), `duplicate_answers_removed` (fails today), `right_order_can_equal_left_today` (documents), `right_order_differs` (fails today), `route_reads_first_60_today` (documents), `route_random_60` (fails today), `drop_on_identical_text_other_card_is_miss_today` (documents), `route_400_without_deck`.
- **Sources:** `packages/core/src/games.ts` (all read), `apps/web/src/server/handlers/games/route.ts` (GET builds a game from a deck, POST schedules the played cards), `apps/web/app/games/page.tsx` (lines 285 to 335: the drag end rule and the submit call) and `packages/core/src/xp.ts` (`XP_REWARDS`: review 2, reviewRecall 5); core outputs quoted here were observed by running a copy with a seeded random source (Node 22, type stripping, not the repo test runner), the route and page facts are by reading, not run. Folder 25 file 250 has one line on the module; these entries add observed behavior only.
- **Baseline:** `[x]` side extraction for seven kinds, skipping, shuffling, the cut and the route exist (read, core part run); cleaning, a cloze count check, duplicate removal, a clamped count, a forced different order and random sampling are `[ ]`; observed defects: repeated cloze numbers, markup in tiles, negative counts, duplicate answers.
- **Arabic and RTL:** Arabic tiles keep their own direction; the cut at 80 characters counts letters, not marks, so a mark never ends a tile; two columns swap sides in right to left so the question column stays at the reading start.

### GMX-002 The category sorting game: built in core, used by no screen

- **Parent / sub-features:** GMX-001, GMX-003.
- **What it does:** The category mapping builder, which no app code calls.
- **Rules and edge cases:**
  1. Verified: `generateMapping` turns cards into items to sort into categories: the category is the first tag of a card that is not in a skip list (`ai`, `cloze`, `mcq`, `typein`, `basic`, `proof-step`, `definition`, `theorem`, `lemma`, `exam`), the label is the left side of the card, and items are taken round robin from the category buckets until the cap (default 12); a search of `apps` found no caller, so the game has no screen or route (by reading).
  2. Observed: with 10 `bio`, 2 `chem` and 1 `phys` card the game has 12 items: the order is bio, chem, phys, bio, chem, then 7 more bio, so after the small groups run out the game is almost all one category (the cap of 12 is reached with 9 of the 12 items in `bio`), and it is marked playable.
  3. Observed defect: the playable test is 2 or more categories and 4 or more items in total, with no minimum per category: 3 `a` cards and 1 `b` card is playable, and a category with one item is a degenerate choice.
  4. Observed: only the first non skip tag counts, so the same cards tagged `x,y` and `y,x` land in different categories by tag order; the tag `history` is a category but the tag `exam` is skipped, and a card with only skip tags is left out silently.
  5. Observed defect: items with the same label in two categories (`Mercury` as a planet and as a metal) are both put in the game, and nothing tells the learner which category is right for a label that appears twice.
  6. Verified: the tag skip list is a fixed English list in the function; Arabic tags and tags the learner uses for formats (`flashcard`, `vocab`) become categories.
  7. Verified: the right answer for an item is its category only; items are not shown their card back, and no grading rule exists for this game (the XP and grade functions in GMX-003 are for the matching game only).
  8. Rule: the game needs 2 or more categories with at least 2 items each (the builder drops a category with fewer than 2 items first), and 6 or more items overall.
  9. Rule: round robin stops giving a category more than half of the items (6 of 12), so one large category does not dominate.
  10. Rule: the category tag is chosen by the learner's setting (a tag prefix such as `cat:`), not by tag order; without the setting the game is not offered.
  11. Rule: items with the same label in more than one category are removed.
  12. Rule: grading uses the matching rules of GMX-003 with 1 miss per wrongly placed item; the game has a route and a screen before it is listed (proposal; today it is not offered anywhere).
- **Data:** No stored field. A settings key `games.categoryTagPrefix` (text, default empty) is proposed.
- **API and events:** `generateMapping(cards, { maxItems, rng })` (exists in core); no route exists.
- **UI:** Not built: a board with category buckets and draggable items, shown only when the setting names a tag prefix.
- **Repo placement:** packages/core/src/games.ts (exists)
- **Dependencies:** GMX-001, GMX-003
- **Acceptance:**
  - [ ] The game is hidden until a tag prefix is set.
  - [ ] A category with 1 item is dropped.
  - [ ] No category has more than 6 of 12 items.
  - [ ] A label in two categories is removed.
  - [ ] 3 `a` cards and 1 `b` card is not playable.
  - [ ] A card tagged `y,x` and `cat:x` lands in category `x`.
- **Test plan:** Tests (core, new; found by reading and running): `skip_tags_never_become_categories`, `first_tag_decides_category_today` (documents), `round_robin_order_bio_chem_phys`, `twelve_items_nine_in_one_category_today` (documents), `category_share_capped_at_half` (fails today), `playable_two_categories_four_items_today` (documents), `playable_needs_two_items_per_category` (fails today), `same_label_in_two_categories_kept_today` (documents), `same_label_removed` (fails today), `card_with_only_skip_tags_left_out`, `no_caller_in_apps_today` (documents).
- **Sources:** `packages/core/src/games.ts` (all read), `apps/web/src/server/handlers/games/route.ts` (GET builds a game from a deck, POST schedules the played cards), `apps/web/app/games/page.tsx` (lines 285 to 335: the drag end rule and the submit call) and `packages/core/src/xp.ts` (`XP_REWARDS`: review 2, reviewRecall 5); core outputs quoted here were observed by running a copy with a seeded random source (Node 22, type stripping, not the repo test runner), the route and page facts are by reading, not run. Folder 25 file 250 has one line on the module; these entries add observed behavior only.
- **Baseline:** `[~]` the builder exists in core (read and run); a route, a screen, a tag setting, per category minimums, a share cap, duplicate label removal and grading are `[ ]`; observed defects: one category can take most of the items, a one item category is playable, duplicate labels.
- **Arabic and RTL:** Arabic tags are valid categories; the board mirrors in right to left with the buckets in reading order.

### GMX-003 Scoring a game: the client sets the grade, and one grade goes to every card

- **Parent / sub-features:** GMX-001, GMX-002.
- **What it does:** Accuracy, grade, XP and the effect on the cards, from the core functions and the POST route.
- **Rules and edge cases:**
  1. Verified: accuracy is `pairs / (pairs + misses)`, with bad numbers treated as 0 (observed: 8 pairs and 2 misses is 0.8, 0 pairs is 0, negative misses are 0 so `8, -2` is 1, an infinite or NaN pair count gives 0, 3 pairs and half a miss gives 0.857).
  2. Observed grade cut points: accuracy 0.9 and above is grade 4, 0.7 and above is 3, 0.4 and above is 2, else 1; observed `0.9`, `0.8999`, `0.7`, `0.6999`, `0.4`, `0.3999` give 4, 3, 3, 2, 2, 1, and above 1 clamps to 4 while a negative value or NaN gives 1; with no wrong drop in a game of 8 pairs the accuracy is 1; with 1 miss it is 0.889, grade 3.
  3. Observed XP: base is 2 per pair, plus 5 recall bonus at grade 3 or 4, plus 5 speed bonus when the average time per pair is under 4000 ms and the accuracy is 0.8 or more: 8 pairs in 20 s with no misses gives 16 + 5 + 5 = 26; the same in 32 s gives 21 (3999 per pair would still earn the speed bonus: 31999 ms gives 26); accuracy 0.79 gives no speed bonus even when fast; accuracy 0.3 gives only the base 16.
  4. Observed defect: `calculateMatchingXp` called directly with 0 pairs and accuracy 1 returns 5 (the recall bonus with nothing played); the evaluation function turns 0 pairs into accuracy 0 first, so the route path is safe, but the direct function is not; fractional pairs are accepted (2.5 pairs gives 10 XP).
  5. Observed: a one pair game with no miss and a fast time gives 12 XP (2 + 5 + 5), which is 12 per pair against 3.25 per pair at 8 pairs, so many tiny games pay more per pair than full ones; the route reads 2 to 12 pairs for a game, so the page cannot make a one pair game, but the POST route does not check the count.
  6. Verified (route): the POST body is `deckId`, `correct` (0 or more), `total` (1 or more) and optional `cardIds`, `pairs` and `timeMs`; the server trusts `correct` and `total` as sent: accuracy is `correct / total`, so `correct: 100, total: 1` is accuracy 100, which clamps to grade 4; a client can give itself grade 4 for every game.
  7. Verified (route): one grade for the whole game is applied to every played card (up to 8 of them, cut from up to 20 read) through the batch review, with confidence 1 and a default time of 5000 ms: a card matched at once and a card missed five times receive the same grade; the cards are scheduled as reviews (so memory times and XP change), and the XP returned is the sum of the engine's per card review XP, not the XP of `calculateMatchingXp`, so the page's XP preview and the paid XP can differ (the page shows its own evaluation; the paid number comes from the route's answer).
  8. Verified (route): without `cardIds` or `pairs` the route schedules the first 20 cards of the deck, cut to 8, not the cards played, so a call with no card list changes the schedule of arbitrary cards.
  9. Rule: the server computes the grade per card from a per card miss count the client sends (`misses` per card id, 0 to 20), checks that the ids belong to the deck and that `correct` equals the number of ids, and refuses `correct` over `total`.
  10. Rule: the grade of a card is 4 for a match on the first drop, 3 for one miss, 2 for two or three misses and 1 for more (proposal, matching the cut points by attempts); a game never gives a grade of 4 to a card with a miss.
  11. Rule: XP is one number, from the engine, and the page shows that number after the answer instead of a preview; the speed bonus is dropped from the preview or applied once on the server from the real elapsed time of the game session.
  12. Rule: a game with fewer than 2 pairs is refused; a minimum time of 1 second per pair is required for a result to schedule cards (a faster result is stored as a practice and does not change the schedule).
  13. Rule: the card list is required; a call without it is a 400.
- **Data:** Existing: review log rows written by the batch review (one per card). Proposed `games_log(id, deck_id, kind, pairs, misses, elapsed_ms, created_at)` (migration 091 placeholder) so a game can be checked against its cards.
- **API and events:** Existing `POST /api/games` (body above); proposed `misses` per card id and a session id issued by the GET route.
- **UI:** A result card with the accuracy percent, the XP from the server, and the cards that were hard (those with misses).
- **Repo placement:** packages/core/src/games.ts and apps/web/src/server/handlers/games/route.ts (exist)
- **Dependencies:** GMX-001, GMX-002
- **Acceptance:**
  - [ ] `correct: 100, total: 1` is refused.
  - [ ] A card matched first time gets grade 4 and a card with 4 misses gets grade 1 in the same game.
  - [ ] A call without card ids returns 400.
  - [ ] The result screen shows the XP the server paid.
  - [ ] A game finished in 3 seconds for 8 pairs does not change the schedule.
  - [ ] 8 pairs and 1 miss shows accuracy 89 percent.
- **Test plan:** Tests (core and web; the repo tests were not read): `accuracy_8_pairs_2_misses_0_8`, `accuracy_bad_numbers_zero`, `grade_edges_0_9_0_7_0_4`, `grade_nan_is_1`, `xp_8_pairs_fast_26`, `xp_8_pairs_slow_21`, `xp_speed_needs_accuracy_0_8`, `xp_direct_zero_pairs_returns_5_today` (documents), `xp_zero_pairs_zero` (fails today), `xp_fractional_pairs_accepted_today` (documents), `route_trusts_correct_and_total_today` (documents), `route_refuses_correct_over_total` (fails today), `route_one_grade_for_all_cards_today` (documents), `route_per_card_grade` (fails today), `route_without_card_ids_schedules_deck_sample_today` (documents), `route_without_card_ids_400` (fails today), `route_xp_is_engine_sum_not_preview`, `fast_game_does_not_schedule` (fails today), `cards_must_belong_to_deck` (fails today).
- **Sources:** `packages/core/src/games.ts` (all read), `apps/web/src/server/handlers/games/route.ts` (GET builds a game from a deck, POST schedules the played cards), `apps/web/app/games/page.tsx` (lines 285 to 335: the drag end rule and the submit call) and `packages/core/src/xp.ts` (`XP_REWARDS`: review 2, reviewRecall 5); core outputs quoted here were observed by running a copy with a seeded random source (Node 22, type stripping, not the repo test runner), the route and page facts are by reading, not run. Folder 25 file 250 has one line on the module; these entries add observed behavior only.
- **Baseline:** `[x]` accuracy, grade, XP functions and the route that schedules reviews exist (read, core part run); per card grades, server checks of the counts, a game session, one XP source, a minimum time and a required card list are `[ ]`; observed defects: the client sets accuracy, one grade for every card, XP preview differs from paid XP, a direct XP call pays for zero pairs.
- **Arabic and RTL:** Percent and counts use the learner's digit setting; a hard cards list shows each card's own direction.
