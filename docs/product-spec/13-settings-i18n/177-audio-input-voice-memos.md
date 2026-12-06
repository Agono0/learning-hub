# 13.177 Audio input and voice memo capture (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: AUR-001, AUR-002, AUR-003, AUR-004, AUR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the AUR block: voice memo capture on notes and cards, its quality settings and storage behavior. Playback lives in the PLY block; speech features in the speech modules. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### AUR-001 Voice memo capture settings

- **Parent / sub-features:** Parent surface: Settings -> Media -> Voice memos.
- **What it does:** the learner chooses capture quality (standard or high) and the default save target (inbox note or current record).
- **Rules and edge cases:**
  1. Quality choices state their size implications per minute, documented.
  2. The default target applies when capturing from the ribbon (RBN-004); capture from a record always attaches there.
  3. The choice persists per device.
  4. Capture works offline; memos sync per library sync rules.
  5. The settings state microphone permission handling per platform, with a permission-status display.
- **Data:** Per-device capture flags.
- **API and events:** Platform audio capture; media pipeline per media.ts.
- **UI:** Capture settings.
- **Repo placement:** Settings -> Media -> Voice memos.
- **Dependencies:** MED-001, OFF-001, RBN-004, SYN-001.
- **Acceptance:**
  - [ ] Permission display accuracy (UI test).
  - [ ] Offline capture (unit test).
- **Test plan:** UI; unit.
- **Sources:** media.ts anchor; platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### AUR-002 Recording session behavior

- **Parent / sub-features:** Parent surface: Settings -> Media -> Voice memos.
- **What it does:** during recording, the app shows elapsed time and a level meter; the learner chooses whether recording pauses on interruption (calls) or stops.
- **Rules and edge cases:**
  1. Interruption policy choices: pause-and-resume or stop-and-save; default pause-and-resume, documented.
  2. The maximum memo length states (documented, 30 minutes) with a warning at the approach.
  3. Background recording continues with the platform's recording indicator; the docs state the platform indicator cannot be hidden.
  4. The recording surface keeps the screen awake per platform rules, stated.
  5. Interrupted memos save with their partial duration, never discarded silently.
- **Data:** Session state.
- **API and events:** Platform audio capture.
- **UI:** Recording surface.
- **Repo placement:** Capture surfaces.
- **Dependencies:** AUR-001, HTS-003.
- **Acceptance:**
  - [ ] Partial save (unit test).
  - [ ] Interruption policy behavior (manual device test).
- **Test plan:** Unit; manual.
- **Sources:** Platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### AUR-003 Memo transcription display

- **Parent / sub-features:** Parent surface: Settings -> Media -> Voice memos.
- **What it does:** where on-device transcription is available, memos can show transcripts; the learner chooses per locale whether transcription runs.
- **Rules and edge cases:**
  1. Transcription is on-device only; the docs state no audio leaves the device for it.
  2. The choice is per locale (Arabic, English) with availability stated per platform.
  3. Transcripts attach to the memo as searchable text (SRH rules), marked as auto-generated.
  4. Transcript edits are learner edits, kept separate from the auto text, documented.
  5. Transcription never runs during exam attempts (ARE-540 boundary), stated.
- **Data:** Transcript rows on memos.
- **API and events:** On-device transcription where available.
- **UI:** Transcript display; chooser.
- **Repo placement:** Settings -> Media -> Voice memos; note surfaces.
- **Dependencies:** ARE-540, AUR-001, SRH-001.
- **Acceptance:**
  - [ ] On-device only (code review check).
  - [ ] Exam-time exclusion (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Platform conventions; speech modules anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic transcription availability states per platform honestly.

### AUR-004 Memo storage and cleanup

- **Parent / sub-features:** Parent surface: Settings -> Media -> Voice memos.
- **What it does:** memos count toward storage; the settings surface shows memo storage use and offers cleanup review (oldest, largest) with the learner in control.
- **Rules and edge cases:**
  1. The surface shows total memo size and per-memo sizes, computed locally.
  2. Cleanup review lists memos by size or age; deletion confirms per item or per selection (PRB-003).
  3. Memos attached to records state their attachment; deleting an attached memo warns (DLG rules).
  4. Auto-cleanup never runs; the docs state storage is the learner's call.
  5. The surface respects data-saver for any re-upload after edits (BND rules).
- **Data:** Memo size rows.
- **API and events:** Local storage reads.
- **UI:** Storage surface; cleanup review.
- **Repo placement:** Settings -> Media -> Voice memos.
- **Dependencies:** AUR-001, BND-004, DLG-002, PRB-003.
- **Acceptance:**
  - [ ] No auto-cleanup (code review check).
  - [ ] Attachment warning (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes render per FMT rules.

### AUR-005 Memos in shared and exam content

- **Parent / sub-features:** Parent surface: Settings -> Media -> Voice memos.
- **What it does:** memos on shared records share per the record's share state; memos never attach to exam answers unless the exam's materials allow audio submission.
- **Rules and edge cases:**
  1. Shared records include their memos; the share preview lists memos (SHS rules).
  2. Exam attachment of audio answers is an exam policy (ARE-600 materials); the composer states the policy when attaching.
  3. Oral exam responses (ARE-652 context) are exam records, not voice memos; the surfaces distinguish them, documented.
  4. Memos on locked records follow lock rules (VLT block).
  5. The docs state memos are media records with the same provenance rules as other content (SGN block).
- **Data:** Memo refs on records.
- **API and events:** Media pipeline; share routes.
- **UI:** Attach flows.
- **Repo placement:** Note surfaces; exam player where allowed.
- **Dependencies:** ARE-600, AUR-001, SGN-003, SHS-001, VLT-004.
- **Acceptance:**
  - [ ] Share preview inclusion (UI test).
  - [ ] Exam policy statement (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
