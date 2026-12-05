# 18.75 Reading chunks and the highlight queue

**Status:** reachable - `apps/web/src/server/handlers/reading/highlights/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the daily reading chunk, the highlight resurfacing queue and the highlight candidate extractor. Outputs were observed by running a copy of the module on a fixed clock, not the repo test runner. Observed defects: NaN inputs give NaN chunks, a bad review date gives a NaN weight, a weak new highlight outranks a recently kept one, a highlight just seen returns the same day, and the extractor does not split Arabic or lowercase text.

### HRS-001 Daily reading chunk: words per day and position

- **Parent / sub-features:** HRS-000 incremental reading and highlight resurfacing. Children HRS-002, HRS-003.
- **What it does:** The pure function that cuts a long text into a chunk for today and records how far the learner has read.
- **Rules and edge cases:**
  1. Verified: the text is split on white space; the chunk starts at `floor(position / 100 * total words)` and holds `wordsPerDay` words (default 800); the next position is `toWord / total * 100`; `done` is true when the chunk reaches the last word.
  2. Observed on a 2000 word text with 800 words a day from position 0: chunk 1 is words 0 to 800 and the next position is 40.0 percent; chunk 2 is 800 to 1600 and 80.0; chunk 3 is 1600 to 2000 (400 words) and 100.0 and done; a fourth call returns an empty chunk at 2000 to 2000 and done, with no error.
  3. Observed: an empty source returns an empty done chunk with position 100.
  4. Observed: a day size of 0 or a negative number gives a chunk of 1 word; 7.9 gives 7 words; a position of 150 is clamped to 100 (start at word 2000, nothing left).
  5. Observed defect: a day size of NaN gives a chunk of NaN words, and a position of NaN gives a start of NaN; the page would show an empty chunk and store NaN as the position. The inputs come from stored settings, so a bad value is possible.
  6. Verified in `updateSource`: a saved position is rounded to a whole percent (`Math.round`) and the column is an integer, so on a 100,000 word text one percent is 1000 words and a resume point can be off by up to 500 words; reading the chunk position back from the stored percent cannot give the exact word. Saving a position also sets the last read time, sets status `done` at 100 or more, and moves `queued` to `reading` (by reading, not run).
  7. Verified: the splitter uses white space only, so Arabic and other space separated scripts work; text in scripts written without spaces (Chinese, Japanese) is one word per paragraph and the day size becomes a count of paragraphs (a limit, not tested here beyond reading).
  8. Verified: a chunk may start or end in the middle of a sentence or a paragraph, and the text is re-joined with single spaces, so paragraph breaks and Markdown structure are lost in the chunk (observed by the join in the code, a chunk is plain text).
  9. Rule: a day size outside 50 to 5000 words, or not a whole number, is refused at the setting with a message; the function itself treats an invalid value as the default 800, never NaN.
  10. Rule: a position outside 0 to 100 or not a number is treated as 0 on read, and the stored value is repaired the next time the learner reads.
  11. Rule: a chunk ends at the end of the sentence nearest the limit (up to 100 words over or under), and the next chunk starts at the next sentence; the position is stored as a word offset (integer) as well as a percent.
  12. Rule: the chunk keeps paragraph breaks and headings by cutting the original text between offsets rather than re-joining words.
  13. Rule: a 'read one more chunk' action is allowed after the day's chunk is done and does not change the day size.
- **Data:** Stored today: `sources.position` (percent). Proposed `sources.position_word` (integer) and a setting `reading.words_per_day` (integer 50 to 5000, default 800) (migration 089 placeholder).
- **API and events:** `nextFragment(source, wordsPerDay)` (exists in core and is called by the db repo).
- **UI:** A daily chunk card with the words count, a progress line and a mark as read control; a done state.
- **Repo placement:** packages/core/src/reading.ts (exists)
- **Dependencies:** HRS-002, HRS-003
- **Acceptance:**
  - [ ] The 2000 word text gives chunks of 800, 800 and 400 words.
  - [ ] A fourth call returns done with no text and no error.
  - [ ] A day size of NaN uses 800.
  - [ ] A position of NaN reads from the start.
  - [ ] A chunk ends on a sentence end within 100 words of the limit.
  - [ ] Paragraph breaks survive in the chunk.
- **Test plan:** Tests (core; the existing cases cover an empty source, 800 words from position 0 and done at the end): `chunks_2000_words_800_800_400`, `fourth_call_empty_done`, `empty_source_position_100`, `day_size_0_gives_one_word_today` (documents), `day_size_nan_gives_nan_today` (documents), `day_size_nan_uses_800` (fails today), `position_nan_gives_nan_today` (documents), `position_nan_reads_from_start` (fails today), `position_150_clamped_to_100`, `fractional_day_size_floors`, `chunk_ends_on_sentence_within_100_words` (fails today), `chunk_keeps_paragraph_breaks` (fails today), `cjk_no_spaces_one_word_per_paragraph_documented`, `arabic_words_split_on_spaces`.
- **Sources:** `packages/core/src/reading.ts` (all 215 lines), `packages/db/src/repos/reading.ts` (lines 215 to 260, `listHighlights` and `resurfaceHighlightsQuery`), `apps/web/src/server/handlers/reading/highlights/route.ts` (all 88 lines) and the case names in `packages/core/tests/reading.test.ts` (11 cases); the quoted outputs come from running a copy of `reading.ts` here (Node 22, type stripping, a fixed clock of 2026-11-30 12:00 UTC, not the repo test runner), so they are observed results on the stated inputs. Repo comments name other products as models for these rules; those comments are repo text and are not used as sources here.
- **Baseline:** `[x]` the chunker and 3 core cases exist (read and run); input checks, sentence aligned ends, paragraph preserving cuts and the integer position are `[ ]`; one observed defect with NaN inputs.
- **Arabic and RTL:** Arabic splits on spaces correctly (observed); the chunk card mirrors in right to left and shows counts in the user's digit set.

### HRS-002 Resurfacing queue: weights and a few surprises

- **Parent / sub-features:** HRS-001, HRS-003.
- **What it does:** How saved highlights are ranked for the daily list, with observed weights.
- **Rules and edge cases:**
  1. Verified formula: `weight = strength * exp(-days since review * ln 2 / 14) * triage factor`, plus 0.5 when the highlight was never reviewed, limited to 0 to 1; discarded highlights are left out; kept highlights have a factor 1.25; a never reviewed highlight uses a decay of 0.5; ties are broken by the lower id; the queue size is 10 (the route accepts 1 to 50).
  2. Observed with strengths and ages (days since review) at a fixed clock: id 2 kept, strength 1, reviewed today: 1.000; id 3 new triage, strength 1, today: 1.000; id 1 never reviewed, strength 0.5: 0.750; id 9 never reviewed, strength 0.1: 0.550; id 7 kept, strength 0.5, 3 days: 0.539; id 4 strength 0.5, 14 days: 0.250 (one half life); id 5 strength 0.5, 28 days: 0.125; id 6 strength 0.9, 60 days: 0.046; id 8 discarded: absent.
  3. Observed consequence: a never reviewed highlight with a very low strength (0.1, weight 0.550) ranks above a kept highlight seen 3 days ago (0.539), and a highlight reviewed today with strength 1 is at the top of the list again (1.000, ranked first by id), so something just seen comes back at once, on the same day.
  4. Observed: a kept highlight with strength 1 falls below 0.1 after about 51 days without review (`ln(1.25 / 0.1)` over the decay rate).
  5. Observed: the passive bump when a highlight is shown adds 0.05 up to 1: from 0.5 the strengths are 0.55, 0.60 and so on to 1.00 after 10 views; a highlight can reach full strength by being seen, without any recall by the learner.
  6. Observed: triage keep adds 0.15 (0.9 becomes 1.0, capped); discard multiplies by 0.25 (0.9 becomes 0.225) and sets the state to 2.
  7. Observed defect: a review date that is not a valid date string gives a weight of NaN, and sorting with NaN weights is unreliable, so one bad row can scramble the list; a review time in the future (clock skew) is treated as 0 days (weight 0.500 for strength 0.5 and a recent review), which is safe.
  8. Verified: the db query reads all highlight rows, ranks them in memory, and looks up the source title one row at a time for the top results; it passes the real clock unless a test supplies one. The route's resurface mode does not change strength (a comment says reading must not inflate memory) and the client posts the seen ids to apply the bump.
  9. Verified: the strength of a highlight is a weight for the list, not a measure of what the learner remembers; no recall is asked and no answer is recorded.
  10. Rule: a highlight shown today is not eligible again until the next calendar day (a `last_shown_on` date, not the review time).
  11. Rule: the never reviewed bonus is 0.5 only for highlights with strength 0.3 or more; a weaker new highlight starts at its own weight.
  12. Rule: a bump counts at most once per highlight per day, and the strength shown to the learner is labeled 'how often you have kept this', not 'how well you know it'.
  13. Rule: an invalid or missing review date is treated as never reviewed and logged once.
  14. Rule: the learner can snooze a highlight for 7, 30 or 90 days, which sets `snoozed_until` and removes it from the queue until then.
- **Data:** Stored today: `highlights.strength` (real 0 to 1, default 0.5), `last_reviewed_at` (text), `triaged` (0, 1, 2). Proposed `last_shown_on` (date text), `snoozed_until` (date text) (migration 090 placeholder).
- **API and events:** `resurfaceHighlights`, `triageUpdate`, `resurfaceSeen` (exist in core); `GET /api/reading/highlights?mode=resurface&limit=`, `POST {seenIds}`, `PATCH {id, action}` (exist).
- **UI:** A daily highlights list with keep, discard and snooze controls and the source title under each.
- **Repo placement:** packages/core/src/reading.ts, packages/db/src/repos/reading.ts, apps/web/src/server/handlers/reading/highlights/route.ts (exist)
- **Dependencies:** HRS-001, HRS-003
- **Acceptance:**
  - [ ] The nine highlight sample ranks 2, 3, 1, 9, 7, 4, 5, 6 with the listed weights.
  - [ ] A highlight shown today does not come back the same day.
  - [ ] A bad date string does not give NaN.
  - [ ] A snoozed highlight stays out for its period.
  - [ ] A discarded highlight never appears.
  - [ ] The strength label says what it measures.
- **Test plan:** Tests (core; the existing cases cover leaving out discards, unreviewed first, the 1.25 boost, keep, discard and the passive bump): `weights_nine_row_sample` (the nine values above to 3 places), `weak_new_outranks_recent_kept_today` (documents 0.550 over 0.539), `shown_today_returns_same_day_today` (documents), `shown_today_not_eligible_again` (fails today), `half_life_14_days_0_250`, `kept_s1_below_0_1_after_51_days`, `seen_bump_ten_views_to_1_00`, `seen_bump_once_per_day` (fails today), `keep_0_9_caps_1`, `discard_0_9_gives_0_225`, `bad_date_nan_today` (documents), `bad_date_treated_as_never_reviewed` (fails today), `future_review_time_clamped_to_zero_days`, `snooze_removes_until_date` (fails today), `tie_lower_id_first`; route: `resurface_mode_does_not_change_strength`.
- **Sources:** `packages/core/src/reading.ts` (all 215 lines), `packages/db/src/repos/reading.ts` (lines 215 to 260, `listHighlights` and `resurfaceHighlightsQuery`), `apps/web/src/server/handlers/reading/highlights/route.ts` (all 88 lines) and the case names in `packages/core/tests/reading.test.ts` (11 cases); the quoted outputs come from running a copy of `reading.ts` here (Node 22, type stripping, a fixed clock of 2026-11-30 12:00 UTC, not the repo test runner), so they are observed results on the stated inputs. Repo comments name other products as models for these rules; those comments are repo text and are not used as sources here.
- **Baseline:** `[x]` the queue, triage and bump with 11 core cases exist (read and run); one a day rule, the bonus limit, per day bump limits, date repair and snooze are `[ ]`; one observed defect for bad dates.
- **Arabic and RTL:** Highlight text is shown as stored with its own direction; the control labels and the strength label need Arabic.

### HRS-003 Highlight candidates from text: what the heuristic finds

- **Parent / sub-features:** HRS-001, HRS-002.
- **What it does:** The rule based extractor that proposes highlights from a source without any model call. Observed on real sentences.
- **Rules and edge cases:**
  1. Verified: the text is flattened to single spaces and split after `.`, `!` or `?` when the next character is a Latin capital letter, a digit, a quote or an opening bracket; sentences of 30 to 400 characters are kept; each gets 2 points per cue phrase found (21 English cues such as 'because', 'therefore', 'research shows', 'percent', 'the key', '%'), 1.5 for any digit and up to 1 for an early position; sentences under 2 points are dropped; the top ones (8 by default through the route, 50 at most) are returned in text order.
  2. Observed on an English sample of five sentences: the three with cues were returned ('Research shows ... 30 percent ...', 'The key idea is ... because ...', 'Therefore we conclude the principle always holds ...') and the two without were not.
  3. Observed defect: Arabic text is not split (the next sentence must start with a Latin capital letter or digit); an Arabic paragraph of three sentences under 400 characters is returned as one candidate (it scored only through the digit and the early position), and an Arabic paragraph over 400 characters is dropped by the length rule (by reading, not run). Cue words are English only, so no Arabic sentence ever scores on meaning.
  4. Observed defect: lowercase text is not split either: three lowercase sentences came back as one joined candidate, so a text without capital letters after periods (some transcripts, notes, captions) gives long glued candidates.
  5. Observed: a single 1000 character sentence is dropped (over 400) and a quoted sentence is split correctly when it starts with a quote mark; an abbreviation such as 'Dr.' followed by a capital name splits there (the short pieces are then dropped by the 30 character rule, so the effect is small).
  6. Observed defect: a count of 0 returns none (fine), a negative count (-1) returns all but the last candidate through `slice(0, -1)`; the route limits the count to 1 to 50, so this is reachable only from other callers.
  7. Verified: the extractor never reads the user's own selection and keeps no location in the text; the result is a list of sentences (strings) and the db stores them as new highlights in triage state 0.
  8. Verified: the route extracts from the request text or the whole source content; for a long source the whole content is scanned in one pass (cost not measured here).
  9. Verified: there is no check for duplicate highlights; running the extraction twice on one source creates the same sentences again (by reading the route: it creates rows for every candidate; the repo function that creates them was not read for a duplicate check, unverified).
  10. Rule: sentence splitting uses a Unicode aware rule: after `.`, `!`, `?`, the Arabic question mark `؟` and the Arabic full stop, whatever the next letter case, with a list of abbreviations that do not end a sentence for English (Dr, Mr, Mrs, Ms, Prof, e.g, i.e, vs, etc).
  11. Rule: cues live in a language table (English now, Arabic added by a native speaker, each with a test fixture); a source with no cue table for its language falls back to digits and position only and the UI says 'suggestions for this language are basic'.
  12. Rule: the candidate length window is 30 to 400 characters for Latin text and 20 to 300 for Arabic (shorter words per character; proposal, to be tuned on fixtures).
  13. Rule: a candidate that equals or contains an existing highlight of the same source is skipped, and the result says 'N new, M already saved'.
  14. Rule: the learner can mark a candidate not useful, and the cue weights stay fixed (no learning from it in the first version).
- **Data:** Stored today: `highlights.text`, `source_id`, `created_at`; proposed `highlights.origin` (`manual` or `suggested`).
- **API and events:** `extractHighlightCandidates(text, max)` (exists); `POST /api/reading/highlights` with `sourceId`, optional `text` and `max` 1 to 50 (exists).
- **UI:** A suggestions list with keep and discard, a note when the language is basic, and a count of new and already saved.
- **Repo placement:** packages/core/src/reading.ts (exists)
- **Dependencies:** HRS-001, HRS-002
- **Acceptance:**
  - [ ] A three sentence Arabic paragraph gives three candidates, not one.
  - [ ] A lowercase text is split at periods.
  - [ ] A second extraction of the same source creates no repeated rows.
  - [ ] `max` -1 returns nothing.
  - [ ] A source in a language with no cue table shows the basic suggestions note.
  - [ ] The English sample returns the same three sentences as today.
- **Test plan:** Tests (core; the existing cases cover cue scoring and the length window): `en_sample_returns_three_cue_sentences`, `arabic_paragraph_one_candidate_today` (documents), `arabic_paragraph_split_into_three` (fails today), `arabic_question_mark_ends_sentence` (fails today), `lowercase_text_glued_today` (documents), `lowercase_text_split` (fails today), `long_1000_char_sentence_dropped`, `quote_start_sentence_kept`, `abbreviation_dr_does_not_split` (fails today), `max_negative_returns_all_but_last_today` (documents), `max_negative_returns_none` (fails today), `duplicate_extraction_creates_no_rows` (route, fails if repeated), `cue_table_language_fallback_note`, `window_30_400_latin_20_300_arabic`.
- **Sources:** `packages/core/src/reading.ts` (all 215 lines), `packages/db/src/repos/reading.ts` (lines 215 to 260, `listHighlights` and `resurfaceHighlightsQuery`), `apps/web/src/server/handlers/reading/highlights/route.ts` (all 88 lines) and the case names in `packages/core/tests/reading.test.ts` (11 cases); the quoted outputs come from running a copy of `reading.ts` here (Node 22, type stripping, a fixed clock of 2026-11-30 12:00 UTC, not the repo test runner), so they are observed results on the stated inputs. Repo comments name other products as models for these rules; those comments are repo text and are not used as sources here.
- **Baseline:** `[x]` the English cue extractor and 2 core cases exist (read and run); Unicode sentence splitting, an Arabic cue table, duplicate skipping, the `origin` field and negative count safety are `[ ]`; observed defects for Arabic and lowercase text; the duplicate behavior of the db write was not read.
- **Arabic and RTL:** This is the main Arabic gap: Arabic paragraphs are not split and no cue matches. An Arabic cue table written by a native speaker is a precondition for calling the feature supported.
