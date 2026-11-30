# 18.38 Audio synced notes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover recording while writing, playback follow, editing, index, export, privacy, review and cost notices. Ink basics are 18.1.

### ASY-001 Record while writing

- **Parent / sub-features:** ASY-000 audio notes sync. Children ASY-002 to ASY-008.
- **What it does:** Audio recorded while handwriting is linked to strokes so tapping ink replays the audio at that moment.
- **Rules and edge cases:**
  1. Each stroke stores its time offset in the recording.
  2. Tapping a stroke seeks the audio.
  3. Linking is off by default and shown by a badge.
  4. Strokes made before recording have no link.
  5. Playback highlights strokes in time.
  6. Audio belongs to the notebook page set and exports separately.
- **Data:** `stroke_time` field, migration `078` (placeholder).
- **API and events:** event `ink.audio_linked`.
- **UI:** a record bar.
- **Repo placement:** `packages/core/src/ink/audio-sync.ts` (new), tests `packages/core/tests/audio-sync.test.ts` (new)
- **Dependencies:** LEC-001, IKT-001
- **Acceptance:**
  - [ ] Offsets stored.
  - [ ] Tap seeks.
  - [ ] Badge shown.
  - [ ] Exports separate.
- **Test plan:** unit and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ASY-002 Playback highlight and follow

- **Parent / sub-features:** ASY-001.
- **What it does:** During playback strokes light up as they were written, with a speed control.
- **Rules and edge cases:**
  1. Highlight uses outline and weight, not color alone.
  2. Follow scrolls to the active page.
  3. Pause stops highlight.
  4. Reduced motion stops animation but marks the current stroke.
  5. Speed per LEC-003.
  6. Works offline.
- **Data:** none.
- **API and events:** none.
- **UI:** a playback view.
- **Repo placement:** `packages/core/src/ink/audio-follow.ts` (new), tests `packages/core/tests/audio-follow.test.ts` (new)
- **Dependencies:** ASY-001, MAG-006
- **Acceptance:**
  - [ ] Highlight not color alone.
  - [ ] Follow scroll.
  - [ ] Reduced motion.
  - [ ] Offline.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ASY-003 Edit and delete linked audio

- **Parent / sub-features:** ASY-001.
- **What it does:** Trimming audio keeps strokes aligned, and deleting audio removes links, not ink.
- **Rules and edge cases:**
  1. Trim shifts offsets.
  2. Delete removes links only.
  3. Warning states what is lost.
  4. Undo within the session.
  5. Strokes keep their data.
  6. Export reflects the change.
- **Data:** offsets.
- **API and events:** none.
- **UI:** a confirm.
- **Repo placement:** `packages/core/src/ink/audio-edit.ts` (new), tests `packages/core/tests/audio-edit.test.ts` (new)
- **Dependencies:** LEC-005
- **Acceptance:**
  - [ ] Trim shifts offsets.
  - [ ] Delete keeps ink.
  - [ ] Warning.
  - [ ] Undo.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ASY-004 Page and time index

- **Parent / sub-features:** ASY-001.
- **What it does:** A list maps audio time ranges to pages so the user can jump by either.
- **Rules and edge cases:**
  1. Entries show page and time range.
  2. Tap jumps audio or page.
  3. Built from stroke offsets.
  4. Empty ranges are hidden.
  5. Keyboard reachable.
  6. Updates when strokes change.
- **Data:** derived.
- **API and events:** none.
- **UI:** an index list.
- **Repo placement:** `packages/core/src/ink/audio-index.ts` (new), tests `packages/core/tests/audio-index.test.ts` (new)
- **Dependencies:** ASY-001, PGE-004
- **Acceptance:**
  - [ ] Page and range.
  - [ ] Jump both ways.
  - [ ] Keyboard.
  - [ ] Updates.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ASY-005 Export with audio

- **Parent / sub-features:** ASY-001.
- **What it does:** Export options include notes with audio as a bundle or without audio.
- **Rules and edge cases:**
  1. Bundle contains pages, audio and offsets.
  2. PDF export has no audio and says so.
  3. Size is estimated first.
  4. Large bundles run in the background.
  5. Import restores links.
  6. Format documented.
- **Data:** none.
- **API and events:** none.
- **UI:** an export dialog.
- **Repo placement:** `packages/core/src/ink/audio-export.ts` (new), tests `packages/core/tests/audio-export.test.ts` (new)
- **Dependencies:** PGE-007, ASY-001
- **Acceptance:**
  - [ ] Bundle option.
  - [ ] PDF notice.
  - [ ] Estimate.
  - [ ] Import restores.
- **Test plan:** round trip.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ASY-006 Privacy of linked audio

- **Parent / sub-features:** ASY-001.
- **What it does:** Audio linked to notes inherits notebook privacy and shows a notice when sharing.
- **Rules and edge cases:**
  1. Shares ask if audio is included.
  2. Local only notebooks keep audio local.
  3. Locked notebooks lock audio.
  4. Notice names the audio.
  5. Revoke removes access to both.
  6. Logs exclude audio content.
- **Data:** flags.
- **API and events:** none.
- **UI:** a share option.
- **Repo placement:** `packages/core/src/ink/audio-privacy.ts` (new), tests `packages/core/tests/audio-privacy.test.ts` (new)
- **Dependencies:** LKS-003, CLN-001
- **Acceptance:**
  - [ ] Share asks.
  - [ ] Local only holds.
  - [ ] Locked holds.
  - [ ] Revoke both.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ASY-007 Audio sync in review

- **Parent / sub-features:** ASY-001.
- **What it does:** In review mode the reviewer can play the audio at a comment pin.
- **Rules and edge cases:**
  1. Pin shows a play button if linked.
  2. Plays the range around the pin.
  3. Reviewer permission needed for audio.
  4. No audio in summaries.
  5. Accessible names.
  6. Off for exam mode.
- **Data:** none.
- **API and events:** none.
- **UI:** a play button.
- **Repo placement:** `packages/core/src/ink/audio-review.ts` (new), tests `packages/core/tests/audio-review.test.ts` (new)
- **Dependencies:** CMT-002
- **Acceptance:**
  - [ ] Play at pin.
  - [ ] Permission.
  - [ ] No audio in summaries.
  - [ ] Exam off.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ASY-008 Battery and storage for audio notes

- **Parent / sub-features:** ASY-001.
- **What it does:** A notice shows estimated battery and storage cost before long audio notes start.
- **Rules and edge cases:**
  1. Shows hours of storage left.
  2. Warns below one hour.
  3. Battery notice follows BTH-001.
  4. Pause and resume.
  5. Low storage stops safely and saves.
  6. Setting to hide the notice.
- **Data:** none.
- **API and events:** none.
- **UI:** a start notice.
- **Repo placement:** `packages/core/src/ink/audio-cost.ts` (new), tests `packages/core/tests/audio-cost.test.ts` (new)
- **Dependencies:** ONM-004, BTH-001
- **Acceptance:**
  - [ ] Storage hours.
  - [ ] Warning.
  - [ ] Safe stop.
  - [ ] Hide option.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
