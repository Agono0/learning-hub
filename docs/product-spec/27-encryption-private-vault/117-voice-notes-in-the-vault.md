# 27.117 Voice notes in the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/stt-client.ts` exists and the import graph reaches it; `apps/web/tests/stt-client.test.ts` imports it; not driven in a browser.

A recording holds a voice and often a place. These entries say how a recording is kept.

### ENC-1132 A recording is encrypted as it is made

- **Parent / sub-features:** children ENC-1133, ENC-1134, ENC-1135, ENC-1139
- **What it does:** Audio recorded for the vault is written in encrypted chunks and never as a plain file.
- **Rules and edge cases:**
  - 1. Chunks are 30 seconds long, our number, each with its own nonce.
  - 2. A crash leaves the earlier chunks readable.
  - 3. A test asserts that no plain audio file exists during or after recording.
  - 4. The recording is tied to an item key made at the start.
  - 5. A recording cannot start while the vault is locked.
  - 6. The recording indicator is always visible.
  - 7. The limits say that memory holds plain audio while recording.
- **Data:** encrypted chunks.
- **API and events:** recording started event.
- **UI:** The recorder.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-560, ENC-1133, ENC-1134, ENC-1135, ENC-1139
- **Acceptance:**
  - [ ] Chunks are encrypted.
  - [ ] Crashes keep earlier chunks.
  - [ ] The plain file test exists.
  - [ ] An item key exists at start.
  - [ ] Locked vaults cannot record.
  - [ ] The indicator is visible.
  - [ ] The memory limit is stated.
- **Test plan:** a chunk test, a crash test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` microphone capture exists for dictation only: `navigator.mediaDevices.getUserMedia` at `apps/web/src/lib/stt-client.ts:89`, with the support guard at 85, feeding speech-to-text. That covers getting an audio stream in the web app; the entry adds encrypted chunked writing into the vault so no plain audio file is ever created. `packages/core/src/vault/voice.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1133 Transcripts

- **Parent / sub-features:** parent ENC-1132
- **What it does:** A transcript is made on the device only and stored encrypted with the recording.
- **Rules and edge cases:**
  - 1. The transcript is off by default.
  - 2. A transcript is made by a local model and not sent anywhere.
  - 3. A test asserts that no audio leaves the device during a transcript.
  - 4. The transcript is an item field with its own mask rule.
  - 5. A person can delete the transcript and keep the audio.
  - 6. The limits say that a transcript can be wrong.
- **Data:** an encrypted transcript.
- **API and events:** transcript made event.
- **UI:** The transcript switch.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-1132
- **Acceptance:**
  - [ ] The default is off.
  - [ ] The model is local.
  - [ ] The test exists.
  - [ ] The mask rule applies.
  - [ ] The transcript can be deleted alone.
  - [ ] The wrong limit is stated.
- **Test plan:** a network test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recording.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no on-device transcription of a stored recording. `apps/web/src/lib/stt-client.ts` is a dictation client, not a transcript for a saved file.
- **Arabic and RTL:** The transcript supports Arabic dialect choice.

### ENC-1134 Metadata on a recording

- **Parent / sub-features:** parent ENC-1132
- **What it does:** The recording carries no location, no device name, and a time rounded to the minute.
- **Rules and edge cases:**
  - 1. A new recording stores the minute and not the second.
  - 2. Location is off by default and can be added by the person.
  - 3. A test asserts that a recording has no location by default.
  - 4. The device name is not stored in the file.
  - 5. A shared recording carries the same fields.
  - 6. The limits say that a voice is itself an identifier.
- **Data:** a time field.
- **API and events:** none.
- **UI:** The details sheet.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-1132
- **Acceptance:**
  - [ ] Time is rounded.
  - [ ] Location is opt in.
  - [ ] The test exists.
  - [ ] Device names are not stored.
  - [ ] Shares carry the same fields.
  - [ ] The voice limit is stated.
- **Test plan:** a field test, a location test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recording.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no metadata handling for audio.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1135 Playing a recording

- **Parent / sub-features:** parent ENC-1132
- **What it does:** Playback decodes to a private buffer and stops at lock.
- **Rules and edge cases:**
  - 1. Playback routes to the speaker or a headset the person picks.
  - 2. A lock stops playback within 1 second, our number.
  - 3. A test asserts that the buffer is cleared at lock.
  - 4. The system media controls show a fixed title.
  - 5. The lock screen shows no waveform.
  - 6. The limits say that sound can be heard by others.
- **Data:** none.
- **API and events:** playback started event.
- **UI:** The player.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-1132, ENC-560
- **Acceptance:**
  - [ ] The output is chosen.
  - [ ] Lock stops playback.
  - [ ] The test exists.
  - [ ] The title is fixed.
  - [ ] No waveform is shown.
  - [ ] The sound limit is stated.
- **Test plan:** a lock test, a title test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recording.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no playback of a stored recording and no decode-to-private-buffer path.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1136 Trimming and editing

- **Parent / sub-features:** parent ENC-1132
- **What it does:** An edit makes a new encrypted item and keeps the original until the person removes it.
- **Rules and edge cases:**
  - 1. An edit works on a decrypted copy in memory.
  - 2. The result is stored as a new item under a new key.
  - 3. A test asserts that the original is unchanged until removed.
  - 4. A trim of over 90 percent asks for confirmation, our number.
  - 5. The edit log notes that an edit happened and not what changed.
  - 6. The limits say that an edit cannot remove a voice from other recordings.
- **Data:** a new item.
- **API and events:** recording edited event.
- **UI:** The editor.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-1132
- **Acceptance:**
  - [ ] Edits happen in memory.
  - [ ] A new key is made.
  - [ ] The test exists.
  - [ ] Big trims ask.
  - [ ] The log has no detail.
  - [ ] The voice limit is stated.
- **Test plan:** an edit test, a confirm test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recording.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no audio editing.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1137 Recording other people

- **Parent / sub-features:** parent ENC-1132
- **What it does:** The recorder shows a short reminder to tell others when recording starts, and does not decide what the law requires.
- **Rules and edge cases:**
  - 1. The reminder shows once per session and can be turned off.
  - 2. The reminder does not change recording.
  - 3. A test asserts that the reminder shows at the first recording.
  - 4. The app does not claim legal advice.
  - 5. A workspace can set a stricter default for recording.
  - 6. The limits say that law differs by place.
- **Data:** a reminder setting.
- **API and events:** none.
- **UI:** The reminder.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-1132, PRM-1030
- **Acceptance:**
  - [ ] The reminder shows once.
  - [ ] It does not block recording.
  - [ ] The test exists.
  - [ ] No legal claim is made.
  - [ ] A workspace can set a default.
  - [ ] The law limit is stated.
- **Test plan:** a reminder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recording.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no recording notice.
- **Arabic and RTL:** The reminder is Arabic.

### ENC-1138 Sharing a recording

- **Parent / sub-features:** parent ENC-1132
- **What it does:** A recording is shared as a wrap of its key and not as a link to plain audio.
- **Rules and edge cases:**
  - 1. A recipient gets a wrap and a pointer to the ciphertext.
  - 2. A link shared to a person without the key gives nothing.
  - 3. A test asserts that the server holds no plain audio.
  - 4. A share is for one recording.
  - 5. Ending a share removes the wrap.
  - 6. The limits say that a recipient can record the sound.
- **Data:** a wrap per recipient.
- **API and events:** recording shared event.
- **UI:** The share sheet.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-1132, ENC-1133
- **Acceptance:**
  - [ ] Shares are wraps.
  - [ ] Keyless links give nothing.
  - [ ] The test exists.
  - [ ] Shares are per recording.
  - [ ] Ending removes the wrap.
  - [ ] The record limit is stated.
- **Test plan:** a wrap test, a link test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/recording.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no wrap-based sharing for audio. Sharing that exists is for notes, forms and pages.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1139 What this cannot promise

- **Parent / sub-features:** parent ENC-1132
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A recording cannot hide a voice.
  - 2. A recording cannot protect sound that others hear.
  - 3. A recording cannot stop another person from recording.
  - 4. A recording cannot make a transcript right.
  - 5. A recording cannot protect memory while recording.
  - 6. A recording cannot decide legal rules.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/voice.ts` (new).
- **Dependencies:** ENC-1132
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
