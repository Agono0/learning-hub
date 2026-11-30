# 17.35 Long recordings and lecture audio

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover long recordings, marks, playback, transcripts, trimming, consent, storage and sharing. Core capture is 17.1 to 17.16.

### LEC-001 Long recording capture

- **Parent / sub-features:** LEC-000 long audio. Children LEC-002 to LEC-008.
- **What it does:** A recorder handles recordings of two hours and more with safe storage and clear state.
- **Rules and edge cases:**
  1. Audio is written in chunks every 10 seconds.
  2. Interruption saves what exists.
  3. Storage left is shown and checked before start.
  4. Recording state shows in text and a persistent indicator.
  5. Battery warning follows BTH-001.
  6. Max length is a stated limit (proposal 4 hours).
- **Data:** audio chunks and file.
- **API and events:** event `capture.recording`.
- **UI:** a recorder.
- **Repo placement:** `packages/core/src/capture/long-recording.ts` (new), tests `packages/core/tests/long-recording.test.ts` (new)
- **Dependencies:** VOX-001, BTH-001
- **Acceptance:**
  - [ ] Chunked writes.
  - [ ] Interruption saves.
  - [ ] Storage checked.
  - [ ] Indicator.
- **Test plan:** soak test with fake clock.
- **Sources:** platform background recording rules (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LEC-002 Bookmarks while recording

- **Parent / sub-features:** LEC-001.
- **What it does:** Taps add time marks with an optional note during recording.
- **Rules and edge cases:**
  1. One tap adds a mark.
  2. Marks show in a list with times.
  3. A note can be typed later.
  4. Marks survive interruption.
  5. Keyboard shortcut exists.
  6. Marks export with the recording.
- **Data:** `audio_marks`, migration `078` (placeholder).
- **API and events:** event `capture.audio_mark`.
- **UI:** a mark button.
- **Repo placement:** `packages/core/src/capture/audio-marks.ts` (new), tests `packages/core/tests/audio-marks.test.ts` (new)
- **Dependencies:** LEC-001
- **Acceptance:**
  - [ ] Tap adds.
  - [ ] List.
  - [ ] Survives interruption.
  - [ ] Exports.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LEC-003 Playback with speed and skip silence

- **Parent / sub-features:** LEC-001.
- **What it does:** Playback offers speeds from 0.75 to 3 times and an optional skip of silence.
- **Rules and edge cases:**
  1. Speed steps listed.
  2. Skip silence is off by default.
  3. Position is saved.
  4. Sleep timer option.
  5. Keyboard controls.
  6. Works offline.
- **Data:** position.
- **API and events:** none.
- **UI:** a player.
- **Repo placement:** `packages/core/src/capture/playback.ts` (new), tests `packages/core/tests/playback.test.ts` (new)
- **Dependencies:** LEC-001
- **Acceptance:**
  - [ ] Speed range.
  - [ ] Skip silence optional.
  - [ ] Position saved.
  - [ ] Keyboard.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LEC-004 Transcripts for long audio

- **Parent / sub-features:** LEC-001.
- **What it does:** An optional on device transcript is built in the background with progress and can be cancelled.
- **Rules and edge cases:**
  1. Off by default.
  2. Progress shown.
  3. Cancel keeps partial text.
  4. Language choice.
  5. Quality noted as unverified for dialects.
  6. Transcript links to times.
- **Data:** transcript rows.
- **API and events:** event `capture.transcript_done`.
- **UI:** a transcript pane.
- **Repo placement:** `packages/core/src/capture/long-transcript.ts` (new), tests `packages/core/tests/long-transcript.test.ts` (new)
- **Dependencies:** BRL-002
- **Acceptance:**
  - [ ] Optional.
  - [ ] Progress.
  - [ ] Partial kept.
  - [ ] Time links.
- **Test plan:** fixture audio.
- **Sources:** on device recognition limits (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic recognition quality unverified.

### LEC-005 Trim and split recordings

- **Parent / sub-features:** LEC-001.
- **What it does:** A recording can be trimmed or split without losing the original.
- **Rules and edge cases:**
  1. Original kept until the user discards.
  2. Trim handles with numeric time entry.
  3. Split creates two items.
  4. Marks follow their times.
  5. Preview before saving.
  6. Undo available.
- **Data:** versions.
- **API and events:** none.
- **UI:** a trim view.
- **Repo placement:** `packages/core/src/capture/trim.ts` (new), tests `packages/core/tests/trim.test.ts` (new)
- **Dependencies:** LEC-001
- **Acceptance:**
  - [ ] Original kept.
  - [ ] Numeric entry.
  - [ ] Marks follow.
  - [ ] Undo.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LEC-006 Recording consent notice

- **Parent / sub-features:** LEC-001.
- **What it does:** A reminder to follow local rules before recording other people appears the first time.
- **Rules and edge cases:**
  1. Shown once with option to see again.
  2. States the user is responsible.
  3. No legal advice is given.
  4. Recording indicator is visible.
  5. Consent text is translated.
  6. Off option after the first view.
- **Data:** flag.
- **API and events:** none.
- **UI:** a first use notice.
- **Repo placement:** `packages/core/src/capture/consent-note.ts` (new), tests `packages/core/tests/consent-note.test.ts` (new)
- **Dependencies:** CLN-007
- **Acceptance:**
  - [ ] Shown once.
  - [ ] Responsibility stated.
  - [ ] Translated.
  - [ ] Indicator.
- **Test plan:** review.
- **Sources:** legal wording not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LEC-007 Audio storage and compression

- **Parent / sub-features:** LEC-001.
- **What it does:** Recordings use a compressed format with a quality setting and size estimate.
- **Rules and edge cases:**
  1. Formats supported by the OS.
  2. Quality presets: speech, high (proposal).
  3. Estimated size per hour shown.
  4. Conversion runs in the background.
  5. Original quality kept if chosen.
  6. Size caps follow file rules.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a quality picker.
- **Repo placement:** `packages/core/src/capture/audio-format.ts` (new), tests `packages/core/tests/audio-format.test.ts` (new)
- **Dependencies:** CAP-005
- **Acceptance:**
  - [ ] Presets.
  - [ ] Estimate.
  - [ ] Background conversion.
  - [ ] Caps.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LEC-008 Sharing audio and transcripts

- **Parent / sub-features:** LEC-001.
- **What it does:** Audio and transcripts share only by explicit action with named people.
- **Rules and edge cases:**
  1. Named people only by default.
  2. Transcript can share without audio.
  3. Revoke works.
  4. Local only recordings cannot share until changed.
  5. Shared audio shows its source.
  6. No public link default.
- **Data:** shares.
- **API and events:** none.
- **UI:** a share action.
- **Repo placement:** `packages/core/src/capture/audio-share.ts` (new), tests `packages/core/tests/audio-share.test.ts` (new)
- **Dependencies:** CLN-001, CLN-002
- **Acceptance:**
  - [ ] Named only.
  - [ ] Transcript separate.
  - [ ] Local only blocked.
  - [ ] Revoke.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
