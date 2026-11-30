> ORIGINAL IDEAS (proposals, separate count). Server ASR or audio disclosure is an option, not approved.

# Original idea lane, chunk 18: listening and speaking practice

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN. No claim is made that any pronunciation scoring is accurate.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-L1 (original idea) Listening practice with segment replay and sentence-level transcript reveal

**Problem.** Listening practice in study apps is usually a play button and a transcript. Either the learner reads the transcript instead of listening, or they listen without any way to check what they missed. Arabic adds a specific difficulty: a word boundary is often invisible in speech, so a learner cannot tell where one word ended and the next began.

**Proposed behavior.**

- Audio is segmented into sentences, and each sentence can be replayed alone, slowed without pitch distortion, or looped.
- The transcript is hidden by default and revealed per sentence, not per clip. A revealed sentence records which words were looked at.
- A "word boundaries" view shows the sentence with spacing hints after a failed listen, which is the information the learner was missing.
- The learner answers a comprehension question before any reveal, so listening is retrieval, not passive exposure.
- Difficult sentences can be added to the review queue as listening items, not as reading cards.

**Data.**

- `audio_clip(id, source, license_note, duration, sentence_segments[])`.
- `listen_attempt(clip_id, learner_id, question_answer, reveals[], completed_at)`.

**UI.**

- A player with sentence chips, a speed control that stays at the chosen rate, and a transcript that opens line by line.
- A boundary view that appears only after a miss.

**API.**

- `GET /audio/{id}/segments` and `POST /audio/{id}/attempts`.

**Risks and unresolved choices.**

- Sentence segmentation must be authored or checked; an automatic splitter will cut mid-phrase and make replay confusing.
- Slowing audio below a certain rate distorts Arabic consonants in ways that teach the wrong sound. The minimum rate needs care, and this file does not set it (UNCERTAIN).
- Audio content is licensed content. Every clip needs a source and a license note, and a takedown path.

**Grounding.**

- None cited for the audio mechanics. Licensing must be checked per clip.

---

## OI-L2 (original idea) Shadowing with side-by-side playback, and no pronunciation score

**Problem.** Speaking practice needs feedback, and automatic pronunciation scoring is tempting. For Arabic it is unreliable: the same word can be pronounced differently across regions and registers, and a score that penalizes a valid accent teaches the learner to distrust their own ear. But learners still need a way to hear themselves against a model.

**Proposed behavior.**

- The learner records a phrase, then hears their recording and the model side by side, or mixed at a chosen balance, with the waveform aligned at the phrase level.
- The app shows objective facts only: duration difference, pause positions, and where the two waveforms diverge most. It does not label a sound as wrong.
- The learner can mark their own attempt as close, off, or unsure, and that self-mark drives repetition.
- A teacher or peer can leave a comment on a specific timestamp, and comments are attached to the recording.
- A "slow model" version is available for phrases the learner cannot yet follow.

**Data.**

- `shadow_attempt(learner_id, phrase_id, audio_ref, duration_ms, pause_positions[], self_mark)`.
- `timestamp_comment(attempt_id, author, at_ms, text)`.

**UI.**

- A two-waveform view with a balance slider, and a comment layer on the timeline.
- A phrase list with the learner's self-marks.

**API.**

- `POST /shadow/attempts` and `GET /shadow/attempts/{id}/compare`.
- `POST /shadow/attempts/{id}/comments`.

**Risks and unresolved choices.**

- Waveform comparison can suggest precision the analysis does not have. The UI must not imply a diagnosis.
- Recording quality varies by device and room, and a quiet recording can look "different" for reasons unrelated to pronunciation.
- Storing voice recordings is personal data, and children's voices need stricter rules. Retention and sharing are OPEN.

**Grounding.**

- None cited. The deliberate absence of a pronunciation score is a design choice based on the risk of false correction, not on a measured comparison.

---

## OI-L3 (original idea) Voice variety and noise conditions as a practice dimension

**Problem.** Learners train on one clean voice and then fail in the world, where speakers have different accents, speeds and background noise. Arabic makes this sharp: the same word sounds different across regions, and a learner who only heard one reader struggles with a shopkeeper.

**Proposed behavior.**

- Each audio item is tagged with speaker attributes that matter: region or dialect, speaking rate, and recording condition (studio, phone, street).
- Practice can be filtered or scheduled by these tags, and the app deliberately introduces variety over time rather than at random.
- A "hard mode" pairs a fast speaker with background noise, but only after the learner has passed the same content in clean audio.
- The app shows the learner their own performance by condition, so a gap is visible ("you understand studio audio well, phone audio less").
- Tagging is authored per clip; the app does not guess a speaker's region from the audio.

**Data.**

- `clip_tags(clip_id, dialect_tag, rate_band, condition, tagged_by)`.
- `condition_performance(learner_id, condition, accuracy, samples)`.

**UI.**

- A filter row for conditions, and a performance-by-condition chart.
- A difficulty ladder that shows the next condition to try.

**API.**

- `GET /audio?dialect=&rate=&condition=` for filtered practice.
- `GET /listening/performance?by=condition` returning per-condition accuracy with sample counts.

**Risks and unresolved choices.**

- Dialect tagging of a speaker is sensitive and easy to get wrong. Authors should tag, and the tag should describe the recording, not claim the speaker's identity.
- Noise-added audio is synthetic and may not resemble real noise. Recorded-in-noise clips are better but harder to license.
- Variety can overwhelm beginners. The ladder must be gated by demonstrated performance.

**Grounding.**

- Register and dialect variation as a real dimension of Arabic use, with MSA as the neutral baseline: https://en.wikipedia.org/wiki/I%27rab

---

## OI-L4 (original idea) Sentence-aligned video subtitles that respect both directions

**Problem.** Watching Arabic video with subtitles is one of the most effective ways to build listening, but the mechanics are bad in most apps: subtitles are timed to the video, not to sentences, so a learner cannot replay one line; and Arabic subtitles over a mostly Latin interface inherit the wrong direction, so punctuation and numbers land on the wrong side.

**Proposed behavior.**

- Subtitles are aligned to sentences, not only to timecodes, so a learner can tap a line and replay exactly that line.
- Each subtitle line renders in its own direction with isolates, and numbers inside the line keep their own direction, so a line that mixes Arabic and digits reads correctly.
- The transcript can be revealed per line, and unknown words in a line can be tapped for lookup (chunk 15).
- Keyboard control is complete: play, pause, previous line, next line, reveal, and lookup.
- A line the learner replays repeatedly is offered as a listening item, with the clip trimmed to that line.

**Data.**

- `video_item(id, source, license_note, duration, lines[])`.
- `subtitle_line(video_id, index, start_ms, end_ms, text, sentence_id)`.
- `line_replay(video_id, line_index, learner_id, count)`.

**UI.**

- A player with a line list, and a subtitle overlay that can be moved or resized.
- A per-line action menu: replay, reveal, look up, add.

**API.**

- `GET /video/{id}/lines` and `POST /video/{id}/lines/{index}/replay`.
- `POST /items/from-line` to create a listening item trimmed to the line.

**Risks and unresolved choices.**

- Alignment work is the cost. Automatic alignment needs a transcript and a forced aligner, and errors show up as subtitles that drift.
- Video licensing is stricter than text. A feature that encourages downloading video is a legal risk; streaming with local alignment data is safer.
- Subtitle rendering over video is a platform problem in Tauri, where the video element and overlay are handled differently per WebView.

**Grounding.**

- Per-line direction and isolates, which keep mixed Arabic and digits in order: https://www.unicode.org/reports/tr9/

---

## OI-L5 (original idea) Spoken notes that become cards after confirmation

**Problem.** A learner walking home thinks of a word or a sentence and wants to capture it. Typing Arabic on a phone while walking is impractical. Voice capture is natural, but automatic Arabic speech recognition is error-prone, and an unconfirmed transcription becomes a wrong card.

**Proposed behavior.**

- A one-tap record button captures a short note, and the app transcribes it locally or on the server depending on settings.
- The transcription is always shown for confirmation before it becomes anything. The learner can edit it with the keyboard, or discard it.
- If the note contains a word the learner wants to study, the app proposes a card with the note as the sentence and the word highlighted, and the learner confirms.
- A "no transcription" mode stores the audio with a typed title only, for learners who prefer not to rely on recognition.
- Notes are stored locally by default, with sharing off.

**Data.**

- `voice_note(id, learner_id, audio_ref, transcript, confirmed, created_at)`.
- `note_card(note_id, card_id, word_span)`.

**UI.**

- A record control with a waveform and a single confirm screen.
- A notes list with audio playback and the transcript.

**API.**

- `POST /notes/voice` and `POST /notes/{id}/confirm`.

**Risks and unresolved choices.**

- Arabic speech recognition quality varies by dialect and by how much the speaker mixes languages. A wrong transcript that the learner rubber-stamps is worse than no feature.
- Recording in public is awkward, and voice notes contain personal data. Retention must be short by default.
- On-device recognition may not exist for the platform or the dialect, so a server path is needed, which raises privacy questions.

**Grounding.**

- None cited. Recognition accuracy for Arabic dialects is UNCERTAIN and must be measured before shipping.
