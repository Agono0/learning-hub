# 10.43 Recording audio onto a card

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns pressing record in the card editor and putting the learner's own voice on a card: the recording, its storage, and its place beside generated speech. Generated speech is `14-tts-and-card-stats.md`; carrying an audio clip on a card is CRD in `05-card-formats-and-authoring.md`; hands-free playback is `30-hands-free-audio-review.md`. This file never re-owns any of those: it owns the microphone.

Read in the tree before writing:

- `packages/db/src/schema.ts` has an `images` registry (id, filename, mime, base64 data) and no card-audio table; `audio_sessions` is for hands-free review, not card media. Recorded clips therefore get a `[ ]` new table with a migration placeholder, on the images-registry pattern.
- `packages/core/src/audio.ts` and `packages/core/src/audio/` exist and are the playback and generation side; recording code is `[ ]` new next to them.
- CRD's media rule is "media is stored once and referenced, so a card stays small and sync stays cheap"; the same rule binds here.

### RCA-001 A card can carry a recorded clip, made in the editor, one per side

- **Parent / sub-features:** root of 10.43. Children RCA-002 (storage and size), RCA-003 (playback and the TTS boundary).
- **What it does:** The card editor offers record on the front and on the back; the learner records a clip, hears it, and keeps or re-records it before it is saved to the card.
- **Rules and edge cases:**
  - 1. Record is an action inside the editor, per side, next to the image action (CRP-001's family), and a side holds at most one recorded clip; recording again replaces it after a stated confirm, because two voices on one side is a muddle, not a feature.
  - 2. The unsaved clip is auditioned before saving, and closing the editor with an unauditioned clip asks once, so a pocket recording never lands on a card by accident.
  - 3. A clip has a stated maximum length and the recorder shows the elapsed time against it, stopping cleanly at the bound rather than mid-word.
  - 4. The recorder needs the device's microphone permission; a refusal shows the stated explanation and the editor keeps working without recording, because a blocked microphone is a normal state, not an error.
  - 5. A card with a recorded clip behaves like any card with media: the clip is stored once and referenced (CRD's rule), and the card's text stays the searchable part (LCL-002's family).
  - 6. A test records, auditions and saves, and asserts the card references one clip.
  - 7. A test re-records and asserts the confirm and the single clip.
  - 8. A test denies permission and asserts the explanation and a working editor.
- **Data:** `card_audio(id, card_id, side, filename, mime, duration_ms, data, created_at)` (`new`), migration number placeholder.
- **API and events:** `PUT /api/cards/:id/audio` (`new`). Events `card.audio.recorded`, `card.audio.removed`.
- **UI:** the record control, the audition bar and the elapsed-time display in the editor.
- **Repo placement:** core `packages/core/src/audio/record.ts` (`new`), web editor (`new`), tests (`new`).
- **Dependencies:** CRD-001, CRP-001, LCL-002.
- **Acceptance:**
  - [ ] Record is per side with one clip per side.
  - [ ] Audition before save; unauditioned close asks once.
  - [ ] Max length is stated and shown while recording.
  - [ ] Permission refusal degrades gracefully.
  - [ ] Clip stored once and referenced.
- **Test plan:** a save test; a replace test; a permission test; a length-bound test.
- **Sources:** our design; the images-registry pattern and the audio modules were read in the tree.
- **Baseline:** `[ ]` no recording exists; playback modules exist.
- **Arabic and RTL:** The controls are translated; the elapsed-time display uses the locale's digits and the audition bar mirrors.

### RCA-002 Clips are stored like images, sized like media, and cleaned up with the card

- **Parent / sub-features:** RCA-001. Children RCA-002.1 (storage), RCA-002.2 (limits), RCA-002.3 (lifecycle).
- **What it does:** A saved clip lives in the card-audio table with its bytes, its duration and its mime type; size limits are stated; deleting the card or replacing the clip removes the bytes.
- **Rules and edge cases:**
  - 1. Storage follows the images-registry pattern: one row per clip with base64 bytes, filename, mime and duration, so backup (`backupAll`) and restore cover clips exactly as they cover images.
  - 2. A clip has a stated size cap, and an over-cap recording is refused before save with the cap named, never truncated silently, because a cut-off sentence teaches wrong.
  - 3. Replacing a clip deletes the old row in the same transaction as the new insert, so storage never leaks a clip the card no longer references.
  - 4. Deleting the card deletes its clips with it, and the deck's media accounting (IMG-001's family) counts clips the same way it counts images.
  - 5. Exporting or sharing a deck (DKC-007) includes clips as media under the same size-cap rule as images, with the offending file named on refusal.
  - 6. A test backs up and restores and asserts the clip bytes survive.
  - 7. A test replaces and deletes and asserts no orphan rows remain.
  - 8. A test exports and asserts clips ride the archive under the media cap.
- **Data:** the card-audio table (RCA-001).
- **API and events:** part of RCA-001's route. No new events.
- **UI:** none beyond RCA-001.
- **Repo placement:** core `packages/core/src/audio/record.ts` (`new`), db table (`new`), tests (`new`).
- **Dependencies:** RCA-001, IMG-001, DKC-007.
- **Acceptance:**
  - [ ] Backup and restore cover clips.
  - [ ] Over-cap clips are refused before save.
  - [ ] Replace and delete leave no orphan bytes.
  - [ ] Exports carry clips under the media cap.
- **Test plan:** a backup round trip; an orphan sweep; an export test.
- **Sources:** our design; the images registry and `backupAll` were read in the tree.
- **Baseline:** `[ ]` no clip storage exists.
- **Arabic and RTL:** No user-facing text beyond RCA-001's controls.

### RCA-003 A recorded clip and generated speech never fight over the same side

- **Parent / sub-features:** RCA-001. Children RCA-003.1 (precedence), RCA-003.2 (the learner's own practice use).
- **What it does:** When a side has both a recorded clip and a speech setting, the recorded clip plays; the rule is stated where both are set, so the two audio kinds never play over each other.
- **Rules and edge cases:**
  - 1. Precedence is one line: a recorded clip on a side wins over generated speech for that side, and the other side is unaffected.
  - 2. Where a speech setting would otherwise apply, the editor shows that a recording is in place and offers to remove it, so precedence is visible, not a hidden override.
  - 3. Removing the clip returns the side to its speech setting with no further action, because precedence follows the data, not a separate flag.
  - 4. A learner recording their own pronunciation for comparison is the stated use: the review screen plays the card's clip or speech first and the learner's clip second, and both are one tap apart, never simultaneous.
  - 5. A recorded clip never feeds any scoring or judgment; it is the learner's own reference, and no grade changes because of it, per the rule that a card's media never changes its scheduling.
  - 6. A test sets both kinds and asserts the clip wins and the other side is untouched.
  - 7. A test removes the clip and asserts speech returns.
  - 8. A test asserts no review outcome depends on a clip's presence.
- **Data:** the card-audio table (RCA-001).
- **API and events:** part of RCA-001's route. No new events.
- **UI:** the precedence note in the editor and the two taps in review.
- **Repo placement:** core `packages/core/src/audio/record.ts` (`new`), review screen (`new`), tests (`new`).
- **Dependencies:** RCA-001, RCA-002, SES-001.
- **Acceptance:**
  - [ ] Clip wins on its side only.
  - [ ] The editor shows the precedence and offers removal.
  - [ ] Removal restores speech with no flag.
  - [ ] The comparison flow is two taps, never simultaneous.
  - [ ] No scheduling effect.
- **Test plan:** a precedence test; a removal test; a no-scheduling-effect test.
- **Sources:** our design.
- **Baseline:** `[ ]` no precedence exists because no clips exist.
- **Arabic and RTL:** The precedence note is translated; playback order follows the card, not the locale.
