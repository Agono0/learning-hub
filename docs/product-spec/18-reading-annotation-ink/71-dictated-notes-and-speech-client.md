# 18.71 Dictated notes and the speech client

**Baseline recheck, 2026-12-05, main 02520e002e:** 1 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/stt-client.ts` exists and the import graph reaches it; `apps/web/tests/stt-client.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover dictation for notes and answers, grounded in `apps/web/src/lib/stt-client.ts` (read in full). Related: 18.69 speech language, 25.108 for the platform view of the same file (that entry says the model download is consent gated; this read found no consent check in the file).

### WHS-001 Dictated notes: what the speech client really does

- **Parent / sub-features:** WHS-000 dictation. Children WHS-002, WHS-003.
- **What it does:** Spoken notes and spoken answers (18.69) depend on `stt-client.ts`; this entry records its exact behavior and defects found by reading it, so the reading features do not assume more than exists.
- **Rules and edge cases:**
  1. Verified: the engine is `onnx-community/whisper-tiny.en` loaded through `@huggingface/transformers` with `dtype: 'q8'`, `env.allowLocalModels = false` (so the model is fetched over the network on first use), and one shared promise so concurrent callers share one load.
  2. Verified: the model name ends in `.en`, so it is English only; Arabic speech through this engine gives wrong text, not an error. Arabic dictation must use the Web Speech rung (`ar-EG` or the user's locale, proposal) and the screen says which engine is active.
  3. Verified: on any load failure the engine is `{ready: false, transcribe: async () => ''}`, so a caller that does not check `ready` stores an empty note; the rule is that an empty transcript is never saved and never announced as success.
  4. Verified gap: the file contains no consent check; `getWhisperEngine()` starts the download as soon as it is called. The comment says 'if loaded/consented by user' but the gate must live in the caller; the spec rule is that the first call happens only after an explicit Download model button showing the size (unverified, the q8 file size is not stated in the repo) and the user's yes.
  5. Verified gap: `getAvailableSpeechMode()` returns only `'webspeech'` or `'text'`; it never returns `'whisper'` even when the model is loaded, so the documented first rung is not selectable through it.
  6. Verified: nothing in `apps/web/src` outside the file imports `stt-client` (grep), so the client is unused by any screen today.
  7. Rule: audio never leaves the device on the Whisper rung; the Web Speech rung may send audio to the browser vendor's service, and the screen says so in one sentence before the first use (unverified for each browser, so the wording is 'may').
- **Data:** `SttEngine {model, transcribe, ready}`, progress info `{status, progress?, file?}` (verified).
- **API and events:** `getWhisperEngine(onProgress?)`, `getAvailableSpeechMode()`, `recordMicAudio(maxDurationMs=15000, onAudioLevel?)` (exist).
- **UI:** A dictate button, an engine label ('On this device' or 'Browser speech'), a download dialog, a level meter.
- **Repo placement:** apps/web/src/lib/stt-client.ts (exists)
- **Dependencies:** LGV-001
- **Acceptance:**
  - [ ] The first dictation without the model shows the download dialog with a size and Cancel.
  - [ ] An English note dictated with Whisper saves non empty text.
  - [ ] An empty transcript shows 'Nothing heard, try again' and saves nothing.
  - [ ] In Arabic the engine label reads 'Browser speech'.
  - [ ] `getAvailableSpeechMode` returns whisper when the model is ready.
- **Test plan:** Tests (new, `apps/web/src/lib/stt-client.test.ts`, with the pipeline mocked): `shared_load_promise`, `load_failure_gives_not_ready_engine`, `empty_transcript_not_saved`, `mode_returns_whisper_when_ready` (expected fail today), `no_download_before_consent` (expected fail today), `arabic_uses_webspeech_label`, `trim_of_string_and_object_results`.
- **Sources:** `apps/web/src/lib/stt-client.ts` (read in full).
- **Baseline:** `[~]` the engine loader and recorder exist (verified) but no screen uses them; consent gate, mode probe fix and Arabic routing are `[ ]`.
- **Arabic and RTL:** Arabic dictation must not use the English only engine.

### WHS-002 Microphone recording defects

- **Parent / sub-features:** WHS-001.
- **What it does:** The recorder has a real bug that would make dictation hang; the spec states the fix and the limits.
- **Rules and edge cases:**
  1. Verified request: `getUserMedia({audio: {channelCount: 1, sampleRate: 48000, echoCancellation: true, noiseSuppression: true}})`; recording runs through a `ScriptProcessorNode` with a 4096 sample buffer (deprecated API), then the audio is joined and resampled to 16 kHz with core `resampleTo16k`.
  2. Verified limits: `maxDurationMs` defaults to 15000 ms and a timer calls `stop` at that time; `stop` disconnects nodes, stops all tracks and closes the audio context.
  3. Defect, verified by reading: the returned promise resolves only inside `finishRecording`, which is attached to a `'ended'` event on the script processor node; that node does not fire `ended`, and `stop` never calls `finishRecording`, so the promise never resolves and the caller never gets the audio. Also the handle with `stop` is returned only after finishing, so the caller cannot stop early.
  4. Fix (proposal): return `{stop, result: Promise<Float32Array>}` immediately; `stop` and the timer both call one `finish()` that builds the buffer, resamples and resolves; use an `AudioWorklet` instead of the deprecated node.
  5. Rule: the maximum length for a spoken note is 120000 ms (2 minutes) and for an answer 15000 ms (proposal); at 10 seconds before the limit a visible countdown shows.
  6. Rule: a denied microphone permission shows 'Microphone access is off' with how to turn it on, and the text field stays available; unsupported platforms already throw 'Microphone recording not supported on this platform.' (verified text) and show the same fallback.
  7. Rule: while recording, a visible red recording indicator and the word 'Recording' are shown; the level meter value is 0 to 1 (average of the frequency bins divided by 255, verified).
  8. Rule: tracks stop on page hide, so the microphone light goes off.
- **Data:** Recording result `{audio16k: Float32Array}`; 16 kHz mono; 15 s is 240000 samples.
- **API and events:** `recordMicAudio` (exists, to change).
- **UI:** Record button toggles to Stop, level meter, countdown text, permission help.
- **Repo placement:** apps/web/src/lib/stt-client.ts (exists)
- **Dependencies:** WHS-001
- **Acceptance:**
  - [ ] Pressing Stop returns audio within 300 ms.
  - [ ] The auto stop at 15000 ms returns audio.
  - [ ] A 15 s recording at 48000 Hz resamples to about 240000 samples.
  - [ ] Denied permission shows help and keeps the text field.
  - [ ] Tracks are stopped after finish (microphone indicator off).
- **Test plan:** Tests (new, with a fake `AudioContext`): `stop_resolves_with_audio` (expected fail today), `timer_stops_at_max`, `resample_15s_48k_to_240000`, `permission_denied_fallback`, `tracks_stopped_after_finish`, `unsupported_platform_message`, `level_meter_0_to_1`.
- **Sources:** `apps/web/src/lib/stt-client.ts` (read in full).
- **Baseline:** `[~]` recorder exists (verified) with the resolve defect described; fix, countdown, indicator and long note limit are `[ ]`.
- **Arabic and RTL:** No direction handling; the permission help exists in Arabic.

### WHS-003 Dictation into annotations

- **Parent / sub-features:** WHS-001, WHS-002.
- **What it does:** How a spoken note becomes an annotation without losing the user's words.
- **Rules and edge cases:**
  1. Rule: the transcript lands in the note field as editable text, never saved directly; the user taps Save (WCAG 3.3.4 for important data).
  2. Rule: the raw audio is deleted as soon as the transcript is produced; no audio is stored (privacy, matches the on-device claim); the note records `source: 'dictation'` only.
  3. Rule: a transcript of fewer than 2 characters or only punctuation counts as nothing heard.
  4. Rule: the engine label and language are stored on the note (`engine`, `lang`) for later correction support.
  5. Rule: with Whisper the model name `whisper-tiny.en` is shown; tiny models make mistakes, so the field gets a one line hint 'Check the text before saving'.
  6. Rule: spoken answers (18.69) use `spokenMatchPercent` on the transcript, never on audio.
  7. Rule: if the transcript is longer than the note limit it is cut at a word boundary and the user is told how many characters were removed (limit from the annotation entries).
- **Data:** Note fields `{source: 'dictation'|'typed', engine?: 'whisper'|'webspeech', lang?}` (proposal).
- **API and events:** Event `annotation.dictated {engine, lang, chars}` (no text).
- **UI:** Note editor with a microphone button, transcript in an editable field, Save and Discard.
- **Repo placement:** apps/web annotation editor (new part)
- **Dependencies:** WHS-001, WHS-002
- **Acceptance:**
  - [ ] A dictated note is not saved until Save is pressed.
  - [ ] No audio file exists after transcription.
  - [ ] A 1 character transcript says nothing heard.
  - [ ] The event has no text.
  - [ ] The hint appears for Whisper.
- **Test plan:** Tests (new): `dictation_not_saved_until_save`, `audio_deleted_after_transcript`, `short_transcript_nothing_heard`, `event_has_no_text`, `whisper_hint_shown`, `cut_at_word_boundary_reports_removed_chars`.
- **Sources:** `apps/web/src/lib/stt-client.ts` (read in full) and our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/QuickHudModal.tsx`, `apps/web/src/components/capture/DictateButton.tsx`, `apps/web/src/lib/dictation.ts`. 5 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no dictation in annotations exists; the client is unused (verified).
- **Arabic and RTL:** Arabic notes keep right to left text direction and the engine label.
