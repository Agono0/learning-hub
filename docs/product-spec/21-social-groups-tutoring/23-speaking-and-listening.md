# 21.23 Speaking and listening without a paid speech service

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-1301..1308 (rooms) and PLN-281 (a card read the way it is shown). Grounded in `packages/core/src/audio/index.ts` (`speechEngineSchema` with `webspeech`, `openai`, `gemini`, `elevenlabs` and `local_wasm`; `AudioDigestCue` with phases `intro`, `prompt`, `pause`, `answer` and `outro`; `AudioDigestScript` with `totalEstimatedSeconds` and `cardCount`; `CardReviewPrompt`; `SpeechGradeResult`; `normalizeSpeechText`; `levenshteinDistance`; `phoneticSimplify`; `evaluateSpokenAnswer`; `resampleTo16k`; `generateAudioDigestScript`) and in the room message and timer rules. The schema names paid engines; this release uses only the on-device ones, and that is a decision stated here rather than a line in a config file.

### SOC-2301 Only on-device speech, and the engines that are not used

- **Parent / sub-features:** PLN-281, area 21. Children SOC-2302 (spoken answers), SOC-2304 (the digest).
- **What it does:** Speech features run on the device, and the paid engines named in the schema are not called in this release.
- **Rules and edge cases:**
  - 1. Only `webspeech` and `local_wasm` are used, and `openai`, `gemini` and `elevenlabs` are present in the schema but not selected by any shipped path.
  - 2. The engine choice is not a user setting in this release, because there is only one class of engine available.
  - 3. No audio leaves the device for transcription or grading, and the file states that plainly.
  - 4. A path that would need a paid engine is refused with a stated message rather than silently falling back to a cloud service.
  - 5. The refusal names what is unavailable in the user's words, and does not name a vendor.
  - 6. A test asserts no shipped code path selects one of the three paid engine values.
  - 7. The schema keeps the values so a later decision is a code change with a review, not an invented value.
  - 8. The file states that the schema's presence of a value is not evidence that it is used, which is a distinction a reader can check.
- **Data:** none.
- **API and events:** none.
- **UI:** the audio setting.
- **Repo placement:** `packages/core/src/audio/index.ts:9` (exists).
- **Dependencies:** PLN-281.
- **Acceptance:**
  - [ ] Only the two local engines are used.
  - [ ] No audio leaves the device.
  - [ ] A paid path is refused with a plain message.
  - [ ] The schema values are kept for a later review.
- **Test plan:** the engine-selection test; a no-network test on the speech path; a refusal-message test.
- **Sources:** `packages/core/src/audio/index.ts:9` (`speechEngineSchema`).
- **Baseline:** `[~]` the schema exists with five values; no shipped path is verified here to use three of them.
- **Arabic and RTL:** The setting mirrors and the refusal is written in both languages.

### SOC-2302 A spoken answer graded on the device

- **Parent / sub-features:** SOC-2301. Children SOC-2303 (what is kept).
- **What it does:** A learner can answer a card aloud and get a pass or a retry from a local comparison, with the method stated.
- **Rules and edge cases:**
  - 1. The comparison is text-based after recognition: `normalizeSpeechText` lowercases and strips punctuation, then `evaluateSpokenAnswer` compares with `levenshteinDistance` and `phoneticSimplify`.
  - 2. A near match within the stated distance is accepted, and the screen shows what was heard beside what was expected.
  - 3. A learner can mark the answer correct anyway, and that choice is recorded as theirs rather than as the recogniser's.
  - 4. The grade is a `SpeechGradeResult` with the accepted flag and the distance, and it is not a score out of anything.
  - 5. The recogniser's own confidence is shown where the platform reports it, and an absent confidence is shown as absent.
  - 6. A card with a spoken answer is not the only way to review it, and the typed path stays available.
  - 7. A wrong grade does not change the card's schedule until the learner confirms or the app's stated default applies, and the default is stated.
  - 8. A test grades a near match and asserts acceptance, and a test grades a clearly different phrase and asserts a retry with the heard text shown.
- **Data:** none stored beyond the review outcome.
- **API and events:** none.
- **UI:** the spoken answer screen.
- **Repo placement:** `packages/core/src/audio/index.ts:99` (exists).
- **Dependencies:** SOC-2301.
- **Acceptance:**
  - [ ] The method is stated.
  - [ ] The heard text is shown beside the expected.
  - [ ] The learner can override and it is recorded as theirs.
  - [ ] The typed path stays available.
- **Test plan:** the near-match test; a clearly-wrong test; an override test.
- **Sources:** `packages/core/src/audio/index.ts:50` (`normalizeSpeechText`), `:61`, `:86`, `:99` (`evaluateSpokenAnswer`).
- **Baseline:** `[x]` the functions exist; the override and the default rule do not.
- **Arabic and RTL:** The heard and expected strings keep their own direction, and the comparison works on normalised text rather than on direction.

### SOC-2303 What the microphone path keeps

- **Parent / sub-features:** SOC-2302. Children SOC-2304.
- **What it does:** The app keeps the text it compared and not the recording, and the person is told that before the microphone opens.
- **Rules and edge cases:**
  - 1. Audio is processed on the device and is not uploaded, and no recording is stored.
  - 2. The recognised text is used for the comparison and is not stored with the card or in the review history.
  - 3. The screen states both facts before the microphone opens, in one sentence, and the permission prompt follows it.
  - 4. The microphone permission is requested at the moment of first use and not at first launch, per the permission ids.
  - 5. A denied permission leaves the typed path working and shows the setting route.
  - 6. The resampling helper `resampleTo16k` is applied on the device, and no buffer is written to disk.
  - 7. A test asserts no audio buffer and no recognised text is written to storage during a spoken review.
  - 8. A test denies the permission and asserts the typed path and the setting route.
- **Data:** none.
- **API and events:** none.
- **UI:** the permission statement and the setting route.
- **Repo placement:** `packages/core/src/audio/index.ts:180` (exists).
- **Dependencies:** SOC-2302.
- **Acceptance:**
  - [ ] No recording is stored and no text is stored.
  - [ ] The statement precedes the permission prompt.
  - [ ] A denial leaves the typed path.
  - [ ] Nothing is written to disk.
- **Test plan:** the no-storage test; a denial test; a statement-position test.
- **Sources:** `packages/core/src/audio/index.ts:180` (`resampleTo16k`), `packages/core/src/permissions/index.ts`.
- **Baseline:** `[~]` the helper exists; the statement and the storage rule are not stated.
- **Arabic and RTL:** The statement is written in both languages and mirrors.

### SOC-2304 A digest to listen to on the way somewhere

- **Parent / sub-features:** SOC-2301. Children SOC-2305 (length).
- **What it does:** The app can build a listening script from a deck, with prompts, pauses and answers, and it states how long it will run before it plays.
- **Rules and edge cases:**
  - 1. The script is a list of `AudioDigestCue` values with the five phases, generated by `generateAudioDigestScript`.
  - 2. The script states `cardCount` and `totalEstimatedSeconds` before playback, so a learner knows what they are starting.
  - 3. The pause length between prompt and answer comes from `calculateAudioRecallPauseMs`, which reads the card's stability, per PLN-301.
  - 4. The digest is generated on the device and played by the platform's own speech, with no audio file stored.
  - 5. The digest does not change a card's schedule, and listening is not a review.
  - 6. A digest over a stated card count (`proposal`: 100) is refused with the count and the limit, rather than played for an hour.
  - 7. A learner can stop at any point, and stopping does not record a partial review.
  - 8. A test generates a script and asserts the phase order and the estimated seconds, and a test asserts a 101-card digest is refused with both numbers.
- **Data:** none stored.
- **API and events:** `POST /api/audio/digest`. Events: none.
- **UI:** the digest screen with the length and a stop action.
- **Repo placement:** `packages/core/src/audio/index.ts:206` (exists), `packages/core/src/circadian/index.ts:25` (exists).
- **Dependencies:** SOC-2301, PLN-301.
- **Acceptance:**
  - [ ] The length is stated before playback.
  - [ ] Phase order is prompt, pause, answer.
  - [ ] Listening is not a review.
  - [ ] An oversized digest is refused with both numbers.
- **Test plan:** the phase-order test; a length-statement test; an oversize refusal test.
- **Sources:** `packages/core/src/audio/index.ts:18` (`AudioDigestCue`), `:206` (`generateAudioDigestScript`).
- **Baseline:** `[~]` the generator exists; no length statement or limit.
- **Arabic and RTL:** The digest reads in the card's own language, and the length is stated in minutes with the user's numerals.

### SOC-2305 A digest in a room, and who hears it

- **Parent / sub-features:** SOC-2304, SOC-1306.
- **What it does:** A digest played during a room session is played on the person's own device, and no audio is streamed to the room.
- **Rules and edge cases:**
  - 1. A digest is local playback, and the room carries no audio in this release.
  - 2. A person can play a digest while in a room without the room knowing what they are listening to.
  - 3. The room's timer is unaffected by a digest, and the digest does not pause the room's timer.
  - 4. A room's message list carries no reference to a digest, per SOC-1906's pattern for private activity.
  - 5. A person who plays a digest instead of reviewing records no review, per SOC-2304.
  - 6. The file states that there is no voice chat in a room, so nobody waits for one.
  - 7. A test runs a digest during a room session and asserts no room message and no timer change.
  - 8. A test asserts no route accepts an audio stream for a room.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/audio/index.ts` (exists), `apps/worker/src/study-room.ts` (exists).
- **Dependencies:** SOC-2304, SOC-1306.
- **Acceptance:**
  - [ ] Playback is local and the room carries no audio.
  - [ ] The room timer is unaffected.
  - [ ] No room message references a digest.
  - [ ] No voice chat exists.
- **Test plan:** the digest-during-room test; a no-audio-route test; a timer test.
- **Sources:** `apps/worker/src/study-room.ts`, SOC-1306.
- **Baseline:** `[~]` no audio path exists in the room; the absence is not stated.
- **Arabic and RTL:** Not applicable; no room-facing text changes.

### SOC-2306 A spoken answer in a language the recogniser does not know

- **Parent / sub-features:** SOC-2302, SOC-2305.
- **What it does:** When the recogniser cannot handle the card's language, the app says so and does not grade a guess.
- **Rules and edge cases:**
  - 1. The recogniser's language is set from the card's own language where the platform supports it, per LMS-184's course language rule.
  - 2. An unsupported language produces a stated message and the typed path, rather than a low-confidence grade.
  - 3. A card with a mixed script is graded on the text after `normalizeSpeechText`, and the screen states that the comparison is text-based.
  - 4. A grade below a stated confidence (`proposal`: the platform's own low band) is shown as a retry rather than as wrong.
  - 5. The person can mark a retry as correct, per SOC-2302, and the choice is recorded as theirs.
  - 6. The app does not silently switch to a different recogniser for another language, per SOC-2301.
  - 7. A test sets an unsupported language and asserts the message and the typed path, and a test asserts no grade is produced.
  - 8. A test grades an Arabic phrase with diacritics and asserts the normalised comparison still accepts a match without them.
- **Data:** none.
- **API and events:** none.
- **UI:** the unsupported-language message.
- **Repo placement:** `packages/core/src/audio/index.ts` (exists).
- **Dependencies:** SOC-2302, LMS-184.
- **Acceptance:**
  - [ ] An unsupported language is stated, not graded.
  - [ ] No silent engine switch.
  - [ ] Low confidence means a retry.
  - [ ] Diacritics do not break a match.
- **Test plan:** the unsupported-language test; a diacritics test; a no-engine-switch test.
- **Sources:** `packages/core/src/audio/index.ts:50` (`normalizeSpeechText`), LMS-184.
- **Baseline:** `[ ]` no language handling is stated.
- **Arabic and RTL:** The message is written in both languages and the Arabic case is the one this entry is tested against.

### SOC-2307 The audio setting, and the three things it controls

- **Parent / sub-features:** SOC-2303, PLN-282.
- **What it does:** Sound, haptics and motion are separate settings, and turning sound off leaves the others alone.
- **Rules and edge cases:**
  - 1. Sound is one setting and covers the earcon, the digest and any spoken feedback.
  - 2. Haptics and motion are separate settings, per PLN-282, and none of the three changes another.
  - 3. Sound is off by default on a device that reports silent mode, and the setting states why it is off.
  - 4. A change takes effect for the next sound and does not interrupt one already playing, except for a stop action.
  - 5. A person can stop a digest from the notification shade where the platform allows it, and the file states which platforms do.
  - 6. No sound plays during quiet hours for a notification, per `isQuietHours`, and an in-session digest is not a notification.
  - 7. A test turns sound off and asserts the earcon and digest are silent while haptics still fire.
  - 8. A test asserts the silent-mode default is stated in the setting.
- **Data:** the existing settings row.
- **API and events:** none.
- **UI:** the three settings.
- **Repo placement:** `packages/core/src/audio/index.ts` (exists) plus settings.
- **Dependencies:** SOC-2303, PLN-282.
- **Acceptance:**
  - [ ] Three independent settings.
  - [ ] The silent-mode default is explained.
  - [ ] A stop action exists.
  - [ ] Quiet hours do not mute an in-session digest.
- **Test plan:** the sound-off test; a silent-default test; a stop-action test.
- **Sources:** `packages/core/src/permissions/index.ts`, `packages/core/src/reminders/index.ts` (`isQuietHours`).
- **Baseline:** `[~]` settings exist; the three-way separation is not stated for audio.
- **Arabic and RTL:** The settings mirror and the explanation reads as one sentence.

### SOC-2308 What this feature is not

- **Parent / sub-features:** SOC-2307.
- **What it does:** The file lists what the audio features do not do, so nobody expects a tutor, a translator or a pronunciation coach.
- **Rules and edge cases:**
  - 1. It is not a pronunciation coach: the comparison is text-based after recognition, and no phoneme-level score is produced.
  - 2. It is not a translator, and no spoken text is translated, per LMS-188.
  - 3. It is not a tutor and gives no spoken explanation beyond the card's own answer.
  - 4. It does not record, store or transmit audio, per SOC-2303.
  - 5. It does not work offline for the speech recognition itself unless the platform's own recogniser works offline, and the file says which case applies rather than promising offline.
  - 6. It does not grade an accent or a dialect, and a mismatch is treated as a retry rather than as an error by the person.
  - 7. It does not use a paid service, per SOC-2301, and no feature is gated behind a purchase.
  - 8. A test asserts no phoneme score field exists, and a test asserts no translation call is made from the audio path.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/audio/index.ts` (exists).
- **Dependencies:** SOC-2307.
- **Acceptance:**
  - [ ] No phoneme score exists.
  - [ ] No translation is performed.
  - [ ] Nothing is recorded or transmitted.
  - [ ] The offline claim is qualified.
- **Test plan:** the phoneme-field test; a no-translation test; an offline-wording review.
- **Sources:** `packages/core/src/audio/index.ts:99` (`evaluateSpokenAnswer` is text-based).
- **Baseline:** `[~]` the absences hold in the code; they are not stated.
- **Arabic and RTL:** Not applicable to the rules; any copy that states them mirrors.
