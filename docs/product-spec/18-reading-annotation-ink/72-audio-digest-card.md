# 18.72 Audio digest card

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the hands-free review digest, read from `AudioDigestCard.tsx`, `cue-sequencer.ts`, the digest route and `generateAudioDigestScript`. Whether the speech engine reads the pause text aloud was not tested.

### ADC-001 Digest script from due cards
- **Parent / sub-features:** ADC-000 hands-free digest. Children ADC-002, ADC-003.
- **What it does:** How the spoken review script is built, with what is true today.
- **Rules and edge cases:**
  1. Verified: `GET /api/audio/digest` takes `deckId`, `limit` (default 20, max 100) and `minutes` (default 10, range 1 to 60), reads due cards with `getDueCardsForAudio(limit, deckId)` and returns `{ok, script}`; the card on the page asks for `limit=10&minutes=8` fixed in code.
  2. Verified cue order: one intro, then for each card a prompt cue, a pause cue (text '...', 4000 ms) and an answer cue (1000 ms pause after), then one outro. Intro pause 1500 ms, outro 500 ms.
  3. Verified time estimate: speaking speed 2.5 words per second (150 per minute); prompt and answer each at least 2 seconds; per card total is prompt seconds + 4 + answer seconds + 2; the intro counts 8 seconds; cards are added until the next one would pass `minutes * 60` seconds, but the first card is always included.
  4. Verified gap: the intro text says 'You have N cards scheduled' using the number of cards fetched, not the number included, so with 10 fetched and 6 fitting it says 10 and then studies 6; the outro uses the real count. Fix (proposal): build the intro after the loop with the included count.
  5. Verified: HTML tags are removed from front and back with a simple pattern and the text is trimmed; entities such as `&amp;` are not decoded, so they would be spoken as written (proposal: decode before speaking). Cloze markers and images are not handled in this function (not seen in the code read).
  6. Verified: word count splits on spaces, so languages written without spaces estimate wrongly; Arabic is spaced and works.
  7. Rule: a card with an empty back after cleaning is skipped and counted in `skipped` (proposal).
  8. Rule: the script is generated on the server from the local database; no card text leaves the device.
- **Data:** Script `{totalEstimatedSeconds, cardCount, cues: [{id, cardId?, phase, text, pauseMs}]}` (verified shape).
- **API and events:** `GET /api/audio/digest` (exists); `generateAudioDigestScript(cards, maxMinutes)` (exists).
- **UI:** No UI here; see ADC-002.
- **Repo placement:** `packages/core/src/packages/core/src/audio/index.ts, apps/web/src/server/handlers/audio/digest/route.ts (exist).ts` (new), tests `packages/core/tests/route.ts (exist).test.ts` (new)
- **Dependencies:** ADC-002
- **Acceptance:**
  - [ ] 10 fetched and 6 fitting gives an intro that says 6.
  - [ ] The first card is included even when it alone is over the time budget.
  - [ ] An answer of 'a &amp; b' is spoken as 'a and b' after the fix.
  - [ ] A card with an empty back is skipped.
  - [ ] minutes=61 is clamped to 60.
- **Test plan:** Existing test in `packages/core/tests/audio.test.ts` (8 cases in the file, 1 for the digest): 'generates a structured audio digest podcast script from cards'. New: `intro_uses_included_count`, `first_card_always_included`, `budget_stops_before_overflow` (input 20 cards at 15 words, minutes 1, expects fewer than 20), `entities_decoded_before_speech`, `empty_back_skipped_counted`, `minutes_clamped_1_to_60` (route), `limit_clamped_100`, `html_tags_stripped`, `estimate_matches_2_5_words_per_second`.
- **Sources:** `apps/web/src/components/AudioDigestCard.tsx`, `apps/web/src/lib/cue-sequencer.ts`, `apps/web/src/server/handlers/audio/digest/route.ts` and `packages/core/src/audio/index.ts` (`generateAudioDigestScript`) (read).
- **Baseline:** `[x]` the script builder, route and 1 test exist (verified); intro count fix, entity decoding and skipped cards are `[ ]`.
- **Arabic and RTL:** The script text is in the card language; the intro and outro are English only in the code read (verified), so Arabic needs translated lines.

### ADC-002 Digest card and playback
- **Parent / sub-features:** ADC-001.
- **What it does:** The card on the commute page: generate, play, stop, follow along.
- **Rules and edge cases:**
  1. Verified: the card loads the digest with a 120 second stale time; states are loading (a pulse block), error ('Could not generate the digest.'), empty ('Nothing due to narrate'), and ready with the count and rounded up minutes.
  2. Verified: Play is disabled when speech is unavailable and a line says so; the script is still shown as an ordered list (max height 256 px, scrolls) with the phase name and the current cue highlighted while playing; Play and Stop buttons are at least 44 px high.
  3. Verified `createCueSequencer`: cues play one by one; after each cue's speech finishes it waits the cue's pause, capped at 4000 ms by default and treated as 0 for a non finite value; `stop()` or a new `start()` cancels the pending cue and its timer (a token check), so Stop during a pause does not let the next cue start.
  4. Verified: leaving the page stops the sequencer and any speech.
  5. Verified gap: the pause cue's text '...' is also sent to `speakText`, so the engine may read it aloud or stay silent depending on the voice (unverified); fix (proposal): skip speaking for the pause phase and only wait.
  6. Verified gap: no controls to pause, skip or repeat a cue; no keyboard shortcut; the list is not a live region and the current cue is marked only by border color.
  7. Rule: add `aria-current='true'` on the current cue and announce phase changes only when the screen reader setting is on, so speech and screen reader do not overlap (proposal).
  8. Rule: Play restarts from cue 0; a Replay last card button replays the last prompt and answer (proposal).
  9. Rule: the card works with the screen off only if the OS lets speech continue; the page says nothing about that (unverified).
- **Data:** Component state `playing`, `cursor`.
- **API and events:** Uses `apiGet('/api/audio/digest?limit=10&minutes=8')`, `speakText`, `stopSpeaking`, `isSpeechAvailable`.
- **UI:** Header with count and minutes; Play or Stop; script list with phase labels; fallback line when speech is missing.
- **Repo placement:** `packages/core/src/apps/web/src/components/AudioDigestCard.tsx, apps/web/src/lib/cue-sequencer.ts (exist).ts` (new), tests `packages/core/tests/cue-sequencer.ts (exist).test.ts` (new)
- **Dependencies:** ADC-001
- **Acceptance:**
  - [ ] Stop during a pause never starts the next cue.
  - [ ] The pause cue is not spoken.
  - [ ] The current cue has aria-current.
  - [ ] With speech unavailable the list still reads.
  - [ ] Leaving the page silences the digest.
  - [ ] Replay last repeats one card.
- **Test plan:** Tests (new, `apps/web/tests/cue-sequencer.test.ts`; none exists by name): `plays_in_order_with_pauses` (fake schedule, cues A B C), `stop_during_pause_cancels_next`, `new_start_cancels_old`, `pause_capped_4000`, `nan_pause_is_zero`, `on_done_after_last`, `start_from_index_2`, `pause_phase_not_spoken` (after fix), `current_cue_aria_current`, `unmount_stops_speech`, `speech_unavailable_disables_play`.
- **Sources:** `apps/web/src/components/AudioDigestCard.tsx`, `apps/web/src/lib/cue-sequencer.ts`, `apps/web/src/server/handlers/audio/digest/route.ts` and `packages/core/src/audio/index.ts` (`generateAudioDigestScript`) (read).
- **Baseline:** `[x]` the card, the sequencer with its stop fix and unmount cleanup exist (verified); pause cue skip, aria-current, replay and a sequencer test file are `[ ]`.
- **Arabic and RTL:** The list is right to left for Arabic cards; phase labels exist in Arabic; the highlight uses a logical border.

### ADC-003 Digest does not record reviews
- **Parent / sub-features:** ADC-001, ADC-002.
- **What it does:** A verified limit: listening does not count as a review, and the intro asks for spoken answers that nothing hears.
- **Rules and edge cases:**
  1. Verified: the intro says 'Speak your answer after each prompt', but the card never starts speech recognition (the speech client is not used by any screen, see DCT rows) and sends no request after playback; no rating is written, so FSRS scheduling does not change.
  2. Verified: the cues carry `cardId`, so a later grade could be attached; today they are only used as list keys.
  3. Rule: until recognition and grading exist, change the intro to 'Listen, answer in your head, then hear the answer' (proposal).
  4. Rule: optional self grade after the outro: 'Mark the cards you knew' lists the cards with 2 buttons, Knew it (Good) and Missed (Again); each tap sends one review through the normal review route; no other rating is offered by voice (proposal).
  5. Rule: nothing is graded when the user did not choose; the digest is practice only and the outro says so.
  6. Rule: a review made from the digest is tagged with source 'audio_digest' in its log (placeholder migration) so analytics can tell it apart.
  7. Rule: grading uses the same limits as normal review (one rating per card per session; a second tap replaces the first within 10 seconds).
- **Data:** Review log gains `source` value 'audio_digest' (placeholder migration); no new table.
- **API and events:** Existing review route; no new endpoint.
- **UI:** After the outro: list of cards with 2 buttons each and a 'Done' button; nothing selected means no review is written.
- **Repo placement:** `packages/core/src/apps/web/src/components/AudioDigestCard.tsx (exists).ts` (new), tests `packages/core/tests/AudioDigestCard.tsx (exists).test.ts` (new)
- **Dependencies:** ADC-001, ADC-002
- **Acceptance:**
  - [ ] After the digest no rating is written unless the user taps one.
  - [ ] Knew it sends Good; Missed sends Again.
  - [ ] A second tap within 10 seconds replaces the first.
  - [ ] The intro no longer asks for a spoken answer.
  - [ ] The log shows source audio_digest.
- **Test plan:** Tests (new): `no_review_written_without_tap`, `knew_it_sends_good`, `missed_sends_again`, `second_tap_replaces_within_10s`, `second_tap_after_10s_new_rating_rejected`, `intro_text_no_spoken_answer_prompt`, `source_tag_audio_digest`, `done_without_choice_writes_nothing`.
- **Sources:** `apps/web/src/components/AudioDigestCard.tsx`, `apps/web/src/lib/cue-sequencer.ts`, `apps/web/src/server/handlers/audio/digest/route.ts` and `packages/core/src/audio/index.ts` (`generateAudioDigestScript`) (read) and our design.
- **Baseline:** `[ ]` no grading from the digest exists (verified: no request after playback); the cue card ids it would use exist.
- **Arabic and RTL:** Button labels exist in Arabic.
