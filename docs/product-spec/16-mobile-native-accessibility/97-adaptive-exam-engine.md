# 16.97 Adaptive exam engine and studio

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the computer adaptive test engine in core and its studio. Outputs were observed by running a copy of the engine, not the repo test runner. Observed defects: the engine never enforces the time limit, a 2 item bank can certify mastery at an error of 0.8, an out of range answer index is accepted as a wrong answer, the drill never rotates, and the export notice appears before the server answers.

### CTE-001 Adaptive exam engine: item model, estimate and stopping rule

- **Parent / sub-features:** CTE-000 adaptive exam engine. Children CTE-002, CTE-003.
- **What it does:** The computer adaptive test engine in core: a three parameter item model, an ability estimate after each answer, and a stopping rule. Facts below are verified by reading and by running a copy.
- **Rules and edge cases:**
  1. Verified item schema: `difficulty` -3.5 to 3.5, `discrimination` 0.1 to 3.5, `guessing` 0 to 0.5, `correctOptionIndex` any integer 0 or more (no check against the number of options), Bloom level one of remember, understand, apply, analyze, evaluate.
  2. Verified exam config defaults (observed by parsing an empty config): passing ability 0.5, SPRT alpha 0.05 and beta 0.05, minimum 8 and maximum 25 questions, target standard error 0.28, time limit 1800 seconds, relearning criterion 2.
  3. Observed probability of a correct answer with discrimination 1.2, guessing 0.2: ability 0 and difficulty 0 gives 0.60 (the guessing floor plus half of the rest), ability 2 gives 0.987, ability -3 gives 0.202; the scaling constant is 1.702.
  4. Verified estimate: expected a posteriori over 31 equally spaced points from -3.5 to 3.5 with a standard normal prior; the code comment says 31 Gauss-Hermite points over -3 to 3, which does not match the code (a comment defect, not a scoring one); the result is clamped to plus or minus 3 and the variance is floored at 0.01.
  5. Observed: with no answers the standard error is 2.0; information 12.76 gives 0.2799, which is the 0.28 target (1 over the square root of information).
  6. Verified stopping: stop at the maximum, at the target error once the minimum is met, or on the sequential probability ratio test (indifference width 0.25, boundaries plus and minus 2.94 for alpha and beta 0.05) once the count is at least minimum plus 2.
  7. Observed on a synthetic pool of 60 items (difficulty -2.5 to 2.5, discrimination 1.2, guessing 0.2, minimum 8, maximum 25): all correct stops after 12 items with ability 2.56, error 0.47, decision pass; all wrong stops after 10 with ability -2.94, decision fail; alternating right and wrong stops after 10 with ability -0.48 and a fail at a ratio of -3.12; 75 percent correct runs to 25 items, ends at ability 0.49, error 0.30 and status provisional pass.
  8. Observed percentile of ability: -1 gives 15.9, 0 gives 50, 0.5 gives 69.1, 1 gives 84.1, 2 gives 97.7.
  9. Rule: an item whose `correctOptionIndex` is not below the number of options is refused when the bank is loaded (it can never be answered correctly today).
  10. Rule: a bank is also checked for the pool size against the minimum question count before an exam starts (see CTE-002).
  11. Rule: the engine stays a pure function set with no clock or network; the caller owns time.
- **Data:** No stored data. Proposed attempt row fields (migration 089 placeholder): `exam_id`, `bank_id`, `theta`, `sem`, `item_count`, `termination_reason`, `mastery_status`, `finished_at`.
- **API and events:** `calculateProbability3PL`, `calculateItemInformation`, `calculateSEM`, `thetaToPercentileRank`, `evaluateSPRT`, `AdaptiveExamSession` (exist).
- **UI:** The exam studio shows ability, standard error and count after each answer.
- **Repo placement:** packages/core/src/practice/cat-engine.ts (exists)
- **Dependencies:** CTE-002, CTE-003
- **Acceptance:**
  - [ ] An item with `correctOptionIndex` 4 and 4 options is refused at load.
  - [ ] Probability at ability 0 for the 1.2 and 0.2 item is 0.60.
  - [ ] The synthetic pool all correct run stops at 12 items with a pass.
  - [ ] The comment on the estimate matches the code (31 equally spaced points).
  - [ ] 75 percent correct reaches 25 items and provisional pass.
- **Test plan:** Tests (core; the existing file has 10 cases covering probability, information peak, test information, percentile, ability up and down, max information selection, mastery decision, relearning buffer and a full session; new names): `schema_defaults_match_documented`, `schema_rejects_difficulty_4`, `schema_option_index_not_checked_today` (documents), `bank_option_index_out_of_range_refused` (fails today), `p3pl_ability0_item_0_6`, `sem_no_information_2`, `sem_information_12_76_is_0_28`, `percentile_table_five_points`, `pool60_all_correct_12_items_pass`, `pool60_all_wrong_10_items_fail`, `pool60_alternating_10_items_fail`, `pool60_75pct_25_items_provisional`, `sprt_not_checked_before_min_plus_2`.
- **Sources:** `packages/core/src/practice/cat-engine.ts` (all 629 lines), `packages/core/src/practice/content.ts` (the bank, 9 items), `apps/web/src/components/AdaptiveExamStudio.tsx` (lines 1 to 300, 54 to 84 for the config), `apps/web/app/exam-sim/page.tsx` (lines 335 to 365) and the case names in `packages/core/tests/cat-irt-engine.test.ts` (10 cases); the quoted outputs come from running a copy of the engine here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` the engine, the schema and 10 core cases exist (read and run); the load check on the option index and the comment fix are `[ ]`; whether the 3PL item values in the bank were really calibrated is unverified (the repo comments claim calibration, which is repo text).
- **Arabic and RTL:** No text in the engine; the explanation and prompt strings are bank content (see CTE-003).

### CTE-002 Exam length, time limit and the small bank problem

- **Parent / sub-features:** CTE-001, CTE-003.
- **What it does:** What really ends an exam in the studio, and three defects found by running the engine on the shipped banks.
- **Rules and edge cases:**
  1. Verified: the shipped banks hold 4 (neuroscience_memory), 3 (distributed_consensus) and 2 (cognitive_psychology) items. The studio config uses a minimum of 3, a maximum of 8, a target error of 0.32 and 1200 seconds.
  2. Observed (studio like config with minimum 5, maximum 10 for comparison): every bank ends by running out of items, with reason `max_items_reached`: neuroscience after 4 items, distributed after 3, cognitive after 2. The error at the end is 0.64 to 0.80, far above the 0.32 target.
  3. Observed defect: with 2 correct answers in the cognitive bank the report says certified mastery at ability 0.66 and error 0.80; with 4 correct answers in the neuroscience bank it says certified mastery at ability 1.29 and error 0.78. The certificate rests on the ability alone, not on its precision (see the certificate rule in CTE-003).
  4. Observed defect: the engine never enforces `timeLimitSeconds`. A session whose start time was set 10 hours back, with a 60 second limit, accepted an answer and stayed open (`isTerminated` false). The value `time_expired` exists in the reason type but nothing sets it. The limit lives only in the studio's timer.
  5. Verified by reading: the studio timer calls the finish handler from inside the state updater function. An updater with a side effect can run twice in React strict mode (general React behavior, unverified here), which would call the completion callback twice and write two reports. The effect also leaves the finish handler out of its dependency list.
  6. Verified: the timer starts at the start button and keeps running while the page is hidden; there is no pause, and the question timer for response time is separate.
  7. Observed: `submitResponse(99, 1)` and `submitResponse(-1, 1)` are both accepted and counted as wrong answers with no error, so a bad index from a client changes the ability estimate.
  8. Rule: starting an exam is refused when the pool is smaller than the minimum question count, with the message 'This bank has N questions, the exam needs at least M' (today a 2 item bank is allowed and is certified after 2 answers).
  9. Rule: the final status is `certified_mastery` only if at least the minimum number of questions was answered and the error is at or below the target (or the SPRT passed); otherwise the status is at most `provisional_pass` and the report says 'too few questions to certify'.
  10. Rule: the engine takes an elapsed time argument or the session checks `Date.now()` against its start and sets `time_expired`; the studio's timer then only displays the time.
  11. Rule: `submitResponse` throws a typed error for an index outside 0 to options minus 1; the studio never sends one.
  12. Rule: the completion callback runs once per exam (guarded by a ref), and the timer effect calls finish from an effect, not from an updater.
  13. Rule: the banks grow to at least 25 items each before the stated defaults (minimum 8, maximum 25) are meaningful (a content task; calibration needs real response data and is not invented here).
- **Data:** No stored data; a config constant in the studio.
- **API and events:** `AdaptiveExamSession.submitResponse`, `getTerminationReason` (exist); `time_expired` (declared, never set).
- **UI:** Start sheet states the real length and refuses a short bank; the final report states why the exam ended.
- **Repo placement:** packages/core/src/practice/cat-engine.ts, apps/web/src/components/AdaptiveExamStudio.tsx (exist)
- **Dependencies:** CTE-001, CTE-003
- **Acceptance:**
  - [ ] The 2 item bank refuses to start with the message above.
  - [ ] Two correct answers never give certified mastery.
  - [ ] A session started 10 hours ago with a 60 second limit ends with `time_expired` on the next answer.
  - [ ] Answer index 99 throws and the estimate is unchanged.
  - [ ] The completion callback fires once at time up.
  - [ ] The report says why the exam ended.
- **Test plan:** Tests (core and web): `neuro_bank_ends_after_4_max_items_reached`, `dist_bank_ends_after_3`, `cog_bank_ends_after_2`, `cog_two_correct_certified_today` (documents), `cog_two_correct_not_certified` (fails today), `time_limit_not_enforced_today` (documents the 10 hour case), `time_expired_set` (fails today), `index_99_accepted_today` (documents), `index_99_throws` (fails today), `index_minus1_throws` (fails today), `start_refused_when_pool_below_min` (fails today); web: `timer_completion_callback_once` (fails if it fires twice), `timer_pauses_never_documented`, `finish_not_called_inside_updater`.
- **Sources:** `packages/core/src/practice/cat-engine.ts` (all 629 lines), `packages/core/src/practice/content.ts` (the bank, 9 items), `apps/web/src/components/AdaptiveExamStudio.tsx` (lines 1 to 300, 54 to 84 for the config), `apps/web/app/exam-sim/page.tsx` (lines 335 to 365) and the case names in `packages/core/tests/cat-irt-engine.test.ts` (10 cases); the quoted outputs come from running a copy of the engine here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` the studio, engine and test exist (read and run); the pool check, the certificate rule, engine time handling, the index check and the once only callback are `[ ]`; the strict mode double call is by reading and general React behavior, not run here.
- **Arabic and RTL:** Time shown with the user's digit set; the refusal and ending messages need Arabic.

### CTE-003 Diagnostic report, remediation cards and the relearning drill

- **Parent / sub-features:** CTE-001, CTE-002.
- **What it does:** What the studio does after the last answer: a mastery status, missed items, cards sent to the deck, and a drill that repeats missed items.
- **Rules and edge cases:**
  1. Verified status rule: `certified_mastery` if the SPRT passed or ability is at or above the passing standard; `provisional_pass` if ability is at least the standard minus 0.3; otherwise `remediation_recommended`. The studio passes a passing standard of 0.3 (its default prop), the engine default is 0.5; the two never meet in one place, so the same ability can be a pass in the studio and not in the core default.
  2. Observed: on the neuroscience bank, all correct gives ability 1.29, percentile 90.1 and certified mastery; all wrong gives ability -1.14, percentile 12.7 and remediation; two right then two wrong gives -0.69, percentile 24.5, remediation.
  3. Verified: each wrong answer is added to a relearning buffer with the chosen option text and the correct option text; the buffer ignores a duplicate item id; the criterion is 2 successes.
  4. Verified defect by reading: the drill index is set to `idx % updatedPending.length` after each attempt, so it never moves to the next item. Item 0 stays selected until it leaves the pending list by reaching the criterion; a miss on item 0 keeps showing item 0 (no rotation to the others).
  5. Verified: the export button builds one card per missed item with front `[Exam Remediation] <prompt>` and back `Correct Answer: <text>` plus the explanation, tags `exam-remediation`, the domain id and the Bloom level; it shows 'Exported N targeted remediation cards to your deck!' for 4 seconds right after calling the callback, before the server answers.
  6. Verified: the exam page sends those cards to `/api/curriculum/exam/simulator` with action `create_cards_from_misses` and shows its own toast only when the answer has a positive `createdCount`; the studio notice is therefore shown even when the server fails or creates 0 cards, and with 0 misses it says 'Exported 0'.
  7. Verified: the relearning buffer is in memory and is lost when the page closes or a new exam starts.
  8. Rule: the pass line has one source: the exam config; the studio reads it from a setting and shows it on the report ('Passing ability 0.3').
  9. Rule: the drill moves to the next pending item after each attempt (round robin by index plus one), and shows 'Item 2 of 4, needs 1 more success'.
  10. Rule: the export notice waits for the server result and says 'Added N cards' using `createdCount`, or 'Could not add cards, try again' on failure; with 0 misses the button is disabled.
  11. Rule: the buffer is saved to local storage under a key per exam attempt so a closed tab can resume it (proposal), and cleared when every item reaches the criterion.
  12. Rule: cards created from misses carry the source exam id so a second export of the same attempt does not create duplicates (the server dedupe was not read, unverified).
- **Data:** Card tags as listed; proposed `source_attempt_id` on the created cards (migration 090 placeholder).
- **API and events:** `generateDiagnosticAutopsy`, `SuccessiveRelearningBuffer` (exist); `POST /api/curriculum/exam/simulator` action `create_cards_from_misses` (exists, handler not read).
- **UI:** Report with status, ability, percentile, missed items, an export button and a drill panel.
- **Repo placement:** packages/core/src/practice/cat-engine.ts, apps/web/src/components/AdaptiveExamStudio.tsx, apps/web/app/exam-sim/page.tsx (exist)
- **Dependencies:** CTE-001, CTE-002
- **Acceptance:**
  - [ ] The report shows the passing ability it used.
  - [ ] After a miss on item 0 the drill shows item 1.
  - [ ] The export notice appears only after the server answers.
  - [ ] Export with 0 misses is disabled.
  - [ ] A second export of one attempt creates no duplicate cards.
  - [ ] A closed tab resumes the drill.
- **Test plan:** Tests (core and web; the existing core cases cover mastery and the buffer): `status_certified_at_standard`, `status_provisional_within_0_3`, `status_remediation_below`, `neuro_all_correct_pct_90_1`, `neuro_all_wrong_pct_12_7`, `buffer_ignores_duplicate_id`, `buffer_criterion_2`; web: `drill_index_stays_on_item0_today` (documents), `drill_rotates` (fails today), `export_notice_before_server_today` (documents), `export_notice_after_server` (fails today), `export_zero_misses_disabled` (fails today), `export_card_front_back_tags`, `export_second_time_no_duplicates` (needs the server), `buffer_lost_on_reload_today` (documents).
- **Sources:** `packages/core/src/practice/cat-engine.ts` (all 629 lines), `packages/core/src/practice/content.ts` (the bank, 9 items), `apps/web/src/components/AdaptiveExamStudio.tsx` (lines 1 to 300, 54 to 84 for the config), `apps/web/app/exam-sim/page.tsx` (lines 335 to 365) and the case names in `packages/core/tests/cat-irt-engine.test.ts` (10 cases); the quoted outputs come from running a copy of the engine here (Node 22, type stripping, `zod` from the global modules, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` the report, buffer, export button and page wiring exist (read and run for the engine, read for the UI); drill rotation, honest export notice, persistence, pass line display and dedupe are `[ ]`; the server handler and the card dedupe were not read.
- **Arabic and RTL:** Cards carry the bank's text, currently English only; the front prefix and notices need Arabic, and the drill panel flips for right to left.
