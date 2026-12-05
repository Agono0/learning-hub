# 16.98 Desirable difficulty ladder

**Status:** reachable - `apps/web/app/generation/page.tsx` exists and the import graph reaches it; `packages/core/tests/desirable-difficulty-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the storage and retrieval strength model, the answer scoring and the card export of the generation ladder. Outputs were observed by running copies of the engine, not the repo test runner. Observed defects: any Arabic answer to an Arabic target scores 1, the export tags old attempts with the current challenge, card ids collide within one millisecond, answer time counts from page load, and the export button on the generation page creates nothing.

### DDF-001 Storage and retrieval strength model: numbers as built

- **Parent / sub-features:** DDF-000 desirable difficulty ladder. Children DDF-002, DDF-003.
- **What it does:** The memory model behind the generation ladder: two numbers per concept (storage strength 1 to 100, retrieval strength 0 to 1), a quadrant, a half-life and a gain per attempt. All values below are observed by running the functions.
- **Rules and edge cases:**
  1. Verified quadrant rule: storage at or above 50 is high, retrieval at or above 0.5 is high. Observed: (50, 0.5) high and high; (49.9, 0.5) low storage, high retrieval; (50, 0.49) high storage, low retrieval (the target quadrant); (1, 1) low storage, high retrieval.
  2. Observed half-life in hours, `24 * (1 + SS/12)^1.35`: storage 1 gives 26.7, 25 gives 109.7, 50 gives 220.3, 65 gives 295.2, 100 gives 489.5. Storage is clamped to 1 to 100 first.
  3. Observed decay `RS * 0.5^(t / halfLife)` for a start of 1 and storage 65: after 24 h 0.945, 48 h 0.893, 96 h 0.798. A half-life of 295 hours means retrieval drops below the 0.5 line only after about 12 days (295 h) even with no practice.
  4. Observed gain for a correct answer at storage 65 and retrieval 0.35, by tier: stem completion 3.68, semantic anagram 4.70, reverse query 5.88, analogy synthesis 7.35 (formula `12 * tier multiplier * max(0.1, 1.05 - RS) * (100 - SS)/100`, multipliers 1.25, 1.6, 2.0, 2.5). At retrieval 1 the same attempts give 0.52, 0.67, 0.84, 1.05.
  5. Observed gain for a wrong answer at the same state: 1.53, 1.96, 2.45, 3.06 (formula `3.5 * multiplier * headroom`, floor 0.2); a correct answer at storage 99.5 gives the floor 0.5 at every tier, so a wrong answer near the top (floor 0.2 up to 3.06) can give a smaller gain than the correct floor but never less than 0.2.
  6. Observed effort index: base 25, 45, 70, 90 by tier, plus latency (2.5 per second, capped at 20 points, reached at 8 s), plus 10 when similarity is 0.7 or more, capped at 100. At 3 s and similarity 0.8: 43, 63, 88, 100. At 60 s: 55, 75, 100, 100. A code comment says 2 to 8 seconds is the optimal range; the formula only adds points, it never lowers them for a long pause.
  7. Verified defect: the model has no clock. The session sets `lastRetrievedAt` but never decays retrieval strength before an attempt, so retrieval strength only goes up inside a session; the decay function exists and is used only by the studio's simulated hours slider (by greps, `simulatedElapsedHours`, not read in full).
  8. Rule: before each attempt the session computes retrieval strength from the stored value, the stored time and the half-life (`calculateRetrievalStrengthDecay` with real elapsed hours), so a concept left for 12 days is classed in the target quadrant when the attempt starts.
  9. Rule: the quadrant thresholds 50 and 0.5, the half-life constants 24, 12 and 1.35, and the tier multipliers are named constants in one config object; they are labeled 'proposal values, not fitted to data' in the UI help, since the repo gives no fit.
  10. Rule: storage strength and retrieval strength per concept are stored per user, not per session, so progress carries across days (today it is lost on reload, see DDF-003).
- **Data:** Proposed table `concept_memory` (migration 089 placeholder): `user_id`, `concept_id`, `storage_strength` real 1 to 100, `retrieval_strength` real 0 to 1, `last_retrieved_at` text, `updated_at`.
- **API and events:** `classifyBjorkQuadrant`, `calculateStorageHalfLifeHours`, `calculateRetrievalStrengthDecay`, `calculateStorageStrengthDelta`, `calculateCognitiveEffortIndex` (exist); proposed `GET/PUT /api/generation/memory/:conceptId`.
- **UI:** A heads up display with the quadrant, storage, retrieval and half-life (exists in the studio); proposed 'last practiced N days ago' line.
- **Repo placement:** packages/core/src/generation/desirable-difficulty-engine.ts (exists)
- **Dependencies:** DDF-002, DDF-003
- **Acceptance:**
  - [ ] (49.9, 0.5) is classed low storage, high retrieval.
  - [ ] Half-life at storage 65 is 295.2 hours.
  - [ ] A correct reverse query at storage 65 and retrieval 0.35 gives +5.88.
  - [ ] An attempt 12 days after the last one starts in the low retrieval half.
  - [ ] Stored strengths survive a reload.
  - [ ] The UI labels the constants as proposal values.
- **Test plan:** Tests (core; the existing cases cover quadrants, half-life monotonic, decay, the inverse accessibility rule, tier scaling, effort index, session init, one attempt and the export; new named cases): `quadrant_boundary_50_0_5`, `quadrant_49_9_is_low_storage`, `half_life_65_is_295_2`, `half_life_clamped_1_and_100`, `decay_96h_ss65_0_798`, `delta_correct_ss65_rs35_stem_3_68`, `delta_correct_ss65_rs35_analogy_7_35`, `delta_wrong_ss65_rs35_reverse_2_45`, `delta_floor_0_5_at_ss99_5`, `cei_3s_sim0_8_all_tiers_43_63_88_100`, `cei_latency_capped_at_8s`, `session_applies_decay_before_attempt` (fails today), `memory_persisted_across_reload` (fails today).
- **Sources:** `packages/core/src/generation/desirable-difficulty-engine.ts` (all 629 lines, except the content of the three challenge texts), `packages/core/src/generation/shared.ts` (`computeSimilarity`), `apps/web/src/components/DesirableDifficultyStudio.tsx` (lines 110 to 240 and greps over 1071 lines), `apps/web/app/generation/page.tsx` (lines 40 to 52) and the case names in `packages/core/tests/desirable-difficulty-engine.test.ts` (9 cases); the quoted outputs come from running copies of the engine and the similarity function here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs. Research claims in the code header (Bjork, Slamecka and Graf, Karpicke and Roediger) are repo text and unverified here.
- **Baseline:** `[x]` the functions and nine core cases exist (read and run); decay before an attempt, persistence and the config object are `[ ]`; no constant was fitted to data (the research claims are repo text).
- **Arabic and RTL:** No text in these functions; the quadrant names in the UI need Arabic labels.

### DDF-002 Scoring a generated answer: the similarity function

- **Parent / sub-features:** DDF-001, DDF-003.
- **What it does:** How an attempt is judged right or wrong. The pass line is a similarity of 0.75 from a letters-and-digits edit distance. The function has a serious blind spot for non Latin text.
- **Rules and edge cases:**
  1. Verified: both strings are lower cased, trimmed, and every character that is not `a-z` or `0-9` is removed (spaces and punctuation too), then compared by edit distance over characters; the score is `(maxLen - distance) / maxLen` rounded to 2 decimals. A score of 0.75 or more is correct.
  2. Observed: `Raft` and `raft` give 1; one missing letter in `leader completeness` gives 0.89; two empty strings give 1; `!!!` against `???` gives 1 (both reduce to empty).
  3. Observed defect: all Arabic letters are removed. `الذاكرة` against `memory` gives 0, and two different Arabic sentences (`الذاكرة طويلة` and `تماما مختلف`) give 1.0, so any Arabic answer to an Arabic target is marked correct, and a correct Arabic answer to an English target is marked wrong. The same holds for any script outside Latin (Cyrillic, Greek, CJK) and for accented Latin letters (`é` is removed, so `café` and `caf` match fully).
  4. Observed: a one word wrong answer `banana` against the analogy target scores 0.05 and is wrong; the wrong answer path gives a smaller gain (see DDF-001).
  5. Verified by reading: the score ignores word order and spacing (`ab cd` equals `abcd`), so the anagram rung, which asks for a reordered sentence, can pass with the right letters in a wrong word grouping only if the letter string matches; a sorted letter string does not pass (edit distance is order sensitive).
  6. Verified by reading: the attempt is compared to `targetExpected` of the rung, not to `referenceSolution`; for the anagram rung the target is a short phrase (`committed log entry in given term present in logs of all future leaders`), while the full solution is longer.
  7. Verified by reading: the arguments are passed as (attempt, target) in the engine but as (expected, attempt) in the generation index; the function is symmetric (the distance is), so the order does not change the score.
  8. Rule: normalization uses Unicode: NFKC, lower case, remove marks only for Latin text and for Arabic marks (harakat, tatweel), keep letters and digits of every script (`\p{L}\p{N}`), and unify Arabic letter variants (alef forms, teh marbuta, yeh) and Arabic and Western digits.
  9. Rule: if the normalized target is empty, the check is refused with 'This answer cannot be scored' and never returns 1; two empty strings are not a match.
  10. Rule: the pass line (0.75) is shown to the learner after each attempt with the score, and it is a named constant; a custom challenge may set its own line between 0.5 and 0.95 (proposal).
  11. Rule: the learner can mark 'I was right' on a near miss between 0.6 and 0.75 to override (stored as a self rating, never silently counted).
  12. Rule: this is text matching, not a judgment of meaning; the UI says 'matches the expected wording' and does not claim understanding.
- **Data:** No stored data for scoring; proposed per attempt rows in DDF-003.
- **API and events:** `computeSimilarity` in `generation/shared.ts` (exists, to be hardened); `DesirableDifficultySession.evaluateAttempt` (exists).
- **UI:** Result panel with the score, the line (75 percent) and the expected text; a self rating button for near misses.
- **Repo placement:** packages/core/src/generation/shared.ts (exists)
- **Dependencies:** DDF-001, DDF-003
- **Acceptance:**
  - [ ] Two different Arabic sentences no longer score 1.
  - [ ] A correct Arabic answer to an Arabic target scores 1 and passes.
  - [ ] `café` against `caf` is below 1.
  - [ ] An unscorable target gives the refusal, not a pass.
  - [ ] The result shows the line used.
  - [ ] A 0.7 near miss offers the self rating.
- **Test plan:** Tests (core; the existing file has no similarity case): `sim_case_insensitive_raft_1`, `sim_one_missing_letter_0_89`, `sim_both_empty_1_today` (documents), `sim_punctuation_only_1_today` (documents), `sim_both_empty_refused` (fails today), `sim_arabic_vs_arabic_different_1_today` (documents the defect), `sim_arabic_different_below_0_75` (fails today), `sim_arabic_vs_english_0_today`, `sim_arabic_exact_match_1`, `sim_arabic_harakat_ignored`, `sim_alef_variants_equal`, `sim_cafe_vs_caf_below_1` (fails today), `sim_order_swap_symmetric`, `sim_banana_vs_analogy_0_05`, `eval_pass_line_0_75_boundary`, `eval_self_rating_near_miss`.
- **Sources:** `packages/core/src/generation/desirable-difficulty-engine.ts` (all 629 lines, except the content of the three challenge texts), `packages/core/src/generation/shared.ts` (`computeSimilarity`), `apps/web/src/components/DesirableDifficultyStudio.tsx` (lines 110 to 240 and greps over 1071 lines), `apps/web/app/generation/page.tsx` (lines 40 to 52) and the case names in `packages/core/tests/desirable-difficulty-engine.test.ts` (9 cases); the quoted outputs come from running copies of the engine and the similarity function here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs. Research claims in the code header (Bjork, Slamecka and Graf, Karpicke and Roediger) are repo text and unverified here.
- **Baseline:** `[x]` the function and the 0.75 rule exist (read and run); Unicode normalization, the empty refusal, the line display and the self rating are `[ ]`; one observed defect for every non Latin script.
- **Arabic and RTL:** This is the main Arabic risk in the ladder: the observed defect marks any Arabic answer correct. The fix is a precondition for shipping Arabic challenges.

### DDF-003 Session, export to cards and the studio wiring

- **Parent / sub-features:** DDF-001, DDF-002.
- **What it does:** What the studio does with the evaluation: it updates strengths, builds review cards from the attempt history, and offers an export button. Defects found by running the real functions.
- **Rules and edge cases:**
  1. Verified: the session holds three shipped challenges (Raft leader completeness, Koriat fluency, transformer self attention), each with four rungs. Start states: Raft storage 65 and retrieval 0.35; the other two were not read.
  2. Observed run on the Raft challenge: first correct attempt at the stem rung (similarity 1) moves storage 65 to 68.7, retrieval 0.35 to 0.9, retention multiplier 1.5 (1.25 times 1.2 because the attempt was desirably difficult), effort 43. The same attempt again: storage 68.7 to 69.4, retrieval 0.9 to 1, multiplier 1.25 and not desirably difficult, since retrieval was already 0.9.
  3. Verified rule: after a correct answer retrieval becomes at least 0.9; after a wrong answer it rises by 0.2 up to 1. Observed: a wrong analogy answer (`banana`) at retrieval 1 gave a storage gain of 2.68 and left retrieval at 1. So a wrong answer raises retrieval strength, which is not what failing a retrieval means (a modeling choice, labeled unverified as science).
  4. Observed defect: history entries do not store the challenge id, and the export reads the challenge from the current selection for every entry. After attempts on Raft (3 entries) and then Koriat (1 entry) the export gave 4 cards, all with challenge `brian_koriat_fluency`; the Raft attempts are exported as Koriat cards with the wrong front, back and tags.
  5. Observed defect: the export also reads the memory quadrant from the current challenge for every card, and reads challenges from the shipped constant, not from the custom challenges given to the session constructor, so a custom set exports nothing (the lookup misses and the entry is skipped).
  6. Observed defect: card ids are `card_gen_<challenge>_<tier>_<Date.now()>`; with 4 cards built in one call only 2 ids were distinct (same challenge, same tier, same millisecond), so a deck import that keys on the id would drop or merge cards.
  7. Observed: the initial stability suggestion is `2.5 * multiplier` days (3.1, 3.8 and 5.8 in the run) with initial difficulty 5.5 for every card; an empty history exports 0 cards.
  8. Verified by reading: the studio measures answer time from the moment the page mounted (`startTime` is set once, never reset), so the latency for every attempt is the time since page load, with a floor of 1000 ms; the effort index therefore reaches its latency cap of 20 after 8 seconds on the page and stays there.
  9. Verified: the studio page renders the component with no `onExportCards`, so the export button only shows 'Exported N generative cards to review deck!' for 3.5 seconds and creates nothing; the message is untrue on that page. The copy as JSON button works on the clipboard.
  10. Verified: the studio copies the session object through the prototype to force a re-render, and the whole session is lost on reload.
  11. Rule: each history entry carries `challengeId`, `attemptedAt`, the answer text length (not the text) and the quadrant at that time; the export uses these fields.
  12. Rule: the card id is a hash of challenge, tier and attempt number (stable, unique, never a clock).
  13. Rule: the answer timer starts when a rung is shown and resets on each rung change and each new attempt.
  14. Rule: the export button posts the cards to the cards API through `onExportCards` and shows 'Added N cards' only after the server answers; with no handler the button is hidden.
  15. Rule: one card per challenge and tier is created per export; a card already exported is skipped by its id and the notice says 'N new, M already in your deck'.
  16. Rule: the session saves after each attempt (see DDF-001 table) and resumes on reload.
- **Data:** Proposed history row fields `challenge_id`, `tier`, `similarity`, `is_correct`, `effort_index`, `storage_before`, `storage_after`, `attempted_at`; proposed card source `generation_ladder` with `source_attempt_id`.
- **API and events:** `DesirableDifficultySession.evaluateAttempt`, `exportGenerativeChallengesToFSRSCards` (exist); proposed `POST /api/generation/export`.
- **UI:** Studio tabs with the ladder, tokens for the anagram rung, the telemetry panel, the card list, copy JSON and export buttons.
- **Repo placement:** packages/core/src/generation/desirable-difficulty-engine.ts, apps/web/src/components/DesirableDifficultyStudio.tsx, apps/web/app/generation/page.tsx (exist)
- **Dependencies:** DDF-001, DDF-002
- **Acceptance:**
  - [ ] After 3 Raft attempts and 1 Koriat attempt the export has 3 Raft cards and 1 Koriat card.
  - [ ] 4 cards built in one call have 4 distinct ids.
  - [ ] A custom challenge set exports its cards.
  - [ ] The export shows its notice only after the server answers.
  - [ ] The time for the second attempt is counted from the start of that attempt.
  - [ ] A reload keeps the strengths and the history.
- **Test plan:** Tests (core and web; the existing cases cover init, one attempt, and an export of one entry): `run_first_correct_ss_68_7_rs_0_9_mult_1_5`, `run_second_correct_mult_1_25_not_desirable`, `run_wrong_raises_rs_today` (documents), `export_wrong_challenge_for_old_entries_today` (documents the 4 Koriat cards), `export_uses_entry_challenge_id` (fails today), `export_custom_challenges_empty_today` (documents), `export_custom_challenges` (fails today), `export_ids_collide_same_ms_today` (documents 2 of 4), `export_ids_unique` (fails today), `export_empty_history_zero`, `export_stability_2_5_times_multiplier`; web: `latency_since_mount_today` (documents), `latency_resets_per_attempt` (fails today), `export_without_handler_hidden` (fails today), `export_notice_after_server`.
- **Sources:** `packages/core/src/generation/desirable-difficulty-engine.ts` (all 629 lines, except the content of the three challenge texts), `packages/core/src/generation/shared.ts` (`computeSimilarity`), `apps/web/src/components/DesirableDifficultyStudio.tsx` (lines 110 to 240 and greps over 1071 lines), `apps/web/app/generation/page.tsx` (lines 40 to 52) and the case names in `packages/core/tests/desirable-difficulty-engine.test.ts` (9 cases); the quoted outputs come from running copies of the engine and the similarity function here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs. Research claims in the code header (Bjork, Slamecka and Graf, Karpicke and Roediger) are repo text and unverified here.
- **Baseline:** `[x]` the session, the telemetry, the card builder, the studio and a copy button exist (read and run); per entry challenge ids, unique ids, custom set export, the server export, the attempt timer, and persistence are `[ ]`; the three observed export defects and the dead export button are verified.
- **Arabic and RTL:** Card text is the challenge text, English only today; the tier label in the card front is built with an upper cased English name (needs a label table in Arabic), and the studio layout mirrors.
