# 17.32 Chat and email imports

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover chat exports, privacy, message picking, links, email files, voice imports and dates. Core capture is 17.1 to 17.16.

### CHT-001 Import a chat export as notes

- **Parent / sub-features:** CHT-000 message imports. Children CHT-002 to CHT-008.
- **What it does:** A chat export file (text) imports as dated notes, with names and times, nothing uploaded elsewhere.
- **Rules and edge cases:**
  1. Parser handles plain text exports with date, name and text lines.
  2. Preview shows counts, date range and participants.
  3. A participant can be excluded before import.
  4. Media files are ignored unless included in the zip and chosen.
  5. Import runs on device.
  6. Parse failures list line numbers.
- **Data:** import job.
- **API and events:** event `capture.chat_imported`.
- **UI:** an import wizard.
- **Repo placement:** `packages/core/src/capture/chat-import.ts` (new), tests `packages/core/tests/chat-import.test.ts` (new)
- **Dependencies:** FDV-007, CLN-003
- **Acceptance:**
  - [ ] Preview first.
  - [ ] Exclude participants.
  - [ ] On device.
  - [ ] Failures listed.
- **Test plan:** fixture exports.
- **Sources:** export formats vary per app and version (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic names and mixed text lines keep direction.

### CHT-002 Privacy rules for imported chats

- **Parent / sub-features:** CHT-001.
- **What it does:** Imported chats are marked as containing other people's messages and default to local only.
- **Rules and edge cases:**
  1. Default local only.
  2. A notice states others' messages are included.
  3. Share needs a second confirm.
  4. Participants list is shown.
  5. Delete is easy and complete.
  6. No analysis beyond search.
- **Data:** flag.
- **API and events:** none.
- **UI:** a notice.
- **Repo placement:** `packages/core/src/capture/chat-privacy.ts` (new), tests `packages/core/tests/chat-privacy.test.ts` (new)
- **Dependencies:** CLN-002
- **Acceptance:**
  - [ ] Local only default.
  - [ ] Notice.
  - [ ] Second confirm to share.
  - [ ] Complete delete.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-003 Pick messages to keep

- **Parent / sub-features:** CHT-001.
- **What it does:** The user selects messages to keep rather than importing everything.
- **Rules and edge cases:**
  1. Select by range or by search.
  2. Selected count shown.
  3. Context lines optional.
  4. Unselected data is dropped, not stored.
  5. Undo before saving.
  6. Keyboard selection.
- **Data:** selection.
- **API and events:** none.
- **UI:** a message picker.
- **Repo placement:** `packages/core/src/capture/chat-select.ts` (new), tests `packages/core/tests/chat-select.test.ts` (new)
- **Dependencies:** CHT-001
- **Acceptance:**
  - [ ] Range and search.
  - [ ] Count.
  - [ ] Dropped not stored.
  - [ ] Keyboard.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-004 Links and files from chats

- **Parent / sub-features:** CHT-001.
- **What it does:** Links found in a chat can be pulled into captures with the date they were shared.
- **Rules and edge cases:**
  1. Links listed with sender and date.
  2. Pick which to save.
  3. Duplicates follow BKL-005.
  4. No link is fetched on import.
  5. Titles come later by user action.
  6. Dead links are not checked.
- **Data:** link rows.
- **API and events:** none.
- **UI:** a link list.
- **Repo placement:** `packages/core/src/capture/chat-links.ts` (new), tests `packages/core/tests/chat-links.test.ts` (new)
- **Dependencies:** BKL-005
- **Acceptance:**
  - [ ] Listed.
  - [ ] Pick.
  - [ ] No fetch.
  - [ ] Dedupe.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-005 Email thread import

- **Parent / sub-features:** CHT-001.
- **What it does:** A saved email file (eml) imports as a note with headers and attachments listed.
- **Rules and edge cases:**
  1. Parses headers, plain text body and attachments.
  2. HTML bodies are reduced to text.
  3. Remote content is never loaded.
  4. Attachments follow file rules.
  5. Sender and date kept as text.
  6. Preview first.
- **Data:** import job.
- **API and events:** event `capture.eml_imported`.
- **UI:** a preview.
- **Repo placement:** `packages/core/src/capture/eml-import.ts` (new), tests `packages/core/tests/eml-import.test.ts` (new)
- **Dependencies:** EML-001, CAP-005
- **Acceptance:**
  - [ ] Headers.
  - [ ] Text body.
  - [ ] No remote content.
  - [ ] Preview.
- **Test plan:** fixture.
- **Sources:** `packages/core/src` email capture code (EML-*) not re-read (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-006 Voice message imports

- **Parent / sub-features:** CHT-001.
- **What it does:** Audio files from chats import as voice notes with optional transcript on device.
- **Rules and edge cases:**
  1. Accepted formats listed.
  2. Duration shown.
  3. Transcript optional.
  4. Large files follow limits.
  5. Delete removes the file.
  6. Source chat name kept as text.
- **Data:** attachments.
- **API and events:** none.
- **UI:** an audio item.
- **Repo placement:** `packages/core/src/capture/voice-import.ts` (new), tests `packages/core/tests/voice-import.test.ts` (new)
- **Dependencies:** VOX-001
- **Acceptance:**
  - [ ] Formats listed.
  - [ ] Optional transcript.
  - [ ] Limits.
  - [ ] Source kept.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-007 Date and timezone handling in imports

- **Parent / sub-features:** CHT-001.
- **What it does:** Imported timestamps are interpreted with a user chosen zone and format, with a preview.
- **Rules and edge cases:**
  1. Ask the date format when ambiguous.
  2. Zone choice defaults to device.
  3. Preview shows examples.
  4. Invalid dates are listed.
  5. Stored as instants.
  6. Test with day first and month first.
- **Data:** none.
- **API and events:** none.
- **UI:** a format picker.
- **Repo placement:** `packages/core/src/capture/import-dates.ts` (new), tests `packages/core/tests/import-dates.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Ambiguity asked.
  - [ ] Preview.
  - [ ] Instants.
  - [ ] Both orders tested.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-008 Import evidence table

- **Parent / sub-features:** CHT-001.
- **What it does:** A table of import formats with state and fixtures.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Fixtures named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/import-evidence.ts` (new), tests `packages/core/tests/import-evidence.test.ts` (new)
- **Dependencies:** CHT-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Fixtures.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
