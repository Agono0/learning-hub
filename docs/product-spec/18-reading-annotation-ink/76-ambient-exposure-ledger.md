# 18.76 Ambient exposure ledger

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover splitting reading text into words, coverage zones and the known word set, and promotion of often seen words to cards. Core outputs were observed by running a copy of the module, not the repo test runner; the db functions were read. Observed defects: Arabic with vowel marks disappears, empty and tiny texts are called effortless, UTC day boundaries and unparseable times affect promotion.

### EXL-001 Splitting text into words: Arabic with vowel marks disappears

- **Parent / sub-features:** EXL-000 ambient word ledger. Children EXL-002, EXL-003.
- **What it does:** How `tokenizeText` turns reading text into counted words, tested on English, Arabic, accented and Chinese or Japanese text.
- **Rules and edge cases:**
  1. Verified: the text is lowercased, every character that is not a letter, a digit, white space, an apostrophe or a hyphen is replaced by a space, the text is split on white space, apostrophes and hyphens at the ends of a word are trimmed, and words under 3 characters, in the 50 word English stop list, or made only of digits are dropped.
  2. Observed on `The cat's well-known don't 123 42nd U.S.A. café naïve`: `cat's`, `well-known`, `don't`, `42nd`, `café`, `naïve`; the dotted `U.S.A.` is gone (it splits into three one letter pieces, all dropped) and `123` is dropped.
  3. Observed defect: Arabic with vowel marks vanishes. `كَتَبَ الكتاب` returns only `الكتاب`: the marks (Unicode category M, not L) are turned into spaces, which cuts the word into single letters that are then dropped for length. Plain Arabic (`ذهب الولد إلى المدرسة صباحا و في`) works: `ذهب`, `الولد`, `إلى`, `المدرسة`, `صباحا` (the one and two letter words `و` and `في` are dropped by the length rule, which also drops real Arabic words such as `في`).
  4. Observed: Arabic has no stop list, so `إلى` and similar function words are counted as vocabulary; the English list also drops `say`, `get`, `go` and `one`, which can be content words.
  5. Observed: Chinese and Japanese text has no spaces, so a whole phrase is one token (`我喜欢学习` is one word); coverage and promotion on such text are meaningless.
  6. Observed: `C++` is not a token (`c`, too short), so technical terms with symbols are lost, and `-a-` or `--` give nothing.
  7. Verified: no stemming and no folding: `Book`, `books` and `booked` are three words; the Arabic article `ال` is part of the word, so `الكتاب` and `كتاب` are different words.
  8. Rule: marks are kept inside words (letter or mark or digit, not letter only), so `كَتَبَ` is one token and it can be matched to `كتب` by a separate fold key (ARS-001 style, marks removed for matching only; the displayed token keeps them).
  9. Rule: the length rule counts letters after removing marks and applies per script: at least 3 for Latin, at least 2 for Arabic (so `في` stays, as the stop list handles it), at least 1 for Chinese and Japanese characters.
  10. Rule: an Arabic stop list (proposal: about 40 function words such as `في`, `من`, `إلى`, `على`, `أن`, `هذا`) is added and the English list is reviewed so `say`, `get` and `go` stay unless the learner adds them.
  11. Rule: text in scripts without spaces is split by the platform word segmenter (`Intl.Segmenter`, availability on the target devices unverified) or is not counted and the screen says so.
  12. Rule: dotted abbreviations and symbol terms (`U.S.A.`, `C++`, `C#`) are kept as written when they are in a small allow pattern or in the learner's own list.
- **Data:** No stored field. The stop lists are constants; a per learner list is proposed as a settings key `exposure.stopwords` (array of strings).
- **API and events:** `tokenizeText(text, stopWords?)` (exists in core and exported).
- **UI:** A word list from the current text with the unknown words first; a note line when a script is not split into words.
- **Repo placement:** packages/core/src/exposure.ts (exists)
- **Dependencies:** EXL-002, EXL-003
- **Acceptance:**
  - [ ] `كَتَبَ الكتاب` returns two tokens.
  - [ ] `في` in Arabic text is dropped as a stop word, not by length.
  - [ ] `C++` stays a token with the symbol allow pattern.
  - [ ] `say` is kept as a word with the revised list.
  - [ ] A Chinese sentence is reported as not split into words, or is split into more than one token.
  - [ ] `books` and `book` remain two tokens until a stemmer is chosen (documented).
- **Test plan:** Tests (core; the repo test file `exposure.test.ts` was not read): `english_example_tokens` (cat's, well-known, don't, 42nd, café, naïve), `dotted_abbreviation_dropped_today` (documents), `plain_arabic_five_tokens`, `arabic_with_marks_vanishes_today` (documents), `arabic_with_marks_two_tokens` (fails today), `arabic_short_function_words_dropped_by_length_today` (documents), `arabic_stop_list_drops_fi`, `english_stop_drops_say_get_go_one_today` (documents), `chinese_phrase_one_token_today` (documents), `symbol_term_c_plus_plus_lost_today` (documents), `symbol_term_kept` (fails today), `only_digits_dropped`, `hyphen_apostrophe_trim`, `empty_and_null_input_empty_list`, `no_stemming_books_book_distinct`.
- **Sources:** `packages/core/src/exposure.ts` (224 lines), `packages/db/src/repos/exposure.ts` (191 lines), `packages/db/src/schema.ts` (`exposure_events`, from line 2152, indexes on `normalized` and `created_at`) and `packages/core/src/streaks.ts` (`dayKey`, a UTC bucket unless an offset is given); core outputs quoted here were observed by running a copy (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner), the db functions are by reading, not run. Folder 25 file 243 has one line entry on the same module; these entries add observed behavior only. The header comments cite vocabulary research (coverage of 95 to 98 percent, 5 to 16 encounters); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` tokenizing with the length, stop word and digit rules exists (read and run); mark safe Arabic, an Arabic stop list, script aware splitting and symbol terms are `[ ]`; observed defects: Arabic with vowel marks is dropped completely, short Arabic words are lost, Chinese or Japanese text is one token.
- **Arabic and RTL:** This entry is the Arabic fix: marks inside words, fold key for matching, a 2 letter minimum, and a stop list.

### EXL-002 Coverage zones: where the cut points fall and what counts as known

- **Parent / sub-features:** EXL-001, EXL-003.
- **What it does:** How `computeLexicalCoverage` and `getKnownTokensSet` decide that a text is too hard, right, or too easy.
- **Rules and edge cases:**
  1. Verified: coverage is `known running tokens / all running tokens` as a percent rounded to one decimal; below 95 the zone is `frustration`, from 95 to 98 inclusive `optimal`, above 98 `effortless`.
  2. Observed boundary cases with 5 known words: 94 of 100 known is 94 (frustration); 95 of 100 is 95 (optimal); 98 of 100 is 98 (optimal); 99 of 100 is 99 (effortless); 949 of 1000 is 94.9 (frustration); 950 of 1000 is 95 (optimal); 981 of 1000 is 98.1 (effortless).
  3. Observed: an empty token list returns coverage 100, zone `effortless` and zero counts: an empty text is called effortless; a 3 token text with all 3 known is also 100 and effortless, so tiny texts jump between zones with one word (1 unknown word in 3 gives 66.7, frustration).
  4. Observed: unknown words are listed by how often they occur, most first; ties keep the order of first appearance (`b` then `a` when both occur twice), which is not a rule anyone chose.
  5. Verified: coverage counts running tokens, repeats included, so one very frequent unknown word lowers it as much as many rare ones; the unique count is returned but not used in the zone.
  6. Verified (db, by reading): the known set is every normalized token with at least 5 recorded encounters (any days, any source) plus every `basic` card with a review state or later (`state` 2 or more) whose front is a single word; a word seen 5 times on one day is therefore known, even though promotion needs 3 days; a word seen in text and never learned counts as known, which raises coverage and can move a text from frustration to optimal without any study.
  7. Verified: card fronts are compared by `lower(trim(front))`, and a front with punctuation (`Hello!`) is stored as `hello!` while tokens normalize to `hello`, so that card never counts as known (by reading, not run); a card front with 2 words is skipped by design.
  8. Rule: the zone needs at least 100 running tokens; below that it returns `too_short` and no zone.
  9. Rule: 'known' has two levels, `learned` (a card at review state or later) and `seen` (5 or more encounters over at least 3 days, the same threshold as promotion); coverage is shown for both and the zone uses `learned` plus `seen` only when the learner turns it on.
  10. Rule: card fronts are compared by the same normalizer as tokens (EXL-001 fold key), so punctuation and Arabic marks do not hide a card.
  11. Rule: ties in the unknown list are broken by the word, in code point order, so two runs agree.
  12. Rule: the cut points 95 and 98 are settings with those defaults (they come from comments in the repo that cite research, not verified here), and a text's zone is shown with its percent.
- **Data:** No stored field; proposed settings keys `exposure.zoneLow` (95) and `exposure.zoneHigh` (98).
- **API and events:** `computeLexicalCoverage(tokens, knownSet)` (exists) and the db `getKnownTokensSet(db, minEncounters)` (exists, default 5).
- **UI:** A zone badge with the percent, the number of tokens, the top unknown words with counts and a 'known means' note.
- **Repo placement:** packages/core/src/exposure.ts and packages/db/src/repos/exposure.ts (exist)
- **Dependencies:** EXL-001, EXL-003
- **Acceptance:**
  - [ ] 95.0 percent is optimal and 94.9 is frustration.
  - [ ] 98.0 percent is optimal and 98.1 is effortless.
  - [ ] A text of 40 tokens returns `too_short`.
  - [ ] A word seen 5 times on one day is `seen` only after it also spans 3 days.
  - [ ] A card front `Hello!` marks `hello` as learned.
  - [ ] Two runs on the same text give the same unknown list order.
- **Test plan:** Tests (core and db; the repo tests were not read): `cut_points_94_95_98_99_of_100`, `cut_points_949_950_981_of_1000`, `empty_text_effortless_today` (documents), `empty_text_too_short` (fails today), `three_token_text_jumps_zone_today` (documents), `unknown_tie_order_first_seen_today` (documents), `unknown_tie_order_by_word` (fails today), `coverage_counts_repeats`, `known_set_five_encounters_one_day_today` (documents), `known_set_requires_three_days` (fails today), `known_set_includes_review_state_single_word_cards`, `known_set_skips_two_word_fronts`, `card_front_with_punctuation_not_matched_today` (documents), `card_front_normalized_match` (fails today), `zone_thresholds_from_settings`.
- **Sources:** `packages/core/src/exposure.ts` (224 lines), `packages/db/src/repos/exposure.ts` (191 lines), `packages/db/src/schema.ts` (`exposure_events`, from line 2152, indexes on `normalized` and `created_at`) and `packages/core/src/streaks.ts` (`dayKey`, a UTC bucket unless an offset is given); core outputs quoted here were observed by running a copy (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner), the db functions are by reading, not run. Folder 25 file 243 has one line entry on the same module; these entries add observed behavior only. The header comments cite vocabulary research (coverage of 95 to 98 percent, 5 to 16 encounters); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` coverage, zones and the known set exist (read; the core part run); minimum length, two levels of known, the shared normalizer, a tie break and settings are `[ ]`; observed defects: empty and tiny texts are called effortless, frequency alone makes words known, punctuated card fronts never match.
- **Arabic and RTL:** Arabic coverage depends on EXL-001; until the mark fix, texts with vowel marks report far too low a token count; the zone badge is mirrored in right to left.

### EXL-003 Promotion to a card: days, batches, and the day boundary

- **Parent / sub-features:** EXL-001, EXL-002.
- **What it does:** When a word seen in reading is offered for a flashcard, and how encounters are recorded and counted.
- **Rules and edge cases:**
  1. Verified: a word is offered when it has at least 5 encounters on at least 3 distinct calendar days (`PROMOTION_MIN_ENCOUNTERS` 5 and `PROMOTION_MIN_DAYS` 3); observed: 5 encounters over 3 days is eligible, 5 over 2 days is not, 4 over 4 days is not.
  2. Verified: the day of an encounter is the UTC date of its time (`dayKey` without an offset; the db counts `substr(created_at, 1, 10)`, the same UTC date); observed with a Cairo time zone: encounters at 23:30 and 23:40 UTC on Jan 1 and at 00:10, 00:20 and 00:30 UTC on Jan 2 count as 2 days, though in Cairo (UTC+2) they are all on the morning of Jan 2 (1 day); a learner's late evening in a western zone can also split in the other direction.
  3. Observed: a time that cannot be parsed falls back to its raw text as its day, so five records `a`, `b`, `c`, `d`, `e` count as 5 days and make the word eligible, and five identical bad values count as 1; a bad time should never help a word qualify.
  4. Verified: `recordExposure` stores the token as typed (trimmed) and the normalized form, an empty normalized form throws `exposure token is empty`; `recordExposureBatch` silently skips empty ones and stores every occurrence as its own row with the same timestamp, so a text that repeats a word 5 times in one batch makes 5 encounters (one day) at once.
  5. Verified: the schema limits are a token of 1 to 100 characters, a batch of 1 to 500 tokens (501 fails), a source type of reading, note or lesson, a source id that is a positive integer and a context snippet up to 500; observed: `{tokens:[501 items]}` fails, `{token:'  '}` fails, `{sourceType:'video'}` fails.
  6. Verified: the summaries list is grouped by the normalized word, most encounters first, then latest, and cut at the given limit (default 50, through `rowLimit`); a word that is already a card (by exact front match) is marked and not offered; the first and last seen times and the sample token (the alphabetically smallest spelling, `min`) are returned; there is no way to dismiss a word, so a rejected word is offered again at each visit.
  7. Rule: encounters are counted per source and per day, not per occurrence in one batch: the same word in one text counts as one encounter for that text (a limit of one per source id and day), so a long text cannot reach 5 at once.
  8. Rule: the day uses the learner's local day (the stored offset, as for streaks), the stored time stays UTC.
  9. Rule: an unparseable time is rejected when the event is recorded and never reaches the count.
  10. Rule: a dismissed word is stored (`dismissed_at`) and not offered again for 90 days (proposal) or until its encounters double.
  11. Rule: promotion creates a basic card with the context snippet as the example and links the first source; the word then shows as a card on the next read.
  12. Rule: the batch size of 500 is enforced on the server; a text with more tokens is sent in several batches and the call reports the number stored.
- **Data:** Existing `exposure_events` columns: id, token, normalized, source_type, source_id, context_snippet, created_at. Proposed (migration 091 placeholder): `dismissed_at` on a new table `exposure_words(normalized, dismissed_at)`, and a unique index on `(normalized, source_type, source_id, substr(created_at,1,10))`.
- **API and events:** Existing db functions `recordExposure`, `recordExposureBatch`, `getWordExposureSummaries`; the routes under `apps/web/src/server/handlers/` were not read (unverified).
- **UI:** A list of words ready to learn with the count, the days, the last context and buttons 'Make a card' and 'Not now'; an empty state saying how many more days are needed.
- **Repo placement:** packages/core/src/exposure.ts and packages/db/src/repos/exposure.ts (exist)
- **Dependencies:** EXL-001, EXL-002
- **Acceptance:**
  - [ ] 5 encounters over 3 days is offered; 5 over 2 days is not.
  - [ ] The same word 5 times in one text is 1 encounter.
  - [ ] Encounters at 23:30 UTC and 00:10 UTC on a Cairo learner's evening count as one day.
  - [ ] A record with an unparseable time is rejected.
  - [ ] A dismissed word is not offered for 90 days.
  - [ ] A batch of 501 tokens is refused with a clear message.
- **Test plan:** Tests (core and db; the repo test file was not read): `eligible_5_over_3_days`, `not_eligible_5_over_2_days`, `not_eligible_4_over_4_days`, `utc_day_split_across_midnight_today` (documents), `local_day_boundary_one_day` (fails today), `unparseable_time_counts_as_own_day_today` (documents), `unparseable_time_rejected` (fails today), `same_unparseable_value_one_day`, `batch_five_repeats_make_five_rows_today` (documents), `batch_one_encounter_per_source_and_day` (fails today), `record_empty_token_throws`, `batch_skips_empty_silently_today` (documents), `schema_batch_501_fails_1_passes`, `schema_blank_token_fails`, `schema_bad_source_type_fails`, `summary_orders_by_count_then_latest`, `summary_marks_existing_card_front`, `dismissed_word_hidden_90_days` (fails today).
- **Sources:** `packages/core/src/exposure.ts` (224 lines), `packages/db/src/repos/exposure.ts` (191 lines), `packages/db/src/schema.ts` (`exposure_events`, from line 2152, indexes on `normalized` and `created_at`) and `packages/core/src/streaks.ts` (`dayKey`, a UTC bucket unless an offset is given); core outputs quoted here were observed by running a copy (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner), the db functions are by reading, not run. Folder 25 file 243 has one line entry on the same module; these entries add observed behavior only. The header comments cite vocabulary research (coverage of 95 to 98 percent, 5 to 16 encounters); those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the thresholds, the recording functions, the schema limits and the grouped summaries exist (read, the core part run); per source counting, the local day, bad time rejection, dismissal and card creation from a word are `[ ]`; observed defects: UTC day boundaries, unparseable times can qualify a word, repeats in a batch count as separate encounters.
- **Arabic and RTL:** Arabic tokens are recorded as typed with marks, so the normalized key must fold marks (EXL-001) or `كَتَبَ` and `كتب` are two words with separate counts.
