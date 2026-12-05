# 18.5 Audio, transcripts and spoken review

**Status:** reachable - `apps/web/app/audio-commute/page.tsx` exists and the import graph reaches it; `apps/web/tests/audio-routes-principal.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/audio/index.ts` holds `speechEngineSchema`, `normalizeSpeechText`, `levenshteinDistance`, `phoneticSimplify`, `evaluateSpokenAnswer`, `resampleTo16k` and `generateAudioDigestScript` (verified). These entries extend that module. Research: `../research/onenote-inventory-01-ink-audio-search-ocr.md` (audio notes, docs only) and `../research/notability-inventory-01-ink-audio-math.md` (docs only).

### AUD-001 Audio note anchored to a text position

- **Parent / sub-features:** AUD-000 audio. Children AUD-002 transcript, AUD-003 playback.
- **What it does:** A recording can be attached to a page, a block or a PDF position, and tapping the anchor plays from the moment it was recorded.
- **Rules and edge cases:**
  1. The anchor stores the owner item, the block or page, and the offset within the audio at record start.
  2. Recording while reading continues to the end of the session or until stopped, and every anchor in that session points into the same file with its own offset.
  3. A deleted anchor keeps the audio file; only the reference is removed.
  4. Audio files are stored once per recording session even with many anchors.
  5. A session longer than the cap stops recording and keeps what exists.
- **Data:** `audio_assets(id, bytes, duration_ms, format, created_at)` and `audio_anchors(id, asset_id, owner_type, owner_id, offset_ms, created_at)` in migration `040` (placeholder).
- **API and events:** `POST /api/audio/anchors`; event `audio.anchor.created`.
- **UI:** record button in the reader and editor, anchor markers in the margin, a small player at the anchor.
- **Repo placement:** `packages/core/src/audio/anchors.ts` (new), `apps/web/src/ui/AudioAnchor.tsx` (new), tests `packages/core/tests/audio-anchors.test.ts` (new).
- **Dependencies:** AUD-002, INK-007.
- **Acceptance:**
  - [ ] One recording session with 5 anchors stores one file.
  - [ ] Playing an anchor starts at its offset.
  - [ ] Deleting an anchor keeps the file.
  - [ ] The cap keeps existing audio.
- **Test plan:** unit on the anchor model, e2e record and play, manual on a phone.
- **Sources:** our design; the audio module is verified code but has no recording.
- **Baseline:** `[~]` audio helpers exist; anchors and recording are `[ ]`.
- **Arabic and RTL:** margin markers sit on the reading start side and the player mirrors.

### AUD-002 Transcript with segment timestamps

- **Parent / sub-features:** AUD-001.
- **What it does:** A recording has a transcript with timestamped segments, and clicking a segment plays that moment; searching the transcript finds a phrase and jumps to it.
- **Rules and edge cases:**
  1. Segments are at most 15 seconds long and carry start and end times.
  2. A transcript can be edited, and an edit keeps the original machine text for comparison.
  3. Searching matches normalized text using `normalizeSpeechText` and returns the segment start time.
  4. A transcript without timestamps (imported text) is shown but not clickable to play.
  5. Arabic segments keep logical order and are indexed with the shared Arabic normalization.
- **Data:** `audio_transcripts(asset_id, lang, source, segments_json)`.
- **API and events:** `GET /api/audio/:id/transcript`.
- **UI:** transcript panel with timecodes and a playhead that follows playback.
- **Repo placement:** `packages/core/src/audio/transcript.ts` (new), tests `packages/core/tests/audio-transcript.test.ts` (new).
- **Dependencies:** AUD-001, VOX-002.
- **Acceptance:**
  - [ ] Clicking a segment plays from its start.
  - [ ] An edit keeps the machine text.
  - [ ] Search returns a segment time.
  - [ ] Imported text without times is not clickable.
- **Test plan:** unit on the segment model, e2e transcript play, manual with an Arabic recording.
- **Sources:** our design; `normalizeSpeechText` is verified code.
- **Baseline:** `[~]` text normalization exists; transcripts are `[ ]`.
- **Arabic and RTL:** the Arabic transcript panel renders right to left with timecodes kept LTR.

### AUD-003 Playback controls and background play

- **Parent / sub-features:** AUD-001.
- **What it does:** Playback controls. The commute studio already has a speech rate choice and earbud media keys; this entry names what exists and what the audio player still lacks (the text to speech commute is not a podcast player).
- **Rules and edge cases:**
  1. Verified: the commute studio has four speech rate buttons, 0.85, 1.0, 1.25 and 1.5, applied as the utterance rate (line 84); speeds 0.5 and 3 do not exist there, and the choice is component state, not saved per item or per user.
  2. Verified in `audio-commute/page.tsx`: while playing, the page sets Media Session handlers: next track grades the current cue 3 (source 'earbud_media_key'), previous track grades 1, pause stops playing; the handlers are removed when playing stops; each `setActionHandler` is wrapped in try and catch for browsers that lack an action.
  3. Verified by reading: no `seekbackward`, `seekforward`, `play` or metadata (`MediaMetadata` title or artwork) handler is set, so a lock screen shows no title and no rewind buttons, and after pause the earbud play key does nothing; there is no sleep timer in the files read.
  4. Verified: `speakText` cancels any speech first and resolves on end or on error, with `rate`, `pitch` and a language detected from the text; speech synthesis keeps running in a background tab only as the browser allows (not tested here, unverified).
  5. Rule: for a recorded or generated audio file, the player supports 0.5 to 3 in steps of 0.25, saved per user as a default and per item as an override; the commute speech rate keeps its four buttons and shares the saved default (proposal).
  6. Rule: rewind 10 seconds and forward 30 seconds (proposal) are set as `seekbackward` and `seekforward` handlers with `seekOffset`; the next and previous track keys keep their grading meaning only in the commute mode, and in the file player they skip chapters.
  7. Rule: the sleep timer offers 5, 10, 20 and 30 minutes and an 'end of item' option, fades the volume over the last 5 seconds (proposal) and then pauses; it shows the time left; it never grades or discards a card.
  8. Rule: lock screen metadata shows only the item title and deck name, never card text, answers or transcript.
  9. Rule: a phone call or another app taking audio pauses playback; it resumes only by the user pressing play.
- **Data:** Preferences `audioRateDefault`, per item `audioRate`; no server data.
- **API and events:** `navigator.mediaSession.setActionHandler` and `metadata`, `HTMLMediaElement.playbackRate`, `speechSynthesis` (browser).
- **UI:** Rate buttons, rewind and forward buttons, sleep timer menu with time left, chapter list.
- **Repo placement:** `packages/core/src/audio/playback.ts` (new), `apps/web/src/ui/AudioPlayer.tsx` (new), tests `apps/web/tests/audio-playback.test.ts` (new).
- **Dependencies:** AUD-001.
- **Acceptance:**
  - [ ] Rates 0.5 and 3 are available in the file player.
  - [ ] A saved rate of 1.25 applies on the next open.
  - [ ] The lock screen shows the item title and no card text.
  - [ ] Seek back and forward handlers move 10 and 30 seconds.
  - [ ] The timer at 5 minutes pauses at 300 seconds after a 5 second fade.
  - [ ] A phone call pauses and does not auto resume.
- **Test plan:** Tests (new, `apps/web/tests/audio-playback.test.ts`, with a fake `mediaSession`): `rate_options_0_5_to_3`, `rate_saved_per_user_and_item`, `handlers_registered_when_playing`, `handlers_removed_on_stop`, `next_track_grades_3_in_commute` (exists in behavior, verified by reading), `previous_track_grades_1`, `seek_back_10_forward_30`, `metadata_title_only_no_card_text`, `unsupported_action_does_not_throw`, `sleep_timer_300s_with_5s_fade`, `sleep_end_of_item`, `timer_does_not_grade_cards`, `call_interrupt_pauses_no_resume`.
- **Sources:** `apps/web/src/lib/audio-engine.ts` (lines 1 to 50), `apps/web/src/components/AudioCommuteStudio.tsx` (rate buttons near line 291, utterance rate at line 84) and `apps/web/app/audio-commute/page.tsx` (lines 267 to 286), read.
- **Baseline:** `[~]` four speech rates and earbud next, previous and pause handlers exist in the commute page (verified by reading, not run); file player rates, seek handlers, lock screen metadata and the sleep timer are `[ ]`.
- **Arabic and RTL:** Control labels and timer texts need Arabic; the player keeps time and buttons in a left to right order unless the user reverses them (open).

### AUD-004 Audio digest of a review session

- **Parent / sub-features:** AUD-000, area 10.
- **What it does:** The app can build an audio digest of due cards for listening, with a question, a pause and then the answer, generated from the existing digest script helper.
- **Rules and edge cases:**
  1. The script uses `generateAudioDigestScript` and states the card count and the estimated duration.
  2. The pause before the answer is a setting of 2, 4 or 8 seconds.
  3. A digest never includes cards the user has not unlocked or has suspended.
  4. The digest is generated on device with the system voice; no audio is uploaded.
  5. Progress from listening is recorded only when the user answers after the pause, never from listening alone.
- **Data:** digest session record with card ids and answered flags.
- **API and events:** `POST /api/audio/digest`; event `audio.digest.generated`.
- **UI:** digest builder with a card count, duration estimate and a play screen with big controls.
- **Repo placement:** `packages/core/src/audio/index.ts` (existing), `apps/web/src/components/AudioDigest.tsx` (new), tests `packages/core/tests/audio-digest.test.ts` (new).
- **Dependencies:** AUD-003, area 10.
- **Acceptance:**
  - [x] `generateAudioDigestScript` exists.
  - [ ] The pause length is configurable.
  - [ ] Suspended cards are excluded.
  - [ ] Listening alone records no progress.
- **Test plan:** unit on the script builder, e2e digest run, manual.
- **Sources:** our design; the script helper is verified code.
- **Baseline:** `[~]` the helper exists; the surface is `[ ]`.
- **Arabic and RTL:** an Arabic digest uses an Arabic voice and the card counter uses locale digits.

### AUD-005 Spoken answer practice with the existing grader

- **Parent / sub-features:** AUD-000, area 10.
- **What it does:** Spoken answers and the grader as it is. Corrected from the old text: the grader returns a grade, a confidence and the two normalized strings, but no differences, and the hands-free review path can grade a card without the learner confirming.
- **Rules and edge cases:**
  1. Verified in `evaluateSpokenAnswer`: both texts are normalized (lowercase, punctuation to spaces, spaces collapsed); empty spoken text gives confidence 0 and grade 1; an exact normalized match gives 1.0 and grade 4; a containment either way gives 0.9 and grade 3; otherwise confidence = max(raw similarity, 0.95 x phonetic similarity), where similarity is 1 - edit distance / longer length.
  2. Verified thresholds: confidence 0.85 or more is grade 4 and a match, 0.70 or more grade 3 and a match, 0.50 or more grade 2 and not a match, below 0.50 grade 1.
  3. Worked examples from the code (arithmetic, not run): spoken 'paris' vs expected 'parris' gives raw 5/6 = 0.83, phonetic 0.95 x 5/6 = 0.79, so 0.83, grade 3; spoken 'write' vs 'right' gives phonetic equality ('rat' after the simplification), so 0.95, grade 4; spoken 'it is paris' vs expected 'paris' is containment, 0.9, grade 3.
  4. Verified defect by reading, not run: containment works in both directions, so a spoken single letter 'a' against the expected 'paris' scores 0.9 and grade 3 ('paris' includes 'a'); any short spoken fragment that is a substring of the answer (for example 'par') scores as a good match; an empty expected string (normalized) matches every spoken text.
  5. Verified defect by reading, not run: `/api/audio/grade` returns `ok`, `pass` and the result fields, but the hands-free review path reads `feedback` and `score`, which the route never sends, so the screen feedback text is undefined after grading; and the route body schema has no length limit on `spoken` or `expected` (no maximum found).
  6. Verified: there are two review paths: the typed or tapped path only suggests a grade (`suggestedOralGrade`, highlighted, revealed), but the hands-free path (`listenForSpeech(6000)`) calls the route and then calls `gradeMutation` with the returned grade and confidence 1, so a card is graded without learner confirmation; this contradicts old rule 2, and a bad recognition can lower a card's schedule.
  7. Verified: recognized text is shown as 'Heard: ...' and there is no edit field before grading; no differing words are computed anywhere (old rule 2 wanted them); the phonetic rules are English only.
  8. Rule: spoken grading never writes a review by itself: the result panel shows the grade as a suggestion with Accept, Edit text and Show answer; a hands-free mode may auto accept only grade 3 or 4 after a 3 second undo window (proposal, off by default).
  9. Rule: fix containment: it counts only when the shorter text has at least 4 characters and at least 60 percent of the longer text's length (proposal), and an empty expected text is never graded.
  10. Rule: the route returns `feedback` and `score` (the same as confidence x 100, rounded) or the page stops reading them; the body has a 2000 character limit per field.
  11. Rule: differences are word level: words in the expected answer that are missing from the spoken text are underlined; extra spoken words are dimmed.
  12. Rule: recognition and grading stay on the device or in the app's own route; nothing is sent to an outside speech service by this entry (the schema lists openai, gemini and elevenlabs as engine names; whether any is wired was not checked, unverified).
- **Data:** Result `{isMatch, confidence, grade, spokenNormalized, expectedNormalized}`; proposed `differences[]`.
- **API and events:** `POST /api/audio/grade` body `{spoken, expected}` returns `{ok, pass, isMatch, confidence, grade, spokenNormalized, expectedNormalized}` (verified); proposed `feedback`, `score`.
- **UI:** Heard text (editable), grade suggestion with Accept, differences, Show answer.
- **Repo placement:** `packages/core/src/audio/index.ts` (existing), `apps/web/src/components/SpokenAnswer.tsx` (new), tests `packages/core/tests/spoken-answer.test.ts` (new).
- **Dependencies:** A11-024, area 10.
- **Acceptance:**
  - [ ] 'paris' vs 'parris' gives 0.83 and grade 3.
  - [ ] 'write' vs 'right' gives 0.95 and grade 4.
  - [ ] A spoken 'par' vs 'paris' is not graded as a good match.
  - [ ] An empty expected answer is never graded.
  - [ ] The hands-free path does not grade without Accept, or auto accepts only after the undo window when enabled.
  - [ ] The route response has the fields the page reads.
  - [ ] Missing words are underlined.
- **Test plan:** Tests (core: the existing file has cases for normalization, distance, phonetic rules, exact and substring matches, phonetic tolerance and a wrong answer; new names): `paris_parris_0_83_grade_3`, `write_right_0_95_grade_4`, `it_is_paris_contains_0_9`, `empty_spoken_grade_1`, `confidence_0_85_grade_4`, `confidence_0_70_grade_3`, `confidence_0_50_grade_2_not_match`, `confidence_0_49_grade_1`, `short_fragment_par_not_match` (fails today), `empty_expected_not_graded` (fails today), `single_letter_a_not_match` (fails today); route: `route_returns_feedback_and_score` (fails today), `route_rejects_2001_chars`; web: `hands_free_requires_accept` (fails today), `edit_heard_text_regrades`, `differences_underlined`, `arabic_text_levenshtein_exact`.
- **Sources:** `packages/core/src/audio/index.ts` (lines 1 to 185), `apps/web/src/server/handlers/audio/grade/route.ts` (all), `apps/web/app/review/page.tsx` (lines 680 to 695, 805 to 850, 1730 to 1745) and test names in `packages/core/tests/audio.test.ts`, read.
- **Baseline:** `[~]` the grader, its route and the suggested grade path exist with core tests (verified by name and by reading, not run); the containment and empty-answer defects, the missing `feedback`, the unconfirmed hands-free grading, the editable text and differences are `[ ]`.
- **Arabic and RTL:** Arabic text is compared by plain edit distance with no Arabic normalization of letter forms or diacritics (by reading; the punctuation set lacks the Arabic comma and question mark); the phonetic rules are English only.

### AUD-006 Lecture recording with slide or page sync

- **Parent / sub-features:** AUD-001.
- **What it does:** A user records a lecture while flipping pages or slides, and the recording keeps page change times so playback follows the pages.
- **Rules and edge cases:**
  1. A page change during recording writes a marker with the audio offset.
  2. Playback shows the page that matches the current offset and switches automatically.
  3. A manual scroll during playback pauses auto switching for 30 seconds.
  4. Markers can be edited or deleted afterwards.
  5. A recording with no page markers behaves as a plain audio note.
- **Data:** `audio_markers(asset_id, offset_ms, page_ref)`.
- **API and events:** `POST /api/audio/markers`.
- **UI:** record mode with a page indicator, playback with an auto switch toggle.
- **Repo placement:** `packages/core/src/audio/markers.ts` (new), tests `packages/core/tests/audio-markers.test.ts` (new).
- **Dependencies:** AUD-001, PDF-001.
- **Acceptance:**
  - [ ] A page flip writes a marker.
  - [ ] Playback switches pages automatically.
  - [ ] A manual scroll pauses switching for 30 seconds.
  - [ ] Markers can be deleted.
- **Test plan:** e2e record with page flips, unit on the marker lookup, manual.
- **Sources:** our design; slide sync in other products is cited in `../research/onenote-inventory-01-ink-audio-search-ocr.md` as an idea only.
- **Baseline:** `[ ]` no recording exists.
- **Arabic and RTL:** page markers are page based and direction free; the indicator mirrors.

### AUD-007 Audio download and offline playback

- **Parent / sub-features:** AUD-003, area 12.
- **What it does:** An audio asset can be downloaded for offline playback with a size shown before download, and a downloaded asset plays without a network.
- **Rules and edge cases:**
  1. The download action shows size and remaining storage.
  2. A download over the free storage floor is refused with the numbers.
  3. Downloaded audio is stored in the encrypted cache and removed when the item is deleted.
  4. A partial download resumes from the last byte range.
  5. Offline playback shows the transcript if it is cached, otherwise a note.
- **Data:** cache entries keyed by asset hash.
- **API and events:** none beyond the media route.
- **UI:** download button with progress and a downloaded badge.
- **Repo placement:** `packages/core/src/audio/offline.ts` (new), tests `packages/core/tests/audio-offline.test.ts` (new).
- **Dependencies:** AUD-003, area 12.
- **Acceptance:**
  - [ ] Size is shown before download.
  - [ ] The storage floor blocks with numbers.
  - [ ] A partial download resumes.
  - [ ] Deleted items remove their audio.
- **Test plan:** e2e download and airplane mode, unit on the resume math, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no offline audio exists.
- **Arabic and RTL:** sizes and dates use locale format.

### AUD-008 Audio search inside recordings

- **Parent / sub-features:** AUD-002.
- **What it does:** Search covers transcripts, and a match opens the recording at the matched segment with the phrase highlighted.
- **Rules and edge cases:**
  1. Search runs over normalized transcript text and returns asset, segment and offset.
  2. Arabic search matches with and without diacritics and alef variants.
  3. A recording with no transcript is excluded from search and listed under "not searchable yet".
  4. Results show the matched phrase in context.
  5. Search never streams audio to find a phrase.
- **Data:** transcript index.
- **API and events:** `GET /api/search?kinds=audio`.
- **UI:** results with a play action and a context line.
- **Repo placement:** `packages/core/src/audio/search.ts` (new), tests `packages/core/tests/audio-search.test.ts` (new).
- **Dependencies:** AUD-002, area 04.
- **Acceptance:**
  - [ ] A match opens the recording at the segment.
  - [ ] Arabic normalization applies.
  - [ ] Untranscribed audio is listed as not searchable.
  - [ ] No audio is streamed for search.
- **Test plan:** unit on the index, e2e search and play, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no audio search exists.
- **Arabic and RTL:** the matched phrase keeps its direction and the timecode stays LTR.

### AUD-009 Audio quality, noise and level feedback

- **Parent / sub-features:** AUD-001.
- **What it does:** While recording, a level meter shows input, a clipping warning appears, and a low input warning suggests moving closer.
- **Rules and edge cases:**
  1. The meter shows a rolling 2 second window and a peak hold.
  2. Clipping shows a warning that clears after 3 seconds below the threshold.
  3. A recording that stays silent for 10 seconds shows a hint and offers to stop.
  4. The recording keeps going through warnings; none stops the session.
  5. Warnings are logged with timestamps in the item so a later listener knows.
- **Data:** warnings recorded on the asset row.
- **API and events:** none.
- **UI:** meter, two warning chips, a stop suggestion.
- **Repo placement:** `packages/core/src/audio/quality.ts` (new), `apps/web/src/ui/AudioMeter.tsx` (new), tests `packages/core/tests/audio-quality.test.ts` (new).
- **Dependencies:** AUD-001.
- **Acceptance:**
  - [ ] Clipping warns and clears.
  - [ ] Silence warns after 10 seconds.
  - [ ] Warnings never stop the recording.
  - [ ] Warnings are stored with timestamps.
- **Test plan:** unit on the meter math, device test with a noisy room, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no meter exists.
- **Arabic and RTL:** warnings are translated and the meter mirrors.

### AUD-010 Audio retention and privacy

- **Parent / sub-features:** AUD-001, VOX-003.
- **What it does:** Recordings are private by default, encrypted at rest, never shared with a link unless the user exports them, and can be deleted with the transcript kept.
- **Rules and edge cases:**
  1. Audio is encrypted with the same envelope as other attachments.
  2. No audio is sent to a third party unless the user enabled cloud transcription, which names the provider.
  3. Export produces the audio file plus the transcript as a text file.
  4. Deleting audio keeps the transcript and marks the item.
  5. A recording that captured a private conversation is deletable in one action with the transcript offered for deletion too.
- **Data:** storage envelope from area 27, `audio_assets.bytes`.
- **API and events:** `DELETE /api/audio/:id`.
- **UI:** privacy section on the audio item with delete and export.
- **Repo placement:** `packages/core/src/audio/privacy.ts` (new), tests `packages/core/tests/audio-privacy.test.ts` (new).
- **Dependencies:** area 27, VOX-003.
- **Acceptance:**
  - [ ] Audio is encrypted at rest.
  - [ ] No third party receives audio by default.
  - [ ] Deleting audio keeps the transcript.
  - [ ] Export produces both files.
- **Test plan:** storage inspection test, unit on the delete rule, manual.
- **Sources:** our design; area 27 owns the encryption envelope.
- **Baseline:** `[ ]` no audio storage exists.
- **Arabic and RTL:** the export names the language of the transcript.
