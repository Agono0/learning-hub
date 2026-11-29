# 18.69 Language aware speech and spoken answers

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover voice language detection, spoken answer scoring and cue playback, grounded in `apps/web/src/lib/speech-text.ts` and `apps/web/tests/speech-text.test.ts` (read). Core reading is 18.4.

### LGV-001 Speech language detection
- **Parent / sub-features:** LGV-000 language aware speech. Children LGV-002, LGV-003.
- **What it does:** Read aloud and spoken answers pick the voice language from the text itself, using the helper that already exists.
- **Rules and edge cases:**
  1. Verified in `detectSpeechLang(text, fallback = 'en-US')` (`apps/web/src/lib/speech-text.ts`): it counts characters by Unicode block for Arabic (0600 to 06FF, 0750 to 077F, FB50 to FDFF, FE70 to FEFF), Hebrew (0590 to 05FF), Japanese kana (3040 to 30FF), Chinese (4E00 to 9FFF), Korean (AC00 to D7AF), Cyrillic (0400 to 04FF), Devanagari (0900 to 097F) and Latin letters A to Z and a to z.
  2. Verified: the winner is the non Latin script with a count strictly greater than the Latin count; ties and all Latin or empty or number only text return the fallback; tags returned are `ar`, `he-IL`, `ja-JP`, `zh-CN`, `ko-KR`, `ru-RU`, `hi-IN`.
  3. Worked values: 'مرحبا بالعالم' gives `ar`; 'hello' gives `en-US`; 'Hello مرحبا بالعالم' (5 Latin, 11 Arabic) gives `ar`; 'ab مرحبا' (2 Latin, 5 Arabic) gives `ar`; '12345' gives the fallback.
  4. Gap 1: Arabic returns the bare tag `ar`, not a region tag, so the system may pick any Arabic voice (Saudi, Egyptian); for an Egyptian user the better default is `ar-EG` when that voice exists (proposal: a user setting 'Arabic voice region').
  5. Gap 2: Japanese text with many kanji counts as Chinese (4E00 to 9FFF) and gets `zh-CN` unless kana appear in larger number; proposal: if any kana exist, prefer Japanese.
  6. Rule: the document language field, when set by the user, always overrides detection; detection is only the default.
  7. Rule: a paragraph is detected on its own, so a bilingual document switches voice per paragraph, never per word.
- **Data:** No data. Output is a BCP-47 string.
- **API and events:** Function `detectSpeechLang` (exists).
- **UI:** A voice language label in the read aloud bar ('Arabic', 'English') the user can change.
- **Repo placement:** `packages/core/src/apps/web/src/lib/speech-text.ts (exists).ts` (new), tests `packages/core/tests/speech-text.ts (exists).test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] The five worked values give the listed tags.
  - [ ] A user set document language overrides detection.
  - [ ] A kana containing text returns `ja-JP` after the fix.
  - [ ] An Arabic user with a region setting hears the chosen region voice when it is installed.
  - [ ] The language label is visible and changeable.
- **Test plan:** Existing tests in `apps/web/src/lib/speech-text.ts` and `apps/web/tests/speech-text.test.ts` (read): 'picks the script of the text', 'falls back for Latin, empty and number-only text', 'uses the majority script in mixed text'. New: `mixed_5_latin_11_arabic_is_ar`, `digits_only_fallback`, `tie_returns_fallback`, `kanji_with_kana_is_ja_after_fix`, `region_setting_ar_eg_after_add`, `override_beats_detection`.
- **Sources:** `apps/web/src/lib/speech-text.ts` and `apps/web/tests/speech-text.test.ts` (read).
- **Baseline:** `[x]` detection exists with tests (`apps/web/src/lib/speech-text.ts`, verified). Regional Arabic, kana preference and the override are `[ ]`.
- **Arabic and RTL:** Arabic gets the bare tag `ar`; region choice is the first gap.

### LGV-002 Spoken answer matching
- **Parent / sub-features:** LGV-001.
- **What it does:** Spoken answers are scored with a script aware match; this entry records it and a weakness in word matching.
- **Rules and edge cases:**
  1. Verified `normalizeForMatch(text)`: lower case, NFKD, removes combining marks and the Arabic tatweel (U+0640), turns every character that is not a letter, number or space into a space, collapses spaces and trims; letters and digits of every script are kept.
  2. Verified `spokenMatchPercent(target, transcript)`: target words from the normalized target; returns null when the target has no words; 0 when the transcript is empty after normalization; otherwise the rounded percent of target words that are contained in the transcript text.
  3. Worked values: target 'the cat sat' with transcript 'the cat' gives 67; target 'مَرْحَبًا' with transcript 'مرحبا' gives 100 (diacritics removed); empty transcript gives 0; target '!!!' gives null.
  4. Gap: matching uses substring `includes` on the whole transcript, so the target word 'cat' matches a transcript 'concatenate' and 'art' matches 'party'; proposal: match whole words using a split transcript set.
  5. Gap: word order is ignored, so 'sat cat the' scores 100 for 'the cat sat'; acceptable for recall, labelled as 'words found', not 'correct'.
  6. Rule: the screen shows 'Words found: 2 of 3' and never says 'wrong'; below 60 percent (proposal) it offers 'Hear it again'.
  7. Rule: the transcript stays on the device and is dropped after scoring unless the user saves it.
- **Data:** No data. Inputs target and transcript strings; output `number | null`.
- **API and events:** Functions `normalizeForMatch`, `spokenMatchPercent` (exist).
- **UI:** A result line 'Words found: 2 of 3', a Hear it again button.
- **Repo placement:** `packages/core/src/apps/web/src/lib/speech-text.ts (exists).ts` (new), tests `packages/core/tests/speech-text.ts (exists).test.ts` (new)
- **Dependencies:** LGV-001
- **Acceptance:**
  - [ ] 'the cat sat' against 'the cat' scores 67.
  - [ ] Arabic with and without diacritics scores 100.
  - [ ] An empty transcript scores 0 and a target with no words gives null.
  - [ ] 'cat' does not match 'concatenate' after the whole word fix.
  - [ ] The result line shows counts, not a judgment.
- **Test plan:** Existing tests in `apps/web/src/lib/speech-text.ts` and `apps/web/tests/speech-text.test.ts` (read): 'scores Arabic answers instead of always returning the empty-text default', 'ignores Arabic diacritics and punctuation', 'still handles English', 'returns null when the target has no words'. New: `the_cat_sat_67`, `substring_false_match_documented` (expected failure now), `whole_word_match_after_fix`, `word_order_ignored_documented`.
- **Sources:** `apps/web/src/lib/speech-text.ts` and `apps/web/tests/speech-text.test.ts` (read).
- **Baseline:** `[x]` normalization and scoring exist with tests (`apps/web/src/lib/speech-text.ts`, verified). Whole word matching is `[ ]`.
- **Arabic and RTL:** Tatweel and diacritics are handled; Arabic letter variants (alef forms) are not unified here, a gap shared with SHL-007.

### LGV-003 Cue sequence playback
- **Parent / sub-features:** LGV-001.
- **What it does:** Hands free playback speaks cues in order with pauses and stops cleanly; the existing sequencer tests define the contract.
- **Rules and edge cases:**
  1. Verified by the tests in `apps/web/src/lib/speech-text.ts` and `apps/web/tests/speech-text.test.ts` (read): a sequence plays cues in order with the pause between them (first pause 100 ms in the harness) and calls done once; Stop during a pause cancels the next cue and its timer; Stop while a cue is speaking prevents scheduling the pause; restarting ignores the old run.
  2. Rule: Stop is always one control with the name 'Stop' and works within 200 ms (proposal) with speech cancelled and timers cleared.
  3. Rule: pause lengths are a setting with 3 values: short 500 ms, normal 1000 ms, long 2000 ms (proposal values).
  4. Rule: the current cue number is shown as text 'Cue 3 of 12' and announced politely at each start.
  5. Rule: if the system speech engine reports an error, playback stops with the message 'Speech stopped: the voice is not available' and no retry loop starts.
  6. Rule: the screen is not required to stay on; the playback continues with the screen locked only where the platform allows (unverified).
- **Data:** Setting `speech.pause_ms` (proposal).
- **API and events:** Sequencer `start`, `stop`, callbacks `speak`, `setTimer`, `onDone` (as used by the harness in the existing tests).
- **UI:** A Play, Stop pair of buttons, cue text, 'Cue 3 of 12' progress.
- **Repo placement:** `packages/core/src/apps/web/src/lib/cue-sequencer.ts (exists, file not read in full).ts` (new), tests `packages/core/tests/cue-sequencer.ts (exists, file not read in full).test.ts` (new)
- **Dependencies:** LGV-001, ECH-001
- **Acceptance:**
  - [ ] Cues play in order with the pause between them.
  - [ ] Stop in a pause cancels the next cue.
  - [ ] Restart ignores the earlier run.
  - [ ] An engine error stops playback with the message once.
- **Test plan:** Existing tests ('plays cues in order with pauses and finishes', 'stop during the pause cancels the next cue', 'stop while a cue is speaking prevents scheduling the pause', 'restarting ignores the old run', read). New: `pause_setting_values`, `progress_text_cue_3_of_12`, `engine_error_stops_once`.
- **Sources:** `apps/web/src/lib/speech-text.ts` and `apps/web/tests/speech-text.test.ts` (read).
- **Baseline:** `[x]` the sequencing contract is tested (`apps/web/tests/speech-text.test.ts`, verified); `cue-sequencer.ts` itself was not read in full. Settings and error message are `[ ]`.
- **Arabic and RTL:** Cue text uses the detected language per cue.
