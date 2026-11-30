# 18.77 Highlight extraction, resurfacing and fragments observed

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed edge behavior of the highlight extractor, the resurface weight and the daily fragment in reading.ts, by running a copy of the real code. Observed defects: substring cues, split on titles, Arabic returns nothing, duplicates kept, NaN weights and sizes, a finished source returns an empty fragment.

### HLQ-001 The highlight extractor: what it picks, what it misses and where it breaks sentences

- **Parent / sub-features:** HLQ-000 highlight candidates. Children HLQ-002, HLQ-003.
- **What it does:** The rule based picker behind 'Extract highlights': it splits text into sentences, scores them by cue words and numbers, and keeps the best few.
- **Rules and edge cases:**
  1. Verified: a sentence is a candidate when it is 30 to 400 characters and scores at least 2; each cue found adds 2 (a list of 21 cues such as 'because', 'research shows', 'principle', 'percent', the percent sign, 'first', 'never', 'always'), a digit adds 1.5, and earlier sentences get a bonus of up to 1; the best `max` (default 8 through the route, 10 in core) are returned in reading order.
  2. Observed (4 sentences in, 2 out): a sentence with 'research shows' and 'because', and a sentence with 'the key' and 'percent' are kept; a sentence with no cue and no digit ('it rained today...') is dropped; two plain sentences give an empty list.
  3. Observed defect: cues match inside words: 'firstly' matches 'first' and 'Neverland' matches 'never', so both ordinary sentences were returned as highlights; a sentence with only the digits of a room number ('room 12 on the second floor') scores 1.5 plus the early bonus and is returned.
  4. Observed defect: the sentence split needs an upper case letter, a digit, a quote or a bracket after the full stop. 'Dr. Smith found that...' is split after 'Dr.', the 3 character piece is dropped (too short) and the sentence is returned as 'Smith found that e.g. sleep is important because memory consolidates.' with the title lost; a sentence followed by a lower case start is not split, so two sentences were returned as one candidate; Arabic full stops followed by an Arabic letter never split.
  5. Observed defect: for Arabic text the result is empty (all cues and the capital rule are English): an Arabic sentence about research and memory with a clear causal word gave no candidate.
  6. Observed defect: duplicates are kept: two identical sentences gave two identical candidates, and 5,000 repeats of one sentence gave 8 identical candidates in 46 ms.
  7. Observed: `max` of 0 gives an empty list, `max` of -1 drops the last candidate (slice with a negative end) and `NaN` gives an empty list; the route's schema limits `max` to 1 to 50, so these are core level gaps.
  8. Observed: a sentence over 400 characters is dropped whole (a 100 word sentence gave nothing); long definitions are never offered.
  9. Rule: cues match whole words (word boundary, with the percent sign allowed) and the cue list is per language: English, plus an Arabic set in v1 (words for because, therefore, definition, research shows, important, always, never, first, the key, percent).
  10. Rule: the splitter keeps a list of abbreviations (Dr, Mr, Mrs, Ms, Prof, e.g, i.e, vs, U.S, etc) and does not split after them; it splits at the full stop, the question mark, the exclamation mark, the Arabic question mark and the Arabic full stop followed by any letter.
  11. Rule: a digit adds the bonus only when the digits are 2 or more characters or a percent sign is near (so 'room 12' alone is not a cue; proposal).
  12. Rule: duplicates are removed (normalized, trimmed, case folded) before the cut; `max` is clamped to 1 to 50; sentences over 400 characters are cut at the last clause break before 400 instead of dropped.
  13. Rule: the response says how many sentences were seen and how many scored, so 'no highlights found' can say why.
- **Data:** No stored field in core. Candidate row (existing): text, source id, triage state, strength.
- **API and events:** `extractHighlightCandidates(text, max)` (exists in core); `POST /api/reading/highlights` with a source id (exists).
- **UI:** An 'Extract highlights' button, a result line 'Found 5 of 40 sentences', and an empty state that names the reason.
- **Repo placement:** packages/core/src/reading.ts (exists)
- **Dependencies:** HLQ-002, HLQ-003
- **Acceptance:**
  - [ ] 'firstly' alone does not make a highlight.
  - [ ] 'Dr. Smith found that...' keeps its title.
  - [ ] An Arabic paragraph with a causal word returns a candidate.
  - [ ] Two identical sentences return one.
  - [ ] `max` -1 is treated as 1.
  - [ ] A 420 character definition returns a cut candidate.
- **Test plan:** Tests (core): `cue_sentences_kept_plain_dropped`, `cues_match_inside_words_today` (documents: firstly, Neverland), `cues_match_whole_words` (fails today), `room_12_returned_today` (documents), `lone_small_digit_not_a_cue` (fails today), `dr_smith_title_lost_today` (documents), `abbreviation_not_split` (fails today), `lowercase_start_merges_sentences_today` (documents), `arabic_text_returns_nothing_today` (documents), `arabic_text_returns_candidates` (fails today), `duplicates_kept_today` (documents), `duplicates_removed` (fails today), `max_negative_drops_last_today` (documents), `max_clamped_1_to_50` (fails today), `max_nan_empty_today` (documents), `over_400_dropped_today` (documents), `over_400_cut_at_clause` (fails today), `five_thousand_repeats_fast` (46 ms observed; assert under 500 ms).
- **Sources:** `packages/core/src/reading.ts` (read in full: `nextFragment`, `resurfaceHighlights`, `triageUpdate`, `resurfaceSeen`, `extractHighlightCandidates`) and the route in `apps/web/src/server/handlers/reading/highlights/route.ts`; outputs were observed by running a copy of the module (Node 22, type stripping, not the repo test runner). Other files (25, 26 and 18/06) mention these functions in general terms; these entries add only observed edge behavior. The header comments name other products' reading features; repo text, not used as sources.
- **Baseline:** `[x]` the scorer, the length window, the cue list, the early bonus and the reading order result exist (read, run); whole word cues, abbreviation handling, Arabic support, duplicate removal, `max` clamping and long sentence cutting are `[ ]`; observed defects: substring cues, split on titles, Arabic returns nothing, duplicates kept.
- **Arabic and RTL:** Arabic sentences get their own cue set and splitter; candidates keep their direction; digits in Arabic-Indic form count as digits.

### HLQ-002 Resurface weight and triage: the numbers, and the bad date that sorts nowhere

- **Parent / sub-features:** HLQ-001.
- **What it does:** The daily queue of highlights to look at again and how keep and discard change a highlight.
- **Rules and edge cases:**
  1. Verified: the weight is strength times a decay with a 14 day half life times 1.25 for a kept highlight, capped to the range 0 to 1; a highlight never reviewed counts as half decayed plus a flat 0.5; discarded highlights are left out; ties go to the lower id; the default queue is 10.
  2. Observed (today 2026-11-30, strength 0.5 unless noted): never reviewed gives 0.75; reviewed 14 days ago gives 0.25 (half); kept, strength 0.9, reviewed today gives 1 (1.125 capped); discarded is absent; a review date in the future gives 0.5 (treated as reviewed just now, no decay).
  3. Observed defect: an unparseable review date gives a weight of `NaN`; the sort with NaN is not defined, so the highlight landed last here but its place depends on the runtime; it can also hide or surface the wrong items.
  4. Observed by the formula: a never reviewed highlight gets at least 0.5 whatever its strength (strength 0 still gives 0.5), which equals the weight of a kept highlight of strength 0.9 reviewed about 8 days ago, so new candidates crowd out older ones when many are added at once (an extract of 8 candidates takes 8 of the 10 queue slots).
  5. Observed: `limit` 0 and -1 give an empty queue (the negative end of the slice); the route clamps the limit to 1 to 50.
  6. Verified: keep sets state 1, adds 0.15 to strength (cap 1) and stamps the review time; discard sets state 2 and keeps a quarter of the strength (observed 0.4 gives 0.1); the review time is an ISO string from the clock passed in.
  7. Verified: seeing a resurfaced highlight adds 0.05 and stamps the time, without changing the triage state, and only through the explicit seen request (the route's GET does not change anything).
  8. Rule: an invalid review date counts as never reviewed and the repair is counted in the response; the weight is always finite.
  9. Rule: a future review date is treated as today and logged once; the queue never shows the same highlight twice in a row across two days unless the queue is shorter than 3.
  10. Rule: new candidates are limited to 3 of the 10 queue slots per day, so kept highlights keep their place.
  11. Rule: a discarded highlight can be restored from the list (state 0, strength 0.25) for 30 days.
- **Data:** Existing: triaged (0, 1, 2), strength (0 to 1), lastReviewedAt (ISO text, nullable). Proposed: a response field `repairedDates`; setting `reading.newPerDay` (default 3).
- **API and events:** `resurfaceHighlights`, `triageUpdate`, `resurfaceSeen` (exist in core); `GET ?mode=resurface&limit=` read only, `POST { seenIds }`, `PATCH { id, action }` (exist).
- **UI:** A daily queue card of up to 10 highlights with Keep, Discard and 'Seen' actions, and a restore link in the discarded filter.
- **Repo placement:** packages/core/src/reading.ts (exists)
- **Dependencies:** HLQ-001
- **Acceptance:**
  - [ ] A never reviewed highlight at strength 0.5 weighs 0.75.
  - [ ] A highlight with 'garbage' as its review date weighs a finite number and appears once.
  - [ ] Keep at 0.9 gives 1; discard at 0.4 gives 0.1.
  - [ ] An extract of 8 candidates fills at most 3 of the 10 slots.
  - [ ] `limit` -1 is treated as 1.
  - [ ] Restore sets state 0 and strength 0.25.
- **Test plan:** Tests (core): `never_reviewed_weight_0_75`, `fourteen_days_halves_weight`, `kept_boost_capped_at_1`, `discarded_excluded`, `future_review_date_no_decay_today` (documents), `invalid_review_date_gives_nan_today` (documents), `invalid_review_date_finite_weight` (fails today), `ties_by_lower_id`, `limit_negative_empty_today` (documents), `limit_clamped_to_1` (fails today), `keep_adds_0_15_capped`, `discard_quarter_strength_0_4_to_0_1`, `seen_adds_0_05_keeps_state`, `new_candidates_limited_to_3_slots` (fails today), `restore_after_discard` (fails today).
- **Sources:** `packages/core/src/reading.ts` (read in full: `nextFragment`, `resurfaceHighlights`, `triageUpdate`, `resurfaceSeen`, `extractHighlightCandidates`) and the route in `apps/web/src/server/handlers/reading/highlights/route.ts`; outputs were observed by running a copy of the module (Node 22, type stripping, not the repo test runner). Other files (25, 26 and 18/06) mention these functions in general terms; these entries add only observed edge behavior. The header comments name other products' reading features; repo text, not used as sources.
- **Baseline:** `[x]` the weight formula, the half life, the kept boost, triage and the seen nudge exist (read, run); a safe date, a limit clamp, a cap on new candidates and a restore are `[ ]`; observed defects: a bad date gives NaN, a future date means no decay, new items crowd the queue.
- **Arabic and RTL:** Highlight text in the queue keeps its own direction; labels are translated; the queue card mirrors in right to left.

### HLQ-003 The daily reading fragment: position, size and the NaN stall

- **Parent / sub-features:** HLQ-001.
- **What it does:** The chunk of a source to read today, cut by words from a stored percent position.
- **Rules and edge cases:**
  1. Verified: the position is a percent from 0 to 100 (clamped), the start word is the position share of the word count rounded down, the size is the words per day (default 800, at least 1), and the fragment says its first and last word, whether it is the end, and the position to store next.
  2. Observed: 5 words at position 50 with 0 per day gives the one word 'c' from word 2 to 3 and the next position 60 (a size of 0 becomes 1); 5 words, position 0, 2 per day gives 'a b' and next position 40; position 150 clamps to 100 and returns an empty text with `done: true` (a source read to the end shows nothing, not a finish message).
  3. Observed defect: a words per day of `NaN` gives `toWord` and `nextPosition` as `NaN` (null once saved as JSON) and an empty text, so a bad setting stalls the learner on one fragment and could store a null position; the route and settings code that pass the number were not read.
  4. Observed: an empty source returns position 100 and `done: true` at once; words are counted by splitting on white space, so a source of Arabic or English text counts words the same way, but Chinese text without spaces counts as one word per line (by reading).
  5. Verified: the position is stored as a percent of words, so it survives an edit that adds text at the end, but an edit at the start moves the learner's place by the size of the edit.
  6. Rule: the size is an integer from 50 to 5,000 (default 800); anything else uses the default; a `NaN` never reaches the calculation.
  7. Rule: reading to the end shows 'You finished this source' and offers to restart or archive, never an empty fragment.
  8. Rule: the stored place also keeps the word index and the first 20 characters of the next fragment, so an edit moves the place to the nearest match (proposal).
  9. Rule: a fragment never ends in the middle of a sentence when a full stop lies within 10 percent of the size past the end (proposal).
- **Data:** Existing: position (percent, real). Proposed: `position_word` (integer) and `position_anchor` (text of 20 characters; migration 091 placeholder); setting `reading.wordsPerDay` (50 to 5,000).
- **API and events:** `nextFragment(source, wordsPerDay)` (exists in core); the reading page's fragment read (not read in full).
- **UI:** A daily fragment card with the word range, a progress bar from the stored percent, a 'finished' state and a size setting.
- **Repo placement:** packages/core/src/reading.ts (exists)
- **Dependencies:** HLQ-001
- **Acceptance:**
  - [ ] `wordsPerDay` NaN uses 800.
  - [ ] A fragment of 2 words at position 0 stores 40 for a 5 word source.
  - [ ] Position 100 shows the finished state.
  - [ ] An empty source shows 'Nothing to read'.
  - [ ] Words per day 49 is replaced by 800.
- **Test plan:** Tests (core): `fragment_two_words_at_0_stores_40`, `size_zero_becomes_one_today` (documents), `size_out_of_range_uses_default` (fails today), `size_nan_stalls_today` (documents), `size_nan_uses_default` (fails today), `position_150_clamps_to_100_empty_text_today` (documents), `finished_state_message` (fails today), `empty_source_done_at_once`, `edit_at_start_moves_place_today` (documents, by reading), `anchor_restores_place_after_edit` (fails today).
- **Sources:** `packages/core/src/reading.ts` (read in full: `nextFragment`, `resurfaceHighlights`, `triageUpdate`, `resurfaceSeen`, `extractHighlightCandidates`) and the route in `apps/web/src/server/handlers/reading/highlights/route.ts`; outputs were observed by running a copy of the module (Node 22, type stripping, not the repo test runner). Other files (25, 26 and 18/06) mention these functions in general terms; these entries add only observed edge behavior. The header comments name other products' reading features; repo text, not used as sources.
- **Baseline:** `[x]` the percent position, the word cut, the size floor and the end flag exist (read, run); a size range, a finished state, a word anchor and sentence aware cuts are `[ ]`; observed defects: NaN size stalls with a null position, a finished source returns an empty fragment.
- **Arabic and RTL:** Words are split on white space and Arabic marks stay with their letters; the progress bar fills toward the reading end; the card is translated.
