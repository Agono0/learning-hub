# 18.5 Audio, transcripts and spoken review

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
- **What it does:** Playback supports 0.5x to 3x speed, a 10 second rewind, a sleep timer and background play with lock screen controls.
- **Rules and edge cases:**
  1. Speed persists per item and per user.
  2. Rewind is 10 seconds, forward is 30 seconds (proposal), both configurable.
  3. A sleep timer offers 5, 10, 20 and 30 minutes and fades out.
  4. Background play shows title and controls on the lock screen, with no transcript text.
  5. A phone call pauses playback and does not auto-resume.
- **Data:** none beyond preferences.
- **API and events:** platform media session through `apps/web/src/platform/shims/media-session.ts` (new).
- **UI:** player bar with speed, rewind, timer and a chapter list.
- **Repo placement:** `packages/core/src/audio/playback.ts` (new), `apps/web/src/ui/AudioPlayer.tsx` (new), tests `apps/web/tests/audio-playback.test.ts` (new).
- **Dependencies:** AUD-001.
- **Acceptance:**
  - [ ] Speed persists per item.
  - [ ] The sleep timer fades out.
  - [ ] Lock screen shows no transcript text.
  - [ ] A call pauses and does not resume.
- **Test plan:** device test on 3 platforms, unit on the timer, manual.
- **Sources:** our design; background audio per platform is `[unverified]`.
- **Baseline:** `[ ]` no player exists.
- **Arabic and RTL:** the player bar mirrors and timecodes stay LTR.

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
- **What it does:** A card can be answered out loud, and the existing grader compares the spoken text to the expected answer and reports a score with the differing words marked.
- **Rules and edge cases:**
  1. Grading uses `evaluateSpokenAnswer`, which normalizes with `normalizeSpeechText`, applies `phoneticSimplify` and measures `levenshteinDistance`.
  2. The result shows a score, the recognized text and the differences, and never auto-grades a card.
  3. A score below the threshold suggests "show answer" instead of a grade.
  4. The recognized text is editable so a user can fix a recognition error before grading.
  5. Nothing is uploaded; recognition uses the platform engine.
- **Data:** none beyond the review record.
- **API and events:** client side; no route.
- **UI:** speak button on the review screen, result panel with differences.
- **Repo placement:** `packages/core/src/audio/index.ts` (existing), `apps/web/src/components/SpokenAnswer.tsx` (new), tests `packages/core/tests/spoken-answer.test.ts` (new).
- **Dependencies:** A11-024, area 10.
- **Acceptance:**
  - [x] `evaluateSpokenAnswer` exists.
  - [ ] The result shows the recognized text and differences.
  - [ ] Nothing is auto-graded.
  - [ ] The recognized text is editable before grading.
- **Test plan:** unit over 20 answer pairs, manual on device, screen reader check.
- **Sources:** our design; the grader is verified code.
- **Baseline:** `[~]` the grader exists; the surface is `[ ]`.
- **Arabic and RTL:** Arabic spoken answers are compared after normalization that strips diacritics; accuracy is `[unverified]` until tested.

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
