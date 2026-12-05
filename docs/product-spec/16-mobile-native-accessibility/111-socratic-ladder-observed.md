# 16.111 Socratic ladder observed behavior

**Status:** reachable - `apps/web/src/server/handlers/tutor/voice-session/route.ts` exists and the import graph reaches it; `packages/core/tests/socratic-ladder.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed behavior of the four rung spoken tutor ladder (socratic-ladder.ts) and the voice route around it, by running a copy of the real code. Observed defects: the answer is never checked, the word answer counts as a hint, curly apostrophes and Arabic phrases miss, out of range input reveals, the cloze is longer than short answers, and the attempt count is client supplied.

### SQB-001 The ladder turn: what moves the rung, and what never checks the answer

- **Parent / sub-features:** SQB-000 oral retrieval ladder. Children SQB-002, SQB-003.
- **What it does:** The deterministic turn function of the spoken tutor: four rungs (nudge, structural hint, cloze, full answer), a hint word list and a rule that blocks the answer before any attempt.
- **Rules and edge cases:**
  1. Verified: an empty transcript returns the opening question and rung 1 whatever rung came in (observed: input rung 3, empty text gives rung 1, answer not revealed).
  2. Verified: a hint request moves the rung up by one to at most 4; observed: 'give me a hint' from rung 1 gives rung 2 with the first letter and the length of the target.
  3. Verified: the guard: a move to rung 4 with zero attempts returns rung 2 and a request to guess first (observed: 'hint' at rung 3 with 0 attempts gives rung 2, not revealed; with 1 attempt gives rung 4, revealed). The same guard returns rung 2 for a learner already on rung 4 with 0 attempts who says anything.
  4. Observed defect: the function never compares the transcript with the target answer, so a learner who says the right answer gets the same reply as one who says a wrong one: 'the nucleus' at rung 2 stays on rung 2 and asks for the answer again, and the word 'answer' alone counts as a hint request, so 'the answer is mitochondria' moves from rung 1 to rung 2 and shows the first letter of the word the learner just said.
  5. Observed defect: the hint words are matched with an ASCII word boundary and the straight apostrophe only: 'I don't know' moves up (rung 2 to 3), 'I don' followed by a curly apostrophe and 't know' does not (stays on rung 2, the phone keyboard default), and Arabic text such as the phrase for 'I do not know' never matches (stays on rung 1).
  6. Observed defect: any rung outside 1 to 4 is not rejected: 0, 9, -3 and NaN with one attempt all return rung 4 with the answer revealed (the default branch is the full answer); a negative attempt count (-1) also passes the guard and reveals; an empty target at rung 4 reveals an empty string in quotes. The voice route's schema blocks these (rung 1 to 4, attempts 0 or more), so today it is a core level gap only.
  7. Observed: the rung 1 reply, the rung 2 reply and the rung 3 reply do not depend on how many times the learner already saw them: a learner who says something plain gets the same text each time, with no variation.
  8. Rule: the turn first checks the learner's words against the target (a normalized match, see SQB-002); a match returns a praise line, `revealedAnswer: false`, `solved: true` and ends the ladder; a near match (edit distance of 1 to 2 on a target of 6 characters or more) returns 'close, check the spelling'.
  9. Rule: the hint request list is a set of phrases per language (English and Arabic in v1), compared after normalizing apostrophes (straight and curly), case and Arabic marks; the word 'answer' alone is not a hint request, but 'tell me the answer' and 'just tell me' are.
  10. Rule: `currentRung` is clamped to 1 to 4 and `attemptCount` to 0 or more; a `NaN` is treated as the lowest value; an empty target returns an error to the caller, never a reveal.
  11. Rule: attempts are counted by the caller for each substantive learner turn that is not a hint request and not empty, and the count is sent with the turn; the reveal needs at least 1.
  12. Rule: at rung 4 the reply asks the 'why' question once; a further turn returns the closing line and `done: true`.
- **Data:** Turn input: context (topic, prompt, targetAnswer, optional explanation), userTranscript, currentRung (1 to 4), attemptCount (0 or more). Output: spokenReply, nextRung, revealedAnswer; proposed `solved` and `done` (booleans).
- **API and events:** `evaluateSocraticTurn(input)` (exists in core); used by `POST /api/tutor/voice-session` (exists, read in part).
- **UI:** A spoken and written reply, a rung indicator of four dots, a 'Hint' button that sends the hint phrase, and a 'close, check the spelling' reply line.
- **Repo placement:** packages/core/src/socratic-ladder.ts (exists); tests packages/core/tests/socratic-ladder.test.ts (exists, not read)
- **Dependencies:** SQB-002, SQB-003
- **Acceptance:**
  - [ ] 'the nucleus' at rung 2 does not reveal and the ladder stays.
  - [ ] The right answer ends the ladder with praise.
  - [ ] A reveal at rung 3 with 0 attempts returns rung 2.
  - [ ] A curly apostrophe 'don't know' moves up one rung.
  - [ ] The Arabic phrase for 'I do not know' moves up one rung.
  - [ ] `currentRung` 9 returns an error or rung 4 only when attempts are 1 or more and the input was clamped.
  - [ ] An empty target never reveals.
- **Test plan:** Tests (core): `initial_empty_returns_rung_1`, `hint_from_1_gives_rung_2_with_first_letter`, `hint_at_3_attempts_0_returns_rung_2_guard`, `hint_at_3_attempts_1_reveals`, `answer_word_counts_as_hint_today` (documents), `answer_word_alone_not_hint` (fails today), `right_answer_not_checked_today` (documents), `right_answer_ends_ladder` (fails today), `straight_apostrophe_dont_know_moves_up`, `curly_apostrophe_dont_know_ignored_today` (documents), `curly_apostrophe_dont_know_moves_up` (fails today), `arabic_dont_know_ignored_today` (documents), `arabic_dont_know_moves_up` (fails today), `rung_9_reveals_today` (documents), `rung_9_clamped` (fails today), `nan_rung_reveals_today` (documents), `negative_attempts_reveal_today` (documents), `negative_attempts_clamped` (fails today), `empty_target_reveals_empty_today` (documents), `empty_target_errors` (fails today), `rung_4_attempts_0_asks_for_guess`.
- **Sources:** `packages/core/src/socratic-ladder.ts` (read in full), `apps/web/src/server/handlers/tutor/voice-session/route.ts` (lines 1 to 30, 85 to 160: the request schema with `currentRung` 1 to 4 and `attemptCount` at least 0, the offline turn and the model prompt rule for rung 4), and the core test file `packages/core/tests/socratic-ladder.test.ts` (existence only; not read); outputs were observed by running a copy of the module (Node 22, type stripping, not the repo test runner). Files 25/249 and 26/171 mention the module in general terms; these entries add observed behavior only. The header names two learning science papers; repo text, unverified, not used as sources.
- **Baseline:** `[x]` the four rungs, the opening, the hint rule and the zero attempt guard exist (read, run); an answer check, language aware hint phrases, input clamping, an empty target error and a solved flag are `[ ]`; observed defects: the answer is never checked, 'answer' counts as a hint, curly apostrophes and Arabic miss, out of range input reveals.
- **Arabic and RTL:** Hint phrases and replies exist in Arabic; matching removes marks and normalizes alef and teh marbuta forms before comparing; replies are written right to left.

### SQB-002 The cloze and the structural hint: how much of the answer they give away

- **Parent / sub-features:** SQB-001.
- **What it does:** The masked answer shown at rung 3 and the first letter and length shown at rung 2.
- **Rules and edge cases:**
  1. Observed (the dash is a horizontal bar character, U+2015, shown here as a bar): 'Photosynthesis' gives the first 4 letters and 10 bars (14 characters); 'Cellular Respiration' gives 'Cellular' then the first 3 letters of the rest and 8 bars; 'Go' gives 'G' and 3 bars (4 characters, longer than the word); 'a' gives 'a' and 3 bars; 'ATP synthase' gives 'ATP syn' and 5 bars; 'New York City' gives 'New' and 'Yor' and 6 bars; empty or blank text gives six low lines (underscores).
  2. Observed: the first word is always shown whole, so a two word answer whose first word is the hard part ('ATP synthase') gives away half of it; a one word answer shows up to 4 letters (a third of the length, minimum 1, maximum 4).
  3. Observed: the number of bars is the rest of the length with a floor of 3, so the cloze of a short answer is longer than the answer and does not show the true length, while rung 2 says 'about N characters' with the exact length; the two rungs disagree on what the learner is told.
  4. Observed: a target in Arabic works with the same cut ('الميتوكوندريا' gives the first 3 letters and 9 bars); the cut is by code unit, so a base letter and its mark (or a letter with a combining mark) can be split, and the first letter at rung 2 is taken with `charAt(0)` then upper cased, which does nothing for Arabic and takes only the first code unit of an emoji or a character outside the basic plane (by reading; the Arabic case was run).
  5. Verified (by reading): the cloze uses the horizontal bar character in code; the spec copy rule says no long dashes, so the bar is replaced by a plain underscore in text shown or spoken.
  6. Rule: the cloze reveals at most 30 percent of the letters (rounded down, at least 1) in total across all words, never a whole word, and the count of masks equals the count of hidden letters, so the length is true and short answers are not padded.
  7. Rule: the cut is by grapheme (a letter with its marks counts as one) so no mark is split from its base; words are split on spaces and on hyphens.
  8. Rule: rung 2 gives the first letter, the number of letters and the number of words, in that order; the number is exact, not 'about'.
  9. Rule: spoken output reads the cloze as 'blank' for each run of masks, so a screen reader and the voice do not read a line of underscores.
  10. Rule: an answer of 3 letters or fewer skips rung 3 (the cloze would give most of it away) and goes from rung 2 to rung 4.
- **Data:** No stored field; the cloze is computed on each turn from the target.
- **API and events:** `buildAnswerCloze(target)` (exists in core).
- **UI:** The cloze shown in a monospace style with underscores, a letter count chip, and a 'spoken as' line for tests.
- **Repo placement:** packages/core/src/socratic-ladder.ts (exists)
- **Dependencies:** SQB-001
- **Acceptance:**
  - [ ] 'Photosynthesis' shows 4 letters and 10 masks (30 percent of 14 letters, rounded down).
  - [ ] 'Go' skips rung 3.
  - [ ] 'ATP synthase' shows at most 3 of the 11 letters.
  - [ ] An Arabic target is cut by grapheme with no mark split.
  - [ ] The cloze has the same length as the target.
  - [ ] The spoken form has no run of underscores.
- **Test plan:** Tests (core): `cloze_photosynthesis_4_letters_10_bars`, `cloze_two_words_shows_first_word_whole_today` (documents), `cloze_30_percent_cap` (fails today), `cloze_go_longer_than_word_today` (documents), `cloze_length_equals_target` (fails today), `cloze_empty_is_six_underscores`, `cloze_arabic_cut_by_code_unit_today` (documents), `cloze_arabic_cut_by_grapheme` (fails today), `rung_2_says_about_today` (documents), `rung_2_exact_count` (fails today), `short_answer_skips_rung_3` (fails today), `cloze_spoken_as_blank` (fails today), `cloze_has_no_long_dash` (fails today).
- **Sources:** `packages/core/src/socratic-ladder.ts` (read in full), `apps/web/src/server/handlers/tutor/voice-session/route.ts` (lines 1 to 30, 85 to 160: the request schema with `currentRung` 1 to 4 and `attemptCount` at least 0, the offline turn and the model prompt rule for rung 4), and the core test file `packages/core/tests/socratic-ladder.test.ts` (existence only; not read); outputs were observed by running a copy of the module (Node 22, type stripping, not the repo test runner). Files 25/249 and 26/171 mention the module in general terms; these entries add observed behavior only. The header names two learning science papers; repo text, unverified, not used as sources.
- **Baseline:** `[x]` a cloze with a prefix and bars, a first letter hint and the empty case exist (read, run); a letter cap, a true length, grapheme cuts, an exact count, a short answer rule and a spoken form are `[ ]`; observed defects: a short answer gets a longer cloze, the first word is shown whole, the cut is by code unit.
- **Arabic and RTL:** Arabic targets are cut by grapheme and shown right to left with masks after the visible letters; the first letter hint names the letter, not the form of the letter.

### SQB-003 The voice route around the ladder: input limits, the reveal rule and the offline reply

- **Parent / sub-features:** SQB-001.
- **What it does:** What the route adds on top of the core function and where the limits of the two disagree.
- **Rules and edge cases:**
  1. Verified (by reading): the request schema accepts `currentRung` as an integer from 1 to 4 (default 1) and `attemptCount` as an integer of 0 or more (default 0), so the core level gaps in SQB-001 (rung 9, negative attempts) cannot come in through the route.
  2. Verified (by reading): the route runs the core function as an offline turn first and uses a model prompt otherwise; the prompt text says the full solution is allowed only at rung 4 with at least one attempt (the same rule as the core guard), and the opening is limited to one question of under 40 words.
  3. Verified (by reading): `attemptCount` is supplied by the caller; the route cannot tell a real attempt from a client that sends 1 at the start, so the guard is only as strong as the client (the same client trust gap as the games route).
  4. Verified (by reading): the model output is not checked against the guard; a model reply at rung 2 could still contain the answer (not tested; no model call was made).
  5. Rule: the route counts attempts itself from the stored turns of the session (a turn counts when it is not empty and not a hint request), and ignores the number sent by the client.
  6. Rule: the server checks the reply text of a model turn for the target answer when the rung is below 4 and replaces the reply with the offline reply when it contains the target (a normalized check, spaces and case ignored).
  7. Rule: the session keeps at most 40 turns and the rung and attempts are stored with the session, so a refresh does not reset the ladder.
  8. Rule: the offline turn is the default when no model is configured, and the answer shows which mode answered (`mode: offline` or `mode: model`) so tests can tell.
- **Data:** Session record (proposed, migration 091 placeholder): `tutor_sessions(id, card_id, rung, attempts, turns_json, updated_at)`; response fields `spokenReply`, `nextRung`, `revealedAnswer`, `mode`.
- **API and events:** Existing `POST /api/tutor/voice-session` (read in part). Proposed fields `mode` and a server side attempt count.
- **UI:** A rung indicator, a reply line, a mic button, and a small 'offline tutor' label.
- **Repo placement:** apps/web/src/server/handlers/tutor/voice-session/route.ts (exists)
- **Dependencies:** SQB-001
- **Acceptance:**
  - [ ] A request with `currentRung` 9 returns 400.
  - [ ] A client that sends `attemptCount` 3 on turn 1 gets the zero attempt guard.
  - [ ] A model reply that contains the target at rung 2 is replaced.
  - [ ] After a page refresh the rung is the same.
  - [ ] The response says which mode answered.
- **Test plan:** Tests (web; the repo has route tests for the cognitive routes, not read for this one): `rung_9_returns_400`, `attempts_negative_returns_400`, `client_attempts_ignored_server_counts` (fails today), `client_attempts_trusted_today` (documents, by reading), `model_reply_with_target_replaced_below_rung_4` (fails today), `session_keeps_rung_after_refresh` (fails today), `session_capped_at_40_turns`, `response_has_mode_field` (fails today), `offline_turn_used_without_model`.
- **Sources:** `packages/core/src/socratic-ladder.ts` (read in full), `apps/web/src/server/handlers/tutor/voice-session/route.ts` (lines 1 to 30, 85 to 160: the request schema with `currentRung` 1 to 4 and `attemptCount` at least 0, the offline turn and the model prompt rule for rung 4), and the core test file `packages/core/tests/socratic-ladder.test.ts` (existence only; not read); outputs were observed by running a copy of the module (Node 22, type stripping, not the repo test runner). Files 25/249 and 26/171 mention the module in general terms; these entries add observed behavior only. The header names two learning science papers; repo text, unverified, not used as sources.
- **Baseline:** `[~]` input validation, an offline turn and a model prompt that repeats the reveal rule exist (read in part); a server side attempt count, a reply check, a stored session and a mode field are `[ ]`; observed defect by reading: the attempt count is client supplied.
- **Arabic and RTL:** The tutor answers in the language of the card; the offline replies exist in English only today (the core strings are English literals), so an Arabic learner gets English replies offline; translated reply templates are required.
