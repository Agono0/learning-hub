# 16.106 Language core: one new word check, grammar cards, number chunks

**Status:** reachable - `packages/core/src/language.ts` exists and the import graph reaches it; `packages/core/tests/language.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the language module in core, observed by running a copy of it, not the repo test runner. Observed defects: apostrophes, French elision and Arabic articles and marks defeat the one new word check, grammar cards accept an empty target and substring matches, and number chunking drops signs and decimal points and ignores Arabic Indic digits.

### ITC-001 The one new word check: what counts as a word in French, Arabic and Turkish

- **Parent / sub-features:** ITC-000 comprehensible input check. Children GRK-001, DGC-001.
- **What it does:** How `checkOneT` splits a sentence and compares it with the learner's known words, observed on English, French, Arabic, German and Turkish.
- **Rules and edge cases:**
  1. Verified: a word is a run of letters, combining marks and straight apostrophes; the match is lowercase; the sentence passes when it has at most one distinct unknown word; the result carries `ok`, the distinct unknown words in order, the count of known words (repeats counted) and the total word count.
  2. Observed on English with a known list of ten words: `The cat sat on the dog` passes (unknown: dog; 5 known of 6), `The dog sat on the rug` fails (dog, rug), an all known sentence passes with 6 of 6, `dog dog dog` passes with one distinct unknown and `knownCount` 0 (the total is 3), an empty sentence and `2026 42 !!!` both pass with total 0 (a sentence with no words is called comprehensible).
  3. Observed defect, apostrophes: `The cat's mat don't` fails with two unknowns, `cat's` and `don't`, because the possessive and the contraction are single words that the known list cannot hold unless the learner enters them whole; with a typographic apostrophe, U+2019 (the form phones type), `The cat's mat` typed with U+2019 splits at it and gives the unknown `s` (a one letter word), so the same sentence passes or fails by keyboard.
  4. Observed defect, French: `Le chat s'assoit sur l'herbe` with `le` and `chat` known fails with `s'assoit`, `sur` and `l'herbe`; elided forms (`l'herbe`, `j'ai`) are never matched to their base (`herbe`, `ai`), so French and Italian sentences look much harder than they are.
  5. Observed, hyphens: `well-known cat` splits into `well` and `known`, so two unknowns where a learner sees one compound word.
  6. Observed defect, Arabic: `القطة في البيت` with `قطة` known fails to match `القطة` (the article is part of the word); `قطة والقطة` gives the unknown `والقطة` (conjunction plus article plus noun is one token); `قِطَّة` with vowel marks does not match `قطة` without them, because the marks are kept and nothing folds them; a vocabulary list of base forms therefore reports nearly every Arabic sentence as having many unknown words.
  7. Observed, case folding: German `Straße STRASSE` with only `straße` known gives the unknown `strasse` (ß and SS are not the same under simple lowercase); Turkish `İstanbul` lowercases to a dotted form `i̇stanbul` (two code points) that does not match `istanbul`, and `Işık` gives `işık`, which matches only when the learner typed it the same way; the folding is not locale aware.
  8. Observed, known words with spaces: a known entry `the cat` never matches (words are single); inflections (`cats`, `sitting` against `cat`, `sit`) are unknown, which is correct for vocabulary but not for a learner who has learned the lemma.
  9. Observed: digits split a word (`abc123` gives `abc`, `b2b` gives `b`), and a letter with digits attached is lost.
  10. Rule: the known list and the sentence use one normalizer: Unicode NFC, locale aware lowercase (the sentence's language, default `und`), the straight apostrophe and U+2019 treated as the same character, and for Arabic the marks and the tatweel removed for matching.
  11. Rule: elision is handled per language by a small rule table (French and Italian: a leading `l'`, `d'`, `j'`, `s'`, `qu'` and so on is a separate clitic that counts as known, and the rest is the word); Arabic splits the article `ال` and the conjunction prefixes `و` and `ف` for matching only when the learner turns on 'ignore prefixes' (a setting, default off), since the rule is a simplification (unverified for all forms).
  12. Rule: a hyphenated compound counts as one word when the whole is known or when every part is known; otherwise it is one unknown word, not two.
  13. Rule: a sentence with no words returns `ok: false` and a reason `no_words`, not a pass.
- **Data:** No stored field; the known list is stored by the settings entries of folder 13 (not changed here). Proposed per language rule tables as constants in core.
- **API and events:** `checkOneT(sentence, knownWords, options?)` with options `{ language, ignorePrefixes }` (exists without options).
- **UI:** A sentence checker that colors known and unknown words, names the unknown ones, and shows a one line reason when nothing was checked.
- **Repo placement:** packages/core/src/language.ts (exists)
- **Dependencies:** GRK-001, DGC-001
- **Acceptance:**
  - [ ] `The cat's mat` typed with a typographic apostrophe (U+2019) and with a straight one give the same result.
  - [ ] `l'herbe` with `herbe` known passes with no unknown words.
  - [ ] `القطة` with `قطة` known and prefixes ignored passes.
  - [ ] `قِطَّة` matches `قطة`.
  - [ ] `well-known` with both `well` and `known` known is zero unknown.
  - [ ] `İstanbul` matches `istanbul` for the Turkish setting.
  - [ ] An empty sentence returns `no_words`.
- **Test plan:** Tests (core; the repo test file has English cases only, read to line 50): `english_one_unknown_passes`, `english_two_unknown_fails`, `dedupes_unknown_counts_known_repeats`, `empty_sentence_passes_today` (documents), `empty_sentence_no_words` (fails today), `digits_only_passes_today` (documents), `straight_apostrophe_possessive_unknown_today` (documents), `curly_apostrophe_gives_unknown_s_today` (documents), `apostrophe_forms_equal` (fails today), `french_elision_unknown_today` (documents), `french_elision_clitic_known` (fails today), `hyphen_compound_two_unknown_today` (documents), `hyphen_compound_parts_known` (fails today), `arabic_article_not_matched_today` (documents), `arabic_marks_not_folded_today` (documents), `arabic_marks_folded` (fails today), `arabic_prefix_option` (fails today), `german_eszett_strasse_today` (documents), `turkish_dotted_i_today` (documents), `turkish_locale_lowercase` (fails today), `known_entry_with_space_never_matches_today` (documents), `digits_split_word_today` (documents).
- **Sources:** `packages/core/src/language.ts` (90 lines, all read) and `packages/core/tests/language.test.ts` (the first 50 lines read: five `checkOneT` cases with an English fixture, then the grammar card cases); every output quoted was observed by running a copy of the module here (Node 22 with type stripping, not the repo test runner). Folders 13 and 26 have entries on the same module (settings for the known list, and a test inventory); these entries add observed behavior only. The header comments cite a 1980s input hypothesis; that is repo text, recorded as an unverified claim and not used as a source.
- **Baseline:** `[x]` the check with distinct unknowns, case folding and a set or list input exists (read and run); one normalizer, apostrophe unification, elision, compounds, Arabic folding and prefixes, locale lowercase and the no words result are `[ ]`; observed defects: apostrophes, French elision, Arabic article and marks, Turkish and German case.
- **Arabic and RTL:** This entry is the main Arabic gap for the check: marks and the article. The folding is for matching only; the colored words show the learner's text unchanged.

### GRK-001 Grammar cards: the target check lets broken cards through

- **Parent / sub-features:** ITC-001.
- **What it does:** The grammar card builder and what it accepts.
- **Rules and edge cases:**
  1. Verified: the builder takes a sentence, a pattern, a target and an optional translation, checks that the sentence contains the target (lowercase substring) and returns `{ type: 'grammar', content: { grammar: { sentence, pattern, target, translation? } } }`; a missing target throws `buildGrammarCard: target "vais" not found in sentence`.
  2. Observed: the match ignores case, so target `VAIS` in `Je vais au marche` passes and the stored target keeps the learner's capitals (`VAIS`), so the later blanking step, if it compares exactly, may not find it (the review screen was not read, unverified).
  3. Observed defect: an empty target is accepted (every text contains the empty string), so a card with nothing to produce can be saved: `{target: ''}`.
  4. Observed defect: the check is a substring check, not a word check: target `is` in `He is cat-like` passes, but it also passes for a sentence that has `is` only inside another word (`this`); a card can blank the wrong part.
  5. Observed: when the target occurs more than once (`is this it? this is it` with target `is`), the card does not say which occurrence is blanked; it stores no position.
  6. Observed: the pattern is not checked (an empty pattern or a very long one is accepted), and nothing limits the sentence length.
  7. Observed: white space is not trimmed, so a target with a trailing space fails on a sentence where the word ends the sentence.
  8. Observed: Arabic is accepted as is; with vowel marks the target `كتب` is not found in `كَتَبَ` (the marks sit between the letters), so a marked sentence with an unmarked target throws.
  9. Rule: the builder trims the sentence, pattern and target and rejects an empty value of any of them with a message naming the field (`target_empty`).
  10. Rule: the target must match as a whole word (letter boundaries in the sentence's script) unless the learner marks it as a part of a word (a flag `partial`, default false), and the match is case insensitive and mark insensitive for Arabic.
  11. Rule: the card stores the exact text of the sentence that matched (`matchedText`, the original spelling) and the character offset of the blank (`start`, `end`); when there are several matches the first is used and the card says so in the preview.
  12. Rule: lengths: sentence up to 400 characters, pattern up to 120, target up to 80, translation up to 400 (proposals from the card face size).
  13. Rule: the builder never mutates its input and returns a new object each time.
- **Data:** Existing card content shape `grammar: { sentence, pattern, target, translation? }`. Proposed additional optional fields `start`, `end`, `matchedText`, `partial` (migration 091 placeholder is not needed: the content is JSON).
- **API and events:** `buildGrammarCard(input)` (exists in core).
- **UI:** A card form with the sentence, the pattern, the target field, a live preview of the blank and a line naming a problem (empty, not found, appears twice).
- **Repo placement:** packages/core/src/language.ts (exists)
- **Dependencies:** ITC-001
- **Acceptance:**
  - [ ] An empty target is refused as `target_empty`.
  - [ ] `is` in `this` is refused unless `partial` is set.
  - [ ] `VAIS` in `Je vais au marche` stores `matchedText` `vais`.
  - [ ] A sentence with the target twice shows 'appears twice, first one blanked' and stores the offset.
  - [ ] An Arabic marked sentence matches an unmarked target.
  - [ ] A sentence of 401 characters is refused.
- **Test plan:** Tests (core; the repo tests were read to line 50 only): `builds_content_with_pattern_and_translation`, `target_missing_throws_with_message`, `empty_target_accepted_today` (documents), `empty_target_rejected` (fails today), `substring_inside_word_accepted_today` (documents), `whole_word_required` (fails today), `case_insensitive_keeps_learner_case_today` (documents), `matched_text_stores_original_spelling` (fails today), `repeated_target_no_position_today` (documents), `repeated_target_first_offset_stored` (fails today), `arabic_marks_target_not_found_today` (documents), `arabic_marks_target_found` (fails today), `lengths_limits_enforced`, `input_not_mutated`, `translation_omitted_when_empty`.
- **Sources:** `packages/core/src/language.ts` (90 lines, all read) and `packages/core/tests/language.test.ts` (the first 50 lines read: five `checkOneT` cases with an English fixture, then the grammar card cases); every output quoted was observed by running a copy of the module here (Node 22 with type stripping, not the repo test runner). Folders 13 and 26 have entries on the same module (settings for the known list, and a test inventory); these entries add observed behavior only. The header comments cite a 1980s input hypothesis; that is repo text, recorded as an unverified claim and not used as a source.
- **Baseline:** `[x]` the builder, the lowercase containment check and the error message exist (read and run); empty value checks, whole word matching, offsets, matched text, Arabic mark matching and length limits are `[ ]`; observed defects: empty target accepted, substring matches, no position for repeated targets.
- **Arabic and RTL:** Targets in Arabic must match across vowel marks and the article is part of the word unless the learner says otherwise; the blank is shown in right to left with the offset in characters of the stored text, not visual positions.

### DGC-001 Number chunking: what it does with signs, commas, decimals and Arabic digits

- **Parent / sub-features:** ITC-001.
- **What it does:** How `chunkDigits` splits a number into one or two digit groups for number listening practice.
- **Rules and edge cases:**
  1. Verified: all non digit characters (`\D`) are removed, an odd length puts the first digit alone, then pairs from the left; each chunk is returned as a number, so leading zeros are lost inside a chunk (`0012` is `[0, 12]`).
  2. Observed: `4125` gives `[41, 25]`, `352` gives `[3, 52]`, `7` gives `[7]`, `0` gives `[0]`, `12` gives `[12]`, `-45` gives `[45]` (the sign is dropped), `3.14` gives `[3, 14]` (the point is dropped, so 3.14 and 314 are the same input), `1,234` gives `[12, 34]` (a thousands separator is dropped, so the chunks run across the groups of three) and an empty text, `NaN` and a text with no digits give an empty list.
  3. Observed defect: `1e21` is a number whose text is `1e+21`, so it gives `[1, 21]`, which is not the digits of the number; any very large or very small number written in the exponent form gives wrong chunks.
  4. Observed defect: Arabic Indic digits (`٤١٢٥`) give an empty list, because `\D` treats them as non digits; learners who type or paste Arabic digits get no chunks, and Eastern Arabic and Persian digits fail the same way.
  5. Verified: the splitting from the left is a rule for reading numbers in pairs (French and Chinese style); languages that read numbers in groups of three (English hundreds) or in tens and units (German reads the units first) are not served, and the code does not say which language it is for.
  6. Verified: a long number gives many chunks with no limit (a 10,000 digit text gives 5,000), and the cost is linear.
  7. Rule: the function takes the number as text, folds Arabic Indic and Persian digits to Western digits first, and keeps leading zeros as text chunks (`['00', '12']` for `0012`), so a phone number is not changed; the number output form is a separate function that returns numbers.
  8. Rule: a decimal point, a minus sign and a thousands separator are not removed silently: the function returns `{ chunks, integerPart, decimalPart, negative }`; the integer part is chunked from the left (odd first) and the decimal part from the point to the right in pairs.
  9. Rule: exponent forms are rejected with `number_not_plain`, and an input over 40 digits is cut with a note (the practice items are far shorter).
  10. Rule: a `grouping` option selects pairs (default), triples (English hundreds) or `ones` (digit by digit, for phone numbers), and the language setting picks the default.
  11. Rule: no digits gives an empty list and the screen says 'no digits found'.
- **Data:** No stored field. A per language grouping default is a settings key `language.digitGrouping` (`pairs`, `triples`, `ones`).
- **API and events:** `chunkDigits(n)` (exists in core, returns numbers); proposed `chunkNumberText(text, options)` returning the structure above.
- **UI:** A number practice line that shows the chunks as separated groups with the grouping name, and a note line for unsupported input.
- **Repo placement:** packages/core/src/language.ts (exists)
- **Dependencies:** ITC-001
- **Acceptance:**
  - [ ] `4125` gives 41 and 25 with pairs and 4 and 125 with triples as `4,125`.
  - [ ] `٤١٢٥` gives the same as `4125`.
  - [ ] `0012` keeps the zeros as text chunks.
  - [ ] `3.14` returns an integer part 3 and a decimal part 14, not 314.
  - [ ] `1e21` returns `number_not_plain`.
  - [ ] A phone number with `ones` gives one digit per chunk.
- **Test plan:** Tests (core; the repo has chunk cases, not read beyond line 50): `pairs_4125_41_25`, `odd_length_352_3_52`, `single_digit_7`, `zero_0`, `leading_zero_0012_loses_zero_today` (documents), `leading_zero_kept_as_text` (fails today), `minus_dropped_today` (documents), `decimal_point_dropped_3_14_today` (documents), `decimal_part_kept_separate` (fails today), `thousands_separator_runs_across_groups_today` (documents), `exponent_form_wrong_chunks_today` (documents), `exponent_rejected` (fails today), `arabic_indic_digits_empty_today` (documents), `arabic_indic_digits_folded` (fails today), `nan_and_empty_give_empty_list`, `triples_option`, `ones_option_phone_number`, `cut_at_40_digits_with_note`.
- **Sources:** `packages/core/src/language.ts` (90 lines, all read) and `packages/core/tests/language.test.ts` (the first 50 lines read: five `checkOneT` cases with an English fixture, then the grammar card cases); every output quoted was observed by running a copy of the module here (Node 22 with type stripping, not the repo test runner). Folders 13 and 26 have entries on the same module (settings for the known list, and a test inventory); these entries add observed behavior only. The header comments cite a 1980s input hypothesis; that is repo text, recorded as an unverified claim and not used as a source.
- **Baseline:** `[x]` pair chunking from the left exists (read and run); text input with leading zeros, digit folding, decimals, signs, exponent rejection, grouping options and a length cut are `[ ]`; observed defects: decimal point and sign dropped, exponent forms give wrong chunks, Arabic Indic digits give nothing.
- **Arabic and RTL:** Arabic Indic and Persian digits must be accepted and the practice line may show them in the learner's digit setting; the chunk groups are listed in reading order, which for Arabic numbers is still left to right inside a number.
